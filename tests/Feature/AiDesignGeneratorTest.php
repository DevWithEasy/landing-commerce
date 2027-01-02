<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Ai\Services\GeminiClient;
use App\Modules\Ai\Support\AiEditableBlocks;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\PageBuilder\Services\BlockRegistry;
use App\Modules\PageBuilder\Services\BlockRendererService;
use App\Modules\PageBuilder\Services\PageAstValidator;
use App\Modules\Settings\Models\Setting;
use App\Modules\Settings\Services\SettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

function aiTestConfigure(
    string $apiKey = 'AIzaSy_TEST_SECRET_KEY_123',
    string $model = 'gemini-3.6-flash',
    bool $enabled = true
): void {
    $settings = app(SettingsService::class);
    $settings->set('ai.gemini.api_key', $apiKey, 'ai', true);
    $settings->set('ai.gemini.model', $model, 'ai', false);
    $settings->set('ai.gemini.enabled', $enabled ? '1' : '0', 'ai', false);
    Cache::put(GeminiClient::modelCacheKey($apiKey), ['gemini-3.6-flash'], 300);
}

/**
 * @param  array<string, mixed>  $payload
 * @return array<string, mixed>
 */
function aiTestGeminiPayload(array $payload): array
{
    return [
        'candidates' => [
            [
                'finishReason' => 'STOP',
                'content' => [
                    'parts' => [
                        [
                            'text' => json_encode($payload, JSON_THROW_ON_ERROR),
                        ],
                    ],
                ],
            ],
        ],
    ];
}

/**
 * @return array<string, mixed>
 */
function aiTestGeminiBody(
    string $html,
    string $css,
    string $summary = 'A safe generated design.'
): array {
    return aiTestGeminiPayload([
        'summary' => $summary,
        'html' => $html,
        'css' => $css,
    ]);
}

/**
 * @return array{html: string, css: string}
 */
function aiTestValidDesign(): array
{
    return [
        'html' => '<section class="hero"><div class="hero-inner"><p class="eyebrow">New collection</p><h1>Premium everyday comfort</h1><p class="lead">Nationwide cash on delivery.</p><a class="cta" href="#cod-checkout">Order now</a></div></section>',
        'css' => '.hero { padding: 64px 24px; background: linear-gradient(135deg, #f8fafc, #dcfce7); } .hero-inner { max-width: 1120px; margin: 0 auto; text-align: center; } .eyebrow { color: #16a34a; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; } .hero h1 { color: #0f172a; font-size: clamp(2rem, 5vw, 4rem); line-height: 1.05; margin: 12px 0; } .lead { color: #475569; font-size: 1.125rem; margin-bottom: 28px; } .cta { display: inline-block; background: #16a34a; color: #fff; padding: 14px 28px; border-radius: 999px; font-weight: 700; text-decoration: none; } @media (max-width: 640px) { .hero { padding: 40px 16px; } }',
    ];
}

beforeEach(function () {
    $this->superAdmin = User::factory()->create([
        'name' => 'AI Super Admin',
        'email' => 'ai-super-'.uniqid().'@example.com',
        'role' => 'super_admin',
    ]);

    $this->storeManager = User::factory()->create([
        'name' => 'AI Store Manager',
        'email' => 'ai-manager-'.uniqid().'@example.com',
        'role' => 'store_manager',
    ]);

    $this->fulfillmentAgent = User::factory()->create([
        'name' => 'AI Fulfillment Agent',
        'email' => 'ai-agent-'.uniqid().'@example.com',
        'role' => 'fulfillment_agent',
    ]);

    $this->landingPage = LandingPage::create([
        'title' => 'AI Generated Campaign',
        'slug' => 'ai-generated-campaign-'.uniqid(),
        'status' => 'draft',
    ]);
});

test('AI management and generation endpoints enforce authorization', function () {
    Http::fake();

    $payload = [
        'prompt' => 'Create a premium hero section with a heading, image, and COD button.',
        'landing_page_id' => $this->landingPage->id,
    ];

    $guestResponse = $this->postJson(route('admin.ai.generate-design'), $payload);
    expect($guestResponse->status())->toBeIn([401, 302]);

    $this->actingAs($this->fulfillmentAgent)
        ->postJson(route('admin.ai.generate-design'), $payload)
        ->assertForbidden();

    $this->actingAs($this->storeManager)
        ->postJson(route('admin.ai.test-connection'), [
            'model' => 'gemini-3.6-flash',
        ])
        ->assertForbidden();

    $this->actingAs($this->storeManager)
        ->delete(route('admin.ai.key.destroy'))
        ->assertForbidden();

    $this->actingAs($this->storeManager)
        ->post(route('admin.settings.update'), [
            'ai_gemini_api_key' => 'AIzaSy_SHOULD_NOT_SAVE',
        ])
        ->assertForbidden();

    Http::assertNothingSent();
});

test('AI key is encrypted at rest, masked in Inertia props, and preserved when masked', function () {
    $secret = 'AIzaSy_SETTINGS_SECRET_987654321';
    $settings = app(SettingsService::class);

    $this->actingAs($this->superAdmin)
        ->post(route('admin.settings.update'), [
            'ai_gemini_api_key' => $secret,
            'ai_model' => 'gemini-3.6-flash',
            'ai_enabled' => '1',
        ])
        ->assertRedirect(route('admin.settings.index'))
        ->assertSessionHas('success');

    $rawSetting = DB::table('settings')->where('key', 'ai.gemini.api_key')->first();
    expect($rawSetting)->not->toBeNull()
        ->and($rawSetting->value)->not->toBe($secret)
        ->and((bool) $rawSetting->is_encrypted)->toBeTrue()
        ->and($settings->get('ai.gemini.api_key'))->toBe($secret);

    $response = $this->actingAs($this->superAdmin)
        ->get(route('admin.settings.index'));

    $response->assertOk()
        ->assertDontSee($secret)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Settings/Index')
            ->where('settings.ai_gemini_api_key', SettingsService::SECRET_MASK)
            ->where('settings.ai_gemini_api_key_configured', true)
            ->missing('settings.ai_model')
            ->where('settings.ai_enabled', '1')
            ->missing('aiModels')
            ->etc()
        );

    $this->actingAs($this->superAdmin)
        ->post(route('admin.settings.update'), [
            'ai_gemini_api_key' => SettingsService::SECRET_MASK,
            'ai_model' => 'gemini-3.5-flash-lite',
            'ai_enabled' => '0',
        ])
        ->assertRedirect(route('admin.settings.index'));

    expect($settings->get('ai.gemini.api_key'))->toBe($secret)
        ->and($settings->get('ai.gemini.model'))->toBeNull()
        ->and($settings->get('ai.gemini.enabled'))->toBe('0');

    $this->actingAs($this->superAdmin)
        ->post(route('admin.settings.update'), [
            'ai_gemini_api_key' => '',
            'ai_model' => 'gemini-3.6-flash',
            'ai_enabled' => '1',
        ])
        ->assertRedirect(route('admin.settings.index'));

    expect($settings->get('ai.gemini.api_key'))->toBe($secret);
});

