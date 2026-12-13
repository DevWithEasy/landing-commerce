<?php

declare(strict_types=1);

namespace App\Modules\Ai\Services;

use App\Modules\Ai\Exceptions\AiGenerationException;
use App\Modules\Ai\Exceptions\GeminiHttpException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

class GeminiClient
{
    /** Cache contains model names only, never the API key. */
    public static function modelCacheKey(string $apiKey): string
    {
        return 'gemini-models:'.hash('sha256', rtrim((string) config('ai.gemini.base_url'), '/')."\0".$apiKey);
    }

    /** @return list<string> */
    public function availableModels(string $apiKey): array
    {
        return Cache::remember(self::modelCacheKey($apiKey), 300, function () use ($apiKey): array {
            $models = [];
            $pageToken = null;
            for ($page = 0; $page < 5; $page++) {
                $query = ['pageSize' => 100];
                if ($pageToken !== null) $query['pageToken'] = $pageToken;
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
                if ($next === null || $next === '') break;
                if (! is_string($next) || strlen($next) > 2048 || $next === $pageToken) {
                    throw new AiGenerationException('Gemini returned an invalid model list. Please try again.', 502);
                }
                $pageToken = $next;
            }
            $models = array_values(array_unique($models));
            // Prefer stable Flash models, then other text models; newest first.
            usort($models, static function (string $a, string $b): int {
                $rank = static fn (string $model): int => (preg_match('/(?:preview|experimental|exp|latest)/i', $model) ? 0 : 2)
                    + (str_contains(strtolower($model), 'flash') ? 1 : 0);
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
            $response = Http::withHeaders(['x-goog-api-key' => $apiKey, 'Accept' => 'application/json'])
                ->connectTimeout((int) config('ai.gemini.connect_timeout_seconds', 10))
                ->timeout((int) config('ai.gemini.test_timeout_seconds', 60))
                ->get(rtrim((string) config('ai.gemini.base_url'), '/').'/models', $query);
        } catch (ConnectionException) {
            throw new AiGenerationException('Could not reach Gemini or the request timed out. Please check the server connection and try again.', 504);
        } catch (Throwable) {
            throw new AiGenerationException('The Gemini request failed. Please try again.', 502);
        }
        if (! $response->successful()) throw $this->safeHttpError($response->status());
        return $response;
    }

    /** Try a bounded number of available models on model-specific failures. */
    public function generateAutomatically(string $apiKey, callable $payload, ?int $timeout = null): string
    {
        $last = null;
        $quotaError = null;
        foreach (array_slice($this->availableModels($apiKey), 0, 3) as $model) {
            try {
                return $this->generateContent($apiKey, $model, $payload($model), $timeout);
            } catch (GeminiHttpException $exception) {
                if (! in_array($exception->upstreamStatus(), [400, 403, 404, 429, 500, 502, 503, 504], true)) throw $exception;
                if ($exception->upstreamStatus() === 429) $quotaError = $exception;
                $last = $exception;
            }
        }
        throw $quotaError ?? $last ?? new AiGenerationException('No compatible Gemini model is available for this API key.');
    }

    /**
     * Send a structured generation request using the customer's own API key.
     *
     * @param  array<string, mixed>  $payload
     */
    public function generateContent(
        string $apiKey,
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

    public function thinkingConfig(string $model): ?array
    {
        $levels = (array) config('ai.gemini.thinking_levels', []);
        return isset($levels[$model]) ? ['thinkingLevel' => $levels[$model]] : null;
    }

    /**
     * @param  array<string, mixed>|null  $payload
     */
    private function send(
        string $method,
        string $apiKey,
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
                ->connectTimeout((int) config('ai.gemini.connect_timeout_seconds', 10))
                ->timeout($timeout);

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
