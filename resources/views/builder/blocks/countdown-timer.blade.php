@php
    $timerMode = ($props['timerMode'] ?? 'fixed') === 'evergreen' ? 'evergreen' : 'fixed';
    $evergreenMinutes = min(10080, max(1, (int) ($props['evergreenMinutes'] ?? 120)));
    $showDays = ($props['showDays'] ?? true) !== false;

    $targetDate = (string) ($props['targetDate'] ?? '');
    $timestamp = $targetDate !== '' ? strtotime($targetDate) : false;
    $now = time();

    if ($timerMode === 'evergreen') {
        $isExpired = false;
        $diff = $evergreenMinutes * 60;
    } else {
        $isExpired = $timestamp ? ($timestamp <= $now) : false;
        $diff = $timestamp && !$isExpired ? max(0, $timestamp - $now) : 0;
    }

    $days = $showDays ? (int) floor($diff / 86400) : 0;
    $remAfterDays = $showDays ? ($diff % 86400) : $diff;
    $hours = (int) floor($remAfterDays / 3600);
    $minutes = (int) floor(($remAfterDays % 3600) / 60);
    $seconds = (int) ($remAfterDays % 60);

    $daysLabel = trim((string) ($props['daysLabel'] ?? 'Days')) ?: 'Days';
    $hoursLabel = trim((string) ($props['hoursLabel'] ?? 'Hours')) ?: 'Hours';
    $minutesLabel = trim((string) ($props['minutesLabel'] ?? 'Minutes')) ?: 'Minutes';
    $secondsLabel = trim((string) ($props['secondsLabel'] ?? 'Seconds')) ?: 'Seconds';

    $accentColor = trim((string) ($props['accentColor'] ?? '')) ?: 'var(--lc-primary, #e11d48)';
    $sectionBgColor = trim((string) ($props['sectionBgColor'] ?? '')) ?: 'var(--lc-primary-soft, #fff1f2)';
    $boxBgColor = trim((string) ($props['boxBgColor'] ?? '#ffffff')) ?: '#ffffff';
    $boxTextColor = trim((string) ($props['boxTextColor'] ?? '')) ?: $accentColor;
    $labelColor = trim((string) ($props['labelColor'] ?? '')) ?: 'color-mix(in srgb, '.$accentColor.' 35%, #0f172a)';
    $borderColor = trim((string) ($props['borderColor'] ?? '')) ?: 'color-mix(in srgb, '.$accentColor.' 26%, #ffffff)';

    $expiryAction = ($props['expiryAction'] ?? 'show_message') === 'hide' ? 'hide' : 'show_message';
    $expiryMessage = (string) ($props['expiryMessage'] ?? 'This limited time promotion has concluded.');
    $timerId = 'lc-timer-' . preg_replace('/[^a-zA-Z0-9_-]/', '', (string) ($block['id'] ?? uniqid()));

    $designVariant = trim((string) ($props['designVariant'] ?? ''));
    $isPill = $designVariant === 'clean-pill';
    $isFlip = $designVariant === 'flip-cards';
    $isDark = $designVariant === 'dark-urgency';
    $isVariantSpacing = $isPill || $isFlip || $isDark;

    $timeboxShadow = match (true) {
        $isFlip => 'box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.3), inset 0 -2px 0 rgba(2, 6, 23, 0.15), 0 8px 18px rgba(2, 6, 23, 0.18); ',
        $isDark => 'box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.16), 0 10px 22px -8px '.e($boxBgColor).'; ',
        $isPill => 'box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.25), 0 4px 10px rgba(2, 6, 23, 0.12); ',
        default => '',
    };
    $timeboxGradient = $isDark ? 'background-image: linear-gradient(180deg, '.e($boxBgColor).', color-mix(in srgb, '.e($boxBgColor).' 80%, black)); ' : '';
    $timeboxRadius = $isPill ? 'rounded-2xl' : ($isFlip ? 'rounded-lg' : 'rounded-xl');
    $timeboxShadowClass = $isVariantSpacing ? '' : 'shadow-md';
    $timeboxStyle = 'background-color: '.e($boxBgColor).'; color: '.e($boxTextColor).'; border-color: '.e($borderColor).'; '.$timeboxGradient.$timeboxShadow;
    $timeboxClass = 'w-14 sm:w-16 h-14 sm:h-16 '.$timeboxRadius.' '.$timeboxShadowClass.' border flex items-center justify-center font-extrabold text-2xl sm:text-3xl font-mono tabular-nums';
