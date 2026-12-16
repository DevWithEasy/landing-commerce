<?php

declare(strict_types=1);

namespace App\Modules\Ai\Support;

/** Fixed server-authored messages only. Unknown/provider messages remain unchanged. */
final class AdminAiGenerationLanguage
{
    public static function translate(string $message, bool $bn): string
    {
        if (! $bn) {
            return $message;
        }

        return [
            'Please provide a design prompt of up to 2,000 characters.' => 'সর্বোচ্চ ২,০০০ অক্ষরের ডিজাইন নির্দেশনা দিন।',
            'AI generation is currently disabled. Enable it in Admin Settings before generating a design.' => 'AI generation বন্ধ আছে। ডিজাইন তৈরির আগে Admin Settings থেকে চালু করুন।',
            'AI generation is not configured. Add your Google AI Studio API key in Admin Settings.' => 'AI generation সেট করা নেই। Admin Settings-এ Google AI Studio API key যোগ করুন।',
            'The generated design was too large. Please use a shorter prompt.' => 'তৈরি ডিজাইনটি অনেক বড় হয়েছে। আরও ছোট নির্দেশনা দিন।',
            'Gemini returned an invalid design. Please try again.' => 'Gemini একটি অবৈধ ডিজাইন দিয়েছে। আবার চেষ্টা করুন।',
            'The generated design contained unsupported or unsafe content and was not added. Please adjust the prompt and try again.' => 'তৈরি ডিজাইনে অসমর্থিত বা অনিরাপদ কনটেন্ট ছিল, তাই যোগ করা হয়নি। নির্দেশনা বদলে আবার চেষ্টা করুন।',
            'Gemini could not produce a supported editable design after retrying. Nothing was added. Please try again, simplify the brief, or use HTML + CSS mode.' => 'আবার চেষ্টা করেও Gemini সমর্থিত সম্পাদনাযোগ্য ডিজাইন তৈরি করতে পারেনি। কিছুই যোগ করা হয়নি। আবার চেষ্টা করুন, নির্দেশনা সহজ করুন অথবা HTML + CSS mode ব্যবহার করুন।',
            'Gemini returned an invalid model list. Please try again.' => 'Gemini অবৈধ মডেল তালিকা দিয়েছে। আবার চেষ্টা করুন।',
            'No compatible Gemini text model is available for this API key. Check access and try again.' => 'এই API key-এর জন্য উপযুক্ত Gemini text model পাওয়া যায়নি। অ্যাক্সেস যাচাই করে আবার চেষ্টা করুন।',
            'No compatible Gemini model is available for this API key.' => 'এই API key-এর জন্য উপযুক্ত Gemini model পাওয়া যায়নি।',
            'Could not reach Gemini or the request timed out. Please check the server connection and try again.' => 'Gemini-তে সংযোগ করা যায়নি অথবা সময় শেষ হয়েছে। সার্ভারের সংযোগ যাচাই করে আবার চেষ্টা করুন।',
            'The Gemini request failed. Please try again.' => 'Gemini অনুরোধ ব্যর্থ হয়েছে। আবার চেষ্টা করুন।',
            'Gemini returned an invalid response. Please try again.' => 'Gemini অবৈধ উত্তর দিয়েছে। আবার চেষ্টা করুন।',
            'Gemini refused to generate this design. Please adjust the prompt and try again.' => 'Gemini এই ডিজাইন তৈরি করতে অস্বীকার করেছে। নির্দেশনা বদলে আবার চেষ্টা করুন।',
            'Gemini did not return a usable design. Please try again.' => 'Gemini ব্যবহারযোগ্য ডিজাইন দেয়নি। আবার চেষ্টা করুন।',
            'The generated design was incomplete. Please use a shorter prompt and try again.' => 'তৈরি ডিজাইন অসম্পূর্ণ ছিল। ছোট নির্দেশনা দিয়ে আবার চেষ্টা করুন।',
            'Gemini rejected the API key. Verify the key in Admin Settings and try again.' => 'Gemini API key গ্রহণ করেনি। Admin Settings-এ key যাচাই করে আবার চেষ্টা করুন।',
            'No available Gemini model could be used. Please try again later.' => 'উপলব্ধ কোনো Gemini model ব্যবহার করা যায়নি। পরে আবার চেষ্টা করুন।',
            'Gemini API quota or rate limit reached. Please wait a moment and try again.' => 'Gemini API-এর quota বা rate limit শেষ হয়েছে। কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।',
            'Gemini is temporarily unavailable. Please try again shortly.' => 'Gemini সাময়িকভাবে উপলব্ধ নয়। কিছুক্ষণ পর আবার চেষ্টা করুন।',
            'Gemini rejected the request. Please try again.' => 'Gemini অনুরোধটি গ্রহণ করেনি। আবার চেষ্টা করুন।',
        ][$message] ?? $message;
    }
}
