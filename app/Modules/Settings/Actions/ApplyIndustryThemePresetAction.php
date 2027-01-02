<?php

declare(strict_types=1);

namespace App\Modules\Settings\Actions;

use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\Settings\Models\Setting;
use App\Modules\Settings\Services\SettingsService;
use App\Modules\Settings\Support\HeaderFooterConfig;
use App\Modules\Settings\Support\HomepageSections;
use App\Modules\Settings\Support\IndustryThemePresets;
use App\Modules\Settings\Support\StorefrontCustomizerConfig;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use UnexpectedValueException;

final class ApplyIndustryThemePresetAction
{
    public const SNAPSHOT_KEY = 'storefront.previous_theme_snapshot';

    /** Apply everything, only the page structure, or only colors and fonts. */
    public const SCOPES = ['all', 'layout', 'colors'];

    public const LEGACY_CAMPAIGN_KEY = 'storefront.preset_campaign_fallbacks';

    /** Only keys written by the preset are snapshotted; merchant data and unrelated theme settings are untouched. */
    public const SNAPSHOT_KEYS = [
        'theme.primary_color', 'theme.secondary_color', 'theme.accent_color', 'theme.background_color',
        'theme.text_color', 'theme.font_family', 'storefront.colors', 'storefront.header_config',
        'storefront.footer_config', 'storefront.product_card_config', 'storefront.homepage_config',
        'storefront.product_checkout_config', 'storefront.active_theme_preset', self::LEGACY_CAMPAIGN_KEY,
    ];

    public function __construct(private readonly SettingsService $settings) {}

    public function execute(string $presetId, string $scope = 'all'): void
    {
        $preset = IndustryThemePresets::find($presetId);
        if ($preset === null) {
            throw new InvalidArgumentException('Unknown industry theme preset.');
        }
        if (! in_array($scope, self::SCOPES, true)) {
            throw new InvalidArgumentException('Unknown preset scope.');
        }

        DB::transaction(function () use ($preset, $presetId, $scope): void {
            // Acquire the snapshot lock in the same order as undo before touching theme rows.
            Setting::query()->where('key', self::SNAPSHOT_KEY)->lockForUpdate()->first();
            // Preserve the actual rows (including empty values and metadata), not get() fallbacks.
            $rows = Setting::query()->whereIn('key', self::SNAPSHOT_KEYS)->orderBy('key')->lockForUpdate()->get()->keyBy('key');
            $snapshot = ['version' => 1, 'settings' => []];
            foreach (self::SNAPSHOT_KEYS as $key) {
                $row = $rows->get($key);
                $snapshot['settings'][$key] = $row === null ? ['present' => false] : [
                    'present' => true,
                    'value' => $row->getRawOriginal('value'),
                    'group' => $row->group,
                    'is_encrypted' => (bool) $row->is_encrypted,
                    'description' => $row->description,
                ];
            }

            // Capture resolved merchant content before changing colors, which are defaults for unconfigured areas.
            $resolved = $this->resolve($preset, $scope);
            $history = $this->campaignFallbackHistory();
            $lastRevisionId = (int) LandingPageRevision::query()->max('id');
            $lastCutoff = $history === [] ? 0 : $history[array_key_last($history)]['until'];
            if ($lastRevisionId > $lastCutoff) {
                $history[] = [
                    'until' => $lastRevisionId,
                    'color' => $this->settings->resolveBuilderPrimaryColor(),
                    'font' => $this->settings->resolveBuilderFontFamily(),
                ];
            }

            $this->settings->set(self::SNAPSHOT_KEY, self::encode($snapshot), 'appearance');
            if ($history !== []) {
                $this->settings->set(self::LEGACY_CAMPAIGN_KEY, self::encode($history), 'appearance');
            }
            foreach ($resolved as $key => $value) {
                if ($key !== 'storefront.colors') {
                    $this->settings->set($key, $value, str_starts_with($key, 'theme.') ? 'theme' : 'appearance');
                }
            }
            if ($scope !== 'layout') {
                $this->settings->saveStorefrontColors($preset['storefront_colors']);
            }
            if ($scope === 'all') {
                $this->settings->set('storefront.active_theme_preset', $presetId, 'appearance');
            } else {
                // A mix of two themes is the merchant's own design, not one of the presets.
                $this->settings->forget('storefront.active_theme_preset');
            }
        });
    }

