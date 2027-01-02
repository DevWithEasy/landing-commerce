@php
    $chart = is_array($props['sizeChart'] ?? null) ? $props['sizeChart'] : [];
    $columns = is_array($chart['columns'] ?? null) ? array_slice($chart['columns'], 0, 8) : [];
    $rawRows = is_array($chart['rows'] ?? null) ? array_slice($chart['rows'], 0, 30) : [];
    $rows = array_filter($rawRows, static fn ($row) => is_array($row) && ($row['visible'] ?? true) !== false
        && is_array($row['cells'] ?? null) && is_string($row['cells'][0] ?? null) && trim($row['cells'][0]) !== '');
    $title = is_string($props['title'] ?? null) ? $props['title'] : '';
    $instructions = is_string($props['instructions'] ?? null) ? $props['instructions'] : '';
    $altText = is_string($props['altText'] ?? null) ? $props['altText'] : '';
    $rawUrl = is_string($props['imageUrl'] ?? null) ? trim($props['imageUrl']) : '';
    $image = $rawUrl !== '' && ! preg_match('/[\s\x00-\x1f\x7f\\\\]/', $rawUrl) && preg_match('~^(?:/(?!/)|https?://[^/]+)~i', $rawUrl) ? $rawUrl : '';
    $imageAbove = ($props['guideImagePosition'] ?? 'below') === 'above';
    $unit = match ($props['sizeUnit'] ?? '') { 'cm' => 'cm', 'in' => 'inch', default => '' };
    $rawAccent = $props['accentColor'] ?? null;
    $accent = is_string($rawAccent) && preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $rawAccent) ? $rawAccent : 'var(--lc-primary, #16a34a)';
@endphp
<section {!! $styleAttribute !!} class="lc-block-root w-full">
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
        <span data-lc-el="marker" aria-hidden="true" style="background-color: {{ $accent }}" class="mb-3 block h-1 w-12 rounded-full"></span>
        @if($title !== '')<h2 data-lc-el="title" class="text-2xl font-bold text-slate-900">{{ $title }}</h2>@endif
        @if($instructions !== '')<p data-lc-el="instructions" class="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{{ $instructions }}</p>@endif
        @if($unit !== '')<p data-lc-el="unit" class="mt-3 text-xs font-semibold text-slate-600">মাপের একক: {{ $unit }}</p>@endif
        @if($imageAbove && $image !== '')<img data-lc-el="image" src="{{ $image }}"{!! \App\Modules\PageBuilder\Support\ResponsiveImage::attributes($image, 'auto, 100vw') !!} alt="{{ $altText }}" class="my-5 h-auto max-w-full rounded-xl object-contain" loading="lazy" />@endif
        @if(count($columns) > 0 && count($rows) > 0)
            <div class="mt-5 max-w-full overflow-x-auto" tabindex="0" role="region" aria-label="{{ ($title !== '' ? $title : 'Size guide').' — scrollable size chart' }}">
                <table data-lc-el="table" aria-label="{{ $title !== '' ? $title : 'Size guide' }}" class="w-full border-collapse overflow-hidden rounded-2xl border border-slate-200 text-left text-sm shadow-xs" style="min-width: {{ max(320, count($columns) * 120) }}px">
                    <thead><tr>
                        @foreach($columns as $index => $column)
                            @php $label = is_array($column) && is_string($column['label'] ?? null) ? trim($column['label']) : ''; @endphp
                            <th scope="col" data-lc-el="header" class="border-b border-slate-300 bg-slate-100/80 px-3 py-3 text-left font-semibold text-slate-900 first:rounded-l-full last:rounded-r-full">{{ $label !== '' ? $label : 'Column '.($index + 1) }}</th>
                        @endforeach
                    </tr></thead>
                    <tbody>
                        @foreach($rows as $row)
                            <tr data-lc-el="row" class="border-b border-slate-200">
                                @foreach($columns as $index => $column)
                                    @php $cell = is_string($row['cells'][$index] ?? null) ? $row['cells'][$index] : ''; @endphp
                                    @if($index === 0)
                                        <th scope="row" data-lc-el="cell" class="whitespace-pre-line break-words px-3 py-3 text-left font-semibold text-slate-800">{{ trim($cell) !== '' ? $cell : '—' }}</th>
                                    @else
                                        <td data-lc-el="cell" class="whitespace-pre-line break-words px-3 py-3 text-slate-700">{{ trim($cell) !== '' ? $cell : '—' }}</td>
                                    @endif
                                @endforeach
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        @endif
        @if(!$imageAbove && $image !== '')<img data-lc-el="image" src="{{ $image }}"{!! \App\Modules\PageBuilder\Support\ResponsiveImage::attributes($image, 'auto, 100vw') !!} alt="{{ $altText }}" class="my-5 h-auto max-w-full rounded-xl object-contain" loading="lazy" />@endif
    </div>
</section>
