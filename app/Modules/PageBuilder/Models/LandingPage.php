<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Models;

use App\Modules\Catalog\Models\Product;
use App\Modules\Orders\Models\IncompleteOrder;
use App\Modules\Orders\Models\Order;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class LandingPage extends Model
{
    use HasFactory;

    protected static function booted(): void
    {
        static::saved(function () {
            Cache::forget('storefront_sitemap_xml');
        });

        static::deleted(function () {
            Cache::forget('storefront_sitemap_xml');
        });
    }

    /**
     * @var list<string>
     */
    protected $fillable = [
        'product_id',
        'product_ids',
        'title',
        'slug',
        'is_default',
        'status',
        'meta_seo',
        'tracking_settings',
        'published_revision_id',
        'checkout_fields_mode',
        'checkout_fields',
        'funnel_settings',
        'publish_at',
        'unpublish_at',
        'ab_page_id',
        'ab_split',
        'ab_started_at',
        'ab_ended_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'product_ids' => 'array',
            'is_default' => 'boolean',
            'meta_seo' => 'array',
            'tracking_settings' => 'array',
            'checkout_fields' => 'array',
            'funnel_settings' => 'array',
            'publish_at' => 'datetime',
            'unpublish_at' => 'datetime',
            'ab_page_id' => 'integer',
            'ab_split' => 'integer',
            'ab_started_at' => 'datetime',
            'ab_ended_at' => 'datetime',
        ];
    }

    /**
     * Published pages inside their schedule: the only ones a customer can open.
     *
     * @param  Builder<LandingPage>  $query
     */
    public function scopeLive(Builder $query): void
    {
        $query->where('status', 'published')
            ->where(fn (Builder $q) => $q->whereNull('publish_at')->orWhere('publish_at', '<=', now()))
            ->where(fn (Builder $q) => $q->whereNull('unpublish_at')->orWhere('unpublish_at', '>', now()));
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * Ordered unique linked product IDs (falling back to legacy product_id when product_ids is null).
     *
     * @return list<int>
     */
    public function resolvedProductIds(): array
    {
        if (is_array($this->product_ids)) {
            $ids = array_values(array_unique(array_filter(array_map('intval', $this->product_ids), static fn (int $id): bool => $id > 0)));
            if ($ids !== []) {
                return $ids;
            }
        }

        return $this->product_id ? [(int) $this->product_id] : [];
    }

    /**
     * Resolve all linked products in their configured order.
     *
     * @return Collection<int, Product>
     */
    public function resolvedProducts(): Collection
    {
        $ids = $this->resolvedProductIds();
        if ($ids === []) {
            return collect();
        }

        if ($ids === [(int) $this->product_id] && $this->relationLoaded('product') && $this->product instanceof Product) {
            return collect([$this->product->loadMissing(['variants.images', 'images', 'primaryImage'])]);
        }

        return Product::with(['variants.images', 'images', 'primaryImage'])
            ->whereIn('id', $ids)
            ->get()
            ->sortBy(static fn (Product $p): int => (int) array_search((int) $p->id, $ids, true))
            ->values();
    }

    /**
     * @return HasMany<LandingPageRevision, $this>
     */
    public function revisions(): HasMany
    {
        return $this->hasMany(LandingPageRevision::class)->orderByDesc('revision_number');
    }

    /** @return HasMany<Order, $this> */
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class, 'landing_page_id');
    }

    /** @return HasMany<LandingPageVisit, $this> */
    public function visits(): HasMany
    {
        return $this->hasMany(LandingPageVisit::class);
    }

    /** @return HasMany<IncompleteOrder, $this> */
    public function incompleteOrders(): HasMany
    {
        return $this->hasMany(IncompleteOrder::class, 'landing_page_id');
    }

    /**
     * @return BelongsTo<LandingPageRevision, $this>
     */
    public function publishedRevision(): BelongsTo
    {
        return $this->belongsTo(LandingPageRevision::class, 'published_revision_id');
    }
}
