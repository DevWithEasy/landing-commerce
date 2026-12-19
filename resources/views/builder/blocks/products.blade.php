@php
    $cleanCss = static fn (?string $v, string $fallback): string => str_replace(['"', ';', '<', '>'], '', trim((string) $v)) ?: $fallback;

    $title = trim((string) ($props['title'] ?? ''));
    $subtitle = trim((string) ($props['subtitle'] ?? ''));
    $limit = max(0, (int) ($props['limit'] ?? 0));
    $showPrice = ($props['showPrice'] ?? true) !== false;
    $showDiscountBadge = ($props['showDiscountBadge'] ?? true) !== false;
    $showDescription = !empty($props['showDescription']);
    $showCategoryTabs = !empty($props['showCategoryTabs']);
    $allCategoryTabLabel = (string) ($props['allCategoryTabLabel'] ?? 'সবগুলো');
    $orderButtonText = (string) ($props['orderButtonText'] ?? 'অর্ডার করুন');
    $loadMoreText = (string) ($props['loadMoreText'] ?? 'আরও দেখুন');
    $designVariant = trim((string) ($props['designVariant'] ?? ''));
    $isMinimalCard = $designVariant === 'minimal-card';
    $isElevatedShadow = $designVariant === 'elevated-shadow';
    $isDarkStudio = $designVariant === 'dark-studio';
    $isGlassBadge = $designVariant === 'glass-badge';
    $cardVariantClasses = $isDarkStudio
        ? 'rounded-2xl border border-slate-800 bg-slate-900 shadow-lg hover:border-primary-500 text-white'
        : ($isElevatedShadow
            ? 'rounded-3xl border border-slate-100 bg-white shadow-lg hover:-translate-y-1 hover:shadow-2xl'
            : ($isMinimalCard
                ? 'rounded-2xl border border-transparent bg-slate-50/80 hover:bg-white hover:shadow-md'
                : ($isGlassBadge
                    ? 'rounded-2xl border border-white/70 bg-white/80 backdrop-blur-md shadow-md hover:shadow-xl'
                    : 'rounded-2xl border border-slate-200 bg-white shadow-2xs hover:shadow-md')));
    $themeFallback = is_string($context['themePrimaryColor'] ?? null) ? $context['themePrimaryColor'] : '#16a34a';
    $accentColor = $cleanCss($props['accentColor'] ?? ($styles['buttonBgColor'] ?? $themeFallback), $themeFallback);

    $cols = (int) ($props['columns'] ?? 4);
    $tabletCols = (int) ($props['tabletColumns'] ?? 2);
    $mobileCols = (int) ($props['mobileColumns'] ?? 2);

    $desktopColClass = match ($cols) {
        2 => 'lg:grid-cols-2',
        3 => 'lg:grid-cols-3',
        default => 'lg:grid-cols-4',
    };
    $tabletColClass = $tabletCols === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2';
    $mobileColClass = $mobileCols === 1 ? 'grid-cols-1' : 'grid-cols-2';

    $items = isset($products) ? $products : collect();
    $totalCount = $items->count();
    $hasMore = $limit > 0 && $totalCount > $limit;

    $resolveImg = static function ($prod): ?string {
        $firstVar = $prod->variants?->first();
        $candidates = [
            $firstVar?->images?->first()?->url,
            $prod->primaryImage?->url,
            $prod->images?->first()?->url,
        ];
        foreach ($candidates as $url) {
            if (is_string($url) && trim($url) !== '') {
                return $url;
            }
        }
        return null;
    };

    // Build category filter tabs from matched products
    $tabCategories = [];
    $quickSelectMeta = [];
    foreach ($items as $p) {
        if ($p->relationLoaded('categories')) {
            foreach ($p->categories as $c) {
                $tabCategories[$c->id] = ['id' => (int) $c->id, 'name' => (string) $c->name];
            }
        }

        $packSize = max(1, (int) ($p->combo_pack_size ?? 1));
        $isCombo = $packSize > 1;
        $variants = $p->variants ?? collect();
        $hasMultipleVariants = $variants->count() > 1;

        if ($isCombo || $hasMultipleVariants) {
            $imgUrl = $resolveImg($p) ?? '';
            $rawColors = is_array($p->combo_colors) ? $p->combo_colors : [];
            $colors = [];
            foreach ($rawColors as $rc) {
                if (is_string($rc) && trim($rc) !== '') {
                    $colors[] = ['name' => trim($rc), 'image_url' => $imgUrl];
                } elseif (is_array($rc) && !empty($rc['name'])) {
                    $colors[] = [
                        'name' => trim((string) $rc['name']),
                        'image_url' => (string) ($rc['image_url'] ?? ($rc['imageUrl'] ?? $imgUrl)),
                    ];
                }
            }
            $rawSizes = is_array($p->combo_sizes) ? $p->combo_sizes : [];
            $sizes = array_values(array_filter(array_map(static fn ($s) => trim((string) $s), $rawSizes)));

            $quickSelectMeta[$p->id] = [
                'id' => (int) $p->id,
                'title' => (string) $p->title,
                'image' => $imgUrl,
                'is_free_shipping' => (bool) ($p->is_free_shipping ?? false),
                'is_combo' => $isCombo,
                'pack_size' => $packSize,
                'colors' => $colors,
                'sizes' => $sizes,
                'variants' => $variants->map(static function ($v) use ($p, $imgUrl) {
                    $reg = (float) ($v->regular_price ?? $p->regular_price ?? 0);
                    $sale = $v->sale_price ?? $p->sale_price;
                    $eff = ($sale !== null && (float) $sale > 0 && (float) $sale < $reg) ? (float) $sale : $reg;
                    $disc = ($eff < $reg && $reg > 0) ? (int) round((($reg - $eff) / $reg) * 100) : 0;
                    return [
                        'id' => (int) $v->id,
                        'name' => (string) $v->name,
                        'price' => $eff,
                        'regular_price' => $reg,
                        'discount_pct' => $disc,
                        'manage_stock' => (bool) ($v->manage_stock ?? false),
                        'stock_quantity' => (int) ($v->stock_quantity ?? 0),
                        'image' => (string) ($v->images?->first()?->url ?? $imgUrl),
                    ];
                })->values()->all(),
            ];
        }
    }
