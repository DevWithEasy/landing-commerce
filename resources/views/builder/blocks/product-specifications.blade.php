@php
    $rows = is_array($props['specRows'] ?? null) ? $props['specRows'] : [];
    $rows = array_filter($rows, static fn ($row) => is_array($row) && ($row['visible'] ?? true) !== false
        && is_string($row['label'] ?? null) && trim($row['label']) !== ''
        && is_string($row['value'] ?? null) && trim($row['value']) !== '');
    $cards = ($props['specLayout'] ?? 'table') === 'cards';
    $title = is_string($props['title'] ?? null) ? $props['title'] : '';
    $description = is_string($props['description'] ?? null) ? $props['description'] : '';
    $rawAccent = $props['accentColor'] ?? null;
    $accent = is_string($rawAccent) && preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $rawAccent) ? $rawAccent : 'var(--lc-primary, #16a34a)';
@endphp
<section {!! $styleAttribute !!} class="lc-block-root lc-specifications-root w-full">
    <style>
        .lc-specifications-root { container-type: inline-size; }
        .lc-specifications-cards { display: grid; grid-template-columns: minmax(0,1fr); gap: 1rem; }
        @@container (min-width: 640px) {
            .lc-specifications-cards { grid-template-columns: repeat(2,minmax(0,1fr)); }
        }
    </style>
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 [.lc-container_&]:px-4 [.lc-grid_&]:px-4">
        <span data-lc-el="marker" aria-hidden="true" style="background-color: {{ $accent }}" class="mb-3 block h-1 w-12 rounded-full"></span>
        @if($title !== '')<h2 data-lc-el="title" class="text-2xl font-bold text-slate-900">{{ $title }}</h2>@endif
        @if($description !== '')<p data-lc-el="description" class="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">{{ $description }}</p>@endif
        @if(count($rows) > 0)
        @if($cards)
            <dl class="lc-specifications-cards mt-6">
                @foreach($rows as $row)
                    <div data-lc-el="row" class="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
                        <dt data-lc-el="label" class="break-words text-sm font-semibold text-slate-700">{{ $row['label'] }}</dt>
                        <dd data-lc-el="value" class="mt-1 whitespace-pre-line break-words text-sm text-slate-900">{{ $row['value'] }}</dd>
                    </div>
                @endforeach
            </dl>
        @else
            <div class="mt-6 w-full overflow-x-auto">
                <table aria-label="{{ $title !== '' ? $title : 'Product specifications' }}" class="w-full table-fixed border-collapse overflow-hidden rounded-2xl border border-slate-200 text-left text-sm shadow-xs">
                    <tbody>
                        @foreach($rows as $row)
                            <tr data-lc-el="row" class="border-b border-slate-200 last:border-b-0 odd:bg-white even:bg-slate-50/70">
                                <th scope="row" data-lc-el="label" class="w-2/5 break-words px-3 py-3 align-top font-semibold text-slate-700">{{ $row['label'] }}</th>
                                <td data-lc-el="value" class="whitespace-pre-line break-words px-3 py-3 align-top text-slate-900">{{ $row['value'] }}</td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        @endif
        @endif
    </div>
</section>