test('legacy model selection submitted by old clients is ignored', function () {
    aiTestConfigure();
    $this->actingAs($this->superAdmin)
        ->post(route('admin.settings.update'), ['ai_model' => 'gemini-untrusted-model', 'ai_enabled' => '1'])
        ->assertRedirect(route('admin.settings.index'));
    expect(app(SettingsService::class)->get('ai.gemini.model'))->toBe('gemini-3.6-flash');
});

test('explicit key removal clears only the encrypted key and leaves pages untouched', function () {
    aiTestConfigure();

    $revision = LandingPageRevision::create([
        'landing_page_id' => $this->landingPage->id,
        'revision_number' => 1,
        'ast_content' => ['version' => 1, 'blocks' => []],
        'created_by' => 'Test Suite',
    ]);

    $this->landingPage->update(['published_revision_id' => $revision->id]);

    $this->from(route('admin.settings.index'))
        ->actingAs($this->superAdmin)
        ->delete(route('admin.ai.key.destroy'))
        ->assertRedirect(route('admin.settings.index'))
        ->assertSessionHas('success');

    expect(Setting::query()->where('key', 'ai.gemini.api_key')->exists())->toBeFalse()
        ->and($this->landingPage->fresh())->not->toBeNull()
        ->and($this->landingPage->fresh()->published_revision_id)->toBe($revision->id)
        ->and($this->landingPage->revisions()->count())->toBe(1);
});

test('generation is rejected when the key is missing or AI is disabled without calling Gemini', function () {
    Http::fake();

    $payload = [
        'prompt' => 'Create a premium hero section with a heading, image, and COD button.',
        'landing_page_id' => $this->landingPage->id,
    ];

    $missingKey = $this->actingAs($this->storeManager)
        ->postJson(route('admin.ai.generate-design'), $payload)
        ->assertStatus(422)
        ->assertJson(['success' => false]);

    expect((string) $missingKey->json('message'))->toContain('not configured');

    aiTestConfigure(enabled: false);

    $disabled = $this->actingAs($this->storeManager)
        ->postJson(route('admin.ai.generate-design'), $payload)
        ->assertStatus(422)
        ->assertJson(['success' => false]);

    expect((string) $disabled->json('message'))->toContain('disabled');

    Http::assertNothingSent();
});

test('valid mocked Gemini output becomes one sanitized Custom HTML block', function () {
    $secret = 'AIzaSy_GENERATE_SECRET_123456';
    aiTestConfigure($secret);

    $design = aiTestValidDesign();
    $revisionCountBefore = $this->landingPage->revisions()->count();

    Http::fake([
        'https://generativelanguage.googleapis.com/v1beta/models/*' => Http::response(
            aiTestGeminiBody($design['html'], $design['css']),
            200
        ),
    ]);

    $response = $this->actingAs($this->storeManager)
        ->postJson(route('admin.ai.generate-design'), [
            'prompt' => 'Create a premium hero section for an Eid clothing collection with a heading, text, image, and COD button.',
            'landing_page_id' => $this->landingPage->id,
        ])
        ->assertOk()
        ->assertJson(['success' => true]);

    $blocks = $response->json('blocks');

    expect($blocks)->toBeArray()->toHaveCount(1)
        ->and($blocks[0]['type'])->toBe('HtmlBlock')
        ->and($blocks[0]['id'])->toStartWith('blk_ai_')
        ->and($blocks[0]['props']['html'])->toContain('class="ai-design-')
        ->and($blocks[0]['props']['html'])->toContain('Premium everyday comfort')
        ->and($blocks[0]['props']['html'])->toContain('href="#cod-checkout"')
        ->and($blocks[0]['props']['css'])->toContain('.ai-design-')
        ->and($blocks[0]['props']['css'])->toContain('.hero {')
        ->and($blocks[0]['props']['css'])->toContain('@media (max-width: 640px) {');

    expect($response->getContent())->not->toContain($secret)
        ->and($this->landingPage->revisions()->count())->toBe($revisionCountBefore);

    Http::assertSent(function (ClientRequest $request) use ($secret): bool {
        $data = $request->data();

        return str_contains($request->url(), '/models/gemini-3.6-flash:generateContent')
            && ! str_contains($request->url(), $secret)
            && $request->hasHeader('x-goog-api-key', $secret)
            && ($data['generationConfig']['responseMimeType'] ?? null) === 'application/json'
            && isset($data['generationConfig']['responseSchema']['properties']['html'])
            && isset($data['generationConfig']['responseSchema']['properties']['css'])
            && ! isset($data['generationConfig']['responseSchema']['properties']['blocks'])
            && ($data['generationConfig']['temperature'] ?? null) === 0.6
            && ($data['generationConfig']['maxOutputTokens'] ?? null) === 8192
            && ($data['generationConfig']['thinkingConfig']['thinkingLevel'] ?? null) === 'low'
            && str_contains((string) ($data['systemInstruction']['parts'][0]['text'] ?? ''), 'Custom HTML / CSS')
            && str_contains((string) ($data['systemInstruction']['parts'][0]['text'] ?? ''), 'Tailwind');
    });
});

test('generated HtmlBlock is accepted by the existing revision AST validator', function () {
    aiTestConfigure();

    $design = aiTestValidDesign();

    Http::fake([
        '*' => Http::response(aiTestGeminiBody($design['html'], $design['css']), 200),
    ]);

    $generated = $this->actingAs($this->storeManager)
        ->postJson(route('admin.ai.generate-design'), [
            'prompt' => 'Create a premium hero section with a heading, text, image, and COD button.',
            'landing_page_id' => $this->landingPage->id,
        ])
        ->assertOk()
        ->json('blocks');

    $this->actingAs($this->storeManager)
        ->postJson(route('admin.landing-pages.revisions.store', $this->landingPage), [
            'version' => 1,
            'blocks' => $generated,
        ])
        ->assertCreated()
        ->assertJson(['success' => true]);

    $latest = $this->landingPage->revisions()->first();
    expect($latest)->not->toBeNull()
        ->and($latest->ast_content['blocks'][0]['type'])->toBe('HtmlBlock')
        ->and($latest->ast_content['blocks'][0]['id'])->toStartWith('blk_ai_')
        ->and($latest->ast_content['blocks'][0]['props']['html'])->toContain('ai-design-');
});

