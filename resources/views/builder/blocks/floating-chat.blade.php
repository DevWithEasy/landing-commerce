@php
    $cleanCss = static fn (?string $v, string $fallback): string => str_replace(['"', ';', '<', '>'], '', trim((string) $v)) ?: $fallback;

    $isLeft = ($props['position'] ?? 'bottom-right') === 'bottom-left';
    $themeFallback = is_string($context['themePrimaryColor'] ?? null) ? $context['themePrimaryColor'] : 'var(--lc-primary, #22c55e)';
    $primaryColor = $cleanCss($props['primaryColor'] ?? $themeFallback, $themeFallback);
    $buttonLabel = trim((string) ($props['buttonLabel'] ?? 'কথা বলুন'));
    $greetingTitle = (string) ($props['greetingTitle'] ?? 'সাহায্য প্রয়োজন?');
    $greetingSubtitle = (string) ($props['greetingSubtitle'] ?? 'যেকোনো মাধ্যমে সরাসরি আমাদের সাথে যোগাযোগ করুন');
    $pulse = ($props['pulseAnimation'] ?? true) !== false;
    $defaultOpen = !empty($props['defaultOpen']);

    $channels = [];

    if (($props['showCall'] ?? true) !== false) {
        $cleanPhone = \App\Modules\PageBuilder\Services\BusinessContactLinks::phone($props['phoneNumber'] ?? '');
        if ($cleanPhone !== '') {
            $channels[] = [
                'key' => 'call',
                'label' => (string) ($props['callLabel'] ?? 'সরাসরি কল করুন'),
                'sublabel' => $cleanPhone,
                'href' => 'tel:' . $cleanPhone,
                'bg' => '#0f172a',
                'external' => false,
                'svg' => '<svg class="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>',
            ];
        }
    }

    if (($props['showWhatsApp'] ?? true) !== false) {
        $waHref = \App\Modules\PageBuilder\Services\CtaLinks::whatsappTarget($props['whatsappNumber'] ?? '', (string) ($props['whatsappMessage'] ?? ''));
        if ($waHref !== '') {
            $channels[] = [
                'key' => 'whatsapp',
                'label' => (string) ($props['whatsappLabel'] ?? 'WhatsApp মেসেজ'),
                'sublabel' => 'তাৎক্ষণিক রিপ্লাই',
                'href' => $waHref,
                'bg' => '#16a34a',
                'external' => true,
                'svg' => '<svg class="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>',
            ];
        }
    }

    if (($props['showMessenger'] ?? true) !== false) {
        $rawMessenger = trim((string) ($props['messengerUsername'] ?? ''));
        if ($rawMessenger !== '') {
            if (preg_match('/^https?:\/\//i', $rawMessenger)) {
                $mHref = \App\Modules\PageBuilder\Services\BlockRendererService::sanitizeUrl($rawMessenger);
            } else {
                $handle = preg_replace('/^(?:@|m\.me\/|fb\.com\/|facebook\.com\/)/i', '', $rawMessenger) ?? '';
                $handle = preg_replace('/[^a-zA-Z0-9._-]/', '', $handle) ?? '';
                $mHref = $handle !== '' ? 'https://m.me/' . rawurlencode($handle) : '';
            }
            if ($mHref !== '') {
                $channels[] = [
                    'key' => 'messenger',
                    'label' => (string) ($props['messengerLabel'] ?? 'Messenger চ্যাট'),
                    'sublabel' => 'Facebook ইনবক্স',
                    'href' => $mHref,
                    'bg' => '#0084ff',
                    'external' => true,
                    'svg' => '<svg class="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>',
                ];
            }
        }
    }

    if (!empty($props['showTelegram'])) {
        $rawTg = trim((string) ($props['telegramUsername'] ?? ''));
        if ($rawTg !== '') {
            if (preg_match('/^https?:\/\//i', $rawTg)) {
                $tHref = \App\Modules\PageBuilder\Services\BlockRendererService::sanitizeUrl($rawTg);
            } else {
                $handle = preg_replace('/^(?:@|t\.me\/)/i', '', $rawTg) ?? '';
                $handle = preg_replace('/[^a-zA-Z0-9_]/', '', $handle) ?? '';
                $tHref = $handle !== '' ? 'https://t.me/' . rawurlencode($handle) : '';
            }
            if ($tHref !== '') {
                $channels[] = [
                    'key' => 'telegram',
                    'label' => (string) ($props['telegramLabel'] ?? 'Telegram চ্যাট'),
                    'sublabel' => 'সরাসরি মেসেজ',
                    'href' => $tHref,
                    'bg' => '#0284c7',
                    'external' => true,
                    'svg' => '<svg class="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>',
                ];
            }
        }
    }

    if (!empty($props['showEmail'])) {
        $rawEmail = filter_var(trim((string) ($props['emailAddress'] ?? '')), FILTER_VALIDATE_EMAIL);
        if (is_string($rawEmail) && $rawEmail !== '') {
            $channels[] = [
                'key' => 'email',
                'label' => (string) ($props['emailLabel'] ?? 'ইমেইল করুন'),
                'sublabel' => $rawEmail,
                'href' => 'mailto:' . $rawEmail,
                'bg' => '#475569',
                'external' => false,
                'svg' => '<svg class="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>',
            ];
        }
    }
