<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Requests;

use App\Modules\Cart\Services\CartManagerService;
use App\Modules\Checkout\Rules\CheckoutPhoneRule;
use App\Modules\Checkout\Services\BlacklistService;
use App\Modules\Checkout\Services\CheckoutFields;
use App\Modules\Checkout\Services\FraudShieldService;
use App\Modules\Checkout\Support\CheckoutFieldDefinitions;
use App\Modules\Checkout\Support\CheckoutFormToken;
use App\Modules\Orders\Models\Order;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Services\LandingPageExperiment;
use App\Modules\Payments\Models\PaymentMethod;
use App\Modules\Shipping\Models\ShippingMethod;
use App\Modules\Tracking\Support\CampaignAttribution;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Validator;

class StoreCodOrderRequest extends FormRequest
{
    private array $checkoutFieldSnapshot = [];

    private ?int $checkoutLandingPageId = null;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Prepare inputs for validation: derive district from shipping_method_id if district is omitted,
     * and server-authoritatively populate items from the guest cart when checkout_source is 'cart'.
     */
    protected function prepareForValidation(): void
    {
        if ($this->input('checkout_source') === 'cart') {
            $idempotencyKey = (string) $this->input('idempotency_key');
            $existing = $idempotencyKey !== '' ? Order::with('items')->where('idempotency_key', $idempotencyKey)->first() : null;

            if ($existing) {
                // If replaying an already-placed cart order, populate items from existing order to allow replay through
                $replayedItems = $existing->items->map(fn ($item) => [
                    'variant_id' => $item->variant_id,
                    'quantity' => $item->quantity,
                ])->values()->all();

                $this->merge(['items' => $replayedItems]);
            } else {
                /** @var CartManagerService $cartManager */
                $cartManager = app(CartManagerService::class);
                $cart = $cartManager->getCart($this);

                if ($cart && $cart->items()->count() > 0) {
                    $cartItems = $cart->items()->get()->map(fn ($item) => [
                        'variant_id' => $item->variant_id,
                        'quantity' => $item->quantity,
                        'combo_summary' => $item->combo_summary,
                    ])->values()->all();

                    $this->merge(['items' => $cartItems]);
                }
            }
        }

        if (empty($this->input('district'))) {
            $shippingMethodId = $this->input('shipping_method_id');
            if ($shippingMethodId) {
                $method = ShippingMethod::with('zone')->find($shippingMethodId);
                $zoneName = $method?->zone?->name ?? $method?->name ?? '';
                $this->merge([
                    'district' => str_contains(strtolower($zoneName), 'inside') ? 'Dhaka' : ($zoneName ?: 'Dhaka'),
                ]);
            } else {
                $this->merge([
                    'district' => 'Dhaka',
                ]);
            }
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required_without:customer_name', 'nullable', 'string', 'max:255'],
            'customer_name' => ['required_without:name', 'nullable', 'string', 'max:255'],
            'phone' => ['required_without:customer_phone', 'nullable', new CheckoutPhoneRule],
            'customer_phone' => ['required_without:phone', 'nullable', new CheckoutPhoneRule],
            'email' => ['nullable', 'string', 'max:255'],
            'customer_email' => ['nullable', 'string', 'max:255'],
            'address' => ['required_without:delivery_address', 'nullable', 'string'],
            'delivery_address' => ['required_without:address', 'nullable', 'string'],
            'district' => ['required', 'string', 'max:100'],
            'upazila' => ['nullable', 'string', 'max:100'],
            'idempotency_key' => ['required', 'string', 'max:255'],
            'draft_token' => ['nullable', 'string', 'max:64'],
            'notes' => ['nullable', 'string'],
            'checkout_form' => ['nullable', 'string', 'max:65536'],
            'custom_fields' => ['nullable', 'array', 'max:20'],
            'accept_order_bump' => ['sometimes', 'boolean'],
            'coupon_code' => ['nullable', 'string', 'max:40'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.combo_summary' => ['nullable', 'string', 'max:500'],
            'checkout_source' => ['nullable', 'string', 'in:cart,direct'],
            'shipping_method_id' => ['nullable', 'integer', 'exists:shipping_methods,id'],
            'payment_method' => ['nullable', 'string', 'max:50'],
            'payment_transaction_id' => ['nullable', 'string', 'max:100'],
            '_hp_trap' => ['nullable', 'prohibited'],
            'fax_number' => ['nullable', 'prohibited'],
            'honeypot' => ['nullable', 'prohibited'],
        ];
    }

    /**
     * Get the error messages for the defined validation rules.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            '_hp_trap.prohibited' => 'Spam bot submission detected.',
            'fax_number.prohibited' => 'Spam bot submission detected.',
            'honeypot.prohibited' => 'Spam bot submission detected.',
            'shipping_method_id.exists' => 'The selected shipping method is invalid.',
            'items.required' => 'অর্ডারে অন্তত একটি পণ্য থাকা আবশ্যক।',
            'items.min' => 'অর্ডারে অন্তত একটি পণ্য থাকা আবশ্যক।',
        ];
    }

    /**
     * Configure the validator instance.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function ($validator) {
            if ($this->input('checkout_source') === 'cart') {
                $idempotencyKey = (string) $this->input('idempotency_key');
                $isExisting = $idempotencyKey !== '' && Order::where('idempotency_key', $idempotencyKey)->exists();

                if (! $isExisting) {
                    /** @var CartManagerService $cartManager */
                    $cartManager = app(CartManagerService::class);
                    $cart = $cartManager->getCart($this);
                    if (! $cart || $cart->items()->count() === 0) {
                        $validator->errors()->add('cart', 'আপনার কার্ট খালি। অর্ডার করার পূর্বে কার্টে পণ্য যোগ করুন।');
                    }
                }
            }

            /** @var FraudShieldService $fraudShield */
            $fraudShield = app(FraudShieldService::class);
            $phone = (string) ($this->input('customer_phone') ?? $this->input('phone') ?? '');
            if ($phone !== '' && app(BlacklistService::class)->isBlacklisted($phone)) {
                $validator->errors()->add('phone', $fraudShield->appendContactHelp('This phone number is blocked from placing orders.'));
            }

            // The controller returns an existing order without creating a second
            // order. An expired form must not prevent an idempotent retry.
            $key = (string) $this->input('idempotency_key');
            $isRetry = $key !== '' && Order::where('idempotency_key', $key)->exists();
            if (! $isRetry) {
                if ($fraudShield->isIpBlocked($this->ip())) {
                    $validator->errors()->add('ip_address', $fraudShield->appendContactHelp('Orders from this IP address are currently blocked.'));
                }

                $candidateEmail = $this->resolveCandidateEmail();
                if ($candidateEmail !== null && $fraudShield->isEmailBlocked($candidateEmail)) {
                    $validator->errors()->add('email', $fraudShield->appendContactHelp('This email address is blocked from placing orders.'));
                }

                try {
                    $token = $this->input('checkout_form');
                    if (is_string($token) && $token !== '') {
                        $form = CheckoutFormToken::verify($token);
                        $definitions = $form['fields'];
                        if ($form['landing_page_id'] !== null) {
                            if (! LandingPage::whereKey($form['landing_page_id'])->exists()) {
                                throw ValidationException::withMessages(['checkout_form' => 'This checkout page is no longer available. Please refresh the page.']);
                            }
                            $this->checkoutLandingPageId = $form['landing_page_id'];
                        }
                    } else {
                        $definitions = app(CheckoutFields::class)->global();
                        if (count(array_filter($definitions, fn (array $field): bool => $field['type'] !== 'builtin')) > 0) {
                            throw ValidationException::withMessages(['checkout_form' => 'Please refresh the checkout form before placing your order.']);
                        }
                    }
                    $this->checkoutFieldSnapshot = CheckoutFieldDefinitions::validateValues($definitions, $this->input('custom_fields') ?? []);
                } catch (ValidationException $exception) {
                    foreach ($exception->errors() as $fieldKey => $messages) {
                        foreach ($messages as $message) {
                            $validator->errors()->add($fieldKey, $message);
                        }
                    }
                }
            }

            if (! $isRetry) {
                // Shipping method validation
                $shippingMethodId = $this->input('shipping_method_id');
                if ($shippingMethodId) {
                    $method = ShippingMethod::active()->find($shippingMethodId);
                    if (! $method) {
                        $validator->errors()->add('shipping_method_id', 'The selected shipping method is inactive or unavailable.');
                    }
                }

                // Payment method validation
                $paymentCode = (string) ($this->input('payment_method') ?: 'cod');
                $paymentMethod = PaymentMethod::where('code', $paymentCode)->first();
                if ($paymentMethod && ! $paymentMethod->is_active) {
                    $validator->errors()->add('payment_method', 'The selected payment method is unavailable.');
                } elseif ($paymentMethod && $paymentMethod->requires_transaction_id) {
                    $trx = trim((string) $this->input('payment_transaction_id'));
                    if (empty($trx)) {
                        $validator->errors()->add('payment_transaction_id', 'Transaction ID (TrxID) is required for '.$paymentMethod->name.'.');
                    }
                }
            }
        });
    }

    /**
     * Normalize validated fields into consistent domain keys.
     *
     * @return array{
     *     customer_name: string,
     *     customer_phone: string,
     *     delivery_address: string,
     *     district: string,
     *     upazila: string|null,
     *     idempotency_key: string,
     *     notes: string|null,
     *     accept_order_bump: bool,
     *     shipping_method_id: int|null,
     *     payment_method: string,
     *     payment_transaction_id: string|null,
     *     items: array<int, array{variant_id: int, quantity: int}>
     * }
     */
    public function toOrderPayload(): array
    {
        $validated = $this->validated();

        return [
            'customer_id' => auth('customer')->id() ?? null,
            'landing_page_id' => $this->checkoutLandingPageId,
            'checkout_field_snapshot' => $this->checkoutFieldSnapshot,
            'attribution' => CampaignAttribution::current($this),
            'landing_variant' => app(LandingPageExperiment::class)->variantOf($this->checkoutLandingPageId, $this),
            'coupon_code' => isset($validated['coupon_code']) ? (string) $validated['coupon_code'] : null,
            'customer_name' => (string) ($validated['customer_name'] ?? $validated['name'] ?? ''),
            'customer_phone' => (string) ($validated['customer_phone'] ?? $validated['phone'] ?? ''),
            'customer_email' => $this->resolveCandidateEmail(),
            'delivery_address' => (string) ($validated['delivery_address'] ?? $validated['address'] ?? ''),
            'district' => (string) ($validated['district'] ?? ''),
            'upazila' => isset($validated['upazila']) ? (string) $validated['upazila'] : null,
            'idempotency_key' => (string) $validated['idempotency_key'],
            'notes' => isset($validated['notes']) ? (string) $validated['notes'] : null,
            'accept_order_bump' => $this->boolean('accept_order_bump'),
            'shipping_method_id' => isset($validated['shipping_method_id']) ? (int) $validated['shipping_method_id'] : null,
            'payment_method' => (string) ($validated['payment_method'] ?? 'cod'),
            'payment_transaction_id' => isset($validated['payment_transaction_id']) && trim((string) $validated['payment_transaction_id']) !== ''
                ? trim((string) $validated['payment_transaction_id'])
                : null,
            'items' => (array) $validated['items'],
        ];
    }

    protected function resolveCandidateEmail(): ?string
    {
        $direct = $this->input('customer_email') ?? $this->input('email');
        if (is_string($direct) && trim($direct) !== '') {
            return trim($direct);
        }

        $customFields = $this->input('custom_fields');
        if (is_array($customFields)) {
            foreach ($customFields as $key => $val) {
                if (is_string($val) && trim($val) !== '' && (str_contains(strtolower((string) $key), 'email') || filter_var(trim($val), FILTER_VALIDATE_EMAIL))) {
                    return trim($val);
                }
            }
        }

        $customerEmail = auth('customer')->user()?->email;

        return is_string($customerEmail) && trim($customerEmail) !== '' ? trim($customerEmail) : null;
    }
}
