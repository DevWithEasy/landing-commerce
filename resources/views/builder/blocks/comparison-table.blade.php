@php
    $title = trim((string) ($props['title'] ?? ''));
    $subtitle = trim((string) ($props['subtitle'] ?? ''));
    $leftHeader = trim((string) ($props['leftHeader'] ?? 'আমাদের প্রোডাক্ট'));
    $rightHeader = trim((string) ($props['rightHeader'] ?? 'সাধারণ প্রোডাক্ট'));
    $rows = is_array($props['rows'] ?? null) ? $props['rows'] : [];

    $designVariant = trim((string) ($props['designVariant'] ?? ''));
    $isElevated = $designVariant === 'elevated-columns';

    $safeColor = static fn ($val, string $fallback): string => is_string($val) && preg_match('/^#[0-9a-fA-F]{3,8}$/', trim($val)) ? trim($val) : $fallback;
    $leftAccent = $safeColor($props['leftAccentColor'] ?? null, 'var(--lc-primary, #16a34a)');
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
                            <th class="px-4 py-3.5 font-extrabold text-white text-center w-1/3{{ $isElevated ? ' pt-6' : '' }}" style="background-color: {{ $leftAccent }};">
                                @if($isElevated)
                                    <span class="mb-1 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shadow-sm" style="color: {{ $leftAccent }};">
                                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 18h14M5 18l1.5-9 3.5 3 2-6 2 6 3.5-3L19 18M5 18v2h14v-2" /></svg>
                                        সেরা পছন্দ
                                    </span>
                                    <span class="block">{{ $leftHeader }}</span>
                                @else
                                    {{ $leftHeader }}
                                @endif
                            </th>
                            <th class="px-4 py-3.5 font-bold text-white text-center w-1/3{{ $isElevated ? ' pt-6' : '' }}" style="background-color: {{ $rightAccent }};">
                                @if($isElevated)
                                    <span class="mb-1 block h-4" aria-hidden="true"></span>
                                    <span class="block">{{ $rightHeader }}</span>
                                @else
                                    {{ $rightHeader }}
                                @endif
                            </th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        @foreach($rows as $row)
                            <tr class="hover:bg-slate-50/70 transition-colors">
                                <td class="px-4 py-3.5 font-semibold text-slate-800">{{ (string) ($row['feature'] ?? '') }}</td>
                                <td class="{{ $isElevated ? 'px-4 py-3.5 text-center font-semibold text-primary-800 bg-primary-50/60' : 'px-4 py-3.5 text-center font-semibold text-primary-800 bg-primary-50/40' }}"@if($isElevated) style="box-shadow: inset 0 0 0 2px color-mix(in srgb, {{ $leftAccent }} 45%, transparent);"@endif>
                                    <span class="inline-flex items-center justify-center gap-1.5">
                                        @if($isElevated)
                                            <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold" style="background-color: color-mix(in srgb, {{ $leftAccent }} 12%, transparent); color: {{ $leftAccent }};">
                                                <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.75" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
                                                <span>{{ (string) ($row['leftValue'] ?? '') }}</span>
                                            </span>
                                        @else
                                            <span class="font-bold" style="color: {{ $leftAccent }};">✓</span>
                                            <span>{{ (string) ($row['leftValue'] ?? '') }}</span>
                                        @endif
                                    </span>
                                </td>
                                <td class="px-4 py-3.5 text-center text-slate-500">
                                    <span class="inline-flex items-center justify-center gap-1.5">
                                        @if($isElevated)
                                            <span class="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-500">
                                                <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 6l12 12M18 6L6 18" /></svg>
                                                <span>{{ (string) ($row['rightValue'] ?? '') }}</span>
                                            </span>
                                        @else
                                            <span class="text-rose-500 font-bold">✕</span>
                                            <span>{{ (string) ($row['rightValue'] ?? '') }}</span>
                                        @endif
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
