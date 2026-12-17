<?php

declare(strict_types=1);

namespace App\Modules\SystemUpdate\Services;

use App\Modules\Backup\Services\BackupService;
use App\Modules\Installer\Services\InstallationService;
use Illuminate\Database\Migrations\Migrator;
use Illuminate\Support\Facades\Artisan;
use RuntimeException;
use Throwable;

class SchemaUpdateService
{
    /** @var resource|null */
    protected static $lockHandle = null;

    public function __construct(
        protected BackupService $backupService,
        protected InstallationService $installationService
    ) {}

    public function getMarkerPath(): string
    {
        $relative = (string) config('updater.marker_file', 'framework/db_schema_revision');
        if (app()->environment('testing')) {
            $relative = 'framework/testing_db_schema_revision';
        }

        return storage_path($relative);
    }

    /**
     * Snapshot of the migrations & schema revision present in the codebase on disk.
     *
     * @return array{version: string, schema_revision: int, migration_count: int, last_migration: string}
     */
    public function getCodeState(): array
    {
        $files = $this->getMigrationFilenames();
        $count = count($files);
        $last = $count > 0 ? $files[$count - 1] : '';

        return [
            'version' => (string) config('version.version', '1.0.0'),
            'schema_revision' => (int) config('version.schema_revision', 0),
            'migration_count' => $count,
            'last_migration' => $last,
        ];
    }

    /**
     * @return list<string>
     */
    protected function getMigrationFilenames(): array
    {
        $dir = database_path('migrations');
        if (! is_dir($dir)) {
            return [];
        }

        $entries = scandir($dir);
        if ($entries === false) {
            return [];
        }

        $migrations = [];
        foreach ($entries as $entry) {
            if (str_ends_with($entry, '.php')) {
                $migrations[] = substr($entry, 0, -4);
            }
        }
        sort($migrations);

        return $migrations;
    }

    /**
     * Read the currently persisted database schema revision marker, if present.
     *
     * @return array<string, mixed>|null
     */
    public function getInstalledMarker(): ?array
    {
        $path = $this->getMarkerPath();
        if (! is_file($path)) {
            return null;
        }

        $raw = @file_get_contents($path);
        if ($raw === false || $raw === '') {
            return null;
        }

        $decoded = json_decode($raw, true);

        return is_array($decoded) ? $decoded : null;
    }

    public function markSchemaSynchronized(): void
    {
        $path = $this->getMarkerPath();
        $dir = dirname($path);

        if (! is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }

        $state = $this->getCodeState();
        $state['updated_at'] = date('Y-m-d H:i:s');

        file_put_contents($path, json_encode($state, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        @chmod($path, 0644);
    }

    public function clearMarker(): void
    {
        $path = $this->getMarkerPath();
        if (is_file($path)) {
            @unlink($path);
        }
    }

    /**
     * Fast check used by EnsureDatabaseUpToDateMiddleware.
     * Zero DB queries when the stored marker matches current codebase files.
     */
    public function isUpdatePending(): bool
    {
        $code = $this->getCodeState();
        $marker = $this->getInstalledMarker();

        if (
            $marker !== null &&
            (int) ($marker['schema_revision'] ?? -1) === $code['schema_revision'] &&
            (int) ($marker['migration_count'] ?? -1) === $code['migration_count'] &&
            (string) ($marker['last_migration'] ?? '') === $code['last_migration']
        ) {
            return false;
        }

        try {
            $pending = $this->getPendingMigrations();
        } catch (Throwable) {
            return true;
        }

        if ($pending === []) {
            $this->markSchemaSynchronized();

            return false;
        }

        return true;
    }

    /**
     * List pending migration names relative to the installed database.
     *
     * @return list<string>
     */
    public function getPendingMigrations(): array
    {
        /** @var Migrator $migrator */
        $migrator = app('migrator');
        $files = $migrator->getMigrationFiles(database_path('migrations'));

        if (! $migrator->getRepository()->repositoryExists()) {
            return array_values(array_keys($files));
        }

        $ran = $migrator->getRepository()->getRan();
        $pending = array_diff(array_keys($files), $ran);
        sort($pending);

        return array_values($pending);
    }

    public function acquireLock(): bool
    {
        $relative = (string) config('updater.lock_file', 'framework/updater.lock');
        $lockPath = storage_path($relative);
        $dir = dirname($lockPath);

        if (! is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }

        $handle = @fopen($lockPath, 'c+');
        if (! $handle) {
            return false;
        }

        if (! flock($handle, LOCK_EX | LOCK_NB)) {
            fclose($handle);

            return false;
        }

        self::$lockHandle = $handle;

        return true;
    }

    public function releaseLock(): void
    {
        if (self::$lockHandle !== null) {
            @flock(self::$lockHandle, LOCK_UN);
            @fclose(self::$lockHandle);
            self::$lockHandle = null;
        }

        $relative = (string) config('updater.lock_file', 'framework/updater.lock');
        $lockPath = storage_path($relative);
        if (is_file($lockPath)) {
            @unlink($lockPath);
        }
    }

    /**
     * Safely back up the database (pure PHP), apply pending migrations,
     * clear compiled caches, verify storage symlink, and mark schema synced.
     *
     * @return array{
     *     backup_filename: ?string,
     *     pending_before: list<string>,
     *     applied_count: int,
     *     migration_output: string,
     *     symlink_ok: bool,
     *     version: string,
     *     schema_revision: int
     * }
     */
    public function runPendingUpdates(bool $withBackup = true): array
    {
        if (! $this->acquireLock()) {
            throw new RuntimeException('Another database update is currently running. Please wait a moment and try again.');
        }

        $backupFilename = null;

        try {
            $pendingBefore = $this->getPendingMigrations();

            if ($withBackup && $pendingBefore !== []) {
                $backup = $this->backupService->createBackup([
                    'filename' => 'pre_update_'.date('Ymd_His').'.zip',
                    'include_media' => false,
                ]);
                $backupFilename = $backup['filename'];
            }

            $exitCode = Artisan::call('migrate', ['--force' => true]);
            $output = trim(Artisan::output());

            if ($exitCode !== 0) {
                throw new RuntimeException("Migration exited with code {$exitCode}: {$output}");
            }

            $this->clearCompiledCaches();
            $symlinkOk = $this->installationService->ensureStorageLink();
            $this->markSchemaSynchronized();

            $state = $this->getCodeState();

            return [
                'backup_filename' => $backupFilename,
                'pending_before' => $pendingBefore,
                'applied_count' => count($pendingBefore),
                'migration_output' => $output,
                'symlink_ok' => $symlinkOk,
                'version' => $state['version'],
                'schema_revision' => $state['schema_revision'],
            ];
        } catch (Throwable $e) {
            $recoveryHint = $backupFilename
                ? " A pre-update database snapshot was saved at storage/app/backups/{$backupFilename}."
                : '';

            throw new RuntimeException($e->getMessage().$recoveryHint, 0, $e);
        } finally {
            $this->releaseLock();
        }
    }

    public function clearCompiledCaches(): void
    {
        foreach (['config:clear', 'route:clear', 'view:clear'] as $command) {
            try {
                Artisan::call($command);
            } catch (Throwable) {
                // Ignore if cache directory is empty or read-only
            }
        }
    }
}
