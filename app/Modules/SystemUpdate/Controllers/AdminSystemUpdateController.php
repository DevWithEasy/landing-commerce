<?php

declare(strict_types=1);

namespace App\Modules\SystemUpdate\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Backup\Services\BackupService;
use App\Modules\Installer\Services\InstallationService;
use App\Modules\Setup\Services\PreflightCheckService;
use App\Modules\SystemUpdate\Services\PackageUpdateService;
use App\Modules\SystemUpdate\Services\SchemaUpdateService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Throwable;

class AdminSystemUpdateController extends Controller
{
    public function __construct(
        protected SchemaUpdateService $schemaUpdateService,
        protected PackageUpdateService $packageUpdateService,
        protected BackupService $backupService,
        protected PreflightCheckService $preflightService,
        protected InstallationService $installationService
    ) {}

    public function index(): Response
    {
        Gate::authorize('manage-settings');
        Gate::authorize('manage-backups');

        $codeState = $this->schemaUpdateService->getCodeState();
        $pendingMigrations = [];
        try {
            $pendingMigrations = $this->schemaUpdateService->getPendingMigrations();
        } catch (Throwable) {
            $pendingMigrations = [];
        }

        $symlinkTarget = public_path('storage');

        return Inertia::render('Admin/SystemUpdate/Index', [
            'version' => $codeState['version'],
            'schemaRevision' => $codeState['schema_revision'],
            'migrationCount' => $codeState['migration_count'],
            'pendingMigrations' => $pendingMigrations,
            'storageLinked' => is_link($symlinkTarget) || is_dir($symlinkTarget),
            'preflight' => $this->preflightService->runAllChecks(),
            'backups' => $this->packageUpdateService->listBackups(),
        ]);
    }

    public function createBackup(Request $request): RedirectResponse
    {
        Gate::authorize('manage-backups');

        $validated = $request->validate([
            'include_media' => ['nullable', 'boolean'],
        ]);

        try {
            $includeMedia = (bool) ($validated['include_media'] ?? true);
            $result = $this->backupService->createBackup([
                'include_media' => $includeMedia,
            ]);

            return back()->with('success', "Backup created: {$result['filename']}");
        } catch (Throwable $e) {
            return back()->with('error', 'Backup failed: '.$e->getMessage());
        }
    }

    public function downloadBackup(string $filename): BinaryFileResponse
    {
        Gate::authorize('manage-backups');

        $path = $this->packageUpdateService->resolveBackupPath($filename);

        return response()->download($path, basename($path));
    }

    public function runMigrations(): RedirectResponse
    {
        Gate::authorize('manage-settings');
        Gate::authorize('manage-backups');

        try {
            $result = $this->schemaUpdateService->runPendingUpdates(true);

            if ($result['applied_count'] > 0) {
                return back()->with(
                    'success',
                    "Applied {$result['applied_count']} migration(s) safely. Backup saved: {$result['backup_filename']}."
                );
            }

            return back()->with('success', 'Database is already up to date. Caches cleared & storage link verified.');
        } catch (Throwable $e) {
            return back()->with('error', 'Database update failed: '.$e->getMessage());
        }
    }

    public function uploadPackage(Request $request): RedirectResponse
    {
        Gate::authorize('manage-settings');
        Gate::authorize('manage-backups');

        $request->validate([
            'package' => ['required', 'file', 'mimes:zip', 'max:153600'],
        ]);

        $file = $request->file('package');
        if (! $file || ! $file->isValid()) {
            return back()->with('error', 'Invalid update ZIP package upload.');
        }

        $tempPath = storage_path('app/updater_tmp_'.bin2hex(random_bytes(6)).'.zip');

        try {
            if (! @copy($file->getRealPath(), $tempPath)) {
                return back()->with('error', 'Could not stage uploaded ZIP package for verification.');
            }

            $result = $this->packageUpdateService->applyUpdatePackage($tempPath);

            return back()->with(
                'success',
                "Updated cleanly to v{$result['new_version']} ({$result['extracted_files_count']} files updated, {$result['applied_migrations_count']} migration(s) applied). Safety backup: {$result['backup_filename']}."
            );
        } catch (Throwable $e) {
            return back()->with('error', 'Update package failed: '.$e->getMessage());
        } finally {
            if (is_file($tempPath)) {
                @unlink($tempPath);
            }
        }
    }

    public function ensureStorageLink(): RedirectResponse
    {
        Gate::authorize('manage-settings');

        $ok = $this->installationService->ensureStorageLink();

        return $ok
            ? back()->with('success', 'Storage symlink (public/storage) verified.')
            : back()->with('error', 'Could not create symlink automatically. Verify symlink support in cPanel.');
    }
}
