<?php

declare(strict_types=1);

namespace App\Modules\Promotions\Models;

use App\Modules\PageBuilder\Models\LandingPage;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Coupon extends Model
{
    public const TYPES = ['percent', 'fixed'];

    /** @var list<string> */
    protected $fillable = [
        'code', 'type', 'value', 'max_discount', 'min_subtotal', 'usage_limit', 'per_customer_limit',
        'landing_page_id', 'starts_at', 'ends_at', 'is_active',
    ];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'value' => 'decimal:2', 'max_discount' => 'decimal:2', 'min_subtotal' => 'decimal:2',
            'usage_limit' => 'integer', 'per_customer_limit' => 'integer', 'used_count' => 'integer',
            'starts_at' => 'datetime', 'ends_at' => 'datetime', 'is_active' => 'boolean',
        ];
    }

    public static function normalizeCode(string $code): string
    {
        return mb_strtoupper(trim($code));
    }

    /** @return BelongsTo<LandingPage, $this> */
    public function landingPage(): BelongsTo
    {
        return $this->belongsTo(LandingPage::class);
    }

    /**
     * Coupons that can be used now at the given checkout (null is the store checkout).
     *
     * @param  Builder<Coupon>  $query
     */
    public function scopeUsable(Builder $query, ?int $landingPageId): void
    {
        $query->where('is_active', true)
            ->where(fn (Builder $q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', now()))
            ->where(fn (Builder $q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', now()))
            ->where(fn (Builder $q) => $q->whereNull('usage_limit')->orWhereColumn('used_count', '<', 'usage_limit'))
            ->where(fn (Builder $q) => $landingPageId === null
                ? $q->whereNull('landing_page_id')
                : $q->whereNull('landing_page_id')->orWhere('landing_page_id', $landingPageId));
    }
}
