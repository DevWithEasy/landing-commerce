<?php

declare(strict_types=1);

namespace App\Modules\Settings\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Catalog\Models\Category;
use App\Modules\Media\Services\MediaLibraryService;
use App\Modules\PageBuilder\Models\LandingPage;
use App\Modules\PageBuilder\Models\PolicyPage;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Settings\Support\HeaderFooterConfig;
use App\Support\AdminValidationLanguage;
use Closure;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class HeaderFooterController extends Controller
{
    use AdminValidationLanguage;

    public function __construct(private readonly SettingsService $settings, private readonly MediaLibraryService $media) {}

    public function edit(): Response
    {
        Gate::authorize('manage-appearance');

        return Inertia::render('Admin/Appearance/HeaderFooter', [
            'headerConfig' => $this->settings->getHeaderConfig(),
            'footerConfig' => $this->settings->getFooterConfig(),
            'defaultHeaderConfig' => HeaderFooterConfig::sanitizeHeaderConfig([], $this->settings),
            'defaultFooterConfig' => HeaderFooterConfig::sanitizeFooterConfig([], $this->settings),
            'categories' => Category::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'slug']),
            'landingPages' => LandingPage::query()->where('status', 'published')->orderBy('title')->get(['id', 'title', 'slug']),
            'policyPages' => PolicyPage::query()->where('is_published', true)->orderBy('title')->get(['id', 'title', 'slug']),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        Gate::authorize('manage-appearance');
        $bn = $this->usesBengaliAdminLanguage($request);
        $safeUrl = static function (string $attribute, mixed $value, Closure $fail) use ($bn): void {
            if (is_string($value) && $value !== '' && HeaderFooterConfig::sanitizeSafeUrl($value) !== $value) {
                $fail($bn ? 'নিরাপদ ও বৈধ URL দিন।' : 'Enter a safe, valid URL.');
            }
        };
        $safeImage = function (string $attribute, mixed $value, Closure $fail) use ($bn): void {
            if ($value === null || $value === '') {
                return;
            }
            if (! is_string($value) || ! $this->isVerifiedMediaImage($value)) {
                $fail($bn ? 'মিডিয়া লাইব্রেরি থেকে একটি বৈধ JPEG, PNG বা WebP ছবি বাছুন।' : 'Choose a valid JPEG, PNG or WebP image from the media library.');
            }
        };
        $saveHeader = $request->has('saveHeader') ? $request->boolean('saveHeader') : true;
        $saveFooter = $request->has('saveFooter') ? $request->boolean('saveFooter') : true;
        $color = ['sometimes', 'required', 'string', 'regex:/\A#(?:[a-fA-F0-9]{3}|[a-fA-F0-9]{6})\z/'];
        $url = ['nullable', 'string', 'max:2048', $safeUrl];
        $image = ['nullable', 'string', 'max:2048', $safeImage];
        $rules = [
            'saveHeader' => ['sometimes', 'boolean'],
            'saveFooter' => ['sometimes', 'boolean'],
        ];
        if ($saveHeader) {
            $rules += [
                'headerConfig' => ['required', 'array:layout_preset,sticky_enabled,announcement,branding,elements,colors,menu_items'],
                'headerConfig.layout_preset' => ['sometimes', 'required', 'in:classic_two_row,clean_single_row,centered_logo'],
                'headerConfig.sticky_enabled' => ['sometimes', 'required', 'boolean'],
                'headerConfig.announcement' => ['sometimes', 'required', 'array:enabled,text,link_url,bg_color,text_color'],
                'headerConfig.announcement.enabled' => ['sometimes', 'required', 'boolean'],
                'headerConfig.announcement.text' => ['nullable', 'string', 'max:240'],
                'headerConfig.announcement.link_url' => $url,
                'headerConfig.announcement.bg_color' => $color,
                'headerConfig.announcement.text_color' => $color,
                'headerConfig.branding' => ['sometimes', 'required', 'array:logo_url,logo_size,show_store_name'],
                'headerConfig.branding.logo_url' => $image,
                'headerConfig.branding.logo_size' => ['sometimes', 'required', 'in:sm,md,lg'],
                'headerConfig.branding.show_store_name' => ['sometimes', 'required', 'boolean'],
                'headerConfig.elements' => ['sometimes', 'required', 'array:show_categories_dropdown,show_search,show_hotline,show_wishlist,show_account,show_cart,show_mobile_bottom_bar'],
                'headerConfig.colors' => ['sometimes', 'required', 'array:bg_color,text_color,nav_bg_color,nav_text_color,border_color'],
                'headerConfig.menu_items' => ['sometimes', 'array', 'list', 'max:12'],
                'headerConfig.menu_items.*' => ['required', 'array:id,label,link_type,url,ref_id,open_in_new_tab,visible'],
                'headerConfig.menu_items.*.id' => ['required', 'string', 'regex:/\A[a-zA-Z0-9_-]{1,80}\z/'],
                'headerConfig.menu_items.*.label' => ['required', 'string', 'max:120'],
                'headerConfig.menu_items.*.link_type' => ['required', 'in:custom,shop,track_order,category,landing_page,policy_page'],
                'headerConfig.menu_items.*.url' => $url,
                'headerConfig.menu_items.*.ref_id' => ['nullable', 'integer', 'min:1'],
                'headerConfig.menu_items.*.open_in_new_tab' => ['sometimes', 'required', 'boolean'],
                'headerConfig.menu_items.*.visible' => ['sometimes', 'required', 'boolean'],
            ];
            foreach (['show_categories_dropdown', 'show_search', 'show_hotline', 'show_wishlist', 'show_account', 'show_cart', 'show_mobile_bottom_bar'] as $key) {
                $rules['headerConfig.elements.'.$key] = ['sometimes', 'required', 'boolean'];
            }
            foreach (['bg_color', 'text_color', 'nav_bg_color', 'nav_text_color', 'border_color'] as $key) {
                $rules['headerConfig.colors.'.$key] = $color;
            }
        }
        if ($saveFooter) {
            $rules += [
                'footerConfig' => ['required', 'array:columns_count,columns,social_links,bottom_bar,colors'],
                'footerConfig.columns_count' => ['sometimes', 'required', 'integer', 'in:2,3,4'],
                'footerConfig.columns' => ['sometimes', 'required', 'array', 'list', 'min:2', 'max:4'],
                'footerConfig.columns.*' => ['required', 'array:id,type,title,visible,show_logo,description,show_social_links,links,address,phone,email,hours,image_url,image_alt,image_link_url,caption'],
                'footerConfig.columns.*.id' => ['required', 'string', 'regex:/\A[a-zA-Z0-9_-]{1,80}\z/'],
                'footerConfig.columns.*.type' => ['required', 'in:about,links,contact,image_banner'],
                'footerConfig.columns.*.title' => ['nullable', 'string', 'max:120'],
                'footerConfig.columns.*.visible' => ['sometimes', 'required', 'boolean'],
                'footerConfig.columns.*.show_logo' => ['sometimes', 'required', 'boolean'],
                'footerConfig.columns.*.show_social_links' => ['sometimes', 'required', 'boolean'],
                'footerConfig.columns.*.description' => ['nullable', 'string', 'max:1000'],
                'footerConfig.columns.*.address' => ['nullable', 'string', 'max:300'],
                'footerConfig.columns.*.phone' => ['nullable', 'string', 'max:60'],
                'footerConfig.columns.*.email' => ['nullable', 'string', 'max:254'],
                'footerConfig.columns.*.hours' => ['nullable', 'string', 'max:150'],
                'footerConfig.columns.*.image_url' => $image,
                'footerConfig.columns.*.image_alt' => ['nullable', 'string', 'max:180'],
                'footerConfig.columns.*.image_link_url' => $url,
                'footerConfig.columns.*.caption' => ['nullable', 'string', 'max:300'],
                'footerConfig.columns.*.links' => ['sometimes', 'array', 'list', 'max:10'],
                'footerConfig.columns.*.links.*' => ['required', 'array:id,label,url,open_in_new_tab'],
                'footerConfig.columns.*.links.*.id' => ['required', 'string', 'regex:/\A[a-zA-Z0-9_-]{1,80}\z/'],
                'footerConfig.columns.*.links.*.label' => ['required', 'string', 'max:120'],
                'footerConfig.columns.*.links.*.url' => $url,
                'footerConfig.columns.*.links.*.open_in_new_tab' => ['sometimes', 'required', 'boolean'],
                'footerConfig.social_links' => ['sometimes', 'required', 'array:facebook,instagram,youtube,tiktok,whatsapp'],
                'footerConfig.bottom_bar' => ['sometimes', 'required', 'array:copyright_text,show_policy_links'],
                'footerConfig.bottom_bar.copyright_text' => ['nullable', 'string', 'max:300'],
                'footerConfig.bottom_bar.show_policy_links' => ['sometimes', 'required', 'boolean'],
                'footerConfig.colors' => ['sometimes', 'required', 'array:bg_color,heading_color,text_color,link_hover_color,border_color'],
            ];
            foreach (['bg_color', 'heading_color', 'text_color', 'link_hover_color', 'border_color'] as $key) {
                $rules['footerConfig.colors.'.$key] = $color;
            }
            foreach (['facebook', 'instagram', 'youtube', 'tiktok', 'whatsapp'] as $key) {
                $rules['footerConfig.social_links.'.$key] = $url;
            }
        }
        $validated = $request->validate($rules, $this->adminValidationMessages($request));
        $header = $saveHeader ? HeaderFooterConfig::sanitizeHeaderConfig($validated['headerConfig'], $this->settings) : null;
        $footer = $saveFooter ? HeaderFooterConfig::sanitizeFooterConfig($validated['footerConfig'], $this->settings) : null;
        DB::transaction(function () use ($header, $footer, $saveHeader, $saveFooter): void {
            if ($saveHeader && $header !== null) {
                $this->settings->set('storefront.header_config', json_encode($header, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), 'appearance');
            }
            if ($saveFooter && $footer !== null) {
                $this->settings->set('storefront.footer_config', json_encode($footer, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE), 'appearance');
            }
        });

        return back()->with('success', $bn ? 'হেডার ও ফুটারের সেটিংস সংরক্ষিত হয়েছে।' : 'Header and footer settings saved.');
    }

    public function reset(Request $request): RedirectResponse
    {
        Gate::authorize('manage-appearance');
        $validated = $request->validate(['target' => ['required', 'in:header,footer,both']], $this->adminValidationMessages($request));
        DB::transaction(function () use ($validated): void {
            if (in_array($validated['target'], ['header', 'both'], true)) {
                $this->settings->forget('storefront.header_config');
            }
            if (in_array($validated['target'], ['footer', 'both'], true)) {
                $this->settings->forget('storefront.footer_config');
            }
        });

        return back()->with('success', $this->usesBengaliAdminLanguage($request) ? 'নির্বাচিত সেটিংস ডিফল্টে ফিরিয়ে আনা হয়েছে।' : 'Selected settings reset to defaults.');
    }

    /** Only URLs produced for existing, referenced public-disk raster files are accepted. */
    private function isVerifiedMediaImage(string $url): bool
    {
        if (HeaderFooterConfig::sanitizeSafeUrl($url) !== $url) {
            return false;
        }
        $path = $this->media->extractStorageFilePath($url);
        if ($path === '' || preg_match('~(?:^|/)\.\.?(/|$)|[\\\\?#%]~', $path) || ! preg_match('/\.(?:jpe?g|png|webp)\z/i', $path)) {
            return false;
        }
        try {
            $disk = Storage::disk('public');
            if ($disk->url($path) !== $url || ! $disk->exists($path) || ! $this->media->isFilePathReferenced($path)) {
                return false;
            }

            return in_array($disk->mimeType($path), ['image/jpeg', 'image/png', 'image/webp'], true);
        } catch (Throwable) {
            return false;
        }
    }
}