test('malformed Gemini JSON is rejected safely and does not mutate pages', function () {
    aiTestConfigure();

    $revision = LandingPageRevision::create([
        'landing_page_id' => $this->landingPage->id,
        'revision_number' => 1,
        'ast_content' => ['version' => 1, 'blocks' => []],
        'created_by' => 'Test Suite',
    ]);

    Http::fake([
        '*' => Http::response([
            'candidates' => [
                [
                    'finishReason' => 'STOP',
                    'content' => ['parts' => [['text' => 'this is not json {']]],
                ],
            ],
        ], 200),
    ]);

    $response = $this->actingAs($this->storeManager)
        ->postJson(route('admin.ai.generate-design'), [
            'prompt' => 'Create a hero section with a heading and text.',
            'landing_page_id' => $this->landingPage->id,
        ])
        ->assertStatus(422)
        ->assertJson(['success' => false]);

    expect((string) $response->json('message'))->toContain('invalid design')
        ->and($this->landingPage->revisions()->count())->toBe(1)
        ->and($this->landingPage->revisions()->first()?->id)->toBe($revision->id);
});

test('unsafe AI HTML and CSS are rejected before preview', function () {
    aiTestConfigure();

    $safeHtml = '<section class="safe"><h1>Safe design</h1></section>';
    $safeCss = '.safe { color: #111111; }';

    $payloads = [
        // Script tag.
        ['html' => '<div><script>alert(1)</script></div>', 'css' => $safeCss],
        // Inline event handler.
        ['html' => '<img src="https://example.com/a.jpg" onerror="alert(1)">', 'css' => $safeCss],
        // JavaScript URL.
        ['html' => '<a href="javascript:alert(1)">Click</a>', 'css' => $safeCss],
        // Inline style.
        ['html' => '<div style="color:red">Unsafe</div>', 'css' => $safeCss],
        // Unsafe CSS import.
        ['html' => $safeHtml, 'css' => '@import url(https://evil.test/a.css);'],
        // Fixed overlay.
        ['html' => $safeHtml, 'css' => '.safe { position: fixed; inset: 0; }'],
    ];

    $sequence = Http::fakeSequence();
    foreach ($payloads as $payload) {
        $sequence->push(aiTestGeminiPayload($payload), 200);
    }

    foreach ($payloads as $index => $payload) {
        $response = $this->actingAs($this->storeManager)
            ->postJson(route('admin.ai.generate-design'), [
                'prompt' => 'Create a safe hero section number '.$index.' with a heading.',
                'landing_page_id' => $this->landingPage->id,
            ])
            ->assertStatus(422)
            ->assertJson(['success' => false]);

        expect((string) $response->json('message'))->toContain('unsupported or unsafe');
    }
});

test('excessive HTML/CSS size, excessive nesting, and oversized responses are rejected', function () {
    aiTestConfigure();

    $safeHtml = '<section class="safe"><h1>Safe</h1></section>';
    $safeCss = '.safe { color: #111111; }';

    $tooLargeHtml = '<div class="safe">'.str_repeat('A', 80_001).'</div>';
    $tooLargeCss = str_repeat('.safe { color: #111111; }', 2_000);
    $tooDeep = '<div>'.str_repeat('<div>', 25).'Deep'.str_repeat('</div>', 25).'</div>';

    $sequence = Http::fakeSequence()
        ->push(aiTestGeminiBody($tooLargeHtml, $safeCss), 200)
        ->push(aiTestGeminiBody($safeHtml, $tooLargeCss), 200)
        ->push(aiTestGeminiBody($tooDeep, $safeCss), 200)
        ->push([
            'candidates' => [
                [
                    'finishReason' => 'STOP',
                    'content' => [
                        'parts' => [
                            ['text' => str_repeat('x', 140000)],
                        ],
                    ],
                ],
            ],
        ], 200);

    $responses = [];
    for ($attempt = 0; $attempt < 4; $attempt++) {
        $responses[] = $this->actingAs($this->storeManager)
            ->postJson(route('admin.ai.generate-design'), [
                'prompt' => 'Create a safe hero section attempt '.$attempt.'.',
                'landing_page_id' => $this->landingPage->id,
            ]);
    }

    foreach ($responses as $response) {
        $response->assertStatus(422)->assertJson(['success' => false]);
    }
});

test('upstream Gemini failures map to safe customer-facing errors', function () {
    aiTestConfigure();

    Http::fakeSequence()
        ->push(['error' => ['message' => 'raw upstream invalid key detail']], 403)
        ->push(['error' => ['message' => 'raw upstream quota detail']], 429)
        ->push(['error' => ['message' => 'raw upstream stack trace']], 500);

    $invalidKey = $this->actingAs($this->storeManager)
        ->postJson(route('admin.ai.generate-design'), [
            'prompt' => 'Create a premium hero section with a heading.',
            'landing_page_id' => $this->landingPage->id,
        ])
        ->assertStatus(422)
        ->assertJson(['success' => false]);

    expect((string) $invalidKey->json('message'))->toContain('rejected the API key')
        ->and($invalidKey->getContent())->not->toContain('raw upstream invalid key detail');

    $quota = $this->actingAs($this->storeManager)
        ->postJson(route('admin.ai.generate-design'), [
            'prompt' => 'Create a premium hero section with a heading.',
            'landing_page_id' => $this->landingPage->id,
        ])
        ->assertStatus(429)
        ->assertJson(['success' => false]);

    expect((string) $quota->json('message'))->toContain('quota or rate limit')
        ->and($quota->getContent())->not->toContain('raw upstream quota detail');

    $upstream = $this->actingAs($this->storeManager)
        ->postJson(route('admin.ai.generate-design'), [
            'prompt' => 'Create a premium hero section with a heading.',
            'landing_page_id' => $this->landingPage->id,
        ])
        ->assertStatus(502)
        ->assertJson(['success' => false]);

    expect((string) $upstream->json('message'))->toContain('temporarily unavailable')
        ->and($upstream->getContent())->not->toContain('raw upstream stack trace');
});

test('Gemini connection failures map to a safe timeout error', function () {
    aiTestConfigure();

    Http::fake([
        '*' => function () {
            throw new ConnectionException('Connection timed out with secret AIzaSy_RAW');
        },
    ]);

    $response = $this->actingAs($this->storeManager)
        ->postJson(route('admin.ai.generate-design'), [
            'prompt' => 'Create a premium hero section with a heading.',
            'landing_page_id' => $this->landingPage->id,
        ])
        ->assertStatus(504)
        ->assertJson(['success' => false]);

    expect((string) $response->json('message'))->toContain('timed out')
        ->and($response->getContent())->not->toContain('AIzaSy_RAW');
});