    /**
     * Combine a preset's design with the merchant's own text, menus and visibility choices, without saving.
     *
     * @param  array<string, mixed>  $preset
     * @return array<string, string>
     */
    public function resolve(array $preset, string $scope = 'all'): array
    {
        $layout = $scope !== 'colors';
        $colors = $scope !== 'layout';
        $header = $this->settings->getHeaderConfig();
        $footer = $this->settings->getFooterConfig();
        $card = $this->settings->getProductCardConfig();
        $homepage = $this->settings->getHomepageConfig();
        $checkout = $this->settings->getProductCheckoutConfig();
        $detail = $preset['product_checkout']['product_detail'];
        $submitColors = array_flip(['submit_button_bg', 'submit_button_text']);
        $values = [];
        if ($layout) {
            $header['layout_preset'] = $preset['header']['layout_preset'];
            $header['sticky_enabled'] = $preset['header']['sticky_enabled'];
            $footer['columns_count'] = $preset['footer']['columns_count'];
            $card = array_replace($card, array_diff_key($preset['product_card'], ['colors' => true]));
            $homepage = array_replace($homepage, $preset['homepage']);
            $homepage['sections'] = HomepageSections::arrange($homepage['sections'], $preset);
            $checkout['shop'] = array_replace($checkout['shop'], $preset['product_checkout']['shop']);
            $checkout['product_detail'] = array_replace($checkout['product_detail'], array_diff_key($detail, ['colors' => true]));
            $checkout['checkout'] = array_replace($checkout['checkout'], array_diff_key($preset['product_checkout']['checkout'], $submitColors));
        }
        if ($colors) {
            $header['announcement'] = array_replace($header['announcement'], $preset['header']['announcement']);
            $header['colors'] = array_replace($header['colors'], $preset['header']['colors']);
            $footer['colors'] = array_replace($footer['colors'], $preset['footer']['colors']);
            $card['colors'] = array_replace($card['colors'], $preset['product_card']['colors']);
            $checkout['product_detail']['colors'] = array_replace($checkout['product_detail']['colors'], $detail['colors']);
            $checkout['checkout'] = array_replace($checkout['checkout'], array_intersect_key($preset['product_checkout']['checkout'], $submitColors));
            $values['storefront.colors'] = self::encode($preset['storefront_colors']);
            foreach ($preset['theme'] as $key => $value) {
                $values['theme.'.$key] = $value;
            }
        }

        return $values + [
            'storefront.header_config' => self::encode(HeaderFooterConfig::sanitizeHeaderConfig($header, $this->settings)),
            'storefront.footer_config' => self::encode(HeaderFooterConfig::sanitizeFooterConfig($footer, $this->settings)),
            'storefront.product_card_config' => self::encode(StorefrontCustomizerConfig::sanitizeProductCardConfig($card, $this->settings)),
            'storefront.homepage_config' => self::encode(StorefrontCustomizerConfig::sanitizeHomepageConfig($homepage)),
            'storefront.product_checkout_config' => self::encode(StorefrontCustomizerConfig::sanitizeProductCheckoutConfig($checkout, $this->settings)),
        ];
    }

    /** @return list<array{until: int, color: string}> */
    private function campaignFallbackHistory(): array
    {
        $raw = $this->settings->get(self::LEGACY_CAMPAIGN_KEY);
        if ($raw === null) {
            return [];
        }
        $history = json_decode((string) $raw, true, 512, JSON_THROW_ON_ERROR);
        if (! is_array($history) || ! array_is_list($history)) {
            throw new UnexpectedValueException('Invalid campaign fallback history.');
        }
        $previous = 0;
        foreach ($history as $entry) {
            if (! is_array($entry) || ! is_int($entry['until'] ?? null) || $entry['until'] <= $previous || ! is_string($entry['color'] ?? null) || ! preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i', $entry['color'])) {
                throw new UnexpectedValueException('Invalid campaign fallback history.');
            }
            $previous = $entry['until'];
        }

        return $history;
    }

    /** Avoid silent truncation of the settings table's TEXT column. */
    public static function encode(array $value): string
    {
        $json = json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if (strlen($json) > 60000) {
            throw new UnexpectedValueException('Theme snapshot exceeds safe storage capacity.');
        }

        return $json;
    }
}