@endphp

@if(!$isExpired || $expiryAction !== 'hide')
<section
    id="{{ e($timerId) }}"
    {!! $styleAttribute !!}
    class="lc-block-root w-full py-8 border-y"
    style="background-color: {{ e($sectionBgColor) }}; color: {{ e($labelColor) }}; border-color: {{ e($borderColor) }};"
    data-lc-countdown="1"
    data-timer-mode="{{ e($timerMode) }}"
    data-target="{{ e($targetDate) }}"
    data-evergreen-minutes="{{ $evergreenMinutes }}"
    data-show-days="{{ $showDays ? '1' : '0' }}"
    data-expiry-action="{{ e($expiryAction) }}"
>
    <div class="max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <div data-lc-timer-expired class="font-bold text-lg {{ $isExpired ? '' : 'hidden' }}" style="color: {{ e($accentColor) }};">
            {{ $expiryMessage }}
        </div>

        <div data-lc-timer-active class="{{ $isExpired ? 'hidden' : '' }}">
            <div
                data-lc-el="headline"
                style="color: {{ e($accentColor) }}; border-color: {{ e($borderColor) }}; background-color: color-mix(in srgb, {{ e($accentColor) }} 12%, transparent);"
                class="inline-flex items-center space-x-1.5 px-3.5 py-1 rounded-full border text-xs font-bold uppercase tracking-wider mb-3"
            >
                <svg class="w-4 h-4 animate-pulse shrink-0" style="color: {{ e($accentColor) }};" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.316.492-.59 1.05-.85 1.63-.526 1.173-1.002 2.456-1.523 3.734-.144.354-.294.708-.45 1.055a4 4 0 106.35 4.887 7.02 7.02 0 00.75-2.887c0-2.433-.943-4.526-2.455-8.904z" clip-rule="evenodd" />
                </svg>
                <span>{{ $props['headline'] ?? 'Urgent Limited Deal' }}</span>
            </div>

            @if(!empty($props['urgencyText']))
                <p data-lc-el="urgency" style="color: {{ e($labelColor) }};" class="text-sm font-semibold mb-4">
                    {{ $props['urgencyText'] }}
                </p>
            @endif

            <div class="flex items-center justify-center {{ $isVariantSpacing ? 'gap-3 sm:gap-5' : 'space-x-2 sm:space-x-4' }}">
                @if($showDays)
                    <div class="flex flex-col items-center">
                        <div data-lc-el="timebox" data-unit="days" style="{{ $timeboxStyle }}" class="{{ $timeboxClass }}">
                            {{ sprintf('%02d', $days) }}
                        </div>
                        <span data-lc-el="timer-label" style="color: {{ e($labelColor) }};" class="text-[10px] sm:text-xs font-bold uppercase tracking-wider mt-1.5">{{ $daysLabel }}</span>
                    </div>
                    <span class="text-2xl font-bold opacity-60" style="color: {{ e($accentColor) }};">:</span>
                @endif

                <div class="flex flex-col items-center">
                    <div data-lc-el="timebox" data-unit="hours" style="{{ $timeboxStyle }}" class="{{ $timeboxClass }}">
                        {{ sprintf('%02d', $hours) }}
                    </div>
                    <span data-lc-el="timer-label" style="color: {{ e($labelColor) }};" class="text-[10px] sm:text-xs font-bold uppercase tracking-wider mt-1.5">{{ $hoursLabel }}</span>
                </div>

                <span class="text-2xl font-bold opacity-60" style="color: {{ e($accentColor) }};">:</span>

                <div class="flex flex-col items-center">
                    <div data-lc-el="timebox" data-unit="minutes" style="{{ $timeboxStyle }}" class="{{ $timeboxClass }}">
                        {{ sprintf('%02d', $minutes) }}
                    </div>
                    <span data-lc-el="timer-label" style="color: {{ e($labelColor) }};" class="text-[10px] sm:text-xs font-bold uppercase tracking-wider mt-1.5">{{ $minutesLabel }}</span>
                </div>

                <span class="text-2xl font-bold opacity-60" style="color: {{ e($accentColor) }};">:</span>

                <div class="flex flex-col items-center">
                    <div data-lc-el="timebox" data-unit="seconds" style="{{ $timeboxStyle }}" class="{{ $timeboxClass }}">
                        {{ sprintf('%02d', $seconds) }}
                    </div>
                    <span data-lc-el="timer-label" style="color: {{ e($labelColor) }};" class="text-[10px] sm:text-xs font-bold uppercase tracking-wider mt-1.5">{{ $secondsLabel }}</span>
                </div>
            </div>
        </div>
    </div>
