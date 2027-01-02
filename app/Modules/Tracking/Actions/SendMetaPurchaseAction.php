<?php

declare(strict_types=1);

namespace App\Modules\Tracking\Actions;

use App\Modules\Orders\Models\Order;
use App\Modules\Tracking\Services\TrackingService;
use App\Modules\Tracking\Support\CampaignAttribution;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Reports a sale to Meta from the server. The event id matches the browser
 * Pixel's, so Meta counts the sale once even when both arrive.
 */
final class SendMetaPurchaseAction
{
    public function __construct(private readonly TrackingService $tracking) {}

    /** Reads what the event needs now and sends it after the customer has their answer. */
    public function afterResponse(Order $order, Request $request): void
    {
        try {
            $token = trim((string) ($this->tracking->getGlobalSettings()['meta_pixel']['access_token'] ?? ''));
            $pixel = $this->tracking->getResolvedSettings($order->landingPage, false)['meta_pixel'] ?? [];
            if ($token === '' || empty($pixel['enabled'])) {
                return;
            }
            $event = $this->event($order, $request);
        } catch (\Throwable $exception) {
            Log::warning('Meta purchase event was not prepared.', ['order_number' => $order->order_number, 'error' => $exception->getMessage()]);

            return;
        }

        defer(fn () => $this->send((string) $pixel['pixel_id'], $token, (string) ($pixel['test_event_code'] ?? ''), $event));
    }

    /** @param array<string, mixed> $event */
    private function send(string $pixelId, string $token, string $testCode, array $event): void
    {
        try {
            $version = (string) config('services.meta.graph_version', 'v24.0');
            $response = Http::asJson()->connectTimeout(3)->timeout(6)->post(
                "https://graph.facebook.com/{$version}/{$pixelId}/events",
                array_filter(['data' => [$event], 'access_token' => $token, 'test_event_code' => $testCode]),
            );
            if ($response->failed()) {
                Log::warning('Meta rejected a purchase event.', [
                    'order_number' => $event['event_id'], 'status' => $response->status(), 'code' => $response->json('error.code'),
                ]);
            }
        } catch (\Throwable $exception) {
            // The message can quote the request, so only its type is logged.
            Log::warning('Meta purchase event could not be sent.', ['order_number' => $event['event_id'], 'error' => $exception::class]);
        }
    }

    /** @return array<string, mixed> */
    private function event(Order $order, Request $request): array
    {
        $order->loadMissing('items');
        $campaign = CampaignAttribution::current($request);
        $fbc = $this->browserId($request->cookie('_fbc'));
        if ($fbc === null && is_string($campaign['fbclid'] ?? null)) {
            $fbc = 'fb.1.'.((int) $campaign['clicked_at'] * 1000).'.'.$campaign['fbclid'];
        }
        $phone = preg_replace('/\D/', '', (string) $order->customer_phone) ?? '';
        $names = preg_split('/\s+/u', mb_strtolower(trim((string) $order->customer_name)), 2) ?: [];
        $email = mb_strtolower(trim((string) $request->input('customer_email', $request->input('email', ''))));

        return [
            'event_name' => 'Purchase',
            'event_time' => $order->created_at->getTimestamp(),
            'event_id' => $order->order_number,
            'action_source' => 'website',
            'event_source_url' => $order->landingPage ? url('/p/'.$order->landingPage->slug) : url('/checkout'),
            'user_data' => array_filter([
                'ph' => $this->hashed(preg_match('/\A01\d{9}\z/', $phone) === 1 ? '88'.$phone : $phone),
                'fn' => $this->hashed($names[0] ?? ''),
                'ln' => $this->hashed($names[1] ?? ''),
                'em' => $this->hashed(filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : ''),
                'country' => $this->hashed('bd'),
                'client_ip_address' => $request->ip(),
                'client_user_agent' => $request->userAgent(),
                'fbp' => $this->browserId($request->cookie('_fbp')),
                'fbc' => $fbc,
            ]),
            'custom_data' => [
                'currency' => 'BDT',
                'value' => (float) $order->total,
                'content_type' => 'product',
                'content_ids' => $order->items->map(fn ($item): string => (string) ($item->variant_id ?: $item->product_id))->values()->all(),
                'num_items' => (int) $order->items->sum('quantity'),
            ],
        ];
    }

    private function hashed(string $value): ?string
    {
        return $value === '' ? null : hash('sha256', $value);
    }

    private function browserId(mixed $value): ?string
    {
        return is_string($value) && preg_match('/\Afb\.[0-9]\.[0-9]{8,16}\.[A-Za-z0-9_.\-]{1,500}\z/', $value) === 1 ? $value : null;
    }
}