test('AI generation is rate limited per authenticated user', function () {
    aiTestConfigure();

    $design = aiTestValidDesign();

    Http::fake([
        '*' => Http::response(aiTestGeminiBody($design['html'], $design['css']), 200),
    ]);

    $statuses = [];
    for ($attempt = 0; $attempt < 8; $attempt++) {
        $statuses[] = $this->actingAs($this->storeManager)
            ->postJson(route('admin.ai.generate-design'), [
                'prompt' => 'Create a premium hero section attempt '.$attempt.'.',
                'landing_page_id' => $this->landingPage->id,
            ])
            ->status();
    }

    expect(array_slice($statuses, 0, 6))->toBe([200, 200, 200, 200, 200, 200])
        ->and($statuses[6])->toBe(429)
        ->and($statuses[7])->toBe(429);
});

test('connection testing uses a real generation probe and never saves the entered key', function () {
    aiTestConfigure('AIzaSy_SAVED_KEY_123456');

    Http::fake([
        'https://generativelanguage.googleapis.com/v1beta/models/*' => Http::response([
            'candidates' => [
                [
                    'finishReason' => 'STOP',
                    'content' => ['parts' => [['text' => 'OK']]],
                ],
            ],
        ], 200),
    ]);

    $this->actingAs($this->superAdmin)
        ->postJson(route('admin.ai.test-connection'), [
            'api_key' => '',
            'model' => 'gemini-3.6-flash',
        ])
        ->assertOk()
        ->assertJson(['success' => true]);

    Http::assertSent(function (ClientRequest $request): bool {
        $data = $request->data();

        return $request->method() === 'POST'
            && $request->hasHeader('x-goog-api-key', 'AIzaSy_SAVED_KEY_123456')
            && str_contains($request->url(), '/models/gemini-3.6-flash:generateContent')
            && ($data['generationConfig']['thinkingConfig']['thinkingLevel'] ?? null) === 'low'
            && ($data['generationConfig']['maxOutputTokens'] ?? null) === 1024;
    });

    Http::fake([
        '*' => Http::response([
            'candidates' => [
                [
                    'finishReason' => 'STOP',
                    'content' => ['parts' => [['text' => 'OK']]],
                ],
            ],
        ], 200),
    ]);
    Cache::put(GeminiClient::modelCacheKey('AIzaSy_ENTERED_BUT_NOT_SAVED'), ['gemini-3.5-flash-lite'], 300);

    $this->actingAs($this->superAdmin)
        ->postJson(route('admin.ai.test-connection'), [
            'api_key' => 'AIzaSy_ENTERED_BUT_NOT_SAVED',
            'model' => 'gemini-3.5-flash-lite',
        ])
        ->assertOk();

    Http::assertSent(function (ClientRequest $request): bool {
        $data = $request->data();

        return $request->method() === 'POST'
            && $request->hasHeader('x-goog-api-key', 'AIzaSy_ENTERED_BUT_NOT_SAVED')
            && str_contains($request->url(), '/models/gemini-3.5-flash-lite:generateContent')
            && ($data['generationConfig']['thinkingConfig']['thinkingLevel'] ?? null) === 'minimal';
    });

    expect(app(SettingsService::class)->get('ai.gemini.api_key'))->toBe('AIzaSy_SAVED_KEY_123456');
});

test('builder receives AI status without the saved API key', function () {
    $secret = 'AIzaSy_BUILDER_PROP_SECRET_123';
    aiTestConfigure($secret);

    $response = $this->actingAs($this->storeManager)
        ->get(route('admin.landing-pages.builder', $this->landingPage));

    $response->assertOk()
        ->assertDontSee($secret)
        ->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Builder/Editor')
            ->where('ai.configured', true)
            ->where('ai.enabled', true)
            ->where('ai.model', null)
            ->missing('ai.api_key')
            ->etc()
        );
});

test('legacy saved model does not affect automatic selection', function () {
    aiTestConfigure(model: 'gemini-3.8-flash');

    $this->actingAs($this->superAdmin)
        ->get(route('admin.settings.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->missing('settings.ai_model')
            ->etc()
        );

    $this->actingAs($this->storeManager)
        ->get(route('admin.landing-pages.builder', $this->landingPage))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('ai.model', null)
            ->etc()
        );

    $design = aiTestValidDesign();

    Http::fakeSequence()
        ->push([
            'candidates' => [
                [
                    'finishReason' => 'STOP',
                    'content' => ['parts' => [['text' => 'OK']]],
                ],
            ],
        ], 200)
        ->push(aiTestGeminiBody($design['html'], $design['css']), 200);

    $this->actingAs($this->superAdmin)
        ->postJson(route('admin.ai.test-connection'), [
            'model' => 'gemini-3.8-flash',
        ])
        ->assertOk();

    Http::assertSent(function (ClientRequest $request): bool {
        return $request->method() === 'POST'
            && str_contains($request->url(), '/models/gemini-3.6-flash:generateContent');
    });

    $this->actingAs($this->storeManager)
        ->postJson(route('admin.ai.generate-design'), [
            'prompt' => 'Create a premium hero section with a heading and COD button.',
            'landing_page_id' => $this->landingPage->id,
        ])
        ->assertOk()
        ->assertJson(['success' => true]);

    Http::assertSent(function (ClientRequest $request): bool {
        return $request->method() === 'POST'
            && str_contains($request->url(), '/models/gemini-3.6-flash:generateContent');
    });
});

it('generates validated editable native blocks without modifying the page', function () {
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => [
        ['type' => 'HeadingBlock', 'props' => ['text' => 'সুন্দর পণ্য', 'color' => '#123456', 'fontSize' => '32px'], 'styles' => ['paddingTop' => '24px']],
        ['type' => 'ButtonBlock', 'props' => ['text' => 'অর্ডার করুন', 'target' => '#cod-checkout']],
    ]]), 200)]);
    $response = $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'একটি পণ্যের ডিজাইন তৈরি করুন', 'mode' => 'blocks',
    ]);
    $response->assertOk()->assertJsonPath('blocks.0.type', 'HeadingBlock')
        ->assertJsonPath('blocks.0.props.text', 'সুন্দর পণ্য')
        ->assertJsonPath('blocks.0.props.fontSize', '32px')
        ->assertJsonPath('blocks.1.type', 'ButtonBlock');
    expect(LandingPageRevision::where('landing_page_id', $this->landingPage->id)->count())->toBe(0);
});

