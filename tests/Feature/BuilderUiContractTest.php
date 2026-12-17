<?php

declare(strict_types=1);

use App\Modules\PageBuilder\Services\BlockRegistry;
use Illuminate\Support\Str;

/**
 * These are source-level contracts for builder UI wiring that cannot be
 * exercised without a browser. They intentionally avoid database access.
 */
test('builder palette renders compact 3-column icon-top tiles', function () {
    $source = file_get_contents(resource_path('js/Builder/components/LeftSidebar.tsx'));

    expect($source)
        ->toContain('grid grid-cols-3 gap-1.5')
        ->toContain('flex-col items-center justify-center')
        ->toContain('min-h-[64px]');
});

test('react blocks and published blade blocks expose identical inner element hooks', function () {
    $reactBlocks = glob(resource_path('js/Builder/blocks/*Block.tsx'));

    expect($reactBlocks)->not->toBeEmpty();

    foreach ($reactBlocks as $reactPath) {
        $fileName = basename($reactPath);
        $viewName = Str::kebab(Str::replaceLast('Block.tsx', '', $fileName));
        $bladePath = resource_path("views/builder/blocks/{$viewName}.blade.php");

        expect($bladePath)->toBeFile();

        preg_match_all('/data-lc-el="([^"]+)"/', (string) file_get_contents($reactPath), $reactMatches);
        preg_match_all('/data-lc-el="([^"]+)"/', (string) file_get_contents($bladePath), $bladeMatches);

        $reactKeys = array_values(array_unique($reactMatches[1]));
        $bladeKeys = array_values(array_unique($bladeMatches[1]));

        sort($reactKeys);
        sort($bladeKeys);

        expect($bladeKeys)->toBe(
            $reactKeys,
            "Blade element hooks for {$fileName} must match the React block hooks."
        );
    }
});

test('every published blade block exposes a responsive root hook', function () {
    $bladeBlocks = glob(resource_path('views/builder/blocks/*.blade.php'));

    expect($bladeBlocks)->toHaveCount(count(BlockRegistry::APPROVED_BLOCKS));

    foreach ($bladeBlocks as $bladePath) {
        $source = (string) file_get_contents($bladePath);

        expect($source)
            ->toContain('lc-block-root')
            ->toContain('data-lc-el="');
    }
});
