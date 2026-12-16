@php
    $direction = (string) ($props['direction'] ?? 'column');
    $rawGap = trim((string) ($props['gap'] ?? '16px'));
    $gapCss = is_numeric($rawGap)
        ? ((int) $rawGap).'px'
        : (preg_match('/^\d+(?:\.\d+)?(?:px|rem|em|%|vw|vh)$/', $rawGap) ? $rawGap : '16px');
    $alignItems = (string) ($props['alignItems'] ?? 'stretch');
    $justifyContent = (string) ($props['justifyContent'] ?? 'flex-start');
    $rawWrap = $props['wrap'] ?? 'nowrap';
    $isWrap = $rawWrap === true || $rawWrap === 'wrap' || $rawWrap === 'wrap-reverse';

    $alignMap = [
        'start' => 'items-start',
        'flex-start' => 'items-start',
        'center' => 'items-center',
        'end' => 'items-end',
        'flex-end' => 'items-end',
        'stretch' => 'items-stretch',
    ];

    $justifyMap = [
        'start' => 'justify-start',
        'flex-start' => 'justify-start',
        'center' => 'justify-center',
        'end' => 'justify-end',
        'flex-end' => 'justify-end',
        'between' => 'justify-between',
        'space-between' => 'justify-between',
        'around' => 'justify-around',
        'space-around' => 'justify-around',
    ];

    $isRow = $direction === 'row' || $direction === 'row-reverse';
    $flexDirClass = $isRow
        ? 'flex flex-row flex-wrap'
        : 'flex flex-col';
    $alignClass = $alignMap[$alignItems] ?? 'items-stretch';
    $justifyClass = $justifyMap[$justifyContent] ?? 'justify-start';
    $wrapClass = $isWrap ? 'flex-wrap' : '';
    $mergedStyle = 'display: flex; flex-direction: '.($isRow ? 'row' : 'column').'; gap: '.$gapCss.';';
    // This attribute is generated and escaped by BlockRendererService. Merge it
    // after layout defaults so base styles match the editor's container root.
    $baseStyle = preg_match('/^style="([^"]*)"$/', $styleAttribute, $styleMatch) ? $styleMatch[1] : '';
@endphp

<div
    id="{{ $id }}"
    style="{{ $mergedStyle }} {!! $baseStyle !!}"
    data-lc-el="container"
    class="lc-block-root lc-container {{ $isRow ? 'lc-row-container' : '' }} w-full max-w-7xl mx-auto px-4 sm:px-6 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 {{ $flexDirClass }} {{ $alignClass }} {{ $justifyClass }} {{ $wrapClass }}"
>
    {!! $childrenHtml !!}
</div>
