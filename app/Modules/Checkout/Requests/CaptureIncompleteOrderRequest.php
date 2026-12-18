<?php

declare(strict_types=1);

namespace App\Modules\Checkout\Requests;

use App\Modules\Cart\Services\CartManagerService;
use App\Modules\Checkout\Support\CheckoutFormToken;
use App\Modules\Orders\Models\IncompleteOrder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\ValidationException;

class CaptureIncompleteOrderRequest extends FormRequest
{
    private ?int $resolvedLandingPageId = null;

    private bool $hasCheckoutToken = false;

    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->input('checkout_source') === 'cart' && empty($this->input('items'))) {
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

        $formToken = $this->input('checkout_form');
        if (is_string($formToken) && $formToken !== '') {
            $this->hasCheckoutToken = true;
            try {
                $parsed = CheckoutFormToken::verify($formToken);
                $this->resolvedLandingPageId = $parsed['landing_page_id'];
            } catch (ValidationException) {
                // An invalid token must never promote an unsigned page ID into trusted context.
            }
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'draft_token' => ['required', 'string', 'min:8', 'max:64', 'regex:/^[A-Za-z0-9_-]+$/'],
            'source' => ['nullable', 'string', 'in:landing_page,storefront_checkout'],
            'landing_page_id' => ['nullable', 'integer', 'exists:landing_pages,id'],
            'customer_name' => ['nullable', 'string', 'max:255'],
            'customer_phone' => ['nullable', 'string', 'max:32'],
            'delivery_address' => ['nullable', 'string', 'max:2000'],
            'district' => ['nullable', 'string', 'max:100'],
            'upazila' => ['nullable', 'string', 'max:100'],
            'shipping_method_id' => ['nullable', 'integer'],
            'payment_method_id' => ['nullable', 'integer'],
            'payment_method' => ['nullable', 'string', 'max:50'],
            'accept_order_bump' => ['sometimes', 'boolean'],
            'checkout_source' => ['nullable', 'string', 'in:cart,direct'],
            'checkout_form' => ['nullable', 'string', 'max:65536'],
            'items' => ['nullable', 'array', 'max:30'],
            'items.*.variant_id' => ['nullable', 'integer'],
            'items.*.product_id' => ['nullable', 'integer'],
            'items.*.quantity' => ['nullable', 'integer', 'min:1', 'max:100'],
            'items.*.combo_summary' => ['nullable', 'string', 'max:500'],
            'custom_fields' => ['nullable', 'array', 'max:20'],
            '_hp_trap' => ['nullable', 'string', 'max:255'],
            'fax_number' => ['nullable', 'string', 'max:255'],
            'website_url' => ['nullable', 'string', 'max:255'],
            'honeypot' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function hasHoneypotTriggered(): bool
    {
        foreach (['_hp_trap', 'fax_number', 'website_url', 'honeypot'] as $field) {
            $value = $this->input($field);
            if (is_string($value) && trim($value) !== '') {
                return true;
            }
        }

        return false;
    }

    public function resolvedLandingPageId(): ?int
    {
        if ($this->hasCheckoutToken) {
            return $this->resolvedLandingPageId;
        }

        $inputId = $this->input('landing_page_id');

        return is_numeric($inputId) && (int) $inputId > 0 ? (int) $inputId : null;
    }

    public function resolvedSource(): string
    {
        $source = $this->input('source');
        if ($source === IncompleteOrder::SOURCE_STOREFRONT_CHECKOUT || $source === IncompleteOrder::SOURCE_LANDING_PAGE) {
            return $source;
        }

        return $this->resolvedLandingPageId() !== null
            ? IncompleteOrder::SOURCE_LANDING_PAGE
            : IncompleteOrder::SOURCE_STOREFRONT_CHECKOUT;
    }
}
