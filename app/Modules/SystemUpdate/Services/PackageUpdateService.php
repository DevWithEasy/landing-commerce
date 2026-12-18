<?php

declare(strict_types=1);

namespace App\Modules\SystemUpdate\Services;

use App\Modules\Backup\Services\BackupService;
use RuntimeException;
use ZipArchive;

class PackageUpdateService
{
    /** @var list<string> */
    protected const PROTECTED_PREFIXES = [
        '.env',
        '.git',
        'storage/',
        'public/storage',
        'bootstrap/cache/',
        'node_modules/',
        'tests/',
    ];

    public function __construct(
        protected BackupService $backupService,
        protected SchemaUpdateService $schemaUpdateService
    ) {}

    /**
     * List available backup ZIP archives in storage/app/backups.
     *
     * @return list<array{
     *     filename: string,
     *     size_bytes: int,
     *     created_at: string,
     *     includes_media: ?bool
     * }>
     */
    public function listBackups(): array
    {
        $dir = $this->backupService->getBackupDirectory();
        $entries = scandir($dir);
        if ($entries === false) {
            return [];
        }

        $items = [];
        foreach ($entries as $entry) {
            if (! preg_match('/^[A-Za-z0-9_.-]+\.zip$/', $entry)) {
                continue;
            }

            $fullPath = $dir.DIRECTORY_SEPARATOR.$entry;
            if (! is_file($fullPath)) {
                continue;
            }

            $size = filesize($fullPath);
            $mtime = filemtime($fullPath);
            $includesMedia = null;

            $zip = new ZipArchive;
            if ($zip->open($fullPath) === true) {
                $manifestRaw = $zip->getFromName('manifest.json');
                if (is_string($manifestRaw)) {
                    $decoded = json_decode($manifestRaw, true);
                    if (is_array($decoded) && isset($decoded['media']['included'])) {
                        $includesMedia = (bool) $decoded['media']['included'];
                    }
                }
                $zip->close();
            }

            $items[] = [
                'filename' => $entry,
                'size_bytes' => $size !== false ? $size : 0,
                'created_at' => $mtime !== false ? date('Y-m-d H:i:s', $mtime) : '',
                'includes_media' => $includesMedia,
            ];
        }

        usort($items, static fn (array $a, array $b): int => strcmp($b['created_at'], $a['created_at']));

        return $items;
    }

    /**
     * Resolve a safe existing backup path inside storage/app/backups.
     */
    public function resolveBackupPath(string $filename): string
    {
        if (! preg_match('/^[A-Za-z0-9_.-]+\.zip$/', $filename)) {
            throw new RuntimeException('Invalid backup filename.');
        }

        $baseDir = realpath($this->backupService->getBackupDirectory());
        if ($baseDir === false) {
            throw new RuntimeException('Backup directory does not exist.');
        }

        $candidate = realpath($baseDir.DIRECTORY_SEPARATOR.$filename);
        if ($candidate === false || ! is_file($candidate) || ! str_starts_with($candidate, $baseDir.DIRECTORY_SEPARATOR)) {
            throw new RuntimeException('Backup file not found.');
        }

        return $candidate;
    }

    /**
     * Validate and inspect an uploaded WordPress-style update ZIP archive
     * without modifying any files on disk.
     *
     * @return array{
     *     manifest: array<string, mixed>,
     *     files: list<string>
     * }
     */
    public function validateUpdatePackage(string $zipPath): array
    {
        if (! class_exists(ZipArchive::class)) {
            throw new RuntimeException('PHP zip extension (ZipArchive) is required on this server to apply update packages.');
        }

        $zip = new ZipArchive;
        $status = $zip->open($zipPath);
        if ($status !== true) {
            throw new RuntimeException("Could not open update package (ZipArchive error {$status}).");
        }

        try {
            $manifestRaw = $zip->getFromName('manifest.json');
            if ($manifestRaw === false) {
                throw new RuntimeException('Invalid update package: missing required manifest.json at archive root.');
            }

            /** @var mixed $manifest */
            $manifest = json_decode($manifestRaw, true);
            if (
                ! is_array($manifest) ||
                ($manifest['app'] ?? null) !== 'landing-commerce' ||
                ($manifest['package_type'] ?? null) !== 'update' ||
                empty($manifest['version']) ||
                ! is_string($manifest['version'])
            ) {
                throw new RuntimeException('Invalid update package manifest: app, package_type=update, and version are required.');
            }

            $checksums = isset($manifest['sha256']) && is_array($manifest['sha256']) ? $manifest['sha256'] : null;
            $files = [];

            for ($i = 0; $i < $zip->numFiles; $i++) {
                $stat = $zip->statIndex($i);
                if (! is_array($stat)) {
                    continue;
                }

                $entryName = str_replace('\\', '/', (string) $stat['name']);

                // Reject Zip-Slip & symlink entries
                if (
                    $entryName === '' ||
                    str_contains($entryName, '..') ||
                    str_starts_with($entryName, '/') ||
                    preg_match('/^[A-Za-z]:/', $entryName) ||
                    str_contains($entryName, "\0")
                ) {
                    throw new RuntimeException("Unsafe archive path rejected: [{$entryName}].");
                }

                // Skip directory records
                if (str_ends_with($entryName, '/')) {
                    continue;
                }

                // Reject Unix symlink external attributes
                $opsys = $stat['opsys'] ?? null;
                $extAttr = (int) ($stat['external_attributes'] ?? 0);
                if ($opsys === ZipArchive::OPSYS_UNIX && (($extAttr >> 16) & 0170000) === 0120000) {
                    throw new RuntimeException("Symbolic link entry rejected for security: [{$entryName}].");
                }

                if ($entryName === 'manifest.json') {
                    continue;
                }

                if ($this->isProtectedPath($entryName)) {
                    throw new RuntimeException("Update package attempted to modify protected path: [{$entryName}].");
                }

                if ($checksums !== null) {
                    $expected = $checksums[$entryName] ?? null;
                    if (! is_string($expected) || $expected === '') {
                        throw new RuntimeException("Missing SHA-256 manifest checksum for [{$entryName}].");
                    }
                    $contents = $zip->getFromIndex($i);
                    if ($contents === false || ! hash_equals(strtolower($expected), hash('sha256', $contents))) {
                        throw new RuntimeException("Checksum mismatch for [{$entryName}]. Archive may be corrupted.");
                    }
                }

                $files[] = $entryName;
            }

            if ($files === []) {
                throw new RuntimeException('Update package contains no application files.');
            }

            return [
                'manifest' => $manifest,
                'files' => $files,
            ];
        } finally {
            $zip->close();
        }
    }

