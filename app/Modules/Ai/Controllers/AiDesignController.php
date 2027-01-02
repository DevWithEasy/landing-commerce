<?php

declare(strict_types=1);

namespace App\Modules\Ai\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Ai\Exceptions\AiGenerationException;
use App\Modules\Ai\Requests\GenerateDesignRequest;
use App\Modules\Ai\Requests\TestAiConnectionRequest;
use App\Modules\Ai\Services\AiBlockGenerator;
use App\Modules\Ai\Services\GeminiClient;
use App\Modules\Ai\Support\AdminAiGenerationLanguage;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\Settings\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Throwable;

class AiDesignController extends Controller
{
    public function __construct(
        protected AiBlockGenerator $generator,
        protected GeminiClient $geminiClient,
        protected SettingsService $settingsService
    ) {}

    /**
     * Generate validated blocks without mutating the landing page.
     */
    public function generate(GenerateDesignRequest $request): JsonResponse
    {
        Gate::authorize('manage-landing-pages');

        $landingPage = LandingPage::query()->findOrFail($request->integer('landing_page_id'));

        $referenceImage = null;
        if ($request->hasFile('reference_image')) {
            $file = $request->file('reference_image');
            $realPath = $file?->getRealPath();
            if (! $file || ! $realPath || ! is_file($realPath)) {
                return response()->json([
                    'success' => false,
                    'message' => $request->cookie('admin_language') === 'bn' ? 'আপলোড করা নমুনা ছবিটি পড়া যায়নি।' : 'Could not read the uploaded reference image.',
                ], 422);
            }

            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            $detectedMime = $finfo ? (string) finfo_file($finfo, $realPath) : '';
            if ($finfo) {
                finfo_close($finfo);
            }

            if (! in_array($detectedMime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
                return response()->json([
                    'success' => false,
                    'message' => $request->cookie('admin_language') === 'bn' ? 'শুধু JPEG, PNG ও WebP নমুনা ছবি সমর্থিত।' : 'Only JPEG, PNG, and WebP reference images are supported.',
                ], 422);
            }

            $bytes = file_get_contents($realPath);
            if ($bytes === false || $bytes === '') {
                return response()->json([
                    'success' => false,
                    'message' => $request->cookie('admin_language') === 'bn' ? 'আপলোড করা নমুনা ছবিটি পড়া যায়নি।' : 'Could not read the uploaded reference image.',
                ], 422);
            }

            $referenceImage = [
                'mime_type' => $detectedMime,
                'data' => base64_encode($bytes),
            ];
        }

        $validated = $request->validated();
        $currentDesign = is_array($validated['current_design'] ?? null)
            ? $validated['current_design']
            : null;

        try {
            $blocks = $this->generator->generate(
                (string) $request->input('prompt'),
                (string) $request->input('mode', 'html'),
                $referenceImage,
                $currentDesign
            );
        } catch (AiGenerationException $exception) {
            return response()->json([
                'success' => false,
                'message' => AdminAiGenerationLanguage::translate($exception->getMessage(), $request->cookie('admin_language') === 'bn'),
            ], $exception->status());
        } catch (Throwable) {
            return response()->json([
                'success' => false,
                'message' => $request->cookie('admin_language') === 'bn' ? 'AI generation অপ্রত্যাশিতভাবে ব্যর্থ হয়েছে। আবার চেষ্টা করুন।' : 'AI generation failed unexpectedly. Please try again.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => $request->cookie('admin_language') === 'bn'
                ? ($currentDesign !== null ? 'বিদ্যমান ডিজাইন সফলভাবে আপডেট হয়েছে।' : 'ডিজাইন সফলভাবে তৈরি হয়েছে।')
                : ($currentDesign !== null ? 'Existing design updated successfully.' : 'Design generated successfully.'),
            'blocks' => $blocks,
            'count' => count($blocks),
            'refined' => $currentDesign !== null,
            'landing_page_id' => $landingPage->id,
        ]);
    }

    /**
     * Test the entered or saved key with an automatically selected Gemini model.
     */
    public function testConnection(TestAiConnectionRequest $request): JsonResponse
    {
        Gate::authorize('manage-settings');

        $apiKey = trim((string) $request->input('api_key', ''));
        if ($apiKey === '') {
            $apiKey = trim((string) $this->settingsService->get('ai.gemini.api_key', ''));
        }

        if ($apiKey === '') {
            return response()->json([
                'success' => false,
                'message' => $request->cookie('admin_language') === 'bn' ? 'সংযোগ পরীক্ষা করার আগে Gemini API key লিখুন অথবা সংরক্ষণ করুন।' : 'Enter a Gemini API key or save one before testing the connection.',
            ], 422);
        }

        try {
            $this->geminiClient->testConnection($apiKey);
        } catch (AiGenerationException $exception) {
            return response()->json([
                'success' => false,
                'message' => $exception->getMessage(),
            ], $exception->status());
        } catch (Throwable) {
            return response()->json([
                'success' => false,
                'message' => $request->cookie('admin_language') === 'bn' ? 'Gemini সংযোগ যাচাই করা যায়নি। আবার চেষ্টা করুন।' : 'Could not verify the Gemini connection. Please try again.',
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => $request->cookie('admin_language') === 'bn' ? 'সংযোগ সফল। Gemini স্বয়ংক্রিয়ভাবে একটি উপলব্ধ model বেছে নিয়েছে।' : 'Connection successful. Gemini automatically selected an available model.',
        ]);
    }

    /**
     * Remove the saved key without changing pages, revisions, or generated blocks.
     */
    public function removeKey(Request $request): RedirectResponse
    {
        Gate::authorize('manage-settings');

        $this->settingsService->forget('ai.gemini.api_key');

        return redirect()
            ->back()
            ->with('success', $request->cookie('admin_language') === 'bn' ? 'Gemini API key সরানো হয়েছে। বিদ্যমান পেজ ও block অপরিবর্তিত আছে।' : 'Gemini API key removed. Existing pages and blocks were not changed.');
    }
}
