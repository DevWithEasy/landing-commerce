<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\PageBuilder\Services\BlockRendererService;
use Tests\TestCase;

final class BlockTrustDesignVariantRenderTest extends TestCase
{
    private BlockRendererService $renderer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->renderer = app(BlockRendererService::class);
    }

    private function render(string $type, array $props): string
    {
        return $this->renderer->renderBlock(['id' => 'trust-1', 'type' => $type, 'props' => $props]);
    }

    public function test_reviews_design_variants_render_with_legacy_fallback(): void
    {
        $props = ['title' => 'Reviews', 'items' => [['id' => 'r1', 'rating' => 5, 'authorName' => 'Ada', 'authorLocation' => 'Dhaka', 'comment' => 'Nice']]];

        $legacy = $this->render('ReviewsBlock', $props);
        expect($legacy)->toContain('grid-cols-1 @min-[768px]:grid-cols-2 @min-[800px]:grid-cols-3')
            ->not->toContain('columns-1');

        $cards = $this->render('ReviewsBlock', $props + ['designVariant' => 'verified-cards']);
        expect($cards)->toContain('rounded-full bg-primary-50 text-xs font-extrabold text-primary-700')
            ->toContain('Ada');

        $wall = $this->render('ReviewsBlock', $props + ['designVariant' => 'quote-wall']);
        expect($wall)->toContain('columns-1')
            ->toContain('border-l-4 border-l-amber-400');

        $strip = $this->render('ReviewsBlock', $props + ['designVariant' => 'compact-strip']);
        expect($strip)->toContain('line-clamp-2')
            ->toContain('13px');
    }

    public function test_comparison_table_elevated_columns_and_stats_variants(): void
    {
        $table = $this->render('ComparisonTableBlock', [
            'title' => 'Compare',
            'leftTitle' => 'Us',
            'rightTitle' => 'Them',
            'rows' => [['id' => 'c1', 'label' => 'Price', 'leftValue' => '10', 'rightValue' => '20']],
            'designVariant' => 'elevated-columns',
        ]);
        expect($table)->toContain('সেরা পছন্দ')
            ->toContain('bg-emerald-50/60')
            ->toContain('inset 0 0 0 2px');

        $stats = $this->render('StatsCounterBlock', [
            'surfaceStyle' => 'tinted',
            'stats' => [['id' => 's1', 'value' => '500', 'label' => 'Buyers', 'icon' => 'users', 'showAccentBar' => true]],
        ]);
        expect($stats)->toContain('color-mix(in srgb, #16a34a 7%, #ffffff)')
            ->toContain('h-1 w-12 rounded-full')
            ->toContain('ring-1 ring-primary-200/60');
    }

    public function test_benefits_grid_and_countdown_variants_render(): void
    {
        $bento = $this->render('BenefitsGridBlock', [
            'title' => 'Why',
            'items' => [['id' => 'b1', 'title' => 'T', 'description' => 'D']],
            'designVariant' => 'bento-soft',
        ]);
        expect($bento)->toContain('hover:-translate-y-1')
            ->toContain('rounded-full')
            ->toContain('ring-primary-200/60');

        $glass = $this->render('BenefitsGridBlock', [
            'items' => [['id' => 'b1', 'title' => 'T', 'description' => 'D']],
            'designVariant' => 'glass',
        ]);
        expect($glass)->toContain('backdrop-blur-md')
            ->toContain('border-white/40');

        $pill = $this->render('CountdownTimerBlock', [
            'targetDate' => date('Y-m-d\TH:i:s\Z', time() + 86400),
            'designVariant' => 'clean-pill',
        ]);
        expect($pill)->toContain('inset 0 2px 0 rgba(255, 255, 255, 0.25)')
            ->toContain('rounded-2xl');

        $legacy = $this->render('CountdownTimerBlock', ['targetDate' => date('Y-m-d\TH:i:s\Z', time() + 86400)]);
        expect($legacy)->toContain('rounded-xl shadow-md')
            ->toContain('data-lc-el="timebox" data-unit="days"');
    }

    public function test_faq_split_layout_and_steps_watermark_render(): void
    {
        $faq = $this->render('FaqBlock', [
            'title' => 'FAQ',
            'layout' => 'split',
            'eyebrowText' => 'Support',
            'subtitle' => 'Answers',
            'helpCardButtonText' => 'WhatsApp',
            'items' => [['id' => 'q1', 'question' => 'Q?', 'answer' => 'A']],
        ]);
        expect($faq)->toContain('lg:grid-cols-12')
            ->toContain('lg:sticky')
            ->toContain('data-lc-el="help-card"')
            ->toContain('data-lc-el="eyebrow"');

        $steps = $this->render('StepsTimelineBlock', [
            'title' => 'How',
            'layout' => 'cards',
            'steps' => [['id' => 's1', 'title' => 'Order', 'description' => 'Fill form'], ['id' => 's2', 'title' => 'Pay', 'description' => 'COD']],
        ]);
        expect($steps)->toContain('text-5xl font-black')
            ->toContain('>01<');

        $horizontal = $this->render('StepsTimelineBlock', [
            'title' => 'How',
            'steps' => [['id' => 's1', 'title' => 'Order', 'description' => 'Fill form'], ['id' => 's2', 'title' => 'Pay', 'description' => 'COD']],
        ]);
        expect($horizontal)->toContain('linear-gradient(90deg');

        $legacy = $this->render('FaqBlock', ['title' => 'FAQ', 'items' => [['id' => 'q1', 'question' => 'Q?', 'answer' => 'A']]]);
        expect($legacy)->toContain('max-w-3xl')
            ->not->toContain('lg:grid-cols-12');
    }

    public function test_guarantee_image_text_and_delivery_icon_variants_render(): void
    {
        $guarantee = $this->render('GuaranteeBannerBlock', [
            'layout' => 'card',
            'sealText' => 'Warranty',
            'headline' => 'Guarantee',
            'highlights' => [['id' => 'g1', 'text' => 'COD']],
        ]);
        expect($guarantee)->toContain('radial-gradient(120% 140%')
            ->toContain('outline-offset: 3px')
            ->toContain('border-t border-dashed');

        $imageText = $this->render('ImageTextBlock', [
            'title' => 'Product',
            'badgeText' => 'Popular',
            'metrics' => [['id' => 'm1', 'value' => '100+', 'label' => 'Sold']],
        ]);
        expect($imageText)->toContain('data-lc-el="badge"')
            ->toContain('data-lc-el="metrics"')
            ->toContain('100+');

        $delivery = $this->render('DeliveryPaymentBlock', [
            'title' => 'Delivery',
            'items' => [['id' => 'd1', 'title' => 'Area', 'description' => 'Dhaka only', 'visible' => true, 'icon' => 'truck']],
        ]);
        expect($delivery)->toContain('rounded-xl shadow-xs')
            ->toContain('M9 17a2 2 0 11-4 0');
    }
}
