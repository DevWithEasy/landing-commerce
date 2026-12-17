<?php

declare(strict_types=1);

namespace App\Modules\Ai\Services;

use App\Modules\Ai\Exceptions\AiGenerationException;
use App\Modules\Ai\Exceptions\GeminiHttpException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class GeminiClient
{
    /** Cache contains model names only, never the API key. */
    public static function modelCacheKey(string $apiKey): string
    {
        return 'gemini-models:'.hash('sha256', rtrim((string) config('ai.gemini.base_url'), '/')."\0".$apiKey);
    }

    /** Cache key for temporarily cooling down quota-exhausted or unavailable models. */
    public static function modelCooldownCacheKey(string $apiKey, string $model): string
    {
        return 'gemini-model-cooldown:'.hash('sha256', rtrim((string) config('ai.gemini.base_url'), '/')."\0".$apiKey."\0".$model);
    }

    /** Cache key for the most recently responsive model for this API key. */
    public static function preferredModelCacheKey(string $apiKey): string
    {
        return 'gemini-preferred-model:'.hash('sha256', rtrim((string) config('ai.gemini.base_url'), '/')."\0".$apiKey);
    }

    /** @return list<string> */
    public function availableModels(string $apiKey): array
    {
        return Cache::remember(self::modelCacheKey($apiKey), 3600, function () use ($apiKey): array {
            $models = [];
            $pageToken = null;
            for ($page = 0; $page < 5; $page++) {
                $query = ['pageSize' => 100];
                if ($pageToken !== null) {
                    $query['pageToken'] = $pageToken;
                }
                $data = $this->listModelsPage($apiKey, $query)->json();
                if (! is_array($data) || (isset($data['models']) && ! is_array($data['models']))) {
                    throw new AiGenerationException('Gemini returned an invalid model list. Please try again.', 502);
                }
                foreach (($data['models'] ?? []) as $model) {
                    $name = is_array($model) ? ($model['name'] ?? null) : null;
                    $methods = is_array($model) ? ($model['supportedGenerationMethods'] ?? null) : null;
                    if (! is_string($name) || ! preg_match('/^models\/(gemini-[a-zA-Z0-9.-]{1,100})$/', $name, $match)
                        || ! is_array($methods) || ! in_array('generateContent', $methods, true)
                        || preg_match('/(?:image|audio|tts|live|embedding|robotics|computer-use|deep-research)/i', $match[1])) {
                        continue;
                    }
                    $models[] = $match[1];
                }
                $next = $data['nextPageToken'] ?? null;
                if ($next === null || $next === '') {
                    break;
                }
                if (! is_string($next) || strlen($next) > 2048 || $next === $pageToken) {
                    throw new AiGenerationException('Gemini returned an invalid model list. Please try again.', 502);
                }
                $pageToken = $next;
            }
            $models = array_values(array_unique($models));
            // Prefer fast, stable zero-thinking Flash models (gemini-2.5-flash, gemini-2.5-flash-lite,
            // gemini-2.0-flash) first so interactive builder generations complete in 2-5 seconds
            // instead of stalling on overloaded/deep-thinking 3.x models.
            usort($models, static function (string $a, string $b): int {
                $rank = static function (string $model): int {
                    $lower = strtolower($model);
                    $isFastZeroThink = in_array($lower, ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'], true);

                    return ($isFastZeroThink ? 8 : 0)
                        + (preg_match('/(?:preview|experimental|exp|latest)/i', $model) ? 0 : 4)
                        + (preg_match('/^gemini-\d/', $lower) ? 2 : 0)
                        + (str_contains($lower, 'flash') ? 1 : 0);
                };

                return ($rank($b) <=> $rank($a)) ?: strnatcasecmp($b, $a);
            });
            if ($models === []) {
                throw new AiGenerationException('No compatible Gemini text model is available for this API key. Check access and try again.', 422);
            }

            return $models;
        });
    }

    /** @param array<string, string|int> $query */
    private function listModelsPage(string $apiKey, array $query): Response
    {
        try {
            $request = Http::withHeaders(['x-goog-api-key' => $apiKey, 'Accept' => 'application/json'])
                ->connectTimeout((int) config('ai.gemini.connect_timeout_seconds', 8))
                ->timeout((int) config('ai.gemini.test_timeout_seconds', 15));

            if (config('ai.gemini.force_ipv4', true)) {
                $request = $request->withOptions(['force_ip_resolve' => 'v4']);
            }

            $response = $request->get(rtrim((string) config('ai.gemini.base_url'), '/').'/models', $query);
        } catch (ConnectionException) {
            throw new AiGenerationException('Could not reach Gemini or the request timed out. Please check the server connection and try again.', 504);
        } catch (Throwable) {
            throw new AiGenerationException('The Gemini request failed. Please try again.', 502);
        }
        if (! $response->successful()) {
            throw $this->safeHttpError($response->status());
        }

        return $response;
    }

    /** Try a bounded number of available models on model-specific failures or timeouts. */
    public function generateAutomatically(#[\SensitiveParameter] string $apiKey, callable $payload, ?int $timeout = null): string
    {
        $last = null;
        $quotaError = null;
        $preferred = Cache::get(self::preferredModelCacheKey($apiKey));

        // Fast path: if a known responsive model is already cached and not cooled down,
        // skip the /models discovery round-trip completely and generate immediately.
        if (is_string($preferred) && $preferred !== '' && ! Cache::has(self::modelCooldownCacheKey($apiKey, $preferred))) {
            try {
                return $this->attemptModel($apiKey, $preferred, $payload, $timeout);
            } catch (GeminiHttpException $exception) {
                $status = $exception->upstreamStatus();
                if (! in_array($status, [400, 403, 404, 429, 500, 502, 503, 504], true)) {
                    throw $exception;
                }
                $this->recordModelFailure($apiKey, $preferred, $status, true);
                if ($status === 429) {
                    $quotaError = $exception;
                }
                $last = $exception;
            } catch (AiGenerationException $exception) {
                if ($exception->status() !== 504) {
                    throw $exception;
                }
                $this->recordModelFailure($apiKey, $preferred, 504, true);
                $last = $exception;
            }
        }

        $available = $this->availableModels($apiKey);
        $healthy = [];
        $cooledDown = [];
        foreach ($available as $model) {
            if ($model === $preferred && $last !== null) {
                continue;
            }
            if (Cache::has(self::modelCooldownCacheKey($apiKey, $model))) {
                $cooledDown[] = $model;
            } else {
                $healthy[] = $model;
            }
        }

        if (is_string($preferred) && $last === null && in_array($preferred, $healthy, true)) {
            $healthy = [$preferred, ...array_values(array_filter($healthy, static fn (string $m): bool => $m !== $preferred))];
        }

        $candidates = array_slice([...$healthy, ...$cooledDown], 0, 5);

        foreach ($candidates as $model) {
            try {
                return $this->attemptModel($apiKey, $model, $payload, $timeout);
            } catch (GeminiHttpException $exception) {
                $status = $exception->upstreamStatus();
                if (! in_array($status, [400, 403, 404, 429, 500, 502, 503, 504], true)) {
                    throw $exception;
                }
                $this->recordModelFailure($apiKey, $model, $status, $preferred === $model);
                if ($status === 429) {
                    $quotaError = $exception;
                }
                $last = $exception;
            } catch (AiGenerationException $exception) {
                if ($exception->status() !== 504) {
                    throw $exception;
                }
                $this->recordModelFailure($apiKey, $model, 504, $preferred === $model);
                $last = $exception;
            }
        }
        throw $quotaError ?? $last ?? new AiGenerationException('No compatible Gemini model is available for this API key.');
    }

    private function attemptModel(#[\SensitiveParameter] string $apiKey, string $model, callable $payload, ?int $timeout): string
    {
        $requestPayload = $payload($model);
        try {
            $result = $this->generateContent($apiKey, $model, $requestPayload, $timeout);
        } catch (GeminiHttpException $exception) {
            if ($exception->upstreamStatus() === 400
                && isset($requestPayload['generationConfig']['thinkingConfig'])) {
                $fallbackPayload = $requestPayload;
                unset($fallbackPayload['generationConfig']['thinkingConfig']);
                $result = $this->generateContent($apiKey, $model, $fallbackPayload, $timeout);
            } else {
                throw $exception;
            }
        }

        Cache::put(
            self::preferredModelCacheKey($apiKey),
            $model,
            (int) config('ai.gemini.preferred_model_ttl_seconds', 3600)
        );

        return $result;
    }

    private function recordModelFailure(#[\SensitiveParameter] string $apiKey, string $model, int $status, bool $wasPreferred): void
    {
        if (in_array($status, [429, 503, 504], true)) {
            Cache::put(
                self::modelCooldownCacheKey($apiKey, $model),
                true,
                (int) config('ai.gemini.model_cooldown_seconds', 300)
            );
        } elseif ($status === 404) {
            Cache::put(
                self::modelCooldownCacheKey($apiKey, $model),
                true,
                (int) config('ai.gemini.model_not_found_cooldown_seconds', 300)
            );
        }

        if ($wasPreferred) {
            Cache::forget(self::preferredModelCacheKey($apiKey));
        }
    }

    /**
     * Send a structured generation request using the customer's own API key.
     *
     * @param  array<string, mixed>  $payload
     */
    public function generateContent(
        #[\SensitiveParameter] string $apiKey,
        string $model,
        array $payload,
        ?int $timeout = null
    ): string {
        $response = $this->send(
            method: 'post',
            apiKey: $apiKey,
            model: $model,
            payload: $payload,
            timeout: $timeout ?? (int) config('ai.gemini.timeout_seconds', 120)
        );

        $data = $response->json();

        if (! is_array($data)) {
            throw new AiGenerationException('Gemini returned an invalid response. Please try again.');
        }

        $blockReason = $data['promptFeedback']['blockReason'] ?? null;
        if (is_string($blockReason) && $blockReason !== '') {
            throw new AiGenerationException('Gemini refused to generate this design. Please adjust the prompt and try again.');
        }

        $candidates = $data['candidates'] ?? null;
        if (! is_array($candidates) || $candidates === []) {
            throw new AiGenerationException('Gemini did not return a usable design. Please try again.');
        }

        $text = '';
        foreach ($candidates as $candidate) {
            if (! is_array($candidate)) {
                continue;
            }

            $finishReason = $candidate['finishReason'] ?? null;
            if (is_string($finishReason) && in_array($finishReason, [
                'SAFETY',
                'RECITATION',
                'BLOCKLIST',
                'PROHIBITED_CONTENT',
                'SPII',
            ], true)) {
                throw new AiGenerationException('Gemini refused to generate this design. Please adjust the prompt and try again.');
            }

            if ($finishReason === 'MAX_TOKENS') {
                throw new AiGenerationException('The generated design was incomplete. Please use a shorter prompt and try again.');
            }

            $parts = $candidate['content']['parts'] ?? null;
            if (! is_array($parts)) {
                continue;
            }

            foreach ($parts as $part) {
                if (is_array($part) && isset($part['text']) && is_string($part['text'])) {
                    $text .= $part['text'];
                }
            }
        }

        $text = trim($text);
        if ($text === '') {
            throw new AiGenerationException('Gemini did not return a usable design. Please try again.');
        }

        return $text;
    }

    /**
     * Verify that the customer's key can actually generate content with the
     * automatically selected model. Listing alone is not enough because generation
     * has different latency, quota, and thinking behavior.
     */
    public function testConnection(string $apiKey): void
    {
        $this->generateAutomatically(
            $apiKey,
            fn (string $model): array => [
                'contents' => [['role' => 'user', 'parts' => [['text' => 'Reply with a JSON object containing a message set to OK.']]]],
                'generationConfig' => array_filter([
                    'temperature' => 0,
                    'maxOutputTokens' => 1024,
                    'responseMimeType' => 'application/json',
                    'thinkingConfig' => $this->thinkingConfig($model),
                ], static fn ($value): bool => $value !== null),
            ],
            (int) config('ai.gemini.test_timeout_seconds', 60)
        );
    }

    /**
     * Keep thinking fast for Flash models so builder generations complete in seconds
     * instead of timing out in default deep-thinking mode.
     *
     * @return array<string, mixed>|null
     */
    public function thinkingConfig(string $model): ?array
    {
        $levels = (array) config('ai.gemini.thinking_levels', []);
        if (isset($levels[$model])) {
            return ['thinkingLevel' => $levels[$model]];
        }

        $lower = strtolower($model);
        if (preg_match('/^gemini-[3-9](?:\.\d+)?-flash-lite/', $lower)) {
            return ['thinkingLevel' => 'minimal'];
        }

        if (preg_match('/^gemini-[3-9](?:\.\d+)?-flash/', $lower)) {
            return ['thinkingLevel' => 'low'];
        }

        if (preg_match('/^gemini-2\.5-flash/', $lower)) {
            return ['thinkingBudget' => 0];
        }

        return null;
    }

    /**
     * @param  array<string, mixed>|null  $payload
     */
    private function send(
        string $method,
        #[\SensitiveParameter] string $apiKey,
        string $model,
        ?array $payload,
        int $timeout
    ): Response {
        $baseUrl = rtrim((string) config('ai.gemini.base_url'), '/');
        $url = $baseUrl.'/models/'.rawurlencode($model).($method === 'post' ? ':generateContent' : '');

        try {
            $request = Http::withHeaders([
                'x-goog-api-key' => $apiKey,
                'Accept' => 'application/json',
            ])
                ->connectTimeout((int) config('ai.gemini.connect_timeout_seconds', 8))
                ->timeout($timeout);

            if (config('ai.gemini.force_ipv4', true)) {
                $request = $request->withOptions(['force_ip_resolve' => 'v4']);
            }

            $response = $method === 'post'
                ? $request->post($url, $payload ?? [])
                : $request->get($url);
        } catch (ConnectionException $exception) {
            Log::warning('Gemini connection failed.', [
                'method' => $method,
                'model' => $model,
                'error' => str_replace($apiKey, '[redacted]', $exception->getMessage()),
            ]);

            throw new AiGenerationException(
                'Could not reach Gemini or the request timed out. Please check the server connection and try again.',
                504
            );
        } catch (Throwable $exception) {
            Log::warning('Gemini request failed unexpectedly.', [
                'method' => $method,
                'model' => $model,
                'error' => str_replace($apiKey, '[redacted]', $exception->getMessage()),
            ]);

            throw new AiGenerationException('The Gemini request failed. Please try again.', 502);
        }

        if (! $response->successful()) {
            Log::warning('Gemini API returned an error status.', [
                'method' => $method,
                'model' => $model,
                'status' => $response->status(),
            ]);

            throw $this->safeHttpError($response->status());
        }

        return $response;
    }

    private function safeHttpError(int $status): AiGenerationException
    {
        if (in_array($status, [401, 403], true)) {
            return new GeminiHttpException('Gemini rejected the API key. Verify the key in Admin Settings and try again.', 422, $status);
        }

        if ($status === 404) {
            return new GeminiHttpException('No available Gemini model could be used. Please try again later.', 422, $status);
        }

        if ($status === 429) {
            return new GeminiHttpException('Gemini API quota or rate limit reached. Please wait a moment and try again.', 429, $status);
        }

        if ($status >= 500) {
            return new GeminiHttpException('Gemini is temporarily unavailable. Please try again shortly.', 502, $status);
        }

        return new GeminiHttpException('Gemini rejected the request. Please try again.', 422, $status);
    }
}
