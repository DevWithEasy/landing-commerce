<?php

declare(strict_types=1);

use App\Models\User;
use App\Modules\Installer\Services\InstallationService;
use App\Modules\SystemUpdate\Services\PackageUpdateService;
use App\Modules\SystemUpdate\Services\SchemaUpdateService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    app(InstallationService::class)->clearInstalledMarker();
    app(SchemaUpdateService::class)->clearMarker();
    app(SchemaUpdateService::class)->releaseLock();
});

afterEach(function () {
    Config::set('updater.enforce_in_testing', false);
    app(SchemaUpdateService::class)->clearMarker();
    app(SchemaUpdateService::class)->releaseLock();
});

test('schema update guard serves 503 maintenance to visitors and redirects admin when schema update is pending', function () {
    $mockService = Mockery::mock(SchemaUpdateService::class)->makePartial();
    $mockService->shouldReceive('isUpdatePending')->andReturn(true);
    $mockService->shouldReceive('getPendingMigrations')->andReturn(['2099_01_01_000001_add_sample_col']);
    app()->instance(SchemaUpdateService::class, $mockService);

    Config::set('updater.enforce_in_testing', true);

    $storefront = $this->get('/');
    $storefront->assertStatus(503);
    $storefront->assertHeader('Retry-After', '60');
    $storefront->assertSee('Scheduled Update');

    $api = $this->getJson('/');
    $api->assertStatus(503);
    $api->assertJson(['message' => 'Store update in progress. Please try again shortly.']);

    $admin = $this->get('/admin');
    $admin->assertRedirect(route('system-update.index'));

    $login = $this->get('/login');
    $login->assertRedirect(route('system-update.index'));

    $updater = $this->get('/system-update');
    $updater->assertStatus(200);
    $updater->assertSee('Super Admin Verification Required');
});

test('standalone system-update authenticates super_admin, blocks non-super-admins, and executes update safely', function () {
    $superAdmin = User::factory()->create([
        'email' => 'boss@example.com',
        'password' => Hash::make('StrongPass123!'),
        'role' => 'super_admin',
    ]);

    User::factory()->create([
        'email' => 'manager@example.com',
        'password' => Hash::make('StrongPass123!'),
        'role' => 'store_manager',
    ]);

    // Unauthenticated run is forbidden
    $this->post('/system-update/run')->assertStatus(403);

    // Non-super-admin login rejected
    $badLogin = $this->post('/system-update/authenticate', [
        'email' => 'manager@example.com',
        'password' => 'StrongPass123!',
    ]);
    $badLogin->assertSessionHas('error', 'Invalid Super Admin credentials.');

    // Super admin verification succeeds
    $goodLogin = $this->post('/system-update/authenticate', [
        'email' => $superAdmin->email,
        'password' => 'StrongPass123!',
    ]);
    $goodLogin->assertRedirect(route('system-update.index'));

    $run = $this->post('/system-update/run');
    $run->assertRedirect(route('system-update.index'));
    $run->assertSessionHas('success');
});

test('admin system-update center enforces super_admin role and lists backups safely', function () {
    $superAdmin = User::factory()->create(['role' => 'super_admin']);
    $manager = User::factory()->create(['role' => 'store_manager']);

    $this->actingAs($manager)->get('/admin/system-update')->assertStatus(403);
    $this->actingAs($manager)->post('/admin/system-update/migrate')->assertStatus(403);
    $this->actingAs($manager)->post('/admin/system-update/backup')->assertStatus(403);

    $response = $this->actingAs($superAdmin)->get('/admin/system-update');
    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('Admin/SystemUpdate/Index')
        ->where('version', config('version.version'))
        ->has('preflight.checks')
    );
});

