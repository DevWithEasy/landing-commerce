<?php

declare(strict_types=1);

return [

    /*
    |--------------------------------------------------------------------------
    | Customer-Owned Gemini Configuration
    |--------------------------------------------------------------------------
    |
    | Each self-hosted installation stores its own Google AI Studio API key in
    | the encrypted settings vault. No platform-wide or shared key is used.
    |
    */

    'gemini' => [
        'base_url' => env('GEMINI_API_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta'),

        // Model discovery uses the customer's key; no model ID needs configuring.

        'timeout_seconds' => (int) env('GEMINI_TIMEOUT_SECONDS', 30),
        'connect_timeout_seconds' => 8,
        'test_timeout_seconds' => (int) env('GEMINI_TEST_TIMEOUT_SECONDS', 12),
        'force_ipv4' => filter_var(env('GEMINI_FORCE_IPV4', true), FILTER_VALIDATE_BOOLEAN),
        'max_prompt_length' => 2000,
        'max_response_bytes' => 131072,
        'max_output_tokens' => 8192,
        'max_blocks' => 30,
        'max_top_level_blocks' => 8,

        /*
        | Gemini 3.x / 2.5 Flash models default to deeper thinking, which can
        | make structured generation take 60-90+ seconds. Explicit overrides
        | take precedence; other Gemini 3.x Flash and 2.5 Flash models get
        | fast defaults automatically in GeminiClient::thinkingConfig().
        |
        | @var array<string, string>
        */
        'thinking_levels' => [
            'gemini-3.8-flash' => 'minimal',
            'gemini-3.6-flash' => 'minimal',
            'gemini-3.5-flash-lite' => 'minimal',
        ],

        'model_cooldown_seconds' => 300,
        'model_not_found_cooldown_seconds' => 300,
        'preferred_model_ttl_seconds' => 3600,
    ],

];