it('rejects unsafe or unsupported editable block responses', function ($block) {
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => [$block]]), 200)]);
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'A product landing page', 'mode' => 'blocks',
    ])->assertStatus(422)->assertJsonPath('success', false);
})->with([
    [['type' => 'HtmlBlock', 'props' => ['html' => '<script>alert(1)</script>']]],
    [['type' => 'HeadingBlock', 'props' => ['text' => 'Hello'], 'styles' => ['backgroundColor' => 'url(javascript:alert(1))']]],
    [['type' => 'ButtonBlock', 'props' => ['text' => 'Click', 'target' => 'javascript:alert(1)']]],
    [['type' => 'HeadingBlock', 'props' => ['text' => 'Hello', 'unknown' => 'value']]],
    [['type' => 'HeroBlock', 'props' => ['headline' => 'Hello', 'headlineColor' => 'url(https://example.com/x)']]],
]);

it('rejects an unsupported AI generation mode', function () {
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'A product landing page', 'mode' => 'invalid',
    ])->assertUnprocessable()->assertJsonValidationErrors('mode');
});

it('supports every registered block type and nested editable layouts', function () {
    $cases = [
        ['type' => 'HeroBlock', 'props' => ['headline' => 'Welcome']],
        ['type' => 'ProductSelectorBlock', 'props' => []],
        ['type' => 'CodCheckoutBlock', 'props' => []],
        ['type' => 'BenefitsGridBlock', 'props' => ['title' => 'Benefits', 'items' => [['title' => 'Benefit', 'description' => 'Details']]]],
        ['type' => 'ReviewsBlock', 'props' => []],
        ['type' => 'VideoBlock', 'props' => []],
        ['type' => 'FaqBlock', 'props' => ['title' => 'FAQ', 'items' => [['question' => 'Question?', 'answer' => 'Answer']]]],
        ['type' => 'AccordionBlock', 'props' => ['title' => 'Details', 'items' => [['title' => 'Title', 'content' => 'Content']]]],
        ['type' => 'CountdownTimerBlock', 'props' => []],
        ['type' => 'StickyBarBlock', 'props' => []],
        ['type' => 'HtmlBlock', 'props' => ['html' => '<p>Safe content</p>', 'css' => 'p { color: red; }']],
        ['type' => 'ContainerBlock', 'props' => []],
        ['type' => 'GridBlock', 'props' => ['columns' => 2], 'parentIndex' => 11],
        ['type' => 'HeadingBlock', 'props' => ['text' => 'Heading'], 'parentIndex' => 12],
        ['type' => 'TextBlock', 'props' => ['content' => 'Text'], 'parentIndex' => 12],
        ['type' => 'ImageBlock', 'props' => []],
        ['type' => 'ButtonBlock', 'props' => ['text' => 'Order']],
        ['type' => 'IconListBlock', 'props' => ['title' => 'Features', 'items' => [['text' => 'Feature']]]],
        ['type' => 'ImageCarouselBlock', 'props' => []],
        ['type' => 'TestimonialBlock', 'props' => []],
        ['type' => 'PriceBoxBlock', 'props' => ['salePrice' => '৳৩,৫০০', 'regularPrice' => '৳৪,৫০০', 'discountBadge' => '২২% ছাড়']],
        ['type' => 'FeatureBadgeListBlock', 'props' => ['items' => [['text' => '২ বছরের সার্ভিস ওয়ারেন্টি']]]],
        ['type' => 'ComparisonTableBlock', 'props' => ['title' => 'Compare', 'rows' => [['feature' => 'Quality', 'leftValue' => 'Premium', 'rightValue' => 'Basic']]]],
        ['type' => 'AnnouncementBarBlock', 'props' => ['badgeText' => 'Offer', 'message' => 'Free delivery nationwide']],
        ['type' => 'DividerBlock', 'props' => ['lineStyle' => 'gradient', 'spacingY' => 24]],
        ['type' => 'StepsTimelineBlock', 'props' => ['title' => 'How to Order', 'steps' => [['title' => 'Order', 'description' => 'Fill form']]]],
        ['type' => 'GuaranteeBannerBlock', 'props' => ['headline' => '100% Authentic Warranty', 'highlights' => [['text' => 'Cash on delivery']]]],
        ['type' => 'WhatsAppCallCtaBlock', 'props' => ['headline' => 'Call or WhatsApp to Order', 'phoneNumber' => '+8801700000000', 'whatsappNumber' => '8801700000000']],
        ['type' => 'StatsCounterBlock', 'props' => ['stats' => [['value' => '15,000+', 'label' => 'Happy Buyers']]]],
        ['type' => 'BeforeAfterBlock', 'props' => ['title' => 'Before & After', 'beforeLabel' => 'Before', 'afterLabel' => 'After']],
        ['type' => 'OfferBundleBlock', 'props' => ['title' => 'Choose Pack', 'bundles' => [['name' => '2pc Combo', 'salePrice' => '৳6,500', 'regularPrice' => '৳9,000', 'savingsText' => 'Save ৳2,500', 'featuresText' => 'Free delivery']]]],
        ['type' => 'ScreenshotReviewCarouselBlock', 'props' => ['title' => 'Customer Reviews', 'subtitle' => 'Real feedback']],
    ];
    $schemaBranches = AiEditableBlocks::schema()['properties']['blocks']['items']['anyOf'];
    $schemaTypes = array_map(static fn (array $branch): string => $branch['properties']['type']['enum'][0], $schemaBranches);
    expect($schemaTypes)->toEqualCanonicalizing(BlockRegistry::getApprovedBlocks());
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => $cases]), 200)]);
    $response = $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'Create an editable product landing page', 'mode' => 'blocks',
    ]);
    $response->assertOk()->assertJsonPath('blocks.11.type', 'ContainerBlock')
        ->assertJsonPath('blocks.11.children.0.type', 'GridBlock')
        ->assertJsonPath('blocks.11.children.0.children.0.props.text', 'Heading')
        ->assertJsonPath('blocks.4.props.items', [])
        ->assertJsonPath('blocks.5.props.videoUrl', '')
        ->assertJsonPath('blocks.8.props.targetDate', '');
});