test('package updater rejects zip-slip, protected paths, and bad checksums, while extracting valid updates safely', function () {
    /** @var PackageUpdateService $updater */
    $updater = app(PackageUpdateService::class);
    $tmpDir = sys_get_temp_dir().DIRECTORY_SEPARATOR.'lc_pkg_test_'.bin2hex(random_bytes(4));
    mkdir($tmpDir, 0755, true);

    try {
        // 1. Zip-Slip / protected .env rejection
        $badZip = $tmpDir.DIRECTORY_SEPARATOR.'bad_env.zip';
        $zip = new ZipArchive;
        $zip->open($badZip, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        $zip->addFromString('manifest.json', json_encode([
            'app' => 'landing-commerce',
            'package_type' => 'update',
            'version' => '1.0.1',
        ], JSON_THROW_ON_ERROR));
        $zip->addFromString('.env', 'APP_KEY=hijacked');
        $zip->close();

        expect(fn () => $updater->validateUpdatePackage($badZip))
            ->toThrow(RuntimeException::class, 'protected path: [.env]');

        // 2. Checksum mismatch rejection
        $badHashZip = $tmpDir.DIRECTORY_SEPARATOR.'bad_hash.zip';
        $zip2 = new ZipArchive;
        $zip2->open($badHashZip, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        $zip2->addFromString('app/Sample.php', '<?php // new');
        $zip2->addFromString('manifest.json', json_encode([
            'app' => 'landing-commerce',
            'package_type' => 'update',
            'version' => '1.0.1',
            'sha256' => ['app/Sample.php' => str_repeat('0', 64)],
        ], JSON_THROW_ON_ERROR));
        $zip2->close();

        expect(fn () => $updater->validateUpdatePackage($badHashZip))
            ->toThrow(RuntimeException::class, 'Checksum mismatch');

        // 3. Valid update extracts safely into target dir preserving .env and storage
        $targetApp = $tmpDir.DIRECTORY_SEPARATOR.'client_site';
        mkdir($targetApp.DIRECTORY_SEPARATOR.'storage', 0755, true);
        file_put_contents($targetApp.DIRECTORY_SEPARATOR.'.env', 'APP_KEY=client_secret_preserved');
        file_put_contents($targetApp.DIRECTORY_SEPARATOR.'storage'.DIRECTORY_SEPARATOR.'keep.txt', 'client_media');

        $goodZip = $tmpDir.DIRECTORY_SEPARATOR.'good_update.zip';
        $fileBody = "<?php\n// updated controller\n";
        $zip3 = new ZipArchive;
        $zip3->open($goodZip, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        $zip3->addFromString('app/NewController.php', $fileBody);
        $zip3->addFromString('manifest.json', json_encode([
            'app' => 'landing-commerce',
            'package_type' => 'update',
            'version' => '1.0.1',
            'sha256' => ['app/NewController.php' => hash('sha256', $fileBody)],
        ], JSON_THROW_ON_ERROR));
        $zip3->close();

        $res = $updater->applyUpdatePackage($goodZip, $targetApp);

        expect($res['new_version'])->toBe('1.0.1')
            ->and($res['extracted_files_count'])->toBe(1)
            ->and(file_get_contents($targetApp.DIRECTORY_SEPARATOR.'app'.DIRECTORY_SEPARATOR.'NewController.php'))->toBe($fileBody)
            ->and(file_get_contents($targetApp.DIRECTORY_SEPARATOR.'.env'))->toBe('APP_KEY=client_secret_preserved')
            ->and(file_get_contents($targetApp.DIRECTORY_SEPARATOR.'storage'.DIRECTORY_SEPARATOR.'keep.txt'))->toBe('client_media');

        // Cleanup generated test backup zip
        $backupFile = storage_path('app/backups'.DIRECTORY_SEPARATOR.$res['backup_filename']);
        if (is_file($backupFile)) {
            @unlink($backupFile);
        }
    } finally {
        // Recursive cleanup of temp directory
        $iter = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($tmpDir, RecursiveDirectoryIterator::SKIP_DOTS),
            RecursiveIteratorIterator::CHILD_FIRST
        );
        foreach ($iter as $item) {
            $item->isDir() ? @rmdir($item->getPathname()) : @unlink($item->getPathname());
        }
        @rmdir($tmpDir);
    }
});
