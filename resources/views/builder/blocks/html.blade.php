@php
    $blockId = $block['id'] ?? ('blk_html_' . bin2hex(random_bytes(4)));
    $rawHtml = $props['html'] ?? '';
    $customCss = $props['css'] ?? '';
    $rawContainerWidth = $props['containerWidth'] ?? 'contained';
    $containerWidth = in_array($rawContainerWidth, ['contained', 'boxed', 'full'], true)
        ? $rawContainerWidth
        : 'contained';

    $baseCss = explode('/* lc-visual-overrides */', (string) $customCss)[0] ?? '';
    $hasCenteredLayoutContainer = false;
    if (preg_match_all('/\{[^{}]*\}/', $baseCss, $ruleMatches)) {
        foreach ($ruleMatches[0] as $ruleBody) {
            if (
                preg_match('/max-width\s*:\s*(?:(?:[6-9]\d{2}|1[0-4]\d{2})px|(?:4\d|[5-9]\d)rem)\b/i', $ruleBody) === 1
                && preg_match('/margin(?:-(?:inline|left|right))?\s*:\s*[^;{}]*\bauto\b/i', $ruleBody) === 1
            ) {
                $hasCenteredLayoutContainer = true;
                break;
            }
        }
    }

    $applyContainedAutoPad = $containerWidth === 'contained' && ! $hasCenteredLayoutContainer;
    $stagePrefix = '#' . e($blockId) . ' .lc-html-stage.lc-html-contained';
    $containedTargets = implode(',', [
        "{$stagePrefix} > section",
        "{$stagePrefix} > header",
        "{$stagePrefix} > footer",
        "{$stagePrefix} > main",
        "{$stagePrefix} > article",
        "{$stagePrefix} > aside",
        "{$stagePrefix} > nav",
        "{$stagePrefix} > div:not([class^=\"ai-design-\"])",
        "{$stagePrefix} > div[class^=\"ai-design-\"]:not(:has(> section, > header, > footer, > main, > article, > aside, > nav, > div))",
        "{$stagePrefix} > div[class^=\"ai-design-\"] > section",
        "{$stagePrefix} > div[class^=\"ai-design-\"] > header",
        "{$stagePrefix} > div[class^=\"ai-design-\"] > footer",
        "{$stagePrefix} > div[class^=\"ai-design-\"] > main",
        "{$stagePrefix} > div[class^=\"ai-design-\"] > article",
        "{$stagePrefix} > div[class^=\"ai-design-\"] > aside",
        "{$stagePrefix} > div[class^=\"ai-design-\"] > nav",
        "{$stagePrefix} > div[class^=\"ai-design-\"] > div",
    ]);
@endphp

<div id="{{ e($blockId) }}" {!! $styleAttribute !!} data-lc-el="html" data-lc-container="{{ e($containerWidth) }}" class="lc-block-root w-full custom-html-block overflow-hidden relative">
    @if(!empty($customCss))
        <style>
            {!! $customCss !!}
        </style>
    @endif

    @if($applyContainedAutoPad)
        <style>
            {!! $stagePrefix !!}{--lc-stage-pad:max(16px,calc(50% - 624px));}
            @media (min-width:640px){ {!! $stagePrefix !!}{--lc-stage-pad:max(24px,calc(50% - 616px));} }
            @media (min-width:1024px){ {!! $stagePrefix !!}{--lc-stage-pad:max(32px,calc(50% - 608px));} }
            {!! $containedTargets !!}{box-sizing:border-box;padding-left:var(--lc-stage-pad);padding-right:var(--lc-stage-pad);}
        </style>
    @endif

    @if($containerWidth === 'boxed')
        <div class="lc-html-stage lc-html-boxed w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {!! $rawHtml !!}
        </div>
    @else
        <div class="lc-html-stage {{ $applyContainedAutoPad ? 'lc-html-contained' : '' }}">
            {!! $rawHtml !!}
        </div>
    @endif
</div>
