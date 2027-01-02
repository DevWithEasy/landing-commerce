@php
    $layout = ($props['layout'] ?? 'card') === 'compact' ? 'compact' : 'card';
    $cleanCss = static fn (?string $v, string $fallback): string => str_replace(['"', ';', '<', '>'], '', trim((string) $v)) ?: $fallback;

    $bgColor = $cleanCss($props['bgColor'] ?? null, '#f0fdf4');
    $borderColor = $cleanCss($props['borderColor'] ?? null, '#bbf7d0');
    $titleColor = $cleanCss($props['titleColor'] ?? null, '#0f172a');
    $callBg = $cleanCss($props['callButtonBgColor'] ?? null, '#0f172a');
    $waBg = $cleanCss($props['whatsappButtonBgColor'] ?? null, '#16a34a');

    $rawPhone = (string) ($props['phoneNumber'] ?? '');
    $cleanPhone = \App\Modules\PageBuilder\Services\BusinessContactLinks::phone($rawPhone);
    $telHref = $cleanPhone !== '' ? 'tel:' . $cleanPhone : '';
    $waHref = \App\Modules\PageBuilder\Services\CtaLinks::whatsappTarget($props['whatsappNumber'] ?? '', (string) ($props['whatsappMessage'] ?? ''));

    $headline = (string) ($props['headline'] ?? 'অর্ডার করতে বা যেকোনো প্রশ্নে সরাসরি কথা বলুন');
    $subtitle = trim((string) ($props['subtitle'] ?? ''));
    $callLabel = trim((string) ($props['callButtonLabel'] ?? '')) ?: ($rawPhone !== '' ? $rawPhone : 'কল করুন');
    $waLabel = trim((string) ($props['whatsappButtonLabel'] ?? '')) ?: 'WhatsApp-এ মেসেজ দিন';
    $availabilityNote = trim((string) ($props['availabilityNote'] ?? ''));
@endphp

@if($layout === 'compact')
<section {!! $styleAttribute !!} class="lc-block-root w-full py-6">
    <div class="max-w-5xl mx-auto px-4 sm:px-6">
        <div data-lc-el="card" style="background-color: {{ e($bgColor) }}; border-color: {{ e($borderColor) }};" class="rounded-2xl border px-5 py-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
            <div class="text-center md:text-left">
                <p data-lc-el="title" style="color: {{ e($titleColor) }};" class="text-base font-extrabold">
                    {{ $headline }}
                </p>
                @if($availabilityNote !== '')
                    <p class="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                        <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        <span>{{ $availabilityNote }}</span>
                    </p>
                @endif
            </div>
            <div class="flex flex-wrap items-center justify-center gap-3">
                @if($telHref !== '')
                    <a href="{{ $telHref }}" data-lc-el="call-button" style="background-color: {{ e($callBg) }}; color: #ffffff;" class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md ring-2 ring-black/5 hover:opacity-95 hover:-translate-y-0.5 transition">
                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                        <span>{{ $callLabel }}</span>
                    </a>
                @endif
                @if($waHref !== '')
                    <a href="{{ $waHref }}" target="_blank" rel="noopener noreferrer" data-lc-el="whatsapp-button" style="background-color: {{ e($waBg) }}; background-image: linear-gradient(135deg, {{ e($waBg) }}, color-mix(in srgb, {{ e($waBg) }} 78%, black)); color: #ffffff;" class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md hover:opacity-95 hover:-translate-y-0.5 transition">
                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                        <span>{{ $waLabel }}</span>
                    </a>
                @endif
            </div>
        </div>
    </div>
</section>
@else
<section {!! $styleAttribute !!} class="lc-block-root w-full py-10">
    <div class="max-w-4xl mx-auto px-4 sm:px-6">
        <div data-lc-el="card" style="background-color: {{ e($bgColor) }}; border-color: {{ e($borderColor) }};" class="rounded-3xl border-2 p-6 sm:p-8 text-center shadow-sm">
            <h3 data-lc-el="title" style="color: {{ e($titleColor) }};" class="text-xl sm:text-2xl font-extrabold tracking-tight">
                {{ $headline }}
            </h3>

            @if($subtitle !== '')
                <p data-lc-el="subtitle" class="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
                    {{ $subtitle }}
                </p>
            @endif

            <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
                @if($telHref !== '')
                    <a href="{{ $telHref }}" data-lc-el="call-button" style="background-color: {{ e($callBg) }}; color: #ffffff;" class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md ring-2 ring-black/5 hover:opacity-95 hover:-translate-y-0.5 transition">
                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                        <span>{{ $callLabel }}</span>
                    </a>
                @endif
                @if($waHref !== '')
                    <a href="{{ $waHref }}" target="_blank" rel="noopener noreferrer" data-lc-el="whatsapp-button" style="background-color: {{ e($waBg) }}; background-image: linear-gradient(135deg, {{ e($waBg) }}, color-mix(in srgb, {{ e($waBg) }} 78%, black)); color: #ffffff;" class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md hover:opacity-95 hover:-translate-y-0.5 transition">
                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                        <span>{{ $waLabel }}</span>
                    </a>
                @endif
            </div>

            @if($availabilityNote !== '')
                <p class="mt-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-3 py-1 text-xs font-semibold text-slate-600 shadow-xs">
                    <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <span>{{ $availabilityNote }}</span>
                </p>
            @endif
        </div>
    </div>
</section>
@endif
