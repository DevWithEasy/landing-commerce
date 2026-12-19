<?php

declare(strict_types=1);

use App\Modules\Ai\Exceptions\AiGenerationException;
use App\Modules\Ai\Services\AiAstValidator;
use App\Modules\Ai\Services\AiBlockGenerator;
use App\Modules\Ai\Services\GeminiClient;
use App\Modules\Ai\Support\AiBlockNormalizer;
use App\Modules\Ai\Support\AiHtmlSanitizer;
use App\Modules\PageBuilder\Services\PageAstValidator;
use App\Modules\Settings\Services\SettingsService;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

uses(TestCase::class);

beforeEach(function () {
    Cache::put(GeminiClient::modelCacheKey('AIzaSy_UNIT_SECRET_123'), ['gemini-3.6-flash'], 300);
});

/**
 * @param  array<string, string>  $values
 */
function aiGeneratorSettings(array $values): SettingsService
{
    return new class($values) extends SettingsService
    {
        /**
         * @param  array<string, string>  $values
         */
        public function __construct(private array $values) {}

        public function get(string $key, mixed $default = null): mixed
        {
            return $this->values[$key] ?? $default;
        }

        public function has(string $key): bool
        {
            return isset($this->values[$key]) && $this->values[$key] !== '';
        }
    };
}

/**
 * @return array{html: string, css: string}
 */
function aiGeneratorValidDesign(): array
{
    return [
        'html' => '<section class="hero"><div class="hero-inner"><p class="eyebrow">New collection</p><h1>Premium everyday comfort</h1><p class="lead">Nationwide cash on delivery.</p><a class="cta" href="#cod-checkout">Order now</a></div></section>',
        'css' => '.hero { padding: 64px 24px; background: linear-gradient(135deg, #f8fafc, #dcfce7); } .hero-inner { max-width: 1120px; margin: 0 auto; text-align: center; } .hero h1 { color: #0f172a; font-size: clamp(2rem, 5vw, 4rem); line-height: 1.05; } .cta { display: inline-block; background: #16a34a; color: #ffffff; padding: 14px 28px; border-radius: 999px; } @media (max-width: 640px) { .hero { padding: 40px 16px; } }',
    ];
}

/**
 * @param  array<string, mixed>  $payload
 * @return array<string, mixed>
 */
function aiGeneratorResponseBody(array $payload): array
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
function aiGeneratorDesignBody(string $html, string $css): array
{
    return aiGeneratorResponseBody([
        'summary' => 'Safe design',
        'html' => $html,
        'css' => $css,
    ]);
}

function aiGeneratorInstance(): AiBlockGenerator
{
    return new AiBlockGenerator(
        new GeminiClient,
        new AiAstValidator(new PageAstValidator, new AiHtmlSanitizer),
        new AiBlockNormalizer,
        aiGeneratorSettings([
            'ai.gemini.api_key' => 'AIzaSy_UNIT_SECRET_123',
            'ai.gemini.model' => 'gemini-3.6-flash',
            'ai.gemini.enabled' => '1',
        ])
    );
}

test('generator normalizes flat design aliases and markdown fences before validation', function () {
    $design = aiGeneratorValidDesign();

    Http::fake([
        '*' => Http::response(aiGeneratorResponseBody([
            'summary' => 'A clean hero.',
            'htmlCode' => "```html\n{$design['html']}\n```",
            'cssCode' => "```css\n{$design['css']}\n```",
        ]), 200),
    ]);

    $blocks = aiGeneratorInstance()->generate('Create a hero section with a heading, text, and COD button.');

    expect($blocks)->toHaveCount(1)
        ->and($blocks[0]['type'])->toBe('HtmlBlock')
        ->and($blocks[0]['props']['html'])->toContain('Premium everyday comfort')
        ->and($blocks[0]['props']['html'])->toContain('class="ai-design-')
        ->and($blocks[0]['props']['css'])->toContain('.ai-design-')
        ->and($blocks[0]['props']['css'])->toContain('.hero {');
});

