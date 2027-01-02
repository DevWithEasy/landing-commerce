<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Actions;

use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Orders\Models\OrderItem;
use App\Support\AdminValidationLanguage;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

class UpdateProductAction
{
    use AdminValidationLanguage;

    /**
     * @param array{
     *     title?: string,
     *     slug?: string|null,
     *     description?: string|null,
     *     regular_price?: float|string|int,
     *     sale_price?: float|string|int|null,
     *     has_variants?: bool,
     *     status?: string,
     *     stock_quantity?: int,
     *     original_stock_quantity?: int|null,
     *     removed_variant_ids?: list<int>,
     *     variants?: array<int, array{
     *         id?: int,
     *         original_stock_quantity?: int|null,
     *         sku?: string|null,
     *         name?: string|null,
     *         attributes?: array<string, string>|null,
     *         regular_price?: float|string|int|null,
     *         sale_price?: float|string|int|null,
     *         stock_quantity?: int,
     *         manage_stock?: bool
     *     }>
     * } $data
     */
    public function execute(Product|int $product, array $data): Product
    {
        $model = is_int($product) ? Product::findOrFail($product) : $product;

        if (isset($data['title']) && empty(trim($data['title']))) {
            throw new InvalidArgumentException('Product title cannot be empty.');
        }

        if (isset($data['regular_price'])) {
            $regPrice = (float) $data['regular_price'];
            if ($regPrice < 0) {
                throw new InvalidArgumentException('Regular price cannot be negative.');
            }
        }

        if (isset($data['sale_price']) && $data['sale_price'] !== null && $data['sale_price'] !== '') {
            $salePrice = (float) $data['sale_price'];
            if ($salePrice < 0) {
                throw new InvalidArgumentException('Sale price cannot be negative.');
            }
        }

        return DB::transaction(function () use ($model, $data): Product {
            $updatePayload = [];

            if (isset($data['title'])) {
                $updatePayload['title'] = trim($data['title']);
            }

            if (isset($data['slug'])) {
                $baseSlug = Str::slug($data['slug']);
                if ($baseSlug !== $model->slug) {
                    $updatePayload['slug'] = $this->generateUniqueSlug($baseSlug, $model->id);
                }
            }

            if (array_key_exists('description', $data)) {
                $updatePayload['description'] = $data['description'];
            }

            if (isset($data['regular_price'])) {
                $updatePayload['regular_price'] = (float) $data['regular_price'];
            }

            if (array_key_exists('sale_price', $data)) {
                $updatePayload['sale_price'] = $data['sale_price'] !== null && $data['sale_price'] !== ''
                    ? (float) $data['sale_price']
                    : null;
            }

            if (array_key_exists('is_free_shipping', $data)) {
                $updatePayload['is_free_shipping'] = (bool) $data['is_free_shipping'];
            }

            if (isset($data['combo_pack_size'])) {
                $updatePayload['combo_pack_size'] = max(1, min(12, (int) $data['combo_pack_size']));
            }

            $effectiveComboPackSize = $updatePayload['combo_pack_size'] ?? (int) ($model->combo_pack_size ?: 1);

            if ($effectiveComboPackSize > 1) {
                $updatePayload['has_variants'] = false;
            } elseif (isset($data['has_variants'])) {
                $updatePayload['has_variants'] = (bool) $data['has_variants'];
            }

            if (array_key_exists('combo_colors', $data)) {
                if ($effectiveComboPackSize > 1 && is_array($data['combo_colors'])) {
                    $normalizedColors = [];
                    foreach (array_values($data['combo_colors']) as $idx => $item) {
                        if (! is_array($item)) {
                            continue;
                        }

                        $name = trim((string) ($item['name'] ?? ''));
                        $imageUrl = trim((string) ($item['image_url'] ?? ''));

                        if ($name === '' && $imageUrl === '') {
                            continue;
                        }

                        $normalizedColors[] = [
                            'name' => $name !== '' ? $name : 'Color '.($idx + 1),
                            'image_url' => $imageUrl !== '' ? $imageUrl : null,
                        ];
                    }
                    $updatePayload['combo_colors'] = $normalizedColors;
                } else {
                    $updatePayload['combo_colors'] = null;
                }
            }

            if (array_key_exists('combo_sizes', $data)) {
                if ($effectiveComboPackSize > 1 && is_array($data['combo_sizes'])) {
                    $updatePayload['combo_sizes'] = array_values(array_filter(array_map(
                        fn ($s) => trim((string) $s),
                        $data['combo_sizes']
                    )));
                } else {
                    $updatePayload['combo_sizes'] = null;
                }
            }

            if (isset($data['status'])) {
                $updatePayload['status'] = $data['status'];
            }

            if (! empty($updatePayload)) {
                $model->update($updatePayload);
            }

            // Lock in ID order, as checkout does, so an order placed meanwhile cannot be overwritten.
            $lockedVariants = $model->variants()->orderBy('id')->lockForUpdate()->get()->keyBy('id');

            if (! empty($data['removed_variant_ids'])) {
                $this->removeVariants($lockedVariants, $data['removed_variant_ids']);
            }

            if ($effectiveComboPackSize > 1 || ! ($model->has_variants)) {
                $defaultVariant = $lockedVariants->first();
                if ($defaultVariant) {
                    $defaultVariantUpdate = [
                        'regular_price' => (float) $model->regular_price,
                        'sale_price' => $model->sale_price !== null ? (float) $model->sale_price : null,
                    ];
                    if (isset($data['stock_quantity'])) {
                        $defaultVariantUpdate['stock_quantity'] = $this->resolveStock($defaultVariant, $data);
                    }
                    if (isset($data['manage_stock'])) {
                        $defaultVariantUpdate['manage_stock'] = (bool) $data['manage_stock'];
                    }
                    $defaultVariant->update($defaultVariantUpdate);
                }
            }

            if (! empty($data['variants'])) {
                foreach ($data['variants'] as $vData) {
                    if (! empty($vData['id'])) {
                        $variant = $lockedVariants->get((int) $vData['id']);

                        if ($variant) {
                            $vPayload = [];
                            if (isset($vData['name'])) {
                                $vPayload['name'] = $vData['name'];
                            }
                            if (isset($vData['sku'])) {
                                $vPayload['sku'] = strtoupper(trim($vData['sku']));
                            }
                            if (array_key_exists('attributes', $vData)) {
                                $vPayload['attributes'] = $vData['attributes'];
                            }
                            if ($effectiveComboPackSize <= 1 && (bool) $model->has_variants) {
                                if (isset($vData['regular_price'])) {
                                    $vPayload['regular_price'] = (float) $vData['regular_price'];
                                }
                                if (array_key_exists('sale_price', $vData)) {
                                    $vPayload['sale_price'] = $vData['sale_price'] !== null && $vData['sale_price'] !== ''
                                        ? (float) $vData['sale_price']
                                        : null;
                                }
                            }
                            if (isset($vData['stock_quantity'])) {
                                $vPayload['stock_quantity'] = $this->resolveStock($variant, $vData);
                            }
                            if (isset($vData['manage_stock'])) {
                                $vPayload['manage_stock'] = (bool) $vData['manage_stock'];
                            }

                            $variant->update($vPayload);
                        }
                    } else {
                        $vSku = ! empty($vData['sku'])
                            ? strtoupper(trim($vData['sku']))
                            : strtoupper($model->slug.'-VAR-'.uniqid());

                        ProductVariant::create([
                            'product_id' => $model->id,
                            'sku' => $vSku,
                            'name' => $vData['name'] ?? 'Variant',
                            'attributes' => $vData['attributes'] ?? null,
                            'regular_price' => isset($vData['regular_price']) ? (float) $vData['regular_price'] : (float) $model->regular_price,
                            'sale_price' => isset($vData['sale_price']) && $vData['sale_price'] !== null ? (float) $vData['sale_price'] : $model->sale_price,
                            'stock_quantity' => $vData['stock_quantity'] ?? 0,
                            'manage_stock' => $vData['manage_stock'] ?? true,
                        ]);
                    }
                }
            }

            if (! empty($data['removed_variant_ids']) && ! $model->variants()->exists()) {
                throw ValidationException::withMessages([
                    'removed_variant_ids' => $this->message('A product must keep at least one variant.', 'পণ্যে অন্তত একটি ভ্যারিয়েন্ট রাখতে হবে।'),
                ]);
            }

            if (array_key_exists('category_ids', $data)) {
                $model->categories()->sync((array) $data['category_ids']);
            }

            return $model->fresh(['variants', 'images', 'categories']);
        });
    }