it('rejects invalid nested plans and invented media', function (array $blocks) {
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => $blocks]), 200)]);
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'Create a product landing page', 'mode' => 'blocks',
    ])->assertStatus(422)->assertJsonPath('success', false);
})->with([
    [[['type' => 'HeadingBlock', 'props' => ['text' => 'X'], 'parentIndex' => 0]]],
    [[['type' => 'TextBlock', 'props' => ['content' => 'X']], ['type' => 'ButtonBlock', 'props' => ['text' => 'X'], 'parentIndex' => 0]]],
    [[['type' => 'ImageBlock', 'props' => ['imageUrl' => 'https://example.com/invented.jpg']]]],
    [[['type' => 'ImageTextBlock', 'props' => ['title' => 'Product', 'imageUrl' => 'https://example.com/invented.jpg']]]],
    [[['type' => 'SizeGuideBlock', 'props' => ['title' => 'Size', 'imageUrl' => 'https://example.com/invented.jpg']]]],
    [[['type' => 'CountdownTimerBlock', 'props' => ['targetDate' => '2030-01-01']]]],
]);

it('accepts media URLs explicitly supplied in the brief', function () {
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => [
        ['type' => 'ImageBlock', 'props' => ['imageUrl' => 'https://example.com/product.jpg', 'altText' => 'Product']],
    ]]), 200)]);
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'Use https://example.com/product.jpg for the product', 'mode' => 'blocks',
    ])->assertOk()->assertJsonPath('blocks.0.props.imageUrl', 'https://example.com/product.jpg');
});

test('automatically discovers paginated models and falls back when a model has no quota', function () {
    $secret = 'AIzaSy_AUTO_MODEL_TEST';
    aiTestConfigure($secret, 'obsolete-model');
    Cache::forget(GeminiClient::modelCacheKey($secret));
    $design = aiTestValidDesign();
    Http::fake(function (ClientRequest $request) use ($secret, $design) {
        expect($request->hasHeader('x-goog-api-key', $secret))->toBeTrue()
            ->and($request->url())->not->toContain($secret);
        if ($request->method() === 'GET') {
            if (($request->data()['pageToken'] ?? null) === 'second-page') {
                return Http::response(['models' => [
                    ['name' => 'models/gemini-2.5-flash', 'supportedGenerationMethods' => ['generateContent']],
                    ['name' => 'models/gemini-2.5-flash-image', 'supportedGenerationMethods' => ['generateContent']],
                ]], 200);
            }

            return Http::response(['models' => [
                ['name' => 'models/gemini-3.6-flash', 'supportedGenerationMethods' => ['generateContent']],
                ['name' => 'models/text-embedding-004', 'supportedGenerationMethods' => ['embedContent']],
                ['name' => 'models/../../malicious', 'supportedGenerationMethods' => ['generateContent']],
            ], 'nextPageToken' => 'second-page'], 200);
        }
        if (str_contains($request->url(), '/models/gemini-2.5-flash:generateContent')) {
            return Http::response(['error' => ['message' => 'private quota detail']], 429);
        }

        return Http::response(aiTestGeminiBody($design['html'], $design['css']), 200);
    });
    $response = $this->actingAs($this->storeManager)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'Create a modern product landing page',
    ])->assertOk()->assertJsonPath('blocks.0.type', 'HtmlBlock');
    expect($response->getContent())->not->toContain($secret)->not->toContain('private quota detail');
    Http::assertSentCount(4);
    Http::assertSent(fn (ClientRequest $request): bool => str_contains($request->url(), '/models/gemini-3.6-flash:generateContent'));
    Http::assertNotSent(fn (ClientRequest $request): bool => str_contains($request->url(), '-image:generateContent'));
});

test('automatic model discovery reports missing models and key errors safely', function () {
    $secret = 'AIzaSy_NO_MODELS_TEST';
    aiTestConfigure($secret);
    $cacheKey = GeminiClient::modelCacheKey($secret);
    Cache::forget($cacheKey);
    Http::fake(['*' => Http::response(['models' => [
        ['name' => 'models/gemini-embedding-001', 'supportedGenerationMethods' => ['embedContent']],
    ]], 200)]);
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.test-connection'), [])
        ->assertStatus(422)->assertJsonPath('success', false);
    Http::assertSentCount(1);

    Http::fake(['*' => Http::response(['error' => ['message' => 'private']], 403)]);
    $response = $this->actingAs($this->superAdmin)->postJson(route('admin.ai.test-connection'), []);
    $response->assertStatus(422)->assertJsonPath('success', false);
    expect($response->getContent())->not->toContain('private')->not->toContain($secret);
});

it('forwards an uploaded raster reference image to Gemini as inlineData in html and blocks modes', function (string $mode) {
    aiTestConfigure();

    $pngBytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', true);
    expect($pngBytes)->toBeString();
    $file = UploadedFile::fake()->createWithContent('reference.png', $pngBytes);

    $design = aiTestValidDesign();
    $fakeBody = $mode === 'blocks'
        ? aiTestGeminiPayload(['blocks' => [
            ['type' => 'HeadingBlock', 'props' => ['text' => 'Matched Hero']],
        ]])
        : aiTestGeminiBody($design['html'], $design['css']);

    Http::fake(['*' => Http::response($fakeBody, 200)]);

    $response = $this->actingAs($this->superAdmin)
        ->withHeader('Accept', 'application/json')
        ->post(route('admin.ai.generate-design'), [
            'landing_page_id' => $this->landingPage->id,
            'prompt' => 'Design a product hero section matching this reference layout',
            'mode' => $mode,
            'reference_image' => $file,
        ]);

    $response->assertOk()->assertJsonPath('success', true);

    Http::assertSent(function (ClientRequest $request) use ($pngBytes): bool {
        $data = $request->data();
        $inline = $data['contents'][0]['parts'][1]['inlineData'] ?? null;
        $systemText = $data['systemInstruction']['parts'][0]['text'] ?? '';

        return is_array($inline)
            && ($inline['mimeType'] ?? null) === 'image/png'
            && ($inline['data'] ?? null) === base64_encode($pngBytes)
            && str_contains($systemText, 'Reference image rule:');
    });
})->with(['html', 'blocks']);

