<?php

declare(strict_types=1);

namespace App\Modules\Orders\Models;

use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\Payments\Models\PaymentMethod;
use App\Modules\Shipping\Models\ShippingMethod;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IncompleteOrder extends Model
{
    public const SOURCE_LANDING_PAGE = 'landing_page';

    public const SOURCE_STOREFRONT_CHECKOUT = 'storefront_checkout';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'draft_token',
        'status',
        'source',
        'landing_page_id',
        'customer_name',
        'customer_phone',
        'delivery_address',
        'district',
        'upazila',
        'shipping_method_id',
        'payment_method_id',
        'items_snapshot',
        'custom_fields',
        'estimated_subtotal',
        'estimated_shipping_fee',
        'estimated_total',
        'admin_notes',
        'converted_order_id',
        'ip_address',
        'user_agent',
        'last_activity_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'items_snapshot' => 'array',
            'custom_fields' => 'array',
            'estimated_subtotal' => 'decimal:2',
            'estimated_shipping_fee' => 'decimal:2',
            'estimated_total' => 'decimal:2',
            'last_activity_at' => 'datetime',
        ];
    }

    public function landingPage(): BelongsTo
    {
        return $this->belongsTo(LandingPage::class);
    }

    public function shippingMethod(): BelongsTo
    {
        return $this->belongsTo(ShippingMethod::class);
    }

    public function paymentMethod(): BelongsTo
    {
        return $this->belongsTo(PaymentMethod::class);
    }

    public function convertedOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'converted_order_id');
    }

    public function scopeOpen(Builder $query): Builder
    {
        return $query->whereIn('status', IncompleteOrderStatus::openStatuses());
    }

    public function isConverted(): bool
    {
        return $this->status === IncompleteOrderStatus::CONVERTED;
    }
}