    /**
     * Apply the admin's stock edit to the locked row. When the form sends the stock it was loaded with,
     * only the difference is applied, so sales made while the form was open are kept.
     *
     * @param  array<string, mixed>  $data
     */
    private function resolveStock(ProductVariant $variant, array $data): int
    {
        $submitted = (int) $data['stock_quantity'];
        if (! isset($data['original_stock_quantity'])) {
            return $submitted;
        }

        return max(0, (int) $variant->stock_quantity + $submitted - (int) $data['original_stock_quantity']);
    }

    /**
     * @param  Collection<int, ProductVariant>  $lockedVariants
     * @param  array<int, int|string>  $removedIds
     */
    private function removeVariants(Collection $lockedVariants, array $removedIds): void
    {
        $removable = $lockedVariants->only(array_map('intval', $removedIds));
        $orderedIds = OrderItem::whereIn('variant_id', $removable->modelKeys())->sharedLock()->pluck('variant_id')->unique();

        if ($orderedIds->isNotEmpty()) {
            $names = $removable->only($orderedIds->all())->pluck('name')->implode(', ');
            throw ValidationException::withMessages([
                'removed_variant_ids' => $this->message(
                    "These variants already have orders and cannot be removed: {$names}. Set their stock to 0 to stop selling them.",
                    "এই ভ্যারিয়েন্টে আগে অর্ডার হয়েছে, তাই মুছা যাবে না: {$names}। বিক্রি বন্ধ করতে স্টক ০ করুন।"
                ),
            ]);
        }

        foreach ($removable as $variant) {
            $variant->delete();
            $lockedVariants->forget($variant->id);
        }
    }

    private function message(string $english, string $bengali): string
    {
        return $this->usesBengaliAdminLanguage(request()) ? $bengali : $english;
    }

    protected function generateUniqueSlug(string $baseSlug, int $currentId): string
    {
        $slug = $baseSlug;
        $counter = 1;

        while (Product::where('slug', $slug)->where('id', '!=', $currentId)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
