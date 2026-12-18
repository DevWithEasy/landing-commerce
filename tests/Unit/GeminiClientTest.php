<?php

declare(strict_types=1);

use App\Modules\Ai\Exceptions\AiGenerationException;
use App\Modules\Ai\Services\GeminiClient;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request as ClientRequest;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

uses(TestCase::class);

beforeEach(function () {
    Cache::put(GeminiClient::modelCacheKey('AIzaSy_UNIT_SECRET_123'), ['gemini-3.6-flash'], 300);
});

/**
 * @return array<string, mixed>
 */
function geminiTextResponse(string $text = 'OK'): array
{
    return [
        'candidates' => [
            [
                'finishReason' => 'STOP',
                'content' => [
                    'parts' => [
                        ['text' => $text],
                    ],
                ],
            ],
        ],
    ];
}

test('connection test performs a real low-thinking generation probe', function () {
    Http::fake([
        '*' => Http::response(geminiTextResponse(), 200),
    ]);

    (new GeminiClient)->testConnection('AIzaSy_UNIT_SECRET_123');

    Http::assertSent(function (ClientRequest $request): bool {
        $data = $request->data();

        return $request->method() === 'POST'
            && str_contains($request->url(), '/models/gemini-3.6-flash:generateContent')
            && $request->hasHeader('x-goog-api-key', 'AIzaSy_UNIT_SECRET_123')
            && ($data['generationConfig']['thinkingConfig']['thinkingLevel'] ?? null) === 'low'
            && ($data['generationConfig']['maxOutputTokens'] ?? null) === 1024;
    });
});

test('connection test uses minimal thinking for Flash Lite', function () {
    Cache::put(GeminiClient::modelCacheKey('AIzaSy_UNIT_SECRET_123'), ['gemini-3.5-flash-lite'], 300);
    Http::fake([
        '*' => Http::response(geminiTextResponse(), 200),
    ]);

    (new GeminiClient)->testConnection('AIzaSy_UNIT_SECRET_123');

    Http::assertSent(function (ClientRequest $request): bool {
        $data = $request->data();

        return str_contains($request->url(), '/models/gemini-3.5-flash-lite:generateContent')
            && ($data['generationConfig']['thinkingConfig']['thinkingLevel'] ?? null) === 'minimal';
    });
});

test('connection test rejects a response without generated text', function () {
    Http::fake([
        '*' => Http::response(['candidates' => []], 200),
    ]);

    expect(fn () => (new GeminiClient)->testConnection('AIzaSy_UNIT_SECRET_123'))
        ->toThrow(
            AiGenerationException::class,
            'Gemini did not return a usable design. Please try again.'
        );
});

test('connection test maps an invalid key to a safe message', function () {
    Http::fake([
        '*' => Http::response([
            'error' => ['message' => 'raw key detail AIzaSy_UNIT_SECRET_123'],
        ], 403),
    ]);

    expect(fn () => (new GeminiClient)->testConnection('AIzaSy_UNIT_SECRET_123'))
        ->toThrow(
            AiGenerationException::class,
            'Gemini rejected the API key. Verify the key in Admin Settings and try again.'
        );
});

test('availableModels ranks standard numbered Flash models ahead of gemini-omni variants', function () {
    $secret = 'AIzaSy_RANKING_TEST_123';
    Cache::forget(GeminiClient::modelCacheKey($secret));

    Http::fake([
        '*' => Http::response([
            'models' => [
                ['name' => 'models/gemini-omni-1.2-flash', 'supportedGenerationMethods' => ['generateContent']],
                ['name' => 'models/gemini-omni-1.1-flash', 'supportedGenerationMethods' => ['generateContent']],
                ['name' => 'models/gemini-2.5-flash', 'supportedGenerationMethods' => ['generateContent']],
                ['name' => 'models/gemini-3.8-flash', 'supportedGenerationMethods' => ['generateContent']],
            ],
        ], 200),
    ]);

    $models = (new GeminiClient)->availableModels($secret);

    expect($models)->toBe([
        'gemini-2.5-flash',
        'gemini-3.8-flash',
        'gemini-omni-1.2-flash',
        'gemini-omni-1.1-flash',
    ]);
});

