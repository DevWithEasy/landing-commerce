<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Catalog\Models\Product;
use App\Modules\Orders\Models\Order;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Requests\StoreLandingPageRequest;
use App\Modules\PageBuilder\Requests\UpdateLandingPageRequest;
use App\Modules\PageBuilder\Services\BlockRegistry;
use App\Modules\PageBuilder\Services\PageAstValidator;
use App\Modules\PageBuilder\Support\AdminAstValidation;
use App\Modules\PageBuilder\Services\PrimaryProductFromAst;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class LandingPageController extends Controller
{
    use AdminValidationLanguage;

    /**
     * Display a listing of all landing pages.
     */
    public function index(Request $request): Response
    {
        Gate::authorize('manage-landing-pages');

        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));

        $query = LandingPage::query()
            ->with(['product:id,title,slug,regular_price,sale_price'])
            ->withCount('revisions')
            ->orderByDesc('updated_at');

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if (in_array($status, ['published', 'draft', 'archived'], true)) {
            $query->where('status', $status);
        }

        $landingPages = $query->paginate(15)->withQueryString();

        $products = Product::where('status', 'active')
            ->select(['id', 'title', 'slug', 'regular_price', 'sale_price'])
            ->orderBy('title')
            ->get();

        return Inertia::render('Admin/LandingPages/Index', [
            'landingPages' => $landingPages,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
            'products' => $products,
        ]);
    }

    /**
     * Store a newly created landing page with initial compatible AST revision.
     */
    public function store(StoreLandingPageRequest $request): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');

        $validated = $request->validated();

        $landingPage = DB::transaction(function () use ($validated, $request): LandingPage {
            $isDefault = (bool) ($validated['is_default'] ?? false);

            if ($isDefault) {
                LandingPage::where('is_default', true)->update(['is_default' => false]);
            }

            $landingPage = LandingPage::create([
                'product_id' => $validated['product_id'] ?? null,
                'title' => $validated['title'],
                'slug' => strtolower(trim($validated['slug'])),
                'is_default' => $isDefault,
                'status' => $validated['status'] ?? 'draft',
                'meta_seo' => $validated['meta_seo'] ?? null,
            ]);

            // Generate initial default AST document
            $settings = $validated['settings'] ?? [];
            $initialAst = BlockRegistry::generateDefaultAst(
                $landingPage->product_id ? (int) $landingPage->product_id : null,
                $settings
            );

            // Drafts start empty so the builder can offer an explicit choice of
            // template, AI design, or blank canvas. Published-on-create pages
            // retain the existing starter design instead of becoming blank live pages.
            if ($landingPage->status !== 'published') {
                $initialAst['blocks'] = [];
            }

            $revision = LandingPageRevision::create([
                'landing_page_id' => $landingPage->id,
                'revision_number' => 1,
                'ast_content' => $initialAst,
                'created_by' => $request->user()?->name ?? 'Admin',
            ]);

            if ($landingPage->status === 'published') {
                $landingPage->update(['published_revision_id' => $revision->id]);
            }

            return $landingPage;
        });

        if ($request->boolean('open_builder', false)) {
            return redirect()->route('admin.landing-pages.builder', $landingPage)
                ->with('success', $this->usesBengaliAdminLanguage($request) ? 'ল্যান্ডিং পেজ তৈরি হয়েছে! এবার ব্লক ডিজাইন শুরু করুন।' : 'Landing page created! Start designing your blocks.');
        }

        return redirect()->route('admin.landing-pages.index')
            ->with('success', $this->usesBengaliAdminLanguage($request) ? "ল্যান্ডিং পেজ '{$landingPage->title}' সফলভাবে তৈরি হয়েছে।" : "Landing page '{$landingPage->title}' created successfully.");
    }

    /**
     * Update the specified landing page details.
     */
    public function update(LandingPage $landingPage, UpdateLandingPageRequest $request): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');

        $validated = $request->validated();
        $isDefault = (bool) ($validated['is_default'] ?? false);

        DB::transaction(function () use ($landingPage, $validated, $isDefault): void {
            if ($isDefault && ! $landingPage->is_default) {
                LandingPage::where('is_default', true)->update(['is_default' => false]);
            }

            $landingPage->update([
                'product_id' => $validated['product_id'] ?? null,
                'title' => $validated['title'],
                'slug' => strtolower(trim($validated['slug'])),
                'is_default' => $isDefault,
                'status' => $validated['status'] ?? $landingPage->status,
                'meta_seo' => $validated['meta_seo'] ?? $landingPage->meta_seo,
            ]);

            // If updated to published and published_revision_id is missing, link latest revision
            if ($landingPage->status === 'published' && ! $landingPage->published_revision_id) {
                $latestRevision = $landingPage->revisions()->first();
                if ($latestRevision) {
                    $landingPage->update(['published_revision_id' => $latestRevision->id]);
                }
            }
        });

        return redirect()->route('admin.landing-pages.index')
            ->with('success', $this->usesBengaliAdminLanguage($request) ? "ল্যান্ডিং পেজ '{$landingPage->title}' সফলভাবে আপডেট হয়েছে।" : "Landing page '{$landingPage->title}' updated successfully.");
    }

    /**
     * Publish the landing page after verifying valid AST revision content.
     */
    public function publish(LandingPage $landingPage, Request $request): RedirectResponse|JsonResponse
    {
        Gate::authorize('manage-landing-pages');
        $request->validate(['revision_id' => ['sometimes', 'required', 'integer', 'min:1']], $this->adminValidationMessages($request), $this->usesBengaliAdminLanguage($request) ? ['revision_id' => 'সংরক্ষিত সংস্করণ'] : []);
        $revision = DB::transaction(function () use ($landingPage, $request) {
            $page = LandingPage::query()->whereKey($landingPage->id)->lockForUpdate()->firstOrFail();
            $latest = $page->revisions()->first();
            if ($request->expectsJson() && ! $request->has('revision_id')) {
                abort(422, $this->usesBengaliAdminLanguage($request) ? 'প্রকাশের জন্য সংরক্ষিত সংস্করণ নির্বাচন করুন।' : 'Choose the saved revision to publish.');
            }
            if ($request->has('revision_id') && (int) $request->input('revision_id') !== (int) ($latest?->id ?? 0)) {
                abort(409, $this->usesBengaliAdminLanguage($request) ? 'আরও নতুন খসড়া আছে। প্রকাশের আগে আবার লোড করে যাচাই করুন।' : 'A newer draft exists. Reload and review it before publishing.');
            }
            if (! $latest || ! is_array($latest->ast_content)) {
                abort(422, $this->usesBengaliAdminLanguage($request) ? 'প্রকাশের আগে বৈধ সংস্করণ সংরক্ষণ করুন।' : 'Save a valid revision before publishing.');
            }
            $ast = AdminAstValidation::validate(app(PageAstValidator::class), $latest->ast_content, $this->usesBengaliAdminLanguage($request));
            $updates = ['status' => 'published', 'published_revision_id' => $latest->id];
            $productId = PrimaryProductFromAst::extract($ast['blocks'] ?? []);
            if ($productId !== null) {
                $updates['product_id'] = $productId;
            }
            $page->update($updates);
            return $latest;
        });

        if ($request->expectsJson()) {
            return response()->json(['success' => true, 'message' => $this->usesBengaliAdminLanguage($request) ? "সংস্করণ #{$revision->revision_number} প্রকাশিত হয়েছে।" : "Revision #{$revision->revision_number} published.", 'published_revision_id' => $revision->id, 'status' => 'published']);
        }
        return redirect()->route('admin.landing-pages.index')
            ->with('success', $this->usesBengaliAdminLanguage($request) ? "ল্যান্ডিং পেজ '{$landingPage->title}' প্রকাশিত হয়েছে: /p/{$landingPage->slug}।" : "Landing page '{$landingPage->title}' is now published and live at /p/{$landingPage->slug}.");
    }

    /**
     * Unpublish the landing page (revert to draft).
     */
    public function unpublish(LandingPage $landingPage, Request $request): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');

        $landingPage->update([
            'status' => 'draft',
        ]);

        return redirect()->route('admin.landing-pages.index')
            ->with('success', $this->usesBengaliAdminLanguage($request) ? "ল্যান্ডিং পেজ '{$landingPage->title}'-এর প্রকাশনা বন্ধ করে খসড়া করা হয়েছে।" : "Landing page '{$landingPage->title}' unpublished and set to draft.");
    }

    /**
     * Remove the specified landing page and cascade its revisions safely.
     */
    public function destroy(LandingPage $landingPage, Request $request): RedirectResponse
    {
        Gate::authorize('manage-landing-pages');

        $title = $landingPage->title;

        DB::transaction(function () use ($landingPage): void {
            // Nullify any orders associated with this specific landing page
            Order::where('landing_page_id', $landingPage->id)
                ->update(['landing_page_id' => null]);

            // Database cascade deletes landing_page_revisions for this page only
            $landingPage->delete();
        });

        return redirect()->route('admin.landing-pages.index')
            ->with('success', $this->usesBengaliAdminLanguage($request) ? "ল্যান্ডিং পেজ '{$title}' ও এর সংস্করণের ইতিহাস মুছে ফেলা হয়েছে।" : "Landing page '{$title}' and its revision history were deleted.");
    }
}
