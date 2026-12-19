<?php

declare(strict_types=1);

namespace App\Modules\Settings\Actions;

use App\Modules\PageBuilder\Models\LandingPageRevision;
use App\Modules\Settings\Models\Setting;
use App\Modules\Settings\Services\SettingsService;
use Illuminate\Support\Facades\DB;
use UnexpectedValueException;

final class UndoIndustryThemePresetAction
{
    // Revisions created after applying a preset must keep their current fallback on undo.
    public const CAMPAIGN_UNDO_FALLBACK_KEY = 'storefront.preset_undo_campaign_fallbacks';

    public function __construct(private readonly SettingsService $settings) {}

    /** Return false if no snapshot exists; invalid snapshots fail without modifying any settings. */
    public function execute(): bool
    {
        return DB::transaction(function (): bool {
            $snapshotRow = Setting::query()->where('key', ApplyIndustryThemePresetAction::SNAPSHOT_KEY)->lockForUpdate()->first();
            if ($snapshotRow === null || $snapshotRow->value === null || $snapshotRow->value === '') {
                return false;
            }
            $snapshot = json_decode($snapshotRow->getDecryptedValue(), true, 512, JSON_THROW_ON_ERROR);
            $entries = $snapshot['settings'] ?? null;
            if (($snapshot['version'] ?? null) !== 1 || ! is_array($entries) || count($entries) !== count(ApplyIndustryThemePresetAction::SNAPSHOT_KEYS)) {
                throw new UnexpectedValueException('Invalid theme snapshot.');
            }
            foreach (ApplyIndustryThemePresetAction::SNAPSHOT_KEYS as $key) {
                $entry = $entries[$key] ?? null;
                if (! is_array($entry) || ! is_bool($entry['present'] ?? null)) {
                    throw new UnexpectedValueException('Invalid theme snapshot entry.');
                }
                if ($entry['present'] && (! array_key_exists('value', $entry) || (! is_string($entry['value']) && $entry['value'] !== null) || ! is_string($entry['group'] ?? null) || strlen($entry['group']) > 50 || ! is_bool($entry['is_encrypted'] ?? null) || ! array_key_exists('description', $entry) || (! is_string($entry['description']) && $entry['description'] !== null) || (is_string($entry['description']) && strlen($entry['description']) > 255))) {
                    throw new UnexpectedValueException('Invalid theme snapshot entry.');
                }
            }
            $this->preserveNewCampaignFallbacks();
            foreach (ApplyIndustryThemePresetAction::SNAPSHOT_KEYS as $key) {
                $entry = $entries[$key];
                if (! $entry['present']) {
                    Setting::query()->where('key', $key)->delete();

                    continue;
                }
                $row = Setting::query()->firstOrNew(['key' => $key]);
                $row->group = $entry['group'];
                $row->value = $entry['value'];
                $row->is_encrypted = $entry['is_encrypted'];
                $row->description = $entry['description'];
                $row->save();
            }
            $snapshotRow->delete();

            return true;
        });
    }

    private function preserveNewCampaignFallbacks(): void
    {
        $historyRaw = $this->settings->get(ApplyIndustryThemePresetAction::LEGACY_CAMPAIGN_KEY);
        $history = $historyRaw === null ? [] : json_decode((string) $historyRaw, true, 512, JSON_THROW_ON_ERROR);
        if (! is_array($history) || ! array_is_list($history)) {
            throw new UnexpectedValueException('Invalid campaign fallback history.');
        }
        $cutoff = 0;
        foreach ($history as $entry) {
            if (! is_array($entry) || ! is_int($entry['until'] ?? null) || $entry['until'] <= $cutoff || ! is_string($entry['color'] ?? null) || ! preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i', $entry['color'])) {
                throw new UnexpectedValueException('Invalid campaign fallback history.');
            }
            $cutoff = $entry['until'];
        }
        $lastRevisionId = (int) LandingPageRevision::query()->max('id');
        if ($lastRevisionId <= $cutoff) {
            return;
        }
        $raw = $this->settings->get(self::CAMPAIGN_UNDO_FALLBACK_KEY);
        $ranges = $raw === null ? [] : json_decode((string) $raw, true, 512, JSON_THROW_ON_ERROR);
        if (! is_array($ranges) || ! array_is_list($ranges)) {
            throw new UnexpectedValueException('Invalid campaign undo fallback history.');
        }
        foreach ($ranges as $range) {
            if (! is_array($range) || ! is_int($range['from'] ?? null) || ! is_int($range['until'] ?? null) || $range['from'] < 1 || $range['until'] < $range['from'] || ! is_string($range['color'] ?? null) || ! preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i', $range['color'])) {
                throw new UnexpectedValueException('Invalid campaign undo fallback history.');
            }
        }
        // Earlier ranges take precedence where IDs overlap after deletions or repeated undo.
        $ranges[] = [
            'from' => $cutoff + 1,
            'until' => $lastRevisionId,
            'color' => $this->settings->resolveBuilderPrimaryColor(),
            'font' => $this->settings->resolveBuilderFontFamily(),
        ];
        $this->settings->set(self::CAMPAIGN_UNDO_FALLBACK_KEY, ApplyIndustryThemePresetAction::encode($ranges), 'appearance');
    }
}
