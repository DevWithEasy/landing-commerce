<?php

declare(strict_types=1);

namespace App\Support;

use Illuminate\Http\Request;

trait AdminValidationLanguage
{
    private function usesBengaliAdminLanguage(?Request $request = null): bool
    {
        return ($request ?? $this)->cookie('admin_language') === 'bn';
    }

    /** @return array<string, string|array<string, string>> */
    private function adminValidationMessages(?Request $request = null): array
    {
        if (! $this->usesBengaliAdminLanguage($request)) {
            return [];
        }

        return [
            'required' => ':attribute দেওয়া আবশ্যক।',
            'required_without' => ':values না থাকলে :attribute দিতে হবে।',
            'url' => ':attribute অবশ্যই বৈধ URL হতে হবে।',
            'email' => ':attribute অবশ্যই বৈধ ইমেইল ঠিকানা হতে হবে।',
            'string' => ':attribute অবশ্যই টেক্সট হতে হবে।',
            'numeric' => ':attribute অবশ্যই সংখ্যা হতে হবে।',
            'integer' => ':attribute অবশ্যই পূর্ণসংখ্যা হতে হবে।',
            'boolean' => ':attribute-এর মান বৈধ নয়।',
            'array' => ':attribute অবশ্যই তালিকা হতে হবে।',
            'list' => ':attribute অবশ্যই ক্রমানুসারে তালিকা হতে হবে।',
            'not_regex' => ':attribute-এর বিন্যাস বৈধ নয়।',
            'distinct' => ':attribute-এর মান পুনরাবৃত্তি করা যাবে না।',
            'file' => ':attribute অবশ্যই একটি ফাইল হতে হবে।',
            'mimes' => ':attribute অবশ্যই :values ধরনের ফাইল হতে হবে।',
            'in' => 'নির্বাচিত :attribute বৈধ নয়।',
            'exists' => 'নির্বাচিত :attribute পাওয়া যায়নি।',
            'unique' => ':attribute ইতিমধ্যে ব্যবহৃত হয়েছে।',
            'regex' => ':attribute-এর বিন্যাস বৈধ নয়।',
            'alpha_dash' => ':attribute-এ শুধু অক্ষর, সংখ্যা, ড্যাশ ও আন্ডারস্কোর ব্যবহার করুন।',
            'min' => [
                'numeric' => ':attribute কমপক্ষে :min হতে হবে।',
                'file' => ':attribute কমপক্ষে :min কিলোবাইট হতে হবে।',
                'string' => ':attribute কমপক্ষে :min অক্ষরের হতে হবে।',
                'array' => ':attribute-এ কমপক্ষে :minটি আইটেম থাকতে হবে।',
            ],
            'max' => [
                'numeric' => ':attribute সর্বোচ্চ :max হতে পারবে।',
                'file' => ':attribute সর্বোচ্চ :max কিলোবাইট হতে পারবে।',
                'string' => ':attribute সর্বোচ্চ :max অক্ষরের হতে পারবে।',
                'array' => ':attribute-এ সর্বোচ্চ :maxটি আইটেম থাকতে পারবে।',
            ],
        ];
    }