@endphp

<section id="{{ $id }}" {!! $styleAttribute !!} data-lc-el="section" data-lc-product-source="1" data-lc-products-block="{{ $id }}" data-lc-products-limit="{{ $limit }}" data-lc-products-accent="{{ e($accentColor) }}" data-lc-products-btn-text="{{ e($orderButtonText) }}" class="lc-block-root w-full py-8 px-4 sm:px-6 lg:px-8">
    <div class="max-w-7xl mx-auto">
        @if($title !== '' || $subtitle !== '')
            <div class="text-center mb-6">
                @if($title !== '')
                    <h2 data-lc-el="title" class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                        {{ $title }}
                    </h2>
                @endif
                @if($subtitle !== '')
                    <p class="mt-1.5 text-sm text-slate-600 max-w-2xl mx-auto">
                        {{ $subtitle }}
                    </p>
                @endif
            </div>
        @endif

        @if($showCategoryTabs && count($tabCategories) > 0)
            <div class="mb-6 flex flex-wrap items-center justify-center gap-2" data-lc-products-tabs="{{ $id }}">
                <button type="button"
                        data-lc-products-cat-tab="0"
                        style="background-color: {{ e($accentColor) }}; border-color: {{ e($accentColor) }};"
                        class="rounded-full border px-4 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer">
                    {{ $allCategoryTabLabel }}
                </button>
                @foreach($tabCategories as $cat)
                    <button type="button"
                            data-lc-products-cat-tab="{{ $cat['id'] }}"
                            class="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 hover:border-slate-300 transition cursor-pointer">
                        {{ $cat['name'] }}
                    </button>
                @endforeach
            </div>
        @endif

        @if($items->isEmpty())
            <div class="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 py-12 px-6 text-center">
                <p class="text-sm font-semibold text-slate-700">কোনো প্রোডাক্ট পাওয়া যায়নি</p>
            </div>
        @else
            @if(!empty($quickSelectMeta))
                <script type="application/json" data-lc-products-quick-meta="{{ $id }}">
                    {!! json_encode($quickSelectMeta, JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP) !!}
                </script>
            @endif

            <div data-lc-el="grid" class="grid {{ $mobileColClass }} {{ $tabletColClass }} {{ $desktopColClass }} gap-3.5 sm:gap-5">
                @foreach($items as $idx => $item)
                    @php
                        $firstVar = $item->variants?->first();
                        $regPrice = (float) ($firstVar?->regular_price ?? $item->regular_price ?? 0);
                        $saleVal = $firstVar?->sale_price ?? $item->sale_price;
                        $effPrice = ($saleVal !== null && (float) $saleVal > 0 && (float) $saleVal < $regPrice)
                            ? (float) $saleVal
                            : $regPrice;
                        $hasDiscount = $effPrice > 0 && $effPrice < $regPrice;
                        $discountPct = ($hasDiscount && $regPrice > 0)
                            ? (int) round((($regPrice - $effPrice) / $regPrice) * 100)
                            : 0;
                        $imgUrl = $resolveImg($item);
                        $isInitiallyHidden = $limit > 0 && $idx >= $limit;
                        $catIdCsv = $item->relationLoaded('categories')
                            ? $item->categories->pluck('id')->implode(',')
                            : '';
                        $needsQuickSelect = isset($quickSelectMeta[$item->id]);
                    @endphp
                    <article data-lc-el="card" @if($designVariant !== '') data-design-variant="{{ e($designVariant) }}" @endif data-lc-product-card-idx="{{ $idx }}" data-lc-product-cats="{{ e($catIdCsv) }}" class="group flex flex-col overflow-hidden transition duration-300 {{ $cardVariantClasses }} {{ $isInitiallyHidden ? 'hidden' : '' }}">
                        <div class="relative aspect-square w-full overflow-hidden {{ $isDarkStudio ? 'bg-slate-800' : 'bg-slate-100' }}">
                            @if($imgUrl)
                                <img src="{{ e($imgUrl) }}" alt="{{ e($item->title) }}" loading="lazy" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                            @else
                                <div class="flex h-full w-full items-center justify-center text-slate-300">
                                    <svg class="h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                    </svg>
                                </div>
                            @endif

                            @if($showDiscountBadge && $discountPct > 0)
                                <span class="absolute top-2.5 left-2.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-xs" style="background-color: {{ e($accentColor) }};">
                                    -{{ $discountPct }}%
                                </span>
                            @endif
                            @if($isGlassBadge && $showPrice)
                                <span class="absolute bottom-2.5 right-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-900 shadow-sm backdrop-blur-md">
                                    ৳{{ number_format($effPrice, 0) }}
                                </span>
                            @endif
                        </div>

                        <div class="flex flex-1 flex-col p-3.5">
                            <h3 class="text-sm font-bold line-clamp-2 leading-snug {{ $isDarkStudio ? 'text-white' : 'text-slate-900' }}">
                                {{ $item->title }}
                            </h3>

                            @if($showDescription && !empty($item->description))
                                <p class="mt-1 text-xs line-clamp-2 {{ $isDarkStudio ? 'text-slate-300' : 'text-slate-500' }}">
                                    {{ \Illuminate\Support\Str::limit(strip_tags((string) $item->description), 90) }}
                                </p>
                            @endif

                            @if($showPrice)
                                <div class="mt-2 flex items-baseline gap-2">
                                    <span class="text-base font-extrabold" style="color: {{ e($accentColor) }};">
                                        ৳{{ number_format($effPrice, 0) }}
                                    </span>
                                    @if($hasDiscount)
                                        <span class="text-xs text-slate-400 line-through">
                                            ৳{{ number_format($regPrice, 0) }}
                                        </span>
                                    @endif
                                </div>
                            @endif

                            <div class="mt-auto pt-3">
                                @if($needsQuickSelect)
                                    <button type="button"
                                            data-lc-el="button"
                                            data-lc-products-quick-select="{{ $item->id }}"
                                            style="background-color: {{ e($accentColor) }};"
                                            class="flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 sm:py-3 px-4 text-xs sm:text-sm font-bold text-white shadow-sm hover:shadow-md transition hover:opacity-95 cursor-pointer">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                                        <span>{{ $orderButtonText }}</span>
                                    </button>
                                @else
                                    <a href="#cod-checkout"
                                       data-lc-el="button"
                                       data-lc-order-product-id="{{ $item->id }}"
                                       data-is-free-shipping="{{ !empty($item->is_free_shipping) ? '1' : '0' }}"
                                       style="background-color: {{ e($accentColor) }};"
                                       class="flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 sm:py-3 px-4 text-xs sm:text-sm font-bold text-white shadow-sm hover:shadow-md transition hover:opacity-95 cursor-pointer">
                                        <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                                        <span>{{ $orderButtonText }}</span>
                                    </a>
                                @endif
                            </div>
                        </div>
                    </article>
                @endforeach
            </div>

            @if($hasMore)
                <div class="mt-7 text-center" data-lc-products-load-more-wrap="{{ $id }}">
                    <button type="button"
                            data-lc-products-load-more="{{ $id }}"
                            style="border-color: {{ e($accentColor) }}; color: {{ e($accentColor) }};"
                            class="inline-flex items-center justify-center rounded-xl border-2 bg-white px-6 py-2.5 text-sm font-bold transition hover:opacity-90 cursor-pointer">
                        {{ $loadMoreText }} (<span data-lc-products-remaining>{{ $totalCount - $limit }}</span>)
                    </button>
                </div>
            @endif

            <script>
                (function () {
                    var root = document.querySelector('[data-lc-products-block="{{ $id }}"]');
                    if (!root) return;
                    var accent = root.getAttribute('data-lc-products-accent') || '#16a34a';
                    var orderText = root.getAttribute('data-lc-products-btn-text') || 'অর্ডার করুন';
                    var step = parseInt(root.getAttribute('data-lc-products-limit') || '0', 10) || 0;
                    var activeCat = 0;
                    var visibleLimit = step > 0 ? step : 9999;

                    var cards = Array.prototype.slice.call(root.querySelectorAll('[data-lc-product-card-idx]'));
                    var loadMoreWrap = root.querySelector('[data-lc-products-load-more-wrap="{{ $id }}"]');
                    var loadMoreBtn = root.querySelector('[data-lc-products-load-more="{{ $id }}"]');

                    function applyFilterAndLimit() {
                        var matching = cards.filter(function (c) {
                            if (activeCat <= 0) return true;
                            var csv = (c.getAttribute('data-lc-product-cats') || '').split(',');
                            return csv.indexOf(String(activeCat)) !== -1;
                        });

                        cards.forEach(function (c) { c.classList.add('hidden'); });
                        matching.forEach(function (c, i) {
                            if (i < visibleLimit) c.classList.remove('hidden');
                        });

                        if (loadMoreWrap && loadMoreBtn) {
                            var remaining = Math.max(0, matching.length - visibleLimit);
                            var counter = loadMoreBtn.querySelector('[data-lc-products-remaining]');
                            if (counter) counter.textContent = String(remaining);
                            if (remaining > 0 && step > 0) {
                                loadMoreWrap.classList.remove('hidden');
                            } else {
                                loadMoreWrap.classList.add('hidden');
                            }
                        }
                    }

                    if (loadMoreBtn) {
                        loadMoreBtn.addEventListener('click', function () {
                            visibleLimit += (step > 0 ? step : 8);
                            applyFilterAndLimit();
                        });
                    }

                    var tabWrap = root.querySelector('[data-lc-products-tabs="{{ $id }}"]');
                    if (tabWrap) {
                        var tabs = Array.prototype.slice.call(tabWrap.querySelectorAll('[data-lc-products-cat-tab]'));
                        tabs.forEach(function (tab) {
                            tab.addEventListener('click', function () {
                                activeCat = parseInt(tab.getAttribute('data-lc-products-cat-tab') || '0', 10) || 0;
                                visibleLimit = step > 0 ? step : 9999;
                                tabs.forEach(function (t) {
                                    var isAct = t === tab;
                                    t.style.backgroundColor = isAct ? accent : '';
                                    t.style.borderColor = isAct ? accent : '';
                                    t.className = isAct
                                        ? 'rounded-full border px-4 py-1.5 text-xs font-bold text-white shadow-xs transition cursor-pointer'
                                        : 'rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 hover:border-slate-300 transition cursor-pointer';
                                });
                                applyFilterAndLimit();
                            });
                        });
                    }

                    // Compact Variant / Combo Quick-Select Modal
                    var metaEl = root.querySelector('[data-lc-products-quick-meta="{{ $id }}"]');
                    if (!metaEl) return;
                    var metaMap = {};
                    try { metaMap = JSON.parse(metaEl.textContent || '{}') || {}; } catch (e) { metaMap = {}; }

                    var modal = null;
                    function closeModal() {
                        if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
                        modal = null;
                    }

                    function openQuickModal(prodMeta) {
                        closeModal();
                        var variants = Array.isArray(prodMeta.variants) ? prodMeta.variants : [];
                        var firstInStock = variants.find(function (v) { return !v.manage_stock || v.stock_quantity > 0; }) || variants[0];
                        var selectedVar = firstInStock || { id: 0, price: 0, regular_price: 0, discount_pct: 0, image: prodMeta.image };
                        var qty = 1;
                        var slots = prodMeta.is_combo ? new Array(prodMeta.pack_size).fill(null) : [];
                        var activeSlot = 0;
                        var selectedSize = (prodMeta.sizes && prodMeta.sizes[0]) ? prodMeta.sizes[0] : '';
                        var errText = '';

                        function fmtBdt(n) {
                            return '৳' + Math.round(Number(n || 0)).toLocaleString('en-IN');
                        }

                        modal = document.createElement('div');
                        modal.setAttribute('role', 'dialog');
                        modal.setAttribute('aria-modal', 'true');
                        modal.className = 'fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs';
                        modal.addEventListener('click', function (ev) { if (ev.target === modal) closeModal(); });

                        var box = document.createElement('div');
                        box.className = 'bg-white w-full sm:max-w-[440px] sm:rounded-2xl rounded-t-2xl shadow-2xl max-h-[88vh] flex flex-col overflow-hidden border border-stone-200';
                        modal.appendChild(box);

                        function renderModalBody() {
                            box.innerHTML = '';
                            var previewImg = (!prodMeta.is_combo && selectedVar.image) ? selectedVar.image : (prodMeta.image || '');
                            var effPrice = Number(selectedVar.price || 0);
                            var regPrice = Number(selectedVar.regular_price || effPrice);
                            var discPct = Number(selectedVar.discount_pct || 0);
                            var filledCount = slots.filter(Boolean).length;

                            // Compact Header (matching Storefront ProductQuickSelectModal)
                            var head = document.createElement('div');
                            head.className = 'flex items-center justify-between gap-2.5 px-4 py-3 border-b border-stone-100 shrink-0';

                            var headLeft = document.createElement('div');
                            headLeft.className = 'flex items-center gap-2.5 min-w-0';

                            var thumbBox = document.createElement('div');
                            thumbBox.className = 'w-11 h-11 rounded-lg bg-stone-100 border border-stone-200 overflow-hidden shrink-0';
                            if (previewImg) {
                                var tImg = document.createElement('img');
                                tImg.src = previewImg;
                                tImg.alt = prodMeta.title;
                                tImg.className = 'w-full h-full object-cover';
                                thumbBox.appendChild(tImg);
                            }

                            var titleWrap = document.createElement('div');
                            titleWrap.className = 'min-w-0';
                            var h3 = document.createElement('h3');
                            h3.className = 'text-sm font-bold text-stone-900 line-clamp-1 leading-snug';
                            h3.textContent = prodMeta.title;

                            var priceRow = document.createElement('div');
                            priceRow.className = 'flex items-baseline gap-1.5 mt-0.5';
                            var priceSpan = document.createElement('span');
                            priceSpan.className = 'text-sm font-extrabold text-emerald-700';
                            priceSpan.textContent = fmtBdt(effPrice);
                            priceRow.appendChild(priceSpan);
                            if (discPct > 0 && regPrice > effPrice) {
                                var regSpan = document.createElement('span');
                                regSpan.className = 'text-[11px] text-stone-400 line-through';
                                regSpan.textContent = fmtBdt(regPrice);
                                var discBadge = document.createElement('span');
                                discBadge.className = 'text-[10px] font-bold bg-rose-50 text-rose-600 px-1.5 py-0.5 rounded';
                                discBadge.textContent = '-' + discPct + '%';
                                priceRow.appendChild(regSpan);
                                priceRow.appendChild(discBadge);
                            }
                            titleWrap.appendChild(h3);
                            titleWrap.appendChild(priceRow);

                            headLeft.appendChild(thumbBox);
                            headLeft.appendChild(titleWrap);

                            var closeBtn = document.createElement('button');
                            closeBtn.type = 'button';
                            closeBtn.setAttribute('aria-label', 'Close modal');
                            closeBtn.className = 'w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center shrink-0 transition cursor-pointer font-bold text-sm';
                            closeBtn.textContent = '×';
                            closeBtn.addEventListener('click', closeModal);

                            head.appendChild(headLeft);
                            head.appendChild(closeBtn);
                            box.appendChild(head);

                            // Compact Body
                            var body = document.createElement('div');
                            body.className = 'px-4 py-3 overflow-y-auto space-y-3 flex-1';

                            if (prodMeta.is_combo) {
                                // Amber Combo Slots Strip
                                var strip = document.createElement('div');
                                strip.className = 'rounded-xl border border-amber-200/90 bg-amber-50/50 px-3 py-2.5';

                                var stripTop = document.createElement('div');
                                stripTop.className = 'flex items-center justify-between gap-2 mb-2';
                                var stripLbl = document.createElement('span');
                                stripLbl.className = 'text-[11px] font-bold text-stone-800';
                                stripLbl.textContent = 'পছন্দের ' + prodMeta.pack_size + 'টি কালার (' + filledCount + '/' + prodMeta.pack_size + ')';
                                var activePill = document.createElement('span');
                                activePill.className = 'text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full';
                                activePill.textContent = 'বক্স #' + (activeSlot + 1) + ' অ্যাক্টিভ';
                                stripTop.appendChild(stripLbl);
                                stripTop.appendChild(activePill);
                                strip.appendChild(stripTop);

                                var slotsRow = document.createElement('div');
                                slotsRow.className = 'flex flex-wrap gap-2';
                                slots.forEach(function (sl, sIdx) {
                                    var isAct = sIdx === activeSlot;
                                    var sb = document.createElement('button');
                                    sb.type = 'button';
                                    sb.className = 'relative w-12 h-12 rounded-lg border-2 flex flex-col items-center justify-center overflow-hidden transition cursor-pointer ' + (
                                        isAct
                                            ? 'border-emerald-600 ring-2 ring-emerald-500/20 bg-white'
                                            : (sl ? 'border-emerald-300 bg-white' : 'border-dashed border-amber-400 bg-white/80 hover:border-amber-500')
                                    );
                                    if (sl) {
                                        if (sl.image_url) {
                                            var simg = document.createElement('img');
                                            simg.src = sl.image_url;
                                            simg.alt = sl.name;
                                            simg.className = 'w-full h-full object-cover';
                                            sb.appendChild(simg);
                                        }
                                        var sName = document.createElement('span');
                                        sName.className = 'absolute bottom-0 inset-x-0 bg-black/65 text-white text-[8px] font-bold px-0.5 truncate text-center leading-tight py-0.5';
                                        sName.textContent = sl.name;
                                        sb.appendChild(sName);

                                        var clr = document.createElement('span');
                                        clr.className = 'absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center leading-none';
                                        clr.textContent = '×';
                                        clr.addEventListener('click', function (ev) {
                                            ev.stopPropagation();
                                            errText = '';
                                            slots[sIdx] = null;
                                            activeSlot = sIdx;
                                            renderModalBody();
                                        });
                                        sb.appendChild(clr);
                                    } else {
                                        var plusSpan = document.createElement('span');
                                        plusSpan.className = 'text-amber-700 text-xs font-bold leading-none';
                                        plusSpan.textContent = '+';
                                        var numSpan = document.createElement('span');
                                        numSpan.className = 'text-[8px] font-bold text-amber-700 mt-0.5 leading-none';
                                        numSpan.textContent = '#' + (sIdx + 1);
                                        sb.appendChild(plusSpan);
                                        sb.appendChild(numSpan);
                                    }
                                    sb.addEventListener('click', function () { activeSlot = sIdx; renderModalBody(); });
                                    slotsRow.appendChild(sb);
                                });
                                strip.appendChild(slotsRow);
                                body.appendChild(strip);

                                // 4-Column Color Grid
                                if (prodMeta.colors && prodMeta.colors.length > 0) {
                                    var cWrap = document.createElement('div');
                                    var cLbl = document.createElement('label');
                                    cLbl.className = 'block text-[11px] font-bold text-stone-700 mb-1.5';
                                    cLbl.textContent = 'বক্স #' + (activeSlot + 1) + '-এর জন্য কালার বাছাই করুন:';
                                    cWrap.appendChild(cLbl);

                                    var colorGrid = document.createElement('div');
                                    colorGrid.className = 'grid grid-cols-4 gap-2';
                                    prodMeta.colors.forEach(function (c) {
                                        var isSel = slots[activeSlot] && slots[activeSlot].name === c.name;
                                        var cb = document.createElement('button');
                                        cb.type = 'button';
                                        cb.className = 'group flex flex-col items-center rounded-lg border p-1 transition cursor-pointer ' + (
                                            isSel
                                                ? 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-500/40'
                                                : 'border-stone-200 hover:border-amber-400 bg-white'
                                        );
                                        var imgWrap = document.createElement('div');
                                        imgWrap.className = 'w-full aspect-square rounded-md overflow-hidden bg-stone-50 mb-1';
                                        if (c.image_url) {
                                            var im = document.createElement('img');
                                            im.src = c.image_url;
                                            im.alt = c.name;
                                            im.className = 'w-full h-full object-cover group-hover:scale-105 transition duration-300';
                                            imgWrap.appendChild(im);
                                        }
                                        cb.appendChild(imgWrap);
                                        var lbl = document.createElement('span');
                                        lbl.className = 'text-[10.5px] font-bold text-stone-800 truncate w-full text-center leading-tight';
                                        lbl.textContent = c.name;
                                        cb.appendChild(lbl);
                                        cb.addEventListener('click', function () {
                                            errText = '';
                                            slots[activeSlot] = c;
                                            var nextEmpty = -1;
                                            for (var k = activeSlot + 1; k < slots.length; k++) {
                                                if (slots[k] === null) { nextEmpty = k; break; }
                                            }
                                            if (nextEmpty === -1) nextEmpty = slots.indexOf(null);
                                            if (nextEmpty !== -1) activeSlot = nextEmpty;
                                            renderModalBody();
                                        });
                                        colorGrid.appendChild(cb);
                                    });
                                    cWrap.appendChild(colorGrid);
                                    body.appendChild(cWrap);
                                }

                                // Compact Inline Size Row
                                if (prodMeta.sizes && prodMeta.sizes.length > 0) {
                                    var sizeRow = document.createElement('div');
                                    sizeRow.className = 'flex flex-wrap items-center gap-2 pt-1';
                                    var sLbl = document.createElement('label');
                                    sLbl.className = 'text-[11px] font-bold text-stone-700 shrink-0';
                                    sLbl.textContent = 'সাইজ:';
                                    sizeRow.appendChild(sLbl);
                                    var sBtns = document.createElement('div');
                                    sBtns.className = 'flex flex-wrap gap-1.5';
                                    prodMeta.sizes.forEach(function (sz) {
                                        var szBtn = document.createElement('button');
                                        szBtn.type = 'button';
                                        var isAct = selectedSize === sz;
                                        szBtn.className = 'min-w-[36px] px-2.5 py-1 rounded-md text-[11px] font-bold border transition cursor-pointer ' + (
                                            isAct
                                                ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                                                : 'bg-white border-stone-200 text-stone-700 hover:border-emerald-500'
                                        );
                                        szBtn.textContent = sz;
                                        szBtn.addEventListener('click', function () { errText = ''; selectedSize = sz; renderModalBody(); });
                                        sBtns.appendChild(szBtn);
                                    });
                                    sizeRow.appendChild(sBtns);
                                    body.appendChild(sizeRow);
                                }
                            } else {
                                // Compact 2-Column Multi-Variant Selector
                                var vWrap = document.createElement('div');
                                var vLbl = document.createElement('label');
                                vLbl.className = 'block text-[11px] font-bold text-stone-700 mb-2';
                                vLbl.textContent = 'ভ্যারিয়েন্ট বাছাই করুন (Choose Option):';
                                vWrap.appendChild(vLbl);

                                var varGrid = document.createElement('div');
                                varGrid.className = 'grid grid-cols-2 gap-2';
                                variants.forEach(function (v) {
                                    var isAct = selectedVar.id === v.id;
                                    var outOfStock = v.manage_stock && v.stock_quantity <= 0;
                                    var vb = document.createElement('button');
                                    vb.type = 'button';
                                    vb.disabled = Boolean(outOfStock);
                                    vb.className = 'px-2.5 py-2 rounded-lg border text-left transition flex items-center justify-between gap-1.5 ' + (
                                        outOfStock
                                            ? 'border-stone-100 bg-stone-50 text-stone-400 cursor-not-allowed line-through'
                                            : (isAct
                                                ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500/30 text-emerald-950 font-bold cursor-pointer'
                                                : 'border-stone-200 hover:border-stone-400 bg-white text-stone-800 cursor-pointer')
                                    );
                                    var nameSpan = document.createElement('span');
                                    nameSpan.className = 'text-xs truncate';
                                    nameSpan.textContent = (isAct ? '✓ ' : '') + v.name;
                                    var pSpan = document.createElement('span');
                                    pSpan.className = 'text-[11px] font-bold text-emerald-700 shrink-0';
                                    pSpan.textContent = fmtBdt(v.price);
                                    vb.appendChild(nameSpan);
                                    vb.appendChild(pSpan);
                                    vb.addEventListener('click', function () { errText = ''; selectedVar = v; renderModalBody(); });
                                    varGrid.appendChild(vb);
                                });
                                vWrap.appendChild(varGrid);
                                body.appendChild(vWrap);
                            }

                            if (errText) {
                                var errDiv = document.createElement('div');
                                errDiv.className = 'rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700';
                                errDiv.textContent = errText;
                                body.appendChild(errDiv);
                            }

                            box.appendChild(body);

                            // Compact Footer: Inline Quantity Stepper + CTA Button with Live Total
                            var foot = document.createElement('div');
                            foot.className = 'px-4 py-3 border-t border-stone-100 bg-stone-50/80 shrink-0 flex items-center gap-2.5';

                            var qtyBox = document.createElement('div');
                            qtyBox.className = 'inline-flex items-center rounded-xl border border-stone-200 bg-white shrink-0 h-10';
                            var qDec = document.createElement('button');
                            qDec.type = 'button';
                            qDec.className = 'w-8 h-full flex items-center justify-center text-stone-600 hover:bg-stone-100 rounded-l-xl transition cursor-pointer font-bold';
                            qDec.textContent = '−';
                            qDec.addEventListener('click', function () { qty = Math.max(1, qty - 1); renderModalBody(); });
                            var qSpan = document.createElement('span');
                            qSpan.className = 'w-7 text-center text-xs font-bold text-stone-900';
                            qSpan.textContent = String(qty);
                            var qInc = document.createElement('button');
                            qInc.type = 'button';
                            qInc.className = 'w-8 h-full flex items-center justify-center text-stone-600 hover:bg-stone-100 rounded-r-xl transition cursor-pointer font-bold';
                            qInc.textContent = '+';
                            qInc.addEventListener('click', function () { qty = Math.min(20, qty + 1); renderModalBody(); });
                            qtyBox.appendChild(qDec);
                            qtyBox.appendChild(qSpan);
                            qtyBox.appendChild(qInc);

                            var confirmBtn = document.createElement('button');
                            confirmBtn.type = 'button';
                            confirmBtn.style.backgroundColor = accent;
                            confirmBtn.className = 'flex-1 h-10 px-4 rounded-xl text-white font-bold text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition hover:opacity-95 cursor-pointer';
                            confirmBtn.textContent = orderText + ' — ' + fmtBdt(effPrice * qty);
                            confirmBtn.addEventListener('click', function () {
                                var comboSummary = '';
                                if (prodMeta.is_combo) {
                                    var emptyIdx = slots.indexOf(null);
                                    if (emptyIdx !== -1) {
                                        activeSlot = emptyIdx;
                                        errText = 'অনুগ্রহ করে সবগুলো (' + prodMeta.pack_size + 'টি) কালার সিলেক্ট করুন। এখনো ' + (prodMeta.pack_size - filledCount) + 'টি বাকি আছে।';
                                        renderModalBody();
                                        return;
                                    }
                                    if (prodMeta.sizes && prodMeta.sizes.length > 0 && !selectedSize) {
                                        errText = 'অনুগ্রহ করে একটি সাইজ সিলেক্ট করুন।';
                                        renderModalBody();
                                        return;
                                    }
                                    var names = slots.map(function (s) { return s.name; }).join(', ');
                                    comboSummary = prodMeta.pack_size + ' Pcs Combo: ' + names + (selectedSize ? ' | Size: ' + selectedSize : '');
                                }

                                var checkoutEl = document.getElementById('cod-checkout');
                                var isMultiMode = checkoutEl ? checkoutEl.getAttribute('data-selection-mode') === 'multiple' : false;

                                window.dispatchEvent(new CustomEvent('landing-selection-updated', {
                                    detail: {
                                        productId: prodMeta.id,
                                        variantId: selectedVar.id || 0,
                                        price: effPrice,
                                        title: prodMeta.title + (!prodMeta.is_combo && selectedVar.name ? ' (' + selectedVar.name + ')' : ''),
                                        image: previewImg,
                                        quantity: qty,
                                        append: isMultiMode,
                                        isFreeShipping: Boolean(prodMeta.is_free_shipping),
                                        comboSlots: prodMeta.is_combo ? slots : undefined,
                                        comboSize: prodMeta.is_combo ? selectedSize : undefined,
                                        comboSummary: comboSummary
                                    }
                                }));
                                closeModal();
                                var triggerBtn = root.querySelector('[data-lc-products-quick-select="' + prodMeta.id + '"] span');
                                if (triggerBtn) {
                                    var origTxt = triggerBtn.textContent;
                                    triggerBtn.textContent = '✓ অর্ডারে যোগ হয়েছে';
                                    setTimeout(function () { triggerBtn.textContent = origTxt; }, 1800);
                                }
                                if (checkoutEl && !isMultiMode) {
                                    checkoutEl.scrollIntoView({ behavior: 'smooth' });
                                }
                            });

                            foot.appendChild(qtyBox);
                            foot.appendChild(confirmBtn);
                            box.appendChild(foot);
                        }

                        renderModalBody();
                        document.body.appendChild(modal);
                    }

                    root.addEventListener('click', function (ev) {
                        var quickBtn = ev.target && ev.target.closest ? ev.target.closest('[data-lc-products-quick-select]') : null;
                        if (quickBtn) {
                            var pid = quickBtn.getAttribute('data-lc-products-quick-select');
                            var prodMeta = metaMap[pid] || metaMap[String(pid)];
                            if (prodMeta) openQuickModal(prodMeta);
                            return;
                        }

                        var directBtn = ev.target && ev.target.closest ? ev.target.closest('[data-lc-order-product-id]') : null;
                        if (directBtn) {
                            var checkoutEl = document.getElementById('cod-checkout');
                            if (checkoutEl && checkoutEl.getAttribute('data-selection-mode') === 'multiple') {
                                var labelSpan = directBtn.querySelector('span');
                                if (labelSpan) {
                                    var prevText = labelSpan.textContent;
                                    labelSpan.textContent = '✓ অর্ডারে যোগ হয়েছে';
                                    setTimeout(function () { labelSpan.textContent = prevText; }, 1800);
                                }
                            }
                        }
                    });
                })();
            </script>
        @endif
    </div>
</section>