it('rejects SVG and disguised non-raster reference images without calling Gemini', function (string $filename, string $content) {
    aiTestConfigure();
    Http::fake();

    $file = UploadedFile::fake()->createWithContent($filename, $content);

    $this->actingAs($this->superAdmin)
        ->withHeader('Accept', 'application/json')
        ->post(route('admin.ai.generate-design'), [
            'landing_page_id' => $this->landingPage->id,
            'prompt' => 'Design a hero section matching this reference',
            'mode' => 'blocks',
            'reference_image' => $file,
        ])
        ->assertStatus(422);

    Http::assertNothingSent();
})->with([
    'svg file' => ['evil.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
    'svg disguised as png' => ['fake.png', '<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>'],
]);

it('rejects oversized reference images over 4MB without calling Gemini', function () {
    aiTestConfigure();
    Http::fake();

    $file = UploadedFile::fake()->create('huge.png', 5000, 'image/png');

    $this->actingAs($this->superAdmin)
        ->withHeader('Accept', 'application/json')
        ->post(route('admin.ai.generate-design'), [
            'landing_page_id' => $this->landingPage->id,
            'prompt' => 'Design a hero section matching this reference',
            'mode' => 'html',
            'reference_image' => $file,
        ])
        ->assertStatus(422);

    Http::assertNothingSent();
});

it('generates an editable image text block', function () {
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => [[
        'type' => 'ImageTextBlock', 'props' => ['title' => 'Product highlights', 'description' => 'Comfortable design', 'imagePosition' => 'right', 'mobileImagePosition' => 'last', 'buttonText' => 'Order', 'buttonBgColor' => '#e11d48'],
    ]]]), 200)]);
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'Create a product page', 'mode' => 'blocks',
    ])->assertOk()->assertJsonPath('blocks.0.type', 'ImageTextBlock')
        ->assertJsonPath('blocks.0.props.imagePosition', 'right')
        ->assertJsonPath('blocks.0.props.buttonBgColor', '#e11d48');
});

it('generates a delivery payment block without inventing policy details', function () {
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => [[
        'type' => 'DeliveryPaymentBlock', 'props' => ['title' => 'Delivery and payment', 'displayLayout' => 'list', 'accentColor' => '#e11d48'],
    ]]]), 200)]);
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'Create a product page', 'mode' => 'blocks',
    ])->assertOk()->assertJsonPath('blocks.0.type', 'DeliveryPaymentBlock')
        ->assertJsonPath('blocks.0.props.displayLayout', 'list')
        ->assertJsonPath('blocks.0.props.items.0.description', '');
});

it('generates an editable product specifications block without invented values', function () {
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => [[
        'type' => 'ProductSpecificationsBlock', 'props' => ['title' => 'Product details', 'specLayout' => 'cards', 'accentColor' => '#e11d48'],
    ]]]), 200)]);
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'Create a product page', 'mode' => 'blocks',
    ])->assertOk()->assertJsonPath('blocks.0.type', 'ProductSpecificationsBlock')
        ->assertJsonPath('blocks.0.props.specLayout', 'cards')
        ->assertJsonPath('blocks.0.props.specRows.0.value', '');
});

it('generates an editable size guide without inventing measurements', function () {
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => [[
        'type' => 'SizeGuideBlock', 'props' => ['title' => 'Size guide', 'guideImagePosition' => 'below', 'accentColor' => '#e11d48'],
    ]]]), 200)]);
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'Create a product page', 'mode' => 'blocks',
    ])->assertOk()->assertJsonPath('blocks.0.type', 'SizeGuideBlock')
        ->assertJsonPath('blocks.0.props.sizeChart.rows.0.cells.0', '')
        ->assertJsonPath('blocks.0.props.sizeUnit', '');
});

it('generates an editable footer without inventing business or policy details', function () {
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => [[
        'type' => 'FooterBlock', 'props' => ['backgroundColor' => '#123456', 'textColor' => '#ffffff', 'linkColor' => '#dddddd'],
    ]]]), 200)]);
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'Create a product page', 'mode' => 'blocks',
    ])->assertOk()->assertJsonPath('blocks.0.type', 'FooterBlock')
        ->assertJsonPath('blocks.0.props.backgroundColor', '#123456')
        ->assertJsonPath('blocks.0.props.brandName', '')
        ->assertJsonPath('blocks.0.props.email', '')
        ->assertJsonPath('blocks.0.props.groups', []);
});

it('generates an editable image gallery without inventing image URLs', function () {
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => [[
        'type' => 'ImageGalleryBlock', 'props' => ['title' => 'Gallery'],
    ]]]), 200)]);
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'Create a product page', 'mode' => 'blocks',
    ])->assertOk()->assertJsonPath('blocks.0.type', 'ImageGalleryBlock')
        ->assertJsonPath('blocks.0.props.title', 'Gallery')
        ->assertJsonPath('blocks.0.props.galleryImages', []);
});

it('generates an editable delivery return policy block without inventing terms', function () {
    aiTestConfigure();
    Http::fake(['*' => Http::response(aiTestGeminiPayload(['blocks' => [[
        'type' => 'DeliveryReturnPolicyBlock', 'props' => ['policyLayout' => 'compact', 'accentColor' => '#e11d48'],
    ]]]), 200)]);
    $this->actingAs($this->superAdmin)->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id, 'prompt' => 'Create a product page', 'mode' => 'blocks',
    ])->assertOk()->assertJsonPath('blocks.0.type', 'DeliveryReturnPolicyBlock')
        ->assertJsonPath('blocks.0.props.policyLayout', 'compact')
        ->assertJsonPath('blocks.0.props.deliveryText', '')
        ->assertJsonPath('blocks.0.props.returnText', '')
        ->assertJsonPath('blocks.0.props.deliveryLink', '')
        ->assertJsonPath('blocks.0.props.returnLink', '');
});

test('AI generation validation and safe errors follow the admin language', function (): void {
    Http::fake();
    aiTestConfigure(enabled: false);
    $this->actingAs($this->storeManager)->withCredentials()->withUnencryptedCookie('admin_language', 'bn');
    $this->postJson(route('admin.ai.generate-design'), ['landing_page_id' => $this->landingPage->id, 'prompt' => 'abc'])
        ->assertUnprocessable()->assertJsonValidationErrors('prompt')
        ->assertJsonPath('errors.prompt.0', 'ডিজাইনের নির্দেশনা আরেকটু বিস্তারিত লিখুন।');
    $payload = ['landing_page_id' => $this->landingPage->id, 'prompt' => 'Create a product design', 'mode' => 'blocks'];
    $this->postJson(route('admin.ai.generate-design'), $payload)
        ->assertUnprocessable()->assertJsonPath('message', 'AI generation বন্ধ আছে। ডিজাইন তৈরির আগে Admin Settings থেকে চালু করুন।');
    $this->withUnencryptedCookie('admin_language', 'en')->postJson(route('admin.ai.generate-design'), $payload)
        ->assertUnprocessable()->assertJsonPath('message', 'AI generation is currently disabled. Enable it in Admin Settings before generating a design.');
    $this->withUnencryptedCookie('admin_language', 'unexpected')->postJson(route('admin.ai.generate-design'), $payload)
        ->assertUnprocessable()->assertJsonPath('message', 'AI generation is currently disabled. Enable it in Admin Settings before generating a design.');
    expect($this->landingPage->fresh()->revisions()->count())->toBe(0);
    Http::assertNothingSent();
});

