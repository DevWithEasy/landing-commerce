<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Requests\StoreRevisionRequest;
use App\Modules\PageBuilder\Services\PageAstValidator;
use App\Modules\PageBuilder\Support\AdminAstValidation;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class LandingPageRevisionController extends Controller
{
    use AdminValidationLanguage;

    public function __construct(
        protected PageAstValidator $astValidator
    ) {}

    /**
     * Store a validated AST revision for a landing page.
     */
    public function store(LandingPage $landingPage, StoreRevisionRequest $request): JsonResponse
    {
        $payload = $request->has('ast') && is_array($request->input('ast'))
            ? $request->input('ast')
            : $request->all();

        // Perform validation and get sanitized AST
        $validatedAst = AdminAstValidation::validate($this->astValidator, $payload, $this->usesBengaliAdminLanguage($request));

        $revision = DB::transaction(function () use ($landingPage, $request, $validatedAst) {
            $page = LandingPage::query()->whereKey($landingPage->id)->lockForUpdate()->firstOrFail();
            $latest = $page->revisions()->first();
            if ($request->has('base_revision_id') && (int) $request->input('base_revision_id') !== (int) ($latest?->id ?? 0)) {
                abort(409, $this->usesBengaliAdminLanguage($request) ? 'আরও নতুন খসড়া আছে। সেটি প্রতিস্থাপন এড়াতে সংরক্ষণের আগে বিল্ডার আবার লোড করুন।' : 'A newer draft exists. Reload the builder before saving to avoid overwriting it.');
            }

            // An unpublished autosave is a rolling draft: the next save takes its place, under a
            // new id so another tab still holding the old one is stopped by the check above.
            $replaced = $latest?->is_autosave && $latest->id !== $page->published_revision_id ? $latest : null;
            $revision = LandingPageRevision::create([
                'landing_page_id' => $page->id,
                'revision_number' => $replaced ? $replaced->revision_number : ($latest?->revision_number ?? 0) + 1,
                'is_autosave' => $request->boolean('autosave'),
                'ast_content' => $validatedAst,
                'created_by' => $request->user()?->name ?? 'System',
            ]);
            $replaced?->delete();

            return $revision;
        });

        return response()->json([
            'success' => true,
            'message' => $this->usesBengaliAdminLanguage($request) ? "খসড়া সংস্করণ #{$revision->revision_number} সংরক্ষিত হয়েছে। প্রকাশ না করা পর্যন্ত লাইভ পেজ অপরিবর্তিত থাকবে।" : "Draft revision #{$revision->revision_number} saved. Live content is unchanged until published.",
            'revision' => $revision,
            'published_revision_id' => $landingPage->published_revision_id,
        ], 201);
    }

    /** Restore an old snapshot as a new draft; publishing is always a separate action. */
    public function restore(LandingPage $landingPage, LandingPageRevision $revision, Request $request): JsonResponse
    {
        Gate::authorize('manage-landing-pages');
        if ($revision->landing_page_id !== $landingPage->id) {
            abort(404, $this->usesBengaliAdminLanguage($request) ? 'সংস্করণটি এই ল্যান্ডিং পেজের নয়।' : 'Revision does not belong to this landing page.');
        }
        $validatedAst = AdminAstValidation::validate($this->astValidator, $revision->ast_content, $this->usesBengaliAdminLanguage($request));
        $newRevision = DB::transaction(function () use ($landingPage, $request, $validatedAst) {
            $page = LandingPage::query()->whereKey($landingPage->id)->lockForUpdate()->firstOrFail();
            $latest = $page->revisions()->first();
            if ($request->has('base_revision_id') && (int) $request->input('base_revision_id') !== (int) ($latest?->id ?? 0)) {
                abort(409, $this->usesBengaliAdminLanguage($request) ? 'আরও নতুন খসড়া আছে। পুনরুদ্ধারের আগে বিল্ডার আবার লোড করুন।' : 'A newer draft exists. Reload the builder before restoring.');
            }

            return LandingPageRevision::create([
                'landing_page_id' => $page->id,
                'revision_number' => ($latest?->revision_number ?? 0) + 1,
                'ast_content' => $validatedAst,
                'created_by' => $request->user()?->name ?? 'System',
            ]);
        });

        return response()->json([
            'success' => true,
            'message' => $this->usesBengaliAdminLanguage($request) ? "সংস্করণ #{$revision->revision_number} খসড়া #{$newRevision->revision_number} হিসেবে ফেরানো হয়েছে। লাইভ পেজ অপরিবর্তিত।" : "Revision #{$revision->revision_number} restored as draft #{$newRevision->revision_number}. Live content is unchanged.",
            'revision' => $newRevision,
            'published_revision_id' => $landingPage->published_revision_id,
        ]);
    }
}
