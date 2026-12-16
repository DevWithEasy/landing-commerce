@php
    $title = trim((string) ($props['title'] ?? ''));
    $subtitle = trim((string) ($props['subtitle'] ?? ''));
    $leftHeader = trim((string) ($props['leftHeader'] ?? 'আমাদের প্রোডাক্ট'));
    $rightHeader = trim((string) ($props['rightHeader'] ?? 'সাধারণ প্রোডাক্ট'));
    $rows = is_array($props['rows'] ?? null) ? $props['rows'] : [];

    $safeColor = static fn ($val, string $fallback): string => is_string($val) && preg_match('/^#[0-9a-fA-F]{3,8}$/', trim($val)) ? trim($val) : $fallback;
    $leftAccent = $safeColor($props['leftAccentColor'] ?? null, '#16a34a');
    $rightAccent = $safeColor($props['rightAccentColor'] ?? null, '#64748b');
@endphp

<section id="{{ $id }}" {!! $styleAttribute !!} class="lc-block-root lc-comparison-table w-full py-10">
    <div class="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        @if($title !== '' || $subtitle !== '')
            <div class="text-center mb-8">
                @if($title !== '')
                    <h2 data-lc-el="title" class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{{ $title }}</h2>
                @endif
                @if($subtitle !== '')
                    <p data-lc-el="subtitle" class="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">{{ $subtitle }}</p>
                @endif
            </div>
        @endif

        @if(count($rows) > 0)
            <div class="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table class="w-full border-collapse text-left text-sm">
                    <thead>
                        <tr class="border-b border-slate-200">
                            <th class="px-4 py-3.5 font-bold text-slate-700 bg-slate-50 w-1/3">বৈশিষ্ট্য</th>
                            <th class="px-4 py-3.5 font-extrabold text-white text-center w-1/3" style="background-color: {{ $leftAccent }};">{{ $leftHeader }}</th>
                            <th class="px-4 py-3.5 font-bold text-white text-center w-1/3" style="background-color: {{ $rightAccent }};">{{ $rightHeader }}</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        @foreach($rows as $row)
                            <tr class="hover:bg-slate-50/70 transition-colors">
                                <td class="px-4 py-3.5 font-semibold text-slate-800">{{ (string) ($row['feature'] ?? '') }}</td>
                                <td class="px-4 py-3.5 text-center font-semibold text-emerald-800 bg-emerald-50/40">
                                    <span class="inline-flex items-center justify-center gap-1.5">
                                        <span class="font-bold" style="color: {{ $leftAccent }};">✓</span>
                                        <span>{{ (string) ($row['leftValue'] ?? '') }}</span>
                                    </span>
                                </td>
                                <td class="px-4 py-3.5 text-center text-slate-500">
                                    <span class="inline-flex items-center justify-center gap-1.5">
                                        <span class="text-rose-500 font-bold">✕</span>
                                        <span>{{ (string) ($row['rightValue'] ?? '') }}</span>
                                    </span>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        @endif
    </div>
</section>
