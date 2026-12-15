<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Requests\StoreRevisionRequest;
use App\Modules\PageBuilder\Services\PageAstValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class LandingPageRevisionController extends Controller
{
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
        $validatedAst = $this->astValidator->validate($payload);

        $revision = DB::transaction(function () use ($landingPage, $request, $validatedAst) {
            $page = LandingPage::query()->whereKey($landingPage->id)->lockForUpdate()->firstOrFail();
            $latest = $page->revisions()->first();
            if ($request->has('base_revision_id') && (int) $request->input('base_revision_id') !== (int) ($latest?->id ?? 0)) {
                abort(409, 'A newer draft exists. Reload the builder before saving to avoid overwriting it.');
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
            'message' => "Draft revision #{$revision->revision_number} saved. Live content is unchanged until published.",
            'revision' => $revision,
            'published_revision_id' => $landingPage->published_revision_id,
        ], 201);
    }

    /** Restore an old snapshot as a new draft; publishing is always a separate action. */
    public function restore(LandingPage $landingPage, LandingPageRevision $revision, Request $request): JsonResponse
    {
        Gate::authorize('manage-landing-pages');
        if ($revision->landing_page_id !== $landingPage->id) {
            abort(404, 'Revision does not belong to this landing page.');
        }
        $validatedAst = $this->astValidator->validate($revision->ast_content);
        $newRevision = DB::transaction(function () use ($landingPage, $request, $validatedAst) {
            $page = LandingPage::query()->whereKey($landingPage->id)->lockForUpdate()->firstOrFail();
            $latest = $page->revisions()->first();
            if ($request->has('base_revision_id') && (int) $request->input('base_revision_id') !== (int) ($latest?->id ?? 0)) {
                abort(409, 'A newer draft exists. Reload the builder before restoring.');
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
            'message' => "Revision #{$revision->revision_number} restored as draft #{$newRevision->revision_number}. Live content is unchanged.",
            'revision' => $newRevision,
            'published_revision_id' => $landingPage->published_revision_id,
        ]);
    }

}