test('generator rejects genuinely unsafe AI HTML and CSS', function (array $payload) {
    Http::fake([
        '*' => Http::response(aiGeneratorResponseBody($payload), 200),
    ]);

    expect(fn () => aiGeneratorInstance()->generate('Create a heading.'))
        ->toThrow(
            AiGenerationException::class,
            'The generated design contained unsupported or unsafe content and was not added. Please adjust the prompt and try again.'
        );
})->with([
    'script tag' => [[
        'html' => '<div><script>alert(1)</script></div>',
        'css' => '',
    ]],
    'inline event handler' => [[
        'html' => '<img src="https://example.com/a.jpg" onerror="alert(1)">',
        'css' => '',
    ]],
    'inline style' => [[
        'html' => '<div style="color:red">Unsafe</div>',
        'css' => '',
    ]],
    'unsafe CSS' => [[
        'html' => '<div class="safe">Safe</div>',
        'css' => '.safe { position: fixed; inset: 0; }',
    ]],
]);

test('generator sends a structured customer-owned Gemini request and returns one validated HtmlBlock', function () {
    $design = aiGeneratorValidDesign();

    Http::fake([
        '*' => Http::response(aiGeneratorDesignBody($design['html'], $design['css']), 200),
    ]);

    $blocks = aiGeneratorInstance()->generate('Create a premium hero section with a heading and COD button.');

    expect($blocks)->toHaveCount(1)
        ->and($blocks[0]['type'])->toBe('HtmlBlock')
        ->and($blocks[0]['id'])->toStartWith('blk_ai_')
        ->and($blocks[0]['props']['html'])->toContain('Premium everyday comfort')
        ->and($blocks[0]['props']['html'])->toContain('href="#cod-checkout"')
        ->and($blocks[0]['props']['css'])->toContain('.ai-design-');

    Http::assertSent(function (ClientRequest $request): bool {
        $data = $request->data();

        return str_contains($request->url(), '/models/gemini-3.6-flash:generateContent')
            && $request->hasHeader('x-goog-api-key', 'AIzaSy_UNIT_SECRET_123')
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

test('generator refuses to call Gemini when the key is missing or AI is disabled', function (array $settings, string $expectedMessage) {
    Http::fake();

    $generator = new AiBlockGenerator(
        new GeminiClient,
        new AiAstValidator(new PageAstValidator, new AiHtmlSanitizer),
        new AiBlockNormalizer,
        aiGeneratorSettings($settings)
    );

    expect(fn () => $generator->generate('Create a safe hero section with a heading.'))
        ->toThrow(AiGenerationException::class, $expectedMessage);

    Http::assertNothingSent();
})->with([
    'missing key' => [[
        'ai.gemini.model' => 'gemini-3.6-flash',
        'ai.gemini.enabled' => '1',
    ], 'AI generation is not configured. Add your Google AI Studio API key in Admin Settings.'],
    'disabled' => [[
        'ai.gemini.api_key' => 'AIzaSy_UNIT_SECRET_123',
        'ai.gemini.model' => 'gemini-3.6-flash',
        'ai.gemini.enabled' => '0',
    ], 'AI generation is currently disabled. Enable it in Admin Settings before generating a design.'],
]);

test('generator maps malformed JSON and upstream failures to safe messages', function () {
    Http::fakeSequence()
        ->push([
            'candidates' => [[
                'finishReason' => 'STOP',
                'content' => ['parts' => [['text' => 'not-json']]],
            ]],
        ], 200)
        ->push(['error' => ['message' => 'raw key detail AIzaSy_LEAKED']], 403);

    $generator = aiGeneratorInstance();

    expect(fn () => $generator->generate('Create a safe hero section with a heading.'))
        ->toThrow(AiGenerationException::class, 'Gemini returned an invalid design. Please try again.');

    expect(fn () => $generator->generate('Create a safe hero section with a heading.'))
        ->toThrow(AiGenerationException::class, 'Gemini rejected the API key. Verify the key in Admin Settings and try again.');
});

test('generator falls back to the default model when the saved model is unavailable', function () {
    $design = aiGeneratorValidDesign();

    Http::fake([
        '*' => Http::response(aiGeneratorDesignBody($design['html'], $design['css']), 200),
    ]);

    $generator = new AiBlockGenerator(
        new GeminiClient,
        new AiAstValidator(new PageAstValidator, new AiHtmlSanitizer),
        new AiBlockNormalizer,
        aiGeneratorSettings([
            'ai.gemini.api_key' => 'AIzaSy_UNIT_SECRET_123',
            'ai.gemini.model' => 'gemini-3.8-flash',
            'ai.gemini.enabled' => '1',
        ])
    );

    $blocks = $generator->generate('Create a premium hero section with a heading and COD button.');

    expect($blocks)->toHaveCount(1)
        ->and($blocks[0]['type'])->toBe('HtmlBlock');

    Http::assertSent(function (ClientRequest $request): bool {
        return str_contains($request->url(), '/models/gemini-3.6-flash:generateContent');
    });
});

test('editable generation retries a cross-type property failure and validates the replacement', function () {
    $bad = ['blocks' => [['type' => 'HeadingBlock', 'props' => ['text' => 'পণ্যের নাম', 'headline' => 'extra']]]];
    $good = ['blocks' => [['type' => 'HeadingBlock', 'props' => ['text' => 'পণ্যের নাম', 'color' => '#123456']]]];
    Http::fakeSequence()->push(aiGeneratorResponseBody($bad), 200)->push(aiGeneratorResponseBody($good), 200);

    $blocks = aiGeneratorInstance()->generate('পণ্যের জন্য সুন্দর ল্যান্ডিং পেজ তৈরি করুন', 'blocks');

    expect($blocks)->toHaveCount(1)->and($blocks[0]['props']['text'])->toBe('পণ্যের নাম');
    Http::assertSentCount(2);
    Http::assertSent(function (ClientRequest $request): bool {
        $instruction = $request->data()['systemInstruction']['parts'][0]['text'] ?? '';

        return str_contains($instruction, 'Retry guidance:') && str_contains($instruction, 'Do not mix properties');
    });
});

test('editable generation never accepts unsafe retry output or exposes it in the error', function () {
    $unsafe = ['blocks' => [['type' => 'ButtonBlock', 'props' => ['text' => 'Click', 'target' => 'javascript:alert(1)']]]];
    Http::fake(['*' => Http::response(aiGeneratorResponseBody($unsafe), 200)]);

    try {
        aiGeneratorInstance()->generate('Create an editable product page', 'blocks');
        $this->fail('Unsafe output was accepted');
    } catch (AiGenerationException $exception) {
        expect($exception->getMessage())->toContain('after retrying')->not->toContain('javascript:');
    }
    Http::assertSentCount(2);
});

test('editable generation normalizes schema artifacts, shorthand CSS styles, and style props safely', function () {
    $payload = [
        'blocks' => [
            [
                'type' => 'HeroBlock',
                'parentIndex' => null,
                'props' => [
                    'headline' => 'প্রিমিয়াম পাঞ্জাবি কালেকশন',
                    'subheadline' => '১০০% সুতি কাপড়, সারাদেশে ক্যাশ অন ডেলিভারি।',
                    'ctaText' => 'অর্ডার করুন',
                    'ctaTarget' => '#cod-checkout',
                    'align' => 'Center',
                    'backgroundColor' => '#f8fafc',
                    'imageUrl' => '',
                    'targetDate' => null,
                    'text' => '',
                ],
                'styles' => [
                    'padding' => '48px 20px',
                    'margin' => '0 auto',
                    'maxWidth' => '1120px',
                ],
            ],
            [
                'type' => 'ContainerBlock',
                'props' => [
                    'direction' => 'COLUMN',
                    'gap' => '16px',
                    'backgroundColor' => '#ffffff',
                ],
                'styles' => [
                    'padding' => '32px 24px',
                    'borderRadius' => '16px',
                ],
            ],
            [
                'type' => 'HeadingBlock',
                'parentIndex' => 1,
                'props' => [
                    'text' => 'কেন আমাদের পণ্য বেছে নেবেন?',
                    'tag' => 'H2',
                    'align' => 'center',
                ],
            ],
            [
                'type' => 'BenefitsGridBlock',
                'parentIndex' => 1,
                'props' => [
                    'title' => 'আমাদের বৈশিষ্ট্য',
                    'columns' => '3',
                    'items' => [
                        ['title' => 'খাঁটি মান', 'description' => 'যাচাইকৃত প্রিমিয়াম কোয়ালিটি।', 'altText' => ''],
                    ],
                ],
            ],
        ],
    ];

    Http::fake(['*' => Http::response(aiGeneratorResponseBody($payload), 200)]);

    $blocks = aiGeneratorInstance()->generate('পাঞ্জাবির জন্য ল্যান্ডিং পেজ তৈরি করুন', 'blocks');

    expect($blocks)->toHaveCount(2)
        ->and($blocks[0]['type'])->toBe('HeroBlock')
        ->and($blocks[0]['props']['headlineAlign'])->toBe('center')
        ->and($blocks[0]['styles']['backgroundColor'])->toBe('#f8fafc')
        ->and($blocks[0]['styles']['padding'])->toBe('48px 20px')
        ->and($blocks[1]['type'])->toBe('ContainerBlock')
        ->and($blocks[1]['styles']['backgroundColor'])->toBe('#ffffff')
        ->and($blocks[1]['children'])->toHaveCount(2)
        ->and($blocks[1]['children'][0]['props']['tag'])->toBe('h2')
        ->and($blocks[1]['children'][1]['props']['columns'])->toBe(3);

    Http::assertSentCount(1);
});

test('editable generation still rejects unsafe CSS values relocated from props', function () {
    $unsafe = [
        'blocks' => [[
            'type' => 'HeroBlock',
            'props' => [
                'headline' => 'Unsafe Hero',
                'backgroundColor' => 'url(javascript:alert(1))',
            ],
        ]],
    ];

    Http::fake(['*' => Http::response(aiGeneratorResponseBody($unsafe), 200)]);

    expect(fn () => aiGeneratorInstance()->generate('Create a hero section', 'blocks'))
        ->toThrow(AiGenerationException::class, 'after retrying');
});

test('editable generation builds nested 2-column split hero trees using named container keys', function () {
    $payload = [
        'blocks' => [
            ['type' => 'GridBlock', 'key' => 'hero_grid', 'props' => ['columns' => 2, 'mobileColumns' => 1, 'alignItems' => 'center']],
            ['type' => 'ContainerBlock', 'key' => 'left_col', 'parentKey' => 'hero_grid', 'props' => ['direction' => 'column', 'gap' => '10px']],
            ['type' => 'HeadingBlock', 'parentKey' => 'left_col', 'props' => ['text' => 'পরিষ্কার ও নিরাপদ পানির নিশ্চয়তা', 'tag' => 'h1', 'align' => 'left']],
            ['type' => 'ContainerBlock', 'key' => 'price_row', 'parentKey' => 'left_col', 'props' => ['direction' => 'row', 'wrap' => 'wrap', 'gap' => '12px']],
            ['type' => 'HeadingBlock', 'parentKey' => 'price_row', 'props' => ['text' => '৩,৫০০৳', 'tag' => 'h2'], 'styles' => ['width' => 'auto']],
            ['type' => 'TextBlock', 'parentKey' => 'price_row', 'props' => ['content' => '৪,৫০০৳'], 'styles' => ['width' => 'auto', 'textDecoration' => 'line-through']],
            ['type' => 'ButtonBlock', 'parentKey' => 'left_col', 'props' => ['text' => 'এখনই অর্ডার করুন', 'target' => '#cod-checkout', 'align' => 'left']],
            ['type' => 'ImageBlock', 'parentKey' => 'hero_grid', 'props' => ['altText' => '২০ ইঞ্চি জাম্বো হাউজিং ফিল্টার'], 'styles' => ['minHeight' => '360px']],
        ],
    ];

    Http::fake(['*' => Http::response(aiGeneratorResponseBody($payload), 200)]);

    $blocks = aiGeneratorInstance()->generate('Create a left text right image product hero section', 'blocks');

    expect($blocks)->toHaveCount(1)
        ->and($blocks[0]['type'])->toBe('GridBlock')
        ->and($blocks[0]['children'])->toHaveCount(2)
        ->and($blocks[0]['children'][0]['type'])->toBe('ContainerBlock')
        ->and($blocks[0]['children'][0]['children'])->toHaveCount(3)
        ->and($blocks[0]['children'][0]['children'][1]['type'])->toBe('ContainerBlock')
        ->and($blocks[0]['children'][0]['children'][1]['children'])->toHaveCount(2)
        ->and($blocks[0]['children'][0]['children'][2]['props']['text'])->toBe('এখনই অর্ডার করুন')
        ->and($blocks[0]['children'][1]['type'])->toBe('ImageBlock');

    Http::assertSentCount(1);
});

test('refining html mode unwraps old scope class and guides gemini with existing markup', function () {
    $capturedRequest = null;

    Http::fake(function (ClientRequest $request) use (&$capturedRequest) {
        $capturedRequest = $request->data();

        return Http::response(aiGeneratorDesignBody(
            '<section class="hero"><h1>Updated headline</h1><a class="cta" href="#cod-checkout">Buy now</a></section>',
            '.hero { padding: 48px 20px; } .cta { background: #db2777; color: #fff; }'
        ), 200);
    });

    $blocks = aiGeneratorInstance()->generate(
        'Change the CTA button color to pink and update the headline',
        'html',
        null,
        [
            'html' => '<div class="ai-design-a1b2c3d4e5f6"><section class="hero"><h1>Old headline</h1><a class="cta" href="#cod-checkout">Order</a></section></div>',
            'css' => '.ai-design-a1b2c3d4e5f6 { font-family: sans-serif; } .ai-design-a1b2c3d4e5f6 .hero { padding: 48px 20px; } .ai-design-a1b2c3d4e5f6 .cta { background: #16a34a; }',
        ]
    );

    expect($blocks)->toHaveCount(1)
        ->and($blocks[0]['type'])->toBe('HtmlBlock')
        ->and($blocks[0]['props']['html'])->toContain('Updated headline')
        ->and($blocks[0]['props']['css'])->toContain('#db2777');

    $userPromptText = $capturedRequest['contents'][0]['parts'][0]['text'] ?? '';
    $systemInstruction = $capturedRequest['systemInstruction']['parts'][0]['text'] ?? '';

    expect($systemInstruction)->toContain('Refinement rule:')
        ->and($userPromptText)->toContain('Old headline')
        ->and($userPromptText)->toContain('body { font-family: sans-serif; }')
        ->and($userPromptText)->not->toContain('ai-design-a1b2c3d4e5f6');
});

test('refining blocks mode flattens nested trees and preserves existing block media urls', function () {
    $capturedRequest = null;
    $updatedPayload = [
        'blocks' => [
            ['type' => 'ContainerBlock', 'key' => 'blk_1', 'props' => ['direction' => 'column', 'gap' => '16px']],
            ['type' => 'HeadingBlock', 'parentKey' => 'blk_1', 'props' => ['text' => 'নতুন শিরোনাম', 'tag' => 'h1']],
            ['type' => 'ImageBlock', 'parentKey' => 'blk_1', 'props' => ['imageUrl' => '/storage/media/existing-shirt.webp', 'altText' => 'Shirt']],
        ],
    ];

    Http::fake(function (ClientRequest $request) use (&$capturedRequest, $updatedPayload) {
        $capturedRequest = $request->data();

        return Http::response(aiGeneratorResponseBody($updatedPayload), 200);
    });

    $blocks = aiGeneratorInstance()->generate(
        'Change only the heading text to নতুন শিরোনাম',
        'blocks',
        null,
        [
            'blocks' => [
                [
                    'id' => 'blk_orig_container',
                    'type' => 'ContainerBlock',
                    'props' => ['direction' => 'column', 'gap' => '16px'],
                    'children' => [
                        ['id' => 'blk_orig_heading', 'type' => 'HeadingBlock', 'props' => ['text' => 'পুরোনো শিরোনাম', 'tag' => 'h1']],
                        ['id' => 'blk_orig_img', 'type' => 'ImageBlock', 'props' => ['imageUrl' => '/storage/media/existing-shirt.webp', 'altText' => 'Shirt']],
                    ],
                ],
            ],
        ]
    );

    expect($blocks)->toHaveCount(1)
        ->and($blocks[0]['type'])->toBe('ContainerBlock')
        ->and($blocks[0]['children'][0]['props']['text'])->toBe('নতুন শিরোনাম')
        ->and($blocks[0]['children'][1]['props']['imageUrl'])->toBe('/storage/media/existing-shirt.webp');

    $userPromptText = $capturedRequest['contents'][0]['parts'][0]['text'] ?? '';
    expect($userPromptText)->toContain('পুরোনো শিরোনাম')
        ->and($userPromptText)->not->toContain('blk_orig_container');
});
