<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Support;

use App\Modules\PageBuilder\Services\PageAstValidator;
use Illuminate\Validation\ValidationException;

/** Localize known validator diagnostics only at the admin HTTP boundary. */
final class AdminAstValidation
{
    public static function validate(PageAstValidator $validator, array $ast, bool $bn): array
    {
        try {
            return $validator->validate($ast);
        } catch (ValidationException $exception) {
            if (! $bn) {
                throw $exception;
            }
            $errors = [];
            foreach ($exception->errors() as $path => $messages) {
                $errors[$path] = array_map(self::translate(...), $messages);
            }
            throw ValidationException::withMessages($errors);
        }
    }

    public static function translate(string $message): string
    {
        $fixed = [
            'The AST version must be a positive integer.' => 'AST version অবশ্যই ধনাত্মক পূর্ণসংখ্যা হতে হবে।',
            'The AST must contain a blocks array.' => 'AST-তে blocks তালিকা থাকতে হবে।',
            'Block props must be an object/array.' => 'Block props অবশ্যই object বা array হতে হবে।',
            'Block styles must be an object/array.' => 'Block styles অবশ্যই object বা array হতে হবে।',
            'Block children must be an array.' => 'Block children অবশ্যই array হতে হবে।',
            'Product fallback must be true or false.' => 'Product fallback অবশ্যই true বা false হতে হবে।',
            'Invalid policy text.' => 'নীতির লেখা বৈধ নয়।',
            'Visibility must be true or false.' => 'দৃশ্যমানতার মান অবশ্যই true বা false হতে হবে।',
            'FAQ layout must be centered or split.' => 'FAQ লেআউট অবশ্যই centered বা split হতে হবে।',
            'Delivery/payment item icon is not supported.' => 'ডেলিভারি/পেমেন্ট আইকন সমর্থিত নয়।',
            'Image/text metric must be an object.' => 'Image/text metric অবশ্যই object হতে হবে।',
            'Image/text metric value must be text.' => 'Image/text metric value অবশ্যই টেক্সট হতে হবে।',
            'Image/text metric label must be text.' => 'Image/text metric label অবশ্যই টেক্সট হতে হবে।',
            'Choose a valid stat icon.' => 'একটি সমর্থিত stat আইকন বেছে নিন।',
            'Accent bar visibility must be true or false.' => 'Accent bar এর দৃশ্যমানতা অবশ্যই true বা false হতে হবে।',
            'Enter a safe policy URL, root path or anchor.' => 'নীতির জন্য নিরাপদ URL, root path বা anchor দিন।',
            'Choose a valid policy layout.' => 'নীতির বৈধ Layout বেছে নিন।',
            'Accent color must be a hex color.' => 'Accent Color অবশ্যই hex color হতে হবে।',
            'Design variant must be a lowercase alphanumeric slug of at most 40 characters.' => 'Design variant অবশ্যই সর্বোচ্চ ৪০ অক্ষরের ছোট হাতের অক্ষর, সংখ্যা বা হাইফেনের slug হতে হবে।',
            'Surface style must be one of: light, soft, tinted, dark.' => 'Surface style অবশ্যই light, soft, tinted বা dark হতে হবে।',
            'Eyebrow text must be a plain text string.' => 'Eyebrow text অবশ্যই সাধারণ টেক্সট হতে হবে।',
            'Eyebrow text may not exceed 80 characters.' => 'Eyebrow text ৮০ অক্ষরের বেশি হতে পারবে না।',
            'Color must be a hex color.' => 'Color অবশ্যই hex color হতে হবে।',
            'Color must be a six-digit hex color.' => 'Color অবশ্যই ছয় অঙ্কের hex color হতে হবে।',
            'Invalid pixel value.' => 'Pixel-এর মান বৈধ নয়।',
            'Autoplay must be true or false.' => 'Autoplay অবশ্যই true বা false হতে হবে।',
            'Interval must be between 2000 and 15000 milliseconds.' => 'Interval অবশ্যই ২০০০ থেকে ১৫০০০ মিলিসেকেন্ডের মধ্যে হতে হবে।',
            'Reviews must be a list of at most 20 items.' => 'সর্বোচ্চ ২০টি রিভিউ দিন।',
            'Invalid review item.' => 'রিভিউ বৈধ নয়।',
            'Review IDs must be unique.' => 'প্রতিটি রিভিউর ID আলাদা হতে হবে।',
            'Invalid review text.' => 'রিভিউর লেখা বৈধ নয়।',
            'Choose a safe PNG, JPEG, or WebP image URL.' => 'নিরাপদ PNG, JPEG বা WebP ছবির URL দিন।',
            'Invalid text length.' => 'লেখার দৈর্ঘ্য বৈধ নয়।',
            'Invalid gallery option.' => 'গ্যালারির অপশন বৈধ নয়।',
            'Gallery must be a list of at most 24 images.' => 'গ্যালারিতে সর্বোচ্চ ২৪টি ছবির তালিকা দিন।',
            'Invalid gallery image.' => 'গ্যালারির ছবি বৈধ নয়।',
            'Image IDs must be unique.' => 'প্রতিটি ছবির ID আলাদা হতে হবে।',
            'Invalid contact value.' => 'যোগাযোগের তথ্য বৈধ নয়।',
            'Invalid column count.' => 'Column-এর সংখ্যা বৈধ নয়।',
            'Groups must be a list of at most 6.' => 'সর্বোচ্চ ৬টি গ্রুপের তালিকা দিন।',
            'Invalid footer link group.' => 'Footer লিংক গ্রুপ বৈধ নয়।',
            'Group IDs must be unique.' => 'প্রতিটি গ্রুপের ID আলাদা হতে হবে।',
            'Invalid footer link.' => 'Footer লিংক বৈধ নয়।',
            'Link IDs must be unique within a group.' => 'একই গ্রুপের প্রতিটি লিংকের ID আলাদা হতে হবে।',
            'Choose cards or list layout.' => 'Cards বা List Layout বেছে নিন।',
            'Enter a valid contact value.' => 'বৈধ যোগাযোগের তথ্য দিন।',
            'Links must be a list of at most 12 entries.' => 'সর্বোচ্চ ১২টি লিংকের তালিকা দিন।',
            'Invalid contact link.' => 'যোগাযোগের লিংক বৈধ নয়।',
            'Contact link IDs must be unique.' => 'যোগাযোগের প্রতিটি লিংকের ID আলাদা হতে হবে।',
            'Choose cm, inches, or no unit.' => 'cm, inches অথবা কোনো একক নয় নির্বাচন করুন।',
            'Choose above or below.' => 'ওপরে বা নিচে নির্বাচন করুন।',
            'Choose a safe image URL.' => 'নিরাপদ ছবির URL দিন।',
            'Chart needs 1–8 columns and at most 30 rows.' => 'চার্টে ১–৮টি Column এবং সর্বোচ্চ ৩০টি সারি থাকতে হবে।',
            'Invalid size column.' => 'সাইজ Column বৈধ নয়।',
            'Column IDs must be unique.' => 'প্রতিটি Column-এর ID আলাদা হতে হবে।',
            'Invalid size row or mismatched cell count.' => 'সাইজের সারি বৈধ নয় অথবা Cell-এর সংখ্যা মিলছে না।',
            'Row IDs must be unique.' => 'প্রতিটি সারির ID আলাদা হতে হবে।',
            'Cell must be text of at most 120 characters.' => 'Cell-এর লেখা সর্বোচ্চ ১২০ অক্ষর হতে হবে।',
            'Choose table or cards layout.' => 'Table বা Cards Layout বেছে নিন।',
            'Specifications must be a list of at most 30 rows.' => 'বৈশিষ্ট্যের তালিকায় সর্বোচ্চ ৩০টি সারি দিন।',
            'Invalid specification row.' => 'বৈশিষ্ট্যের সারি বৈধ নয়।',
            'Specification row IDs must be unique.' => 'বৈশিষ্ট্যের প্রতিটি সারির ID আলাদা হতে হবে।',
            'Section heading must be text of at most 120 characters.' => 'সেকশনের শিরোনাম সর্বোচ্চ ১২০ অক্ষরের লেখা হতে হবে।',
            'Information items must be a list of at most 12 entries.' => 'তথ্যের তালিকায় সর্বোচ্চ ১২টি আইটেম দিন।',
            'Invalid information item.' => 'তথ্যের আইটেম বৈধ নয়।',
            'Information item IDs must be unique.' => 'তথ্যের প্রতিটি আইটেমের ID আলাদা হতে হবে।',
            'Unsanitized <script> tags are strictly forbidden in HTML block.' => 'HTML block-এ <script> ট্যাগ অনুমোদিত নয়।',
            'Dangerous HTML embedding tags (iframe, object, embed, applet, meta, link) are strictly forbidden in HTML block.' => 'HTML block-এ বিপজ্জনক embedding ট্যাগ (iframe, object, embed, applet, meta, link) অনুমোদিত নয়।',
            'Inline JavaScript event handlers (e.g. onerror, onclick) are strictly forbidden in HTML block.' => 'HTML block-এ inline JavaScript event handler (যেমন onerror, onclick) অনুমোদিত নয়।',
            'JavaScript and executable URI schemes are strictly forbidden in HTML block.' => 'HTML block-এ JavaScript ও executable URI scheme অনুমোদিত নয়।',
            'Unsafe CSS expression, external @import, or script vector detected in custom CSS.' => 'Custom CSS-এ অনিরাপদ expression, বাহ্যিক @import বা script পাওয়া গেছে।',
            'Fixed or sticky position overlays are strictly forbidden in custom CSS.' => 'Custom CSS-এ fixed বা sticky position overlay অনুমোদিত নয়।',
            'Style keys must be strings.' => 'Style key অবশ্যই string হতে হবে।',
            'Nested responsive style blocks are not permitted.' => 'Nested responsive style block অনুমোদিত নয়।',
            'Pre-load products flag must be true or false.' => 'আগে থেকে পণ্য বাছাইয়ের মান অবশ্যই true বা false হতে হবে।',
            'Invalid empty checkout text.' => 'খালি চেকআউটের লেখা বৈধ নয়।',
            'Product section target must be a safe anchor or URL.' => 'পণ্য সেকশনের লিংক অবশ্যই নিরাপদ anchor বা URL হতে হবে।',
            'Container width must be contained, boxed, or full.' => 'Container width অবশ্যই contained, boxed বা full হতে হবে।',
            'Grid column template contains invalid characters.' => 'Grid column template-এ অবৈধ অক্ষর আছে।',
            'Anchor ID must be a string.' => 'Anchor ID অবশ্যই লেখা (string) হতে হবে।',
            'Entrance animation must be one of the approved presets.' => 'Entrance animation অবশ্যই অনুমোদিত preset-এর একটি হতে হবে।',
            'Responsive styles must be an object.' => 'Responsive styles অবশ্যই object হতে হবে।',
            'Responsive device must be tablet or mobile.' => 'Responsive device অবশ্যই tablet বা mobile হতে হবে।',
            'Responsive style overrides must be an object.' => 'Responsive style override অবশ্যই object হতে হবে।',
            'Nested element style blocks are not permitted here.' => 'এখানে nested element style block অনুমোদিত নয়।',
            'Element styles must be an object.' => 'Element styles অবশ্যই object হতে হবে।',
            'Invalid inner element style key.' => 'ভেতরের element style key বৈধ নয়।',
            'Inner element styles must be an object.' => 'ভেতরের element styles অবশ্যই object হতে হবে।',
            'Block self alignment must be left, center or right.' => 'Block self alignment অবশ্যই left, center বা right হতে হবে।',
            'Unsanitized <script> tags are strictly forbidden in page builder content.' => 'Page builder content-এ <script> ট্যাগ অনুমোদিত নয়।',
            'Dangerous HTML embedding tags are strictly forbidden in page builder content.' => 'Page builder content-এ বিপজ্জনক HTML embedding ট্যাগ অনুমোদিত নয়।',
            'Inline JavaScript event handlers (e.g. onerror, onclick) are strictly forbidden.' => 'Inline JavaScript event handler (যেমন onerror, onclick) অনুমোদিত নয়।',
            'JavaScript and VBScript execution URIs are strictly forbidden.' => 'JavaScript ও VBScript execution URI অনুমোদিত নয়।',
        ];
        if (isset($fixed[$message])) {
            return $fixed[$message];
        }
        if (preg_match('/^Text must be at most (\d+) characters\.$/', $message, $match)) {
            return "লেখা সর্বোচ্চ {$match[1]} অক্ষরের হতে হবে।";
        }
        if (preg_match('/^Block at (blocks(?:\.\d+|\.children)*) must (be an object|have a valid string ID)\.$/', $message, $match)) {
            return $match[2] === 'be an object' ? "{$match[1]}-এর block অবশ্যই object হতে হবে।" : "{$match[1]}-এর block-এ বৈধ string ID থাকতে হবে।";
        }
        if (preg_match('/^Block nesting depth exceeds maximum permitted limit of (\d+) levels\.$/', $message, $match)) {
            return "Block nesting সর্বোচ্চ {$match[1]} স্তর হতে পারে।";
        }
        if (preg_match("/^Block type '(.*)' is not recognized or permitted\. Must be one of the approved registry types\.$/s", $message, $match)) {
            return "Block type '{$match[1]}' অনুমোদিত বা পরিচিত নয়। অনুমোদিত registry type ব্যবহার করুন।";
        }
        if (preg_match("/^Disallowed CSS property '(.*)'\. Only approved styling properties are permitted\.$/s", $message, $match)) {
            return "CSS property '{$match[1]}' অনুমোদিত নয়। শুধু অনুমোদিত styling property ব্যবহার করুন।";
        }
        if (preg_match("/^CSS property '(.*)' must have a scalar value\.$/s", $message, $match)) {
            return "CSS property '{$match[1]}'-এ scalar মান দিতে হবে।";
        }
        if (preg_match("/^Unsafe CSS expression, import, or script vector detected in property '(.*)'\.$/s", $message, $match)) {
            return "Property '{$match[1]}'-এ অনিরাপদ CSS expression, import বা script পাওয়া গেছে।";
        }
        if (preg_match("/^Disallowed URL protocol '([a-z0-9+.-]+):'\. Only http, https, tel, mailto, and internal anchors are permitted\.$/", $message, $match)) {
            return "URL protocol '{$match[1]}:' অনুমোদিত নয়। শুধু http, https, tel, mailto ও internal anchor ব্যবহার করুন।";
        }
        if (preg_match("/^CSS 'position: (fixed|sticky|absolute)' overlays are strictly prohibited on '(.*)'\. Fixed positioning is reserved exclusively for StickyBarBlock\.$/s", $message, $match)) {
            return "'{$match[2]}'-এ CSS position: {$match[1]} overlay অনুমোদিত নয়। Fixed positioning শুধু StickyBarBlock-এর জন্য সংরক্ষিত।";
        }
        if (preg_match("/^z-index value '(.*)' exceeds maximum permitted limit of (\d+) to prevent clickjacking overlays\.$/s", $message, $match)) {
            return "Clickjacking প্রতিরোধে z-index মান '{$match[1]}' সর্বোচ্চ {$match[2]} হতে পারে।";
        }

        return $message;
    }
}
