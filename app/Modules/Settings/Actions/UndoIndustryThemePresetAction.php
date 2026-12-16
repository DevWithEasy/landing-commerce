<?php

declare(strict_types=1);

namespace App\Modules\Settings\Actions;

use App\Modules\Settings\Models\Setting;
use Illuminate\Support\Facades\DB;
use UnexpectedValueException;

final class UndoIndustryThemePresetAction
{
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
}
