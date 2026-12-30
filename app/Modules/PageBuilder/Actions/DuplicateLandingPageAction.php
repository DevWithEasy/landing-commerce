<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Actions;

use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Services\BlockRegistry;
use Illuminate\Support\Facades\DB;

/** Copies a page's settings and latest draft into a new, unpublished page. */
final class DuplicateLandingPageAction
{
    public function execute(LandingPage $source, string $titleSuffix, ?string $createdBy): LandingPage
    {
        return DB::transaction(function () use ($source, $titleSuffix, $createdBy): LandingPage {
            $copy = LandingPage::create([
                'product_id' => $source->product_id,
                'product_ids' => $source->product_ids,
                'title' => mb_substr($source->title, 0, 255 - mb_strlen($titleSuffix)).$titleSuffix,
                'slug' => $this->freeSlug($source->slug),
                'is_default' => false,
                'status' => 'draft',
                'meta_seo' => $source->meta_seo,
                'tracking_settings' => $source->tracking_settings,
                'checkout_fields_mode' => $source->checkout_fields_mode,
                'checkout_fields' => $source->checkout_fields,
                'funnel_settings' => $source->funnel_settings,
            ]);

            LandingPageRevision::create([
                'landing_page_id' => $copy->id,
                'revision_number' => 1,
                'ast_content' => $source->revisions()->first()?->ast_content
                    ?? BlockRegistry::generateDefaultAst($source->product_id, [], null, $source->resolvedProductIds()),
                'created_by' => $createdBy ?? 'Admin',
            ]);

            return $copy;
        });
    }

    private function freeSlug(string $slug): string
    {
        $base = rtrim(substr(preg_replace('/-copy(?:-\d+)?\z/', '', $slug) ?? $slug, 0, 88), '-');
        for ($number = 1; ; $number++) {
            $candidate = $base.'-copy'.($number > 1 ? "-{$number}" : '');
            if (! LandingPage::query()->where('slug', $candidate)->exists()) {
                return $candidate;
            }
        }
    }
}
