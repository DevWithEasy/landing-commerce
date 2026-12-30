<?php

use App\Modules\Catalog\Models\Product;
use App\Modules\Catalog\Models\ProductVariant;
use App\Modules\Promotions\Models\Coupon;
use Illuminate\Support\Facades\DB;

beforeEach(function () {
    $currentDb = (string) config('database.connections.mysql.database');
    if ($currentDb === ':memory:' || empty($currentDb) || str_contains($currentDb, 'sqlite')) {
        config(['database.connections.mysql.database' => 'laravel']);
    }
});

test('prevents overselling under high concurrency on MySQL with pessimistic row locking', function () {
    // Check if MySQL connection is available
    try {
        DB::connection('mysql')->getPdo();
    } catch (Throwable $e) {
        $this->markTestSkipped('MySQL connection not available: '.$e->getMessage());
    }

    // Set up product and variant with strictly 1 item in stock
    $product = Product::on('mysql')->firstOrCreate(
        ['slug' => 'pessimistic-lock-concurrency-test'],
        [
            'title' => 'High Concurrency Test Item',
            'regular_price' => 999.00,
            'has_variants' => false,
            'status' => 'active',
        ]
    );

    $variant = ProductVariant::on('mysql')->where('product_id', $product->id)->first();
    if (! $variant) {
        $variant = ProductVariant::on('mysql')->create([
            'product_id' => $product->id,
            'sku' => 'PESSIMISTIC-TEST-1',
            'name' => 'Default',
            'regular_price' => 999.00,
            'stock_quantity' => 1,
            'manage_stock' => true,
        ]);
    } else {
        $variant->update(['stock_quantity' => 1, 'manage_stock' => true]);
    }

    expect($variant->fresh()->stock_quantity)->toBe(1);

    $phpBinary = PHP_BINARY;
    $workerScript = base_path('tests/Fixtures/concurrency_worker.php');

    $descriptors = [
        0 => ['pipe', 'r'],
        1 => ['pipe', 'w'],
        2 => ['pipe', 'w'],
    ];

    $processes = [];
    $pipes = [];
    $workerCount = 5;

    // Launch worker processes concurrently
    for ($i = 1; $i <= $workerCount; $i++) {
        $cmd = "\"{$phpBinary}\" \"{$workerScript}\" {$variant->id} \"Customer_{$i}\"";
        $proc = proc_open($cmd, $descriptors, $p);
        if (is_resource($proc)) {
            $processes[$i] = $proc;
            $pipes[$i] = $p;
        }
    }

    $results = [];

    // Collect responses from all parallel workers
    foreach ($processes as $i => $proc) {
        $stdout = stream_get_contents($pipes[$i][1]);
        $stderr = stream_get_contents($pipes[$i][2]);
        fclose($pipes[$i][0]);
        fclose($pipes[$i][1]);
        fclose($pipes[$i][2]);
        $exitCode = proc_close($proc);
        $results[$i] = [
            'stdout' => trim($stdout),
            'stderr' => trim($stderr),
            'exitCode' => $exitCode,
        ];
    }

    $successCount = 0;
    $exhaustedCount = 0;
    $errorCount = 0;

    foreach ($results as $res) {
        if (str_starts_with($res['stdout'], 'SUCCESS:201')) {
            $successCount++;
        } elseif (str_starts_with($res['stdout'], 'EXHAUSTED:422')) {
            $exhaustedCount++;
        } else {
            $errorCount++;
        }
    }

    expect($errorCount)->toBe(0)
        ->and($successCount)->toBe(1)
        ->and($exhaustedCount)->toBe(4);

    // Verify in MySQL that stock is exactly 0 and never went negative
    $variant->refresh();
    expect($variant->stock_quantity)->toBe(0);
})->group('concurrency', 'mysql');

test('the last use of a coupon goes to one order only under concurrency on MySQL', function () {
    try {
        DB::connection('mysql')->getPdo();
    } catch (Throwable $e) {
        $this->markTestSkipped('MySQL connection not available: '.$e->getMessage());
    }

    $product = Product::on('mysql')->firstOrCreate(
        ['slug' => 'coupon-lock-concurrency-test'],
        ['title' => 'Coupon Concurrency Test Item', 'regular_price' => 100, 'has_variants' => false, 'status' => 'active']
    );
    $variant = ProductVariant::on('mysql')->updateOrCreate(
        ['sku' => 'COUPON-LOCK-TEST-1'],
        ['product_id' => $product->id, 'name' => 'Default', 'regular_price' => 100, 'stock_quantity' => 50, 'manage_stock' => true]
    );
    $coupon = Coupon::on('mysql')->updateOrCreate(
        ['code' => 'LOCKTEST'],
        ['type' => 'fixed', 'value' => '10', 'usage_limit' => 1, 'used_count' => 0, 'is_active' => true]
    );

    $workers = [];
    foreach (range(1, 5) as $i) {
        $process = proc_open([PHP_BINARY, base_path('tests/Fixtures/concurrency_worker.php'), (string) $variant->id, "Coupon_{$i}", 'LOCKTEST'], [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
        $workers[] = [$process, $pipes];
    }
    $results = [];
    foreach ($workers as [$process, $pipes]) {
        $results[] = strtok(trim((string) stream_get_contents($pipes[1])), ':');
        array_map(fclose(...), $pipes);
        proc_close($process);
    }

    sort($results);
    expect($results)->toBe(['COUPON', 'COUPON', 'COUPON', 'COUPON', 'SUCCESS'])
        ->and($coupon->fresh()->used_count)->toBe(1)
        ->and($variant->fresh()->stock_quantity)->toBe(49);
})->group('concurrency', 'mysql');
