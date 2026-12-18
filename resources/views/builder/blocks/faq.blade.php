@php
    $items = $props['items'] ?? [];
    $layout = ($props['layout'] ?? '') === 'split' ? 'split' : (($props['layout'] ?? '') === 'centered' ? 'centered' : '');
    $isSplit = $layout === 'split';
    $isCentered = $layout === 'centered';
    $eyebrowText = trim((string) ($props['eyebrowText'] ?? ''));
    $subtitle = trim((string) ($props['subtitle'] ?? ''));
    $helpCardTitle = trim((string) ($props['helpCardTitle'] ?? '')) ?: 'Need more help?';
    $helpCardText = trim((string) ($props['helpCardText'] ?? '')) ?: 'Chat with us on WhatsApp and we will be happy to help.';
    $helpCardButtonText = trim((string) ($props['helpCardButtonText'] ?? ''));
    $helpTarget = \App\Modules\PageBuilder\Services\CtaLinks::target(trim((string) ($props['helpCardButtonTarget'] ?? '')) ?: '#');
@endphp

<section {!! $styleAttribute !!} class="lc-block-root w-full py-12">
    @if($isSplit)
        <div class="w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div class="lg:col-span-5 lg:sticky lg:top-6 self-start">
                    <div class="mb-6">
                        @if($eyebrowText !== '')
                            <div data-lc-el="eyebrow" class="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.14em] mb-3" style="background-color: color-mix(in srgb, var(--lc-primary, #16a34a) 12%, transparent); color: var(--lc-primary, #16a34a);">
                                <span>{{ $eyebrowText }}</span>
                            </div>
                        @endif
                        @if(!empty($props['title']))
                            <h2 data-lc-el="title" class="text-2xl @min-[640px]:text-3xl font-extrabold text-slate-900 tracking-tight text-left">
                                {{ $props['title'] }}
                            </h2>
                        @endif
                        @if($subtitle !== '')
                            <p data-lc-el="subtitle" class="mt-2 text-sm @min-[640px]:text-base text-slate-600">
                                {{ $subtitle }}
                            </p>
                        @endif
                    </div>

                    <div data-lc-el="help-card" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div class="flex items-center gap-2.5">
                            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-600 ring-1 ring-primary-200/60">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7a8.5 8.5 0 0 1-.9-3.8A8.38 8.38 0 0 1 12.5 3 8.38 8.38 0 0 1 21 11.5z" />
                                </svg>
                            </span>
                            <h3 class="font-bold text-sm text-slate-900">{{ $helpCardTitle }}</h3>
                        </div>
                        <p class="mt-2 text-xs text-slate-600 leading-relaxed">
                            {{ $helpCardText }}
                        </p>
                        @if($helpCardButtonText !== '')
                            <a @if($helpTarget !== '') href="{{ $helpTarget }}" @else aria-disabled="true" @endif data-lc-el="help-button" class="mt-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-primary-600 px-4 py-2 text-xs font-bold text-white hover:bg-primary-700 transition-colors">
                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7a8.5 8.5 0 0 1-.9-3.8A8.38 8.38 0 0 1 12.5 3 8.38 8.38 0 0 1 21 11.5z" />
                                </svg>
                                <span>{{ $helpCardButtonText }}</span>
                            </a>
                        @endif
                    </div>
                </div>

                <div class="lg:col-span-7">
                    <div class="space-y-3">
                        @foreach($items as $faq)
                            <details data-lc-el="item" class="group bg-white rounded-xl border {{ $isCentered ? 'border-slate-200' : 'border-slate-200' }} overflow-hidden shadow-xs transition-all">
                                <summary data-lc-el="question" class="w-full px-5 py-4 text-left font-bold text-sm @min-[640px]:text-base text-slate-900 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer list-none select-none">
                                    <span>{{ $faq['question'] ?? '' }}</span>
                                    <svg class="w-5 h-5 text-slate-400 transform transition-transform duration-200 group-open:rotate-180 group-open:text-primary-600 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6"></path>
                                    </svg>
                                </summary>
                                <div data-lc-el="answer" class="px-5 pb-5 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                                    {{ $faq['answer'] ?? '' }}
                                </div>
                            </details>
                        @endforeach
                    </div>
                </div>
            </div>
        </div>
    @else
        <div class="w-full max-w-3xl mx-auto px-4 @min-[640px]:px-6 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
            @if(!empty($props['title']))
                <div class="{{ $isSplit ? 'mb-6' : 'text-center mb-8' }}">
                    <div class="w-10 h-10 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center mx-auto mb-3">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="12" r="10"></circle>
                            <path stroke-linecap="round" stroke-linejoin="round" d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                            <path stroke-linecap="round" stroke-linejoin="round" d="M12 17h.01"></path>
                        </svg>
                    </div>
                    <h2 data-lc-el="title" class="text-2xl @min-[640px]:text-3xl font-extrabold text-slate-900 tracking-tight">
                        {{ $props['title'] }}
                    </h2>
                </div>
            @endif

            <div class="space-y-3">
                @foreach($items as $faq)
                    <details data-lc-el="item" class="group bg-white rounded-xl border overflow-hidden {{ $isCentered ? 'border-slate-200 shadow-xs open:border-primary-200 open:ring-1 open:ring-primary-100 open:bg-primary-50/30' : 'border-slate-200 shadow-xs' }} transition-all">
                        <summary data-lc-el="question" class="w-full px-5 py-4 text-left font-bold text-sm @min-[640px]:text-base text-slate-900 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer list-none select-none">
                            <span>{{ $faq['question'] ?? '' }}</span>
                            @if($isCentered)
                                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 transition-colors group-open:bg-primary-100 group-open:text-primary-600">
                                    <svg class="w-4 h-4 transform transition-transform duration-200 group-open:rotate-180" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6"></path>
                                    </svg>
                                </span>
                            @else
                                <svg class="w-5 h-5 text-slate-400 transform transition-transform duration-200 group-open:rotate-180 group-open:text-primary-600 flex-shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6"></path>
                                </svg>
                            @endif
                        </summary>
                        <div data-lc-el="answer" class="px-5 pb-5 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                            {{ $faq['answer'] ?? '' }}
                        </div>
                    </details>
                @endforeach
            </div>
        </div>
    @endif
</section>
