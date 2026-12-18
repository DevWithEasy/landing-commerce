<?php

declare(strict_types=1);

namespace App\Modules\Setup\Commands;

use App\Modules\SystemUpdate\Services\PackageUpdateService;
use Illuminate\Console\Command;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use RuntimeException;
use SplFileInfo;
use ZipArchive;

class CommercePackageReleaseCommand extends Command
{
    /** @var string */
    protected $signature = 'commerce:package-release
                            {--type=both : Package type to build (installer, update, both)}
                            {--output-dir=storage/app/releases : Output directory for release archives}';

    /** @var string */
    protected $description = 'Build cPanel-ready installer and WordPress-style update ZIP packages using forward-slash archive paths';

    /** @var list<string> */
    protected const INSTALLER_EXCLUDED_PREFIXES = [
        '.git/',
        '.github/',
        'node_modules/',
        'tests/',
        'storage/app/backups/',
        'storage/app/releases/',
        'storage/app/public/',
        'storage/framework/cache/',
        'storage/framework/sessions/',
        'storage/framework/views/',
        'storage/framework/testing/',
        'storage/logs/',
        'public/storage',
        'public/hot',
    ];

    /** @var list<string> */
    protected const UPDATE_ALLOWED_ROOTS = [
        'app/',
        'bootstrap/app.php',
        'bootstrap/providers.php',
        'config/',
        'database/',
        'public/build/',
        'public/placeholder.png',
        'resources/',
        'routes/',
        'vendor/',
        'artisan',
        'composer.json',
        'composer.lock',
    ];

    public function handle(PackageUpdateService $packageUpdateService): int
    {
        $type = strtolower((string) $this->option('type'));
        if (! in_array($type, ['installer', 'update', 'both'], true)) {
            $this->error("Invalid --type [{$type}]. Use installer, update, or both.");

            return self::FAILURE;
        }

        if (! class_exists(ZipArchive::class)) {
            $this->error('PHP zip extension (ZipArchive) must be enabled to build release archives.');

            return self::FAILURE;
        }

        if (! is_file(public_path('build/manifest.json'))) {
            $this->error('Missing public/build/manifest.json. Run `npm run build` first so static assets are pre-compiled.');

            return self::FAILURE;
        }

        if (! is_file(base_path('vendor/autoload.php'))) {
            $this->error('Missing vendor/autoload.php. Run `composer install --no-dev --optimize-autoloader` first.');

            return self::FAILURE;
        }

        $version = (string) config('version.version', '1.0.0');
        $outArg = (string) $this->option('output-dir');
        $outputDir = str_starts_with($outArg, DIRECTORY_SEPARATOR) || preg_match('/^[A-Za-z]:/', $outArg)
            ? $outArg
            : base_path($outArg);

        if (! is_dir($outputDir) && ! mkdir($outputDir, 0755, true) && ! is_dir($outputDir)) {
            $this->error("Could not create release directory [{$outputDir}].");

            return self::FAILURE;
        }

        if ($type === 'installer' || $type === 'both') {
            $installerZip = rtrim($outputDir, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR."landing-commerce-installer-v{$version}.zip";
            $this->buildInstallerArchive($installerZip);
            $this->info("Created installer package: {$installerZip}");
        }

        if ($type === 'update' || $type === 'both') {
            $updateZip = rtrim($outputDir, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR."landing-commerce-update-v{$version}.zip";
            $this->buildUpdateArchive($updateZip, $version);
            $validated = $packageUpdateService->validateUpdatePackage($updateZip);
            $count = count($validated['files']);
            $this->info("Created & verified update package: {$updateZip} ({$count} files, SHA-256 verified)");
        }

        return self::SUCCESS;
    }

    protected function buildInstallerArchive(string $zipPath): void
    {
        if (is_file($zipPath)) {
            @unlink($zipPath);
        }

        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException("Could not create installer ZIP [{$zipPath}].");
        }

        try {
            foreach ($this->iterateBaseFiles() as $relativePath => $fullPath) {
                if ($this->matchesAnyPrefix($relativePath, self::INSTALLER_EXCLUDED_PREFIXES) || $this->isSensitiveFile($relativePath)) {
                    continue;
                }
                $zip->addFile($fullPath, $relativePath);
            }

            // Ensure required writable empty directories exist in fresh cPanel extracts
            foreach ([
                'bootstrap/cache',
                'storage/app/backups',
                'storage/app/public',
                'storage/framework/cache',
                'storage/framework/sessions',
                'storage/framework/views',
                'storage/logs',
            ] as $emptyDir) {
                $zip->addEmptyDir($emptyDir);
            }
        } finally {
            $zip->close();
        }
    }

    protected function buildUpdateArchive(string $zipPath, string $version): void
    {
        if (is_file($zipPath)) {
            @unlink($zipPath);
        }

        $zip = new ZipArchive;
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException("Could not create update ZIP [{$zipPath}].");
        }

        $checksums = [];

        try {
            foreach ($this->iterateBaseFiles() as $relativePath => $fullPath) {
                if (! $this->matchesAnyPrefix($relativePath, self::UPDATE_ALLOWED_ROOTS) || $this->isSensitiveFile($relativePath)) {
                    continue;
                }

                // Never include sqlite dev files or test files inside database/
                if (str_starts_with($relativePath, 'database/') && str_contains(strtolower($relativePath), '.sqlite')) {
                    continue;
                }

                $hash = hash_file('sha256', $fullPath);
                if ($hash === false) {
                    throw new RuntimeException("Failed hashing file [{$relativePath}].");
                }

                $checksums[$relativePath] = $hash;
                $zip->addFile($fullPath, $relativePath);
            }

            $manifest = [
                'app' => 'landing-commerce',
                'package_type' => 'update',
                'version' => $version,
                'schema_revision' => (int) config('version.schema_revision', 0),
                'built_at' => now()->toIso8601String(),
                'sha256' => $checksums,
            ];

            $zip->addFromString('manifest.json', json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        } finally {
            $zip->close();
        }
    }

    /**
     * @return \Generator<string, string>
     */
    protected function iterateBaseFiles(): \Generator
    {
        $root = realpath(base_path());
        if ($root === false) {
            return;
        }

        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($root, RecursiveDirectoryIterator::SKIP_DOTS)
        );

        /** @var SplFileInfo $file */
        foreach ($iterator as $file) {
            if (! $file->isFile()) {
                continue;
            }

            $fullPath = $file->getPathname();
            $relative = ltrim(str_replace('\\', '/', substr($fullPath, strlen($root))), '/');

            yield $relative => $fullPath;
        }
    }

    /**
     * @param  list<string>  $prefixes
     */
    protected function matchesAnyPrefix(string $relativePath, array $prefixes): bool
    {
        foreach ($prefixes as $prefix) {
            if (str_ends_with($prefix, '/')) {
                if (str_starts_with($relativePath, $prefix)) {
                    return true;
                }
            } elseif ($relativePath === $prefix) {
                return true;
            }
        }

        return false;
    }

    protected function isSensitiveFile(string $relativePath): bool
    {
        $lower = strtolower($relativePath);

        if ($lower === '.env' || (str_starts_with($lower, '.env.') && $lower !== '.env.example')) {
            return true;
        }

        if (
            $lower === 'storage/installed' ||
            $lower === 'storage/framework/db_schema_revision' ||
            $lower === 'storage/framework/.installer_key'
        ) {
            return true;
        }

        return str_ends_with($lower, '.sqlite') || str_ends_with($lower, '.sqlite-journal');
    }
}
