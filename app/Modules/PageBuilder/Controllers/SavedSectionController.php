<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\PageBuilder\Models\SavedSection;
use App\Modules\PageBuilder\Requests\StoreSavedSectionRequest;
use App\Modules\PageBuilder\Services\PageAstValidator;
use App\Modules\PageBuilder\Support\AdminAstValidation;
use App\Support\AdminValidationLanguage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class SavedSectionController extends Controller
{
    use AdminValidationLanguage;

    private const MAX_SECTIONS = 100;

    public function index(): JsonResponse
    {
        Gate::authorize('manage-landing-pages');

        return response()->json([
            'sections' => SavedSection::query()->orderByDesc('id')->get(['id', 'name', 'block', 'created_at']),
        ]);
    }

    public function store(StoreSavedSectionRequest $request, PageAstValidator $validator): JsonResponse
    {
        Gate::authorize('manage-landing-pages');
        $bn = $this->usesBengaliAdminLanguage($request);

        if (SavedSection::query()->count() >= self::MAX_SECTIONS) {
            throw ValidationException::withMessages(['name' => $bn
                ? 'সর্বোচ্চ '.self::MAX_SECTIONS.'টি সেকশন রাখা যায়। পুরোনো একটি মুছে আবার চেষ্টা করুন।'
                : 'You can keep up to '.self::MAX_SECTIONS.' sections. Delete an old one and try again.']);
        }

        $ast = AdminAstValidation::validate($validator, ['version' => 1, 'blocks' => [$request->validated('block')]], $bn);
        $section = SavedSection::create([
            'name' => trim(strip_tags((string) $request->validated('name'))),
            'block' => $ast['blocks'][0],
            'created_by' => $request->user()?->name,
        ]);

        return response()->json(['section' => $section->only(['id', 'name', 'block', 'created_at'])], 201);
    }

    public function destroy(SavedSection $savedSection, Request $request): JsonResponse
    {
        Gate::authorize('manage-landing-pages');
        $savedSection->delete();

        return response()->json(['message' => $this->usesBengaliAdminLanguage($request) ? 'সেকশন মুছে ফেলা হয়েছে।' : 'Section deleted.']);
    }
}