test('thinkingConfig returns fast defaults for Gemini 3.x Flash and 2.5 Flash models', function () {
    $client = new GeminiClient;

    expect($client->thinkingConfig('gemini-3.8-flash'))->toBe(['thinkingLevel' => 'low'])
        ->and($client->thinkingConfig('gemini-3.9-flash'))->toBe(['thinkingLevel' => 'low'])
        ->and($client->thinkingConfig('gemini-3.7-flash-lite'))->toBe(['thinkingLevel' => 'minimal'])
        ->and($client->thinkingConfig('gemini-2.5-flash'))->toBe(['thinkingBudget' => 0])
        ->and($client->thinkingConfig('gemini-2.0-flash'))->toBeNull();
});

test('rate-limited models are cooled down and skipped on subsequent calls', function () {
    $secret = 'AIzaSy_COOLDOWN_TEST_123';
    Cache::put(GeminiClient::modelCacheKey($secret), ['gemini-3.8-flash', 'gemini-2.5-flash'], 300);
    Cache::forget(GeminiClient::modelCooldownCacheKey($secret, 'gemini-3.8-flash'));
    Cache::forget(GeminiClient::modelCooldownCacheKey($secret, 'gemini-2.5-flash'));

    Http::fake(function (ClientRequest $request) {
        if (str_contains($request->url(), '/models/gemini-3.8-flash:generateContent')) {
            return Http::response(['error' => ['message' => 'quota']], 429);
        }

        return Http::response(geminiTextResponse('{"ok":true}'), 200);
    });

    $client = new GeminiClient;
    $payload = fn (string $model): array => ['contents' => [['role' => 'user', 'parts' => [['text' => 'hi']]]]];

    expect($client->generateAutomatically($secret, $payload))->toBe('{"ok":true}');
    // Second call should go straight to gemini-2.5-flash without wasting a 429 round-trip.
    expect($client->generateAutomatically($secret, $payload))->toBe('{"ok":true}');

    Http::assertSentCount(3);
});

test('HTTP 400 with thinkingConfig retries once on the same model without thinkingConfig', function () {
    $secret = 'AIzaSy_THINKING_400_TEST';
    Cache::put(GeminiClient::modelCacheKey($secret), ['gemini-3.8-flash'], 300);
    Cache::forget(GeminiClient::modelCooldownCacheKey($secret, 'gemini-3.8-flash'));

    Http::fake(function (ClientRequest $request) {
        $data = $request->data();
        if (isset($data['generationConfig']['thinkingConfig'])) {
            return Http::response(['error' => ['message' => 'unsupported thinkingConfig']], 400);
        }

        return Http::response(geminiTextResponse('{"ok":true}'), 200);
    });

    $client = new GeminiClient;
    $result = $client->generateAutomatically($secret, fn (string $model): array => [
        'contents' => [['role' => 'user', 'parts' => [['text' => 'hi']]]],
        'generationConfig' => ['thinkingConfig' => $client->thinkingConfig($model)],
    ]);

    expect($result)->toBe('{"ok":true}');
    Http::assertSentCount(2);
});

test('timed-out model is cooled down, fails over to next model, and caches preferred working model', function () {
    $secret = 'AIzaSy_TIMEOUT_FAILOVER_TEST';
    Cache::put(GeminiClient::modelCacheKey($secret), ['gemini-3.8-flash', 'gemini-3.6-flash'], 300);
    Cache::forget(GeminiClient::modelCooldownCacheKey($secret, 'gemini-3.8-flash'));
    Cache::forget(GeminiClient::modelCooldownCacheKey($secret, 'gemini-3.6-flash'));
    Cache::forget(GeminiClient::preferredModelCacheKey($secret));

    $attemptedModels = [];
    Http::fake(function (ClientRequest $request) use (&$attemptedModels) {
        if (preg_match('/\/models\/([^:]+):generateContent/', $request->url(), $m)) {
            $attemptedModels[] = $m[1];
        }
        if (str_contains($request->url(), '/models/gemini-3.8-flash:generateContent')) {
            throw new ConnectionException('Operation timed out after 15000ms');
        }

        return Http::response(geminiTextResponse('{"ok":true}'), 200);
    });

    $client = new GeminiClient;
    $payload = fn (string $model): array => ['contents' => [['role' => 'user', 'parts' => [['text' => 'hi']]]]];

    expect($client->generateAutomatically($secret, $payload))->toBe('{"ok":true}');
    // Second call uses preferred working model (gemini-3.6-flash) directly without hitting gemini-3.8-flash again.
    expect($client->generateAutomatically($secret, $payload))->toBe('{"ok":true}');

    expect(Cache::get(GeminiClient::preferredModelCacheKey($secret)))->toBe('gemini-3.6-flash')
        ->and($attemptedModels)->toBe(['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.6-flash']);
});