    /**
     * Validate an update ZIP, take a full safety backup, extract files safely
     * (never modifying .env or storage), and apply pending migrations + cache clears.
     *
     * @return array{
     *     previous_version: string,
     *     new_version: string,
     *     backup_filename: string,
     *     extracted_files_count: int,
     *     applied_migrations_count: int,
     *     symlink_ok: bool
     * }
     */
    public function applyUpdatePackage(string $zipPath, ?string $targetBasePath = null): array
    {
        $previousVersion = (string) config('version.version', '1.0.0');
        $validated = $this->validateUpdatePackage($zipPath);
        $targetBase = rtrim($targetBasePath ?? base_path(), DIRECTORY_SEPARATOR);

        if (! $this->schemaUpdateService->acquireLock()) {
            throw new RuntimeException('Another system update is currently in progress. Please wait and try again.');
        }

        $backupFilename = '';

        try {
            $backup = $this->backupService->createBackup([
                'filename' => 'pre_package_update_'.date('Ymd_His').'.zip',
                'include_media' => true,
            ]);
            $backupFilename = $backup['filename'];

            $zip = new ZipArchive;
            if ($zip->open($zipPath) !== true) {
                throw new RuntimeException('Failed to reopen update package for extraction.');
            }

            $extractedCount = 0;

            try {
                foreach ($validated['files'] as $relativePath) {
                    $contents = $zip->getFromName($relativePath);
                    if ($contents === false) {
                        throw new RuntimeException("Failed reading [{$relativePath}] from update package.");
                    }

                    $destination = $targetBase.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $relativePath);
                    $destDir = dirname($destination);
                    if (! is_dir($destDir) && ! @mkdir($destDir, 0755, true) && ! is_dir($destDir)) {
                        throw new RuntimeException("Could not create directory [{$destDir}] during update.");
                    }

                    $tmpDest = $destination.'.update_tmp_'.bin2hex(random_bytes(4));
                    if (@file_put_contents($tmpDest, $contents) === false || ! @rename($tmpDest, $destination)) {
                        if (is_file($tmpDest)) {
                            @unlink($tmpDest);
                        }
                        throw new RuntimeException("Could not write updated file [{$relativePath}]. Check cPanel file permissions.");
                    }

                    $extractedCount++;
                }
            } finally {
                $zip->close();
            }
        } finally {
            $this->schemaUpdateService->releaseLock();
        }

        // Only run migrations & cache clears against the live app when extracting into base_path()
        $appliedMigrationsCount = 0;
        $symlinkOk = true;
        if ($targetBasePath === null) {
            $migrationResult = $this->schemaUpdateService->runPendingUpdates(false);
            $appliedMigrationsCount = $migrationResult['applied_count'];
            $symlinkOk = $migrationResult['symlink_ok'];
        }

        return [
            'previous_version' => $previousVersion,
            'new_version' => (string) $validated['manifest']['version'],
            'backup_filename' => $backupFilename,
            'extracted_files_count' => $extractedCount,
            'applied_migrations_count' => $appliedMigrationsCount,
            'symlink_ok' => $symlinkOk,
        ];
    }

    protected function isProtectedPath(string $relativePath): bool
    {
        $normalized = ltrim(strtolower($relativePath), '/');

        if ($normalized === '.env' || str_starts_with($normalized, '.env.')) {
            return true;
        }

        foreach (self::PROTECTED_PREFIXES as $prefix) {
            if ($normalized === rtrim($prefix, '/') || str_starts_with($normalized, $prefix)) {
                return true;
            }
        }

        return false;
    }
}