test('AI key feedback follows admin language without exposing or changing page content', function () {
    app(SettingsService::class)->forget('ai.gemini.api_key');
    $this->actingAs($this->superAdmin)->withCredentials()->withUnencryptedCookie('admin_language', 'bn')
        ->postJson(route('admin.ai.test-connection'), [])
        ->assertStatus(422)
        ->assertJsonPath('message', 'সংযোগ পরীক্ষা করার আগে Gemini API key লিখুন অথবা সংরক্ষণ করুন।');
    $this->withUnencryptedCookie('admin_language', 'en')
        ->postJson(route('admin.ai.test-connection'), [])
        ->assertStatus(422)
        ->assertJsonPath('message', 'Enter a Gemini API key or save one before testing the connection.');
    aiTestConfigure();
    $this->withUnencryptedCookie('admin_language', 'bn')
        ->from(route('admin.settings.index'))->delete(route('admin.ai.key.destroy'))
        ->assertSessionHas('success', 'Gemini API key সরানো হয়েছে। বিদ্যমান পেজ ও block অপরিবর্তিত আছে।');
    expect($this->landingPage->fresh())->not->toBeNull();
});

test('endpoint refines existing html and editable block designs when current_design is supplied', function (): void {
    aiTestConfigure();

    Http::fakeSequence()
        ->push(aiTestGeminiBody(
            '<section class="card"><h2>Refined HTML</h2><a class="btn" href="#cod-checkout">Buy</a></section>',
            '.card { padding: 24px; } .btn { background: #db2777; }'
        ), 200)
        ->push(aiTestGeminiPayload([
            'blocks' => [
                ['type' => 'HeadingBlock', 'props' => ['text' => 'Updated Heading', 'tag' => 'h2']],
                ['type' => 'ButtonBlock', 'props' => ['text' => 'অর্ডার করুন', 'target' => '#cod-checkout', 'backgroundColor' => '#db2777']],
            ],
        ]), 200);

    $this->actingAs($this->superAdmin)->withCredentials();

    $pngBytes = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=');
    $imageFile = UploadedFile::fake()->createWithContent('ref.png', $pngBytes);

    $this->post(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id,
        'mode' => 'html',
        'prompt' => 'Make the CTA pink',
        'reference_image' => $imageFile,
        'current_design' => json_encode([
            'html' => '<section class="card"><h2>Old HTML</h2></section>',
            'css' => '.card { padding: 24px; }',
        ], JSON_THROW_ON_ERROR),
    ], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('refined', true)
        ->assertJsonPath('blocks.0.type', 'HtmlBlock');

    $this->postJson(route('admin.ai.generate-design'), [
        'landing_page_id' => $this->landingPage->id,
        'mode' => 'blocks',
        'prompt' => 'Update the heading and button color to pink',
        'current_design' => [
            'blocks' => [
                ['id' => 'b1', 'type' => 'HeadingBlock', 'props' => ['text' => 'Old Heading', 'tag' => 'h2']],
                ['id' => 'b2', 'type' => 'ButtonBlock', 'props' => ['text' => 'অর্ডার করুন', 'target' => '#cod-checkout']],
            ],
        ],
    ])
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('refined', true)
        ->assertJsonPath('blocks.0.props.text', 'Updated Heading');

    expect($this->landingPage->fresh()->revisions()->count())->toBe(0);
});

test('HtmlBlock validates containerWidth and Blade renderer keeps AI HTML content centered like native blocks', function () {
    $validator = app(PageAstValidator::class);

    foreach (['contained', 'boxed', 'full'] as $mode) {
        $validated = $validator->validate([
            'version' => 1,
            'blocks' => [
                [
                    'id' => 'blk_html_mode',
                    'type' => 'HtmlBlock',
                    'props' => [
                        'html' => '<div class="ai-design-001122334455"><section class="hero"><h2>Test</h2></section></div>',
                        'css' => '.ai-design-001122334455 .hero { background: #0b2d1a; }',
                        'containerWidth' => $mode,
                    ],
                ],
            ],
        ]);
        expect($validated['blocks'][0]['props']['containerWidth'])->toBe($mode);
    }

    expect(fn () => $validator->validate([
        'version' => 1,
        'blocks' => [
            [
                'id' => 'blk_html_bad_mode',
                'type' => 'HtmlBlock',
                'props' => [
                    'html' => '<section><p>Bad</p></section>',
                    'containerWidth' => 'invalid-width',
                ],
            ],
        ],
    ]))->toThrow(ValidationException::class);

    $renderer = app(BlockRendererService::class);

    $containedHtml = $renderer->renderAst([
        'version' => 1,
        'blocks' => [
            [
                'id' => 'blk_html_contained',
                'type' => 'HtmlBlock',
                'props' => [
                    'html' => '<div class="ai-design-aabbccddeeff"><section class="hero"><h2>Contained</h2></section></div>',
                    'css' => '.ai-design-aabbccddeeff .hero { background: #0b2d1a; padding: 48px 24px; }',
                ],
            ],
        ],
    ]);
    expect($containedHtml)
        ->toContain('data-lc-container="contained"')
        ->toContain('lc-html-contained')
        ->toContain('--lc-stage-pad:max(32px,calc(50% - 608px))');

    $boxedHtml = $renderer->renderAst([
        'version' => 1,
        'blocks' => [
            [
                'id' => 'blk_html_boxed',
                'type' => 'HtmlBlock',
                'props' => [
                    'html' => '<section class="hero"><h2>Boxed</h2></section>',
                    'css' => '.hero { background: #0b2d1a; }',
                    'containerWidth' => 'boxed',
                ],
            ],
        ],
    ]);
    expect($boxedHtml)
        ->toContain('data-lc-container="boxed"')
        ->toContain('lc-html-boxed w-full max-w-7xl mx-auto');

    $alreadyCenteredHtml = $renderer->renderAst([
        'version' => 1,
        'blocks' => [
            [
                'id' => 'blk_html_inner_container',
                'type' => 'HtmlBlock',
                'props' => [
                    'html' => '<section class="hero"><div class="inner"><h2>Already Centered</h2></div></section>',
                    'css' => '.hero { background: #0b2d1a; } .inner { max-width: 1216px; margin-inline: auto; }',
                ],
            ],
        ],
    ]);
    expect($alreadyCenteredHtml)
        ->toContain('data-lc-container="contained"')
        ->not->toContain('lc-html-contained');
});