@endphp

@if(count($channels) > 0)
<div id="{{ $id }}" data-lc-chaty="{{ $id }}" class="lc-block-root fixed bottom-5 z-40 {{ $isLeft ? 'left-5' : 'right-5' }}">
    <div class="flex flex-col {{ $isLeft ? 'items-start' : 'items-end' }} gap-3">
        <div data-lc-el="panel" data-lc-chaty-panel class="{{ $defaultOpen ? '' : 'hidden' }} w-72 overflow-hidden rounded-2xl border border-white/50 bg-white/92 backdrop-blur-md shadow-2xl">
            <div class="px-4 py-3 text-white" style="background-color: {{ e($primaryColor) }};">
                <div class="flex items-center justify-between gap-2">
                    <p class="text-sm font-extrabold leading-tight">{{ $greetingTitle }}</p>
                    <button type="button" data-lc-chaty-close aria-label="Close chat menu" class="rounded-full p-1 text-white/85 hover:bg-white/15 cursor-pointer">
                        <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                <p class="mt-1 inline-flex rounded-full bg-white/15 px-2 py-0.5 text-[10.5px] text-white/95 leading-snug">{{ $greetingSubtitle }}</p>
            </div>

            <div class="p-2.5 space-y-1.5">
                @foreach($channels as $ch)
                    <a data-lc-el="item"
                       href="{{ e($ch['href']) }}"
                       @if($ch['external']) target="_blank" rel="noopener noreferrer" @endif
                       class="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 min-h-11 transition hover:border-slate-200 hover:bg-slate-100">
                        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-xs" style="background-color: {{ e($ch['bg']) }};">
                            {!! $ch['svg'] !!}
                        </span>
                        <span class="min-w-0 flex-1">
                            <span class="block truncate text-xs font-bold text-slate-900">{{ $ch['label'] }}</span>
                            <span class="block truncate text-[10.5px] text-slate-500">{{ $ch['sublabel'] }}</span>
                        </span>
                    </a>
                @endforeach
            </div>
        </div>

        <button type="button"
                data-lc-el="trigger"
                data-lc-chaty-trigger
                aria-expanded="{{ $defaultOpen ? 'true' : 'false' }}"
                style="background-color: {{ e($primaryColor) }};"
                class="relative inline-flex items-center gap-2 rounded-full px-4 py-3 min-h-11 text-xs font-bold text-white shadow-xl transition hover:opacity-95 active:scale-95 cursor-pointer {{ $pulse ? 'ring-4 ring-black/10' : '' }}">
            <svg data-lc-chaty-icon-open class="{{ $defaultOpen ? 'hidden' : '' }} h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
            <svg data-lc-chaty-icon-close class="{{ $defaultOpen ? '' : 'hidden' }} h-5 w-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
            @if($buttonLabel !== '')
                <span>{{ $buttonLabel }}</span>
            @endif
        </button>
    </div>
</div>

<script>
    (function () {
        var root = document.querySelector('[data-lc-chaty="{{ $id }}"]');
        if (!root) return;
        var panel = root.querySelector('[data-lc-chaty-panel]');
        var trigger = root.querySelector('[data-lc-chaty-trigger]');
        var closeBtn = root.querySelector('[data-lc-chaty-close]');
        var iconOpen = root.querySelector('[data-lc-chaty-icon-open]');
        var iconClose = root.querySelector('[data-lc-chaty-icon-close]');
        if (!panel || !trigger) return;

        function setOpen(open) {
            if (open) {
                panel.classList.remove('hidden');
                if (iconOpen) iconOpen.classList.add('hidden');
                if (iconClose) iconClose.classList.remove('hidden');
                trigger.setAttribute('aria-expanded', 'true');
            } else {
                panel.classList.add('hidden');
                if (iconOpen) iconOpen.classList.remove('hidden');
                if (iconClose) iconClose.classList.add('hidden');
                trigger.setAttribute('aria-expanded', 'false');
            }
        }

        trigger.addEventListener('click', function () {
            setOpen(panel.classList.contains('hidden'));
        });

        if (closeBtn) {
            closeBtn.addEventListener('click', function () { setOpen(false); });
        }

        document.addEventListener('keydown', function (ev) {
            if (ev.key === 'Escape' && !panel.classList.contains('hidden')) {
                setOpen(false);
            }
        });
    })();
</script>
@endif