</section>
<script>
(function () {
    var root = document.getElementById(@json($timerId));
    if (!root || root.dataset.lcCountdownInit === '1') return;
    root.dataset.lcCountdownInit = '1';

    var mode = root.dataset.timerMode || 'fixed';
    var showDays = root.dataset.showDays === '1';
    var expiryAction = root.dataset.expiryAction || 'show_message';
    var endMs = 0;

    if (mode === 'evergreen') {
        var mins = Math.min(10080, Math.max(1, parseInt(root.dataset.evergreenMinutes || '120', 10) || 120));
        var storageKey = 'lc_evergreen_' + root.id + '_' + mins;
        try {
            var saved = parseInt(window.localStorage.getItem(storageKey) || '', 10);
            if (isFinite(saved) && saved > Date.now()) {
                endMs = saved;
            } else {
                endMs = Date.now() + mins * 60000;
                window.localStorage.setItem(storageKey, String(endMs));
            }
        } catch (e) {
            endMs = Date.now() + mins * 60000;
        }
    } else {
        var parsed = Date.parse(root.dataset.target || '');
        if (!isFinite(parsed)) return;
        endMs = parsed;
    }

    var daysEl = root.querySelector('[data-unit="days"]');
    var hoursEl = root.querySelector('[data-unit="hours"]');
    var minsEl = root.querySelector('[data-unit="minutes"]');
    var secsEl = root.querySelector('[data-unit="seconds"]');
    var activeEl = root.querySelector('[data-lc-timer-active]');
    var expiredEl = root.querySelector('[data-lc-timer-expired]');

    var pad = function (n) { return String(Math.max(0, n)).padStart(2, '0'); };

    var tick = function () {
        var diff = endMs - Date.now();
        if (diff <= 0) {
            if (expiryAction === 'hide') {
                root.style.display = 'none';
            } else {
                if (activeEl) activeEl.classList.add('hidden');
                if (expiredEl) expiredEl.classList.remove('hidden');
            }
            return false;
        }
        var totalSec = Math.floor(diff / 1000);
        var d = showDays ? Math.floor(totalSec / 86400) : 0;
        var rem = showDays ? (totalSec % 86400) : totalSec;
        var h = Math.floor(rem / 3600);
        var m = Math.floor((rem % 3600) / 60);
        var s = rem % 60;
        if (daysEl) daysEl.textContent = pad(d);
        if (hoursEl) hoursEl.textContent = pad(h);
        if (minsEl) minsEl.textContent = pad(m);
        if (secsEl) secsEl.textContent = pad(s);
        return true;
    };

    if (tick()) {
        var iv = window.setInterval(function () {
            if (!tick()) window.clearInterval(iv);
        }, 1000);
    }
})();
</script>
@endif