    /** @return array<string, string> */
    private function adminValidationAttributes(?Request $request = null): array
    {
        if (! $this->usesBengaliAdminLanguage($request)) {
            return [];
        }

        return [
            'name' => 'নাম', 'title' => 'পণ্যের নাম', 'slug' => 'স্লাগ', 'description' => 'বিবরণ',
            'regular_price' => 'নিয়মিত মূল্য', 'sale_price' => 'বিক্রয় মূল্য', 'status' => 'অবস্থা',
            'has_variants' => 'ভ্যারিয়েন্টের বিকল্প', 'stock_quantity' => 'স্টকের পরিমাণ', 'manage_stock' => 'স্টক হিসাবের বিকল্প',
            'combo_pack_size' => 'কম্বো প্যাকের সংখ্যা', 'combo_colors' => 'কম্বোর রঙ', 'combo_colors.*.name' => 'রঙের নাম',
            'combo_colors.*.image_url' => 'রঙের ছবির লিংক', 'combo_color_images' => 'রঙের ছবিগুলো', 'combo_color_images.*' => 'রঙের ছবি',
            'combo_sizes' => 'কম্বোর সাইজ', 'combo_sizes.*' => 'কম্বোর সাইজ', 'category_ids' => 'ক্যাটাগরি', 'category_ids.*' => 'ক্যাটাগরি',
            'variant_matrix_attributes' => 'ভ্যারিয়েন্ট অ্যাট্রিবিউট', 'variant_matrix_attributes.*' => 'ভ্যারিয়েন্ট অ্যাট্রিবিউট',
            'variants' => 'ভ্যারিয়েন্ট', 'variants.*.id' => 'ভ্যারিয়েন্ট আইডি', 'variants.*.name' => 'ভ্যারিয়েন্টের নাম',
            'variants.*.sku' => 'ভ্যারিয়েন্টের SKU', 'variants.*.attributes' => 'ভ্যারিয়েন্ট অ্যাট্রিবিউট',
            'variants.*.regular_price' => 'ভ্যারিয়েন্টের নিয়মিত মূল্য', 'variants.*.sale_price' => 'ভ্যারিয়েন্টের বিক্রয় মূল্য',
            'variants.*.stock_quantity' => 'ভ্যারিয়েন্টের স্টক', 'variants.*.manage_stock' => 'ভ্যারিয়েন্টের স্টক হিসাব',
            'featured_image' => 'প্রধান ছবি', 'featured_library_path' => 'প্রধান ছবির পথ', 'images' => 'ছবি', 'images.*' => 'ছবি',
            'gallery_library_paths' => 'গ্যালারির ছবির পথ', 'gallery_library_paths.*' => 'গ্যালারির ছবির পথ',
            'variant_images' => 'ভ্যারিয়েন্টের ছবি', 'variant_images.*' => 'ভ্যারিয়েন্টের ছবি', 'remove_variant_images' => 'সরানোর ছবি',
            'remove_variant_images.*' => 'সরানোর ছবির আইডি', 'parent_id' => 'মূল ক্যাটাগরি', 'sort_order' => 'সাজানোর ক্রম',
            'is_active' => 'সক্রিয় অবস্থা', 'image' => 'ছবি', 'image_path' => 'ছবির পথ', 'remove_image' => 'ছবি সরানোর বিকল্প',
            'items' => 'ছবি', 'items.*' => 'নির্বাচিত ছবি', 'attributes' => 'অ্যাট্রিবিউট', 'attributes.*' => 'অ্যাট্রিবিউট',
            'instructions' => 'গ্রাহকের জন্য নির্দেশনা', 'account_number' => 'অ্যাকাউন্ট নম্বর',
            'is_online' => 'অনলাইন পেমেন্টের অবস্থা', 'requires_transaction_id' => 'ট্রানজ্যাকশন আইডির প্রয়োজনীয়তা',
            'code' => 'কোড', 'zone_code' => 'ডেলিভারি এলাকা', 'shipping_zone_id' => 'ডেলিভারি এলাকা',
            'rate' => 'ডেলিভারি ফি', 'delivery_time' => 'আনুমানিক ডেলিভারি সময়', 'is_default' => 'ডিফল্ট অবস্থা',
            'recipient_name' => 'প্রাপকের নাম', 'recipient_phone' => 'প্রাপকের ফোন',
            'recipient_address' => 'প্রাপকের ঠিকানা', 'cod_amount' => 'COD সংগ্রহের পরিমাণ', 'note' => 'ডেলিভারি নোট', 'weight' => 'পার্সেলের ওজন',
            'order_ids' => 'অর্ডার', 'order_ids.*' => 'অর্ডার', 'comment' => 'মন্তব্য',
            'scope' => 'প্রযোজ্য ক্ষেত্র', 'landing_page_id' => 'ল্যান্ডিং পেজ', 'mode' => 'ফিল্ডের উৎস',
            'fields' => 'চেকআউট ফিল্ড', 'fields.*' => 'চেকআউট ফিল্ড', 'fields.*.id' => 'ফিল্ডের আইডি',
            'fields.*.type' => 'ফিল্ডের ধরন', 'fields.*.label' => 'ফিল্ডের লেবেল', 'fields.*.placeholder' => 'ফিল্ডের প্লেসহোল্ডার',
            'fields.*.required' => 'ফিল্ডের আবশ্যক অবস্থা', 'fields.*.options' => 'ড্রপডাউনের বিকল্প', 'fields.*.options.*' => 'ড্রপডাউনের বিকল্প',
        ];
    }

    private function adminHierarchyMessage(string $message): string
    {
        if (! $this->usesBengaliAdminLanguage()) {
            return $message;
        }

        return match ($message) {
            'A category cannot be its own parent.' => 'কোনো ক্যাটাগরি নিজের মূল ক্যাটাগরি হতে পারে না।',
            'Selected parent category does not exist.' => 'নির্বাচিত মূল ক্যাটাগরি পাওয়া যায়নি।',
            'Categories support a maximum of 2 levels (Parent -> Subcategory). A subcategory cannot have child categories.' => 'ক্যাটাগরি সর্বোচ্চ দুই স্তরের হতে পারে। সাবক্যাটাগরির অধীনে আরেকটি ক্যাটাগরি রাখা যায় না।',
            'Cannot set a child category as the parent category.' => 'সাবক্যাটাগরিকে মূল ক্যাটাগরি করা যায় না।',
            default => $message,
        };
    }
}
