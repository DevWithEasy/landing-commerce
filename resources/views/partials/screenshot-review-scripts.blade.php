<script>
document.querySelectorAll('[data-sr-carousel]').forEach(function (root) {
    var cards = Array.from(root.querySelectorAll('[data-sr-card]'));
    var dots = Array.from(root.querySelectorAll('[data-sr-dot]'));
    var count = root.querySelector('[data-sr-count]');
    var dialog = root.querySelector('[data-sr-dialog]');
    var active = 0, paused = false, focused = false;
    if (!cards.length) return;
    function render() {
        cards.forEach(function (card, i) {
            var offset = i - active;
            if (offset > cards.length / 2) offset -= cards.length;
            if (offset < -cards.length / 2) offset += cards.length;
            card.dataset.position = offset;
            card.style.zIndex = 10 - Math.abs(offset);
            card.hidden = Math.abs(offset) > 3;
            card.setAttribute('aria-label', (i === active ? 'Open' : 'Select') + ' review ' + (i + 1));
        });
        dots.forEach(function (dot, i) { if (i === active) dot.setAttribute('aria-current', 'true'); else dot.removeAttribute('aria-current'); });
        if (count) count.textContent = String(active + 1).padStart(2, '0') + ' / ' + String(cards.length).padStart(2, '0');
    }
    function go(index) { active = (index + cards.length) % cards.length; render(); }
    cards.forEach(function (card, i) { card.addEventListener('click', function () {
        if (active !== i) { go(i); return; }
        var url = card.dataset.url;
        if (!url || !dialog) return;
        var img = dialog.querySelector('img'); img.src = url;
        var source = card.querySelector('img'); img.alt = source ? source.alt : 'Customer review screenshot';
        dialog.showModal();
    }); });
    dots.forEach(function (dot, i) { dot.addEventListener('click', function () { go(i); }); });
    var stage = root.querySelector('.lc-sr-stage'), startX = null;
    if (stage) {
        stage.addEventListener('touchstart', function (e) { startX = e.touches[0] ? e.touches[0].clientX : null; }, { passive: true });
        stage.addEventListener('touchend', function (e) { var end = e.changedTouches[0] && e.changedTouches[0].clientX; if (startX !== null && end !== undefined && Math.abs(end - startX) > 50 && cards.length > 1) go(active + (end < startX ? 1 : -1)); startX = null; }, { passive: true });
    }
    var prev = root.querySelector('[data-sr-prev]'), next = root.querySelector('[data-sr-next]');
    if (prev) prev.addEventListener('click', function () { go(active - 1); });
    if (next) next.addEventListener('click', function () { go(active + 1); });
    if (dialog) { dialog.querySelector('[data-sr-close]').addEventListener('click', function () { dialog.close(); }); dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); }); dialog.addEventListener('close', function () { var img = dialog.querySelector('img'); if (img) img.removeAttribute('src'); }); }
    root.addEventListener('mouseenter', function () { paused = true; }); root.addEventListener('mouseleave', function () { paused = false; });
    root.addEventListener('focusin', function () { focused = true; }); root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) focused = false; });
    if (root.dataset.autoplay === '1' && cards.length > 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        var interval = Math.max(2000, Math.min(15000, Number(root.dataset.interval) || 5000));
        window.setInterval(function () { if (!paused && !focused && !(dialog && dialog.open) && !document.hidden) go(active + 1); }, interval);
    }
});
</script>
