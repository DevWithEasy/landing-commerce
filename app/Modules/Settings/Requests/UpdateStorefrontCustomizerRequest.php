<?php

declare(strict_types=1);

namespace App\Modules\Settings\Requests;

use App\Modules\Settings\Support\HeaderFooterConfig;
use App\Modules\Settings\Support\HomepageSections;
use App\Modules\Settings\Support\StorefrontCustomizerConfig;
use App\Support\AdminValidationLanguage;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateStorefrontCustomizerRequest extends FormRequest
{
    use AdminValidationLanguage;

    public function authorize(): bool
    {
        return Gate::allows('manage-appearance');
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $rules = ['section' => ['required', 'in:product_card,homepage,product_checkout,all']];
        $section = $this->input('section');
        $bool = ['sometimes', 'required', 'boolean'];
        $color = ['sometimes', 'required', 'string', 'regex:/\A#(?:[a-fA-F0-9]{3}|[a-fA-F0-9]{6})\z/'];
        if (in_array($section, ['product_card', 'all'], true)) {
            $rules += [
                'productCardConfig' => ['required', 'array:card_variant,card_style,image_aspect,hover_zoom,border_radius,text_align,desktop_columns,mobile_columns,show_discount_badge,show_stock_badge,show_category,show_wishlist,button_mode,button_style,desktop_button_layout,mobile_button_layout,add_to_cart_label,order_now_label,out_of_stock_label,colors'],
                'productCardConfig.card_style' => ['sometimes', 'required', 'in:bordered,shadow,minimal'],
                'productCardConfig.image_aspect' => ['sometimes', 'required', 'in:1/1,4/5,4/3'],
                'productCardConfig.border_radius' => ['sometimes', 'required', 'in:none,md,xl,2xl'],
                'productCardConfig.text_align' => ['sometimes', 'required', 'in:left,center'],
                'productCardConfig.desktop_columns' => ['sometimes', 'required', 'integer', 'in:3,4,5'],
                'productCardConfig.mobile_columns' => ['sometimes', 'required', 'integer', 'in:1,2'],
                'productCardConfig.button_mode' => ['sometimes', 'required', 'in:icon_cart,add_to_cart,order_now,both,none'],
                'productCardConfig.button_style' => ['sometimes', 'required', 'in:solid,outline'],
                'productCardConfig.desktop_button_layout' => ['sometimes', 'required', 'in:same_row,two_rows'],
                'productCardConfig.mobile_button_layout' => ['sometimes', 'required', 'in:same_row,two_rows'],
                'productCardConfig.colors' => ['sometimes', 'required', 'array:card_bg,card_border,title_color,sale_price_color,regular_price_color,badge_bg,badge_text,button_bg,button_text,secondary_button_bg,secondary_button_text'],
            ];
            $rules['productCardConfig.card_variant'] = ['sometimes', 'required', Rule::in(StorefrontCustomizerConfig::LAYOUT_CHOICES['card_variant'])];
            foreach (['hover_zoom', 'show_discount_badge', 'show_stock_badge', 'show_category', 'show_wishlist'] as $key) {
                $rules['productCardConfig.'.$key] = $bool;
            }
            foreach (['add_to_cart_label', 'order_now_label', 'out_of_stock_label'] as $key) {
                $rules['productCardConfig.'.$key] = ['nullable', 'string', 'max:120'];
            }
            foreach (['card_bg', 'card_border', 'title_color', 'sale_price_color', 'regular_price_color', 'badge_bg', 'badge_text', 'button_bg', 'button_text', 'secondary_button_bg', 'secondary_button_text'] as $key) {
                $rules['productCardConfig.colors.'.$key] = $color;
            }
        }
        if (in_array($section, ['homepage', 'all'], true)) {
            $rules += [
                'homepageConfig' => ['required', 'array:hero_layout,category_layout,promo_layout,section_heading_style,trust_layout,sections,trust_badges'],
                'homepageConfig.sections' => ['sometimes', 'array', 'list', 'max:'.HomepageSections::MAX_TOTAL],
                'homepageConfig.sections.*' => ['required', 'array:'.implode(',', HomepageSections::FIELDS)],
                'homepageConfig.sections.*.key' => ['required', Rule::in([...HomepageSections::BUILT_IN, ...HomepageSections::ADDED])],
                'homepageConfig.sections.*.id' => ['nullable', 'string', 'regex:'.HomepageSections::ID_PATTERN],
                'homepageConfig.sections.*.source' => ['sometimes', 'required', Rule::in(HomepageSections::SOURCES)],
                'homepageConfig.sections.*.category_id' => ['nullable', 'integer', 'min:1'],
                'homepageConfig.sections.*.limit' => ['sometimes', 'required', 'integer', Rule::in(HomepageSections::LIMITS)],
                'homepageConfig.sections.*.image_url' => ['nullable', 'string', 'max:2048'],
                'homepageConfig.sections.*.link_url' => ['nullable', 'string', 'max:2048'],
                'homepageConfig.sections.*.enabled' => $bool,
                'homepageConfig.sections.*.title' => ['nullable', 'string', 'max:160'],
                'homepageConfig.sections.*.subtitle' => ['nullable', 'string', 'max:300'],
                'homepageConfig.sections.*.view_all_label' => ['nullable', 'string', 'max:120'],
                'homepageConfig.trust_badges' => ['sometimes', 'array', 'list', 'max:4'],
                'homepageConfig.trust_badges.*' => ['required', 'array:id,icon,title,subtitle,visible'],
                'homepageConfig.trust_badges.*.id' => ['required', 'string', 'distinct', 'regex:/\A[a-zA-Z0-9_-]{1,80}\z/'],
                'homepageConfig.trust_badges.*.icon' => ['required', 'in:truck,shield,refresh,headphones'],
                'homepageConfig.trust_badges.*.title' => ['nullable', 'string', 'max:120'],
                'homepageConfig.trust_badges.*.subtitle' => ['nullable', 'string', 'max:200'],
                'homepageConfig.trust_badges.*.visible' => $bool,
            ];
            foreach (['hero_layout', 'category_layout', 'promo_layout', 'section_heading_style', 'trust_layout'] as $key) {
                $rules['homepageConfig.'.$key] = ['sometimes', 'required', Rule::in(StorefrontCustomizerConfig::LAYOUT_CHOICES[$key])];
            }
        }
        if (in_array($section, ['product_checkout', 'all'], true)) {
            $rules += [
                'productCheckoutConfig' => ['required', 'array:shop,product_detail,checkout'],
                'productCheckoutConfig.shop' => ['sometimes', 'required', 'array:shop_layout,shop_hero_style,default_view'],
                'productCheckoutConfig.product_detail' => ['sometimes', 'required', 'array:detail_layout,tabs_style,show_delivery_box,show_return_policy,show_wishlist_button,show_whatsapp_order,show_related_products,add_to_cart_label,order_now_label,whatsapp_order_label,related_title,colors'],
                'productCheckoutConfig.product_detail.colors' => ['sometimes', 'required', 'array:primary_btn_bg,primary_btn_text,secondary_btn_bg,secondary_btn_text,whatsapp_btn_bg,whatsapp_btn_text'],
                'productCheckoutConfig.checkout' => ['sometimes', 'required', 'array:checkout_layout,page_title,page_subtitle,submit_button_label,submit_button_bg,submit_button_text,show_trust_note,trust_note_text'],
            ];
            foreach (['shop_layout', 'shop_hero_style', 'default_view'] as $key) {
                $rules['productCheckoutConfig.shop.'.$key] = ['sometimes', 'required', Rule::in(StorefrontCustomizerConfig::LAYOUT_CHOICES[$key])];
            }
            foreach (['detail_layout', 'tabs_style'] as $key) {
                $rules['productCheckoutConfig.product_detail.'.$key] = ['sometimes', 'required', Rule::in(StorefrontCustomizerConfig::LAYOUT_CHOICES[$key])];
            }
            $rules['productCheckoutConfig.checkout.checkout_layout'] = ['sometimes', 'required', Rule::in(StorefrontCustomizerConfig::LAYOUT_CHOICES['checkout_layout'])];
            foreach (['show_delivery_box', 'show_return_policy', 'show_wishlist_button', 'show_whatsapp_order', 'show_related_products'] as $key) {
                $rules['productCheckoutConfig.product_detail.'.$key] = $bool;
            }
            foreach (['add_to_cart_label' => 120, 'order_now_label' => 120, 'whatsapp_order_label' => 120, 'related_title' => 160] as $key => $max) {
                $rules['productCheckoutConfig.product_detail.'.$key] = ['nullable', 'string', 'max:'.$max];
            }
            foreach (['primary_btn_bg', 'primary_btn_text', 'secondary_btn_bg', 'secondary_btn_text', 'whatsapp_btn_bg', 'whatsapp_btn_text'] as $key) {
                $rules['productCheckoutConfig.product_detail.colors.'.$key] = $color;
            }
            foreach (['page_title' => 160, 'page_subtitle' => 300, 'submit_button_label' => 120, 'trust_note_text' => 300] as $key => $max) {
                $rules['productCheckoutConfig.checkout.'.$key] = ['nullable', 'string', 'max:'.$max];
            }
            foreach (['submit_button_bg', 'submit_button_text'] as $key) {
                $rules['productCheckoutConfig.checkout.'.$key] = $color;
            }
            $rules['productCheckoutConfig.checkout.show_trust_note'] = $bool;
        }

        return $rules;
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $sections = $this->input('homepageConfig.sections');
            if (! in_array($this->input('section'), ['homepage', 'all'], true) || ! is_array($sections)) {
                return;
            }
            $bn = $this->usesBengaliAdminLanguage();
            $fail = static fn (int|string $index, string $field, string $en, string $bangla) => $validator->errors()->add("homepageConfig.sections.{$index}.{$field}", $bn ? $bangla : $en);
            $seen = [];
            foreach ($sections as $index => $section) {
                $key = is_array($section) ? ($section['key'] ?? null) : null;
                if (! is_string($key)) {
                    continue;
                }
                $added = in_array($key, HomepageSections::ADDED, true);
                $identity = $added ? ($section['id'] ?? null) : $key;
                if (! is_string($identity) || $identity === '') {
                    $fail($index, 'id', 'This section has no id. Delete it and add it again.', 'এই সেকশনের আইডি নেই। মুছে আবার যোগ করুন।');

                    continue;
                }
                $seen[$added ? 'id:'.$identity : $identity][] = $index;
                if (isset($section['layout'], HomepageSections::LAYOUTS[$key]) && ! in_array($section['layout'], HomepageSections::LAYOUTS[$key], true)) {
                    $fail($index, 'layout', 'Choose a layout from the list.', 'তালিকা থেকে একটি লেআউট বাছুন।');
                }
                if ($key === 'products' && ($section['source'] ?? null) === 'category' && empty($section['category_id'])) {
                    $fail($index, 'category_id', 'Choose which category to show.', 'কোন ক্যাটাগরি দেখাবেন তা বাছুন।');
                }
                if ($key === 'image_banner') {
                    $image = $section['image_url'] ?? '';
                    $link = $section['link_url'] ?? '';
                    if (is_string($image) && $image !== '' && HeaderFooterConfig::sanitizeImageUrl($image) !== $image) {
                        $fail($index, 'image_url', 'Use a PNG, JPG or WebP image.', 'PNG, JPG বা WebP ছবি দিন।');
                    }
                    if (is_string($link) && $link !== '' && HeaderFooterConfig::sanitizeSafeUrl($link) !== $link) {
                        $fail($index, 'link_url', 'Use a full web address, or a page address starting with /.', 'পুরো ওয়েব ঠিকানা দিন, অথবা / দিয়ে শুরু করা পেজের ঠিকানা।');
                    }
                }
            }
            foreach ($seen as $indexes) {
                foreach (count($indexes) > 1 ? $indexes : [] as $index) {
                    $fail($index, 'key', 'This section appears more than once.', 'এই সেকশনটি একাধিকবার আছে।');
                }
            }
        });
    }

    /** @return array<string, string|array<string, string>> */
    public function messages(): array
    {
        return $this->adminValidationMessages();
    }

    /** @return array<string, string> */
    public function attributes(): array
    {
        if (! $this->usesBengaliAdminLanguage()) {
            return [];
        }

        return [
            'productCardConfig.card_variant' => 'পণ্য কার্ডের ধরন', 'homepageConfig.hero_layout' => 'হিরো লেআউট',
            'homepageConfig.category_layout' => 'ক্যাটাগরি স্ট্রিপ', 'homepageConfig.promo_layout' => 'প্রমো ব্যানার লেআউট',
            'homepageConfig.section_heading_style' => 'শিরোনামের স্টাইল', 'productCheckoutConfig.shop.shop_layout' => 'শপ লেআউট',
            'productCheckoutConfig.shop.shop_hero_style' => 'শপ হেডার স্টাইল', 'productCheckoutConfig.shop.default_view' => 'ডিফল্ট ভিউ মোড',
            'productCheckoutConfig.product_detail.detail_layout' => 'পণ্য পেজের লেআউট', 'productCheckoutConfig.product_detail.tabs_style' => 'পণ্যের তথ্য প্রদর্শন',
            'productCheckoutConfig.checkout.checkout_layout' => 'চেকআউট লেআউট',
            'section' => 'বিভাগ', 'productCardConfig' => 'পণ্য কার্ড সেটিংস', 'homepageConfig' => 'হোমপেজ সেটিংস',
            'productCheckoutConfig' => 'পণ্য ও চেকআউট সেটিংস', 'productCardConfig.desktop_columns' => 'Desktop কলাম সংখ্যা',
            'productCardConfig.mobile_columns' => 'Mobile কলাম সংখ্যা', 'productCardConfig.desktop_button_layout' => 'Desktop বাটন বিন্যাস',
            'productCardConfig.mobile_button_layout' => 'Mobile বাটন বিন্যাস', 'productCardConfig.colors.*' => 'কার্ডের রং',
            'homepageConfig.sections.*.key' => 'সেকশন', 'homepageConfig.trust_layout' => 'আস্থার ব্যাজের লেআউট',
            'homepageConfig.sections.*.source' => 'পণ্যের উৎস', 'homepageConfig.sections.*.limit' => 'পণ্যের সংখ্যা', 'homepageConfig.trust_badges.*.id' => 'ব্যাজ আইডি',
            'productCheckoutConfig.checkout.submit_button_bg' => 'চেকআউট বাটনের পটভূমির রং',
        ];
    }
}
