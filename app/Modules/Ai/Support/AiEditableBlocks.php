<?php

declare(strict_types=1);

namespace App\Modules\Ai\Support;

use App\Modules\Ai\Exceptions\AiResponseValidationException;
use App\Modules\Ai\Services\AiAstValidator;
use App\Modules\PageBuilder\Services\BlockRegistry;
use App\Modules\PageBuilder\Services\PageAstValidator;
use Throwable;

/** Validates the AI's bounded, flat plan and converts it into native builder AST. */
class AiEditableBlocks
{
    private const PROPS = [
        'HeroBlock' => ['headline', 'subheadline', 'badgeText', 'ctaText', 'ctaTarget', 'headlineColor', 'headlineFontSize', 'subheadlineColor', 'subheadlineFontSize', 'buttonBgColor', 'buttonTextColor', 'imageUrl'],
        'ProductSelectorBlock' => ['badgeText', 'orderButtonText', 'displayMode'],
        'CodCheckoutBlock' => ['buttonText', 'headerTitle', 'headerSubtitle', 'highlightColor', 'accentColor'],
        'BenefitsGridBlock' => ['title', 'items', 'columns'],
        'ReviewsBlock' => ['title'],
        'VideoBlock' => ['videoUrl', 'aspectRatio'],
        'FaqBlock' => ['title', 'items'],
        'AccordionBlock' => ['title', 'items'],
        'CountdownTimerBlock' => ['targetDate', 'headline', 'urgencyText', 'expiryMessage'],
        'StickyBarBlock' => ['message', 'buttonText', 'buttonTarget', 'placement'],
        'HtmlBlock' => ['html', 'css'],
        'ContainerBlock' => ['direction', 'wrap', 'justifyContent', 'alignItems', 'gap'],
        'GridBlock' => ['columns', 'tabletColumns', 'mobileColumns', 'columnGap', 'rowGap', 'alignItems', 'justifyItems'],
        'HeadingBlock' => ['text', 'tag', 'align', 'color', 'fontSize', 'fontWeight'],
        'TextBlock' => ['content', 'align', 'color', 'fontSize', 'lineHeight'],
        'ImageBlock' => ['imageUrl', 'altText', 'caption', 'aspectRatio', 'linkUrl', 'align'],
        'ButtonBlock' => ['text', 'target', 'align', 'backgroundColor', 'textColor', 'borderRadius'],
        'IconListBlock' => ['title', 'listType', 'items'],
        'ImageCarouselBlock' => ['title', 'images'],
        'TestimonialBlock' => [],
    ];

    private const STYLES = ['backgroundColor', 'background', 'color', 'width', 'maxWidth', 'minHeight', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'marginTop', 'marginBottom', 'borderRadius', 'borderWidth', 'borderColor', 'borderStyle', 'boxShadow', 'fontSize', 'fontFamily', 'fontWeight', 'lineHeight', 'letterSpacing', 'textAlign'];

    private const INTEGER_PROPS = ['columns', 'tabletColumns', 'mobileColumns'];

    private const ITEM_KEYS = [
        'BenefitsGridBlock' => ['title', 'description'],
        'FaqBlock' => ['question', 'answer'],
        'AccordionBlock' => ['title', 'content'],
        'IconListBlock' => ['text'],
        'ImageCarouselBlock' => ['imageUrl', 'altText'],
    ];

    public static function schema(): array
    {
        $fields = [];
        foreach (self::PROPS as $names) {
            foreach ($names as $name) {
                if (! in_array($name, ['items', 'images'], true)) {
                    $fields[$name] = ['type' => in_array($name, self::INTEGER_PROPS, true) ? 'integer' : 'string'];
                }
            }
        }
        foreach ($fields as $name => &$field) {
            $types = [];
            foreach (self::PROPS as $type => $names) {
                if (in_array($name, $names, true)) {
                    $types[] = $type;
                }
            }
            $field['description'] = 'Only use for: '.implode(', ', $types).'.';
        }
        unset($field);
        $itemSchema = ['type' => 'array', 'description' => 'Only the exact item fields for the selected block type are allowed; do not add IDs.', 'items' => [
            'type' => 'object', 'properties' => array_fill_keys(['title', 'description', 'question', 'answer', 'content', 'text', 'imageUrl', 'altText'], ['type' => 'string']),
        ]];
        $fields['items'] = $itemSchema;
        $fields['images'] = $itemSchema;

        return ['type' => 'object', 'properties' => [
            'blocks' => ['type' => 'array', 'items' => [
                'type' => 'object', 'properties' => [
                    'type' => ['type' => 'string', 'enum' => array_keys(self::PROPS)],
                    'parentIndex' => ['type' => 'integer', 'description' => 'Optional zero-based index of an earlier ContainerBlock or GridBlock. Omit for root blocks.'],
                    'props' => ['type' => 'object', 'description' => 'Only properties listed for this block type; omit all others.', 'properties' => $fields],
                    'styles' => ['type' => 'object', 'properties' => array_fill_keys(self::STYLES, ['type' => 'string'])],
                ], 'required' => ['type', 'props'],
            ]],
        ], 'required' => ['blocks']];
    }

    public function validate(array $payload, PageAstValidator $validator, string $brief = ''): array
    {
        if (array_diff(array_keys($payload), ['blocks']) || ! isset($payload['blocks']) || ! is_array($payload['blocks']) || ! array_is_list($payload['blocks']) || count($payload['blocks']) < 1 || count($payload['blocks']) > 40) {
            throw new AiResponseValidationException('Invalid block list.');
        }
        $nodes = [];
        $children = [];
        $roots = [];
        $depths = [];
        foreach ($payload['blocks'] as $index => $candidate) {
            if (! is_array($candidate) || array_diff(array_keys($candidate), ['type', 'props', 'styles', 'parentIndex'])) {
                throw new AiResponseValidationException('Invalid block.');
            }
            $type = $candidate['type'] ?? null;
            $props = $candidate['props'] ?? null;
            $styles = $candidate['styles'] ?? [];
            if (! is_string($type) || ! isset(self::PROPS[$type]) || ! BlockRegistry::isApproved($type) || ! is_array($props) || ! is_array($styles) || array_diff(array_keys($props), self::PROPS[$type]) || array_diff(array_keys($styles), self::STYLES)) {
                throw new AiResponseValidationException('Unsupported block fields.');
            }
            if (array_key_exists('parentIndex', $candidate)) {
                $parent = $candidate['parentIndex'];
                if (! is_int($parent) || $parent < 0 || $parent >= $index || ! in_array($nodes[$parent]['type'], ['ContainerBlock', 'GridBlock'], true)) {
                    throw new AiResponseValidationException('Invalid parent block.');
                }
                $depths[$index] = $depths[$parent] + 1;
                if ($depths[$index] > PageAstValidator::MAX_NESTING_DEPTH) {
                    throw new AiResponseValidationException('Block nesting is too deep.');
                }
                $children[$parent][] = $index;
            } else {
                $depths[$index] = 1;
                $roots[] = $index;
            }
            foreach ($props as $key => $value) {
                if ($key === 'items' || $key === 'images') {
                    $props[$key] = $this->items($type, $value, $brief);
                } elseif (in_array($key, self::INTEGER_PROPS, true)) {
                    if (! is_int($value) || $value < 1 || $value > 6) {
                        throw new AiResponseValidationException('Invalid column count.');
                    }
                } elseif (! is_string($value) || mb_strlen($value) > ($key === 'html' ? 80000 : ($key === 'css' ? 40000 : 2000))) {
                    throw new AiResponseValidationException('Invalid property.');
                } elseif (in_array($key, ['imageUrl', 'videoUrl', 'targetDate'], true)) {
                    $this->assertBriefMedia($value, $brief);
                }
            }
            foreach ($styles as $value) {
                if (! is_string($value) || strlen($value) > 200) {
                    throw new AiResponseValidationException('Invalid style.');
                }
            }
            // Some components store CSS values in props rather than styles. Apply
            // the same safety checks to those values before they reach React.
            $cssProps = [
                'headlineColor' => 'color', 'headlineFontSize' => 'fontSize',
                'subheadlineColor' => 'color', 'subheadlineFontSize' => 'fontSize',
                'buttonBgColor' => 'backgroundColor', 'buttonTextColor' => 'color',
                'highlightColor' => 'color', 'accentColor' => 'color', 'textColor' => 'color',
                'color' => 'color', 'fontSize' => 'fontSize', 'fontWeight' => 'fontWeight',
                'lineHeight' => 'lineHeight', 'backgroundColor' => 'backgroundColor',
                'borderRadius' => 'borderRadius', 'direction' => 'flexDirection', 'wrap' => 'flexWrap',
                'justifyContent' => 'justifyContent', 'alignItems' => 'alignItems',
                'justifyItems' => 'justifyContent', 'gap' => 'gap', 'columnGap' => 'columnGap', 'rowGap' => 'rowGap',
            ];
            foreach ($cssProps as $key => $cssKey) {
                if (isset($props[$key])) {
                    try {
                        $validator->validate(['version' => 1, 'blocks' => [[
                            'id' => 'ai_style_check', 'type' => $type, 'props' => [], 'styles' => [$cssKey => $props[$key]],
                        ]]]);
                    } catch (Throwable) {
                        throw new AiResponseValidationException('Invalid property style.');
                    }
                }
            }
            if (isset($props['targetDate']) && $props['targetDate'] !== '' && strtotime($props['targetDate']) === false) {
                throw new AiResponseValidationException('Invalid countdown date.');
            }
            if (isset(self::ITEM_KEYS[$type]) && $type !== 'ImageCarouselBlock' && ! isset($props['items'])) {
                throw new AiResponseValidationException('Missing items.');
            }
            $required = match ($type) {
                'HeroBlock' => 'headline',
                'HeadingBlock', 'ButtonBlock' => 'text',
                'TextBlock' => 'content',
                'BenefitsGridBlock', 'FaqBlock', 'AccordionBlock', 'IconListBlock' => 'title',
                'HtmlBlock' => 'html',
                default => null,
            };
            if ($required !== null && (! isset($props[$required]) || trim($props[$required]) === '')) {
                throw new AiResponseValidationException('Missing block content.');
            }
            if (isset($props['align']) && ! in_array($props['align'], ['left', 'center', 'right', 'justify'], true)) {
                throw new AiResponseValidationException('Invalid alignment.');
            }
            if (isset($props['tag']) && ! in_array($props['tag'], ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'], true)) {
                throw new AiResponseValidationException('Invalid heading tag.');
            }
            $defaults = $this->safeDefaults($type);
            if ($type === 'HtmlBlock') {
                // Reuse exactly the existing AI HTML/CSS sanitizer and AST validator.
                $html = app(AiAstValidator::class)->validate(['html' => $props['html'], 'css' => $props['css'] ?? '']);
                $props = $html[0]['props'];
            }
            $nodes[$index] = ['id' => 'blk_ai_'.bin2hex(random_bytes(8)), 'type' => $type,
                'props' => array_replace($defaults, $props),
                'styles' => array_replace(BlockRegistry::getDefaultStyles($type), $styles)];
        }
        $build = function (int $index) use (&$build, $nodes, $children): array {
            $node = $nodes[$index];
            if (in_array($node['type'], ['ContainerBlock', 'GridBlock'], true)) {
                $node['children'] = array_map($build, $children[$index] ?? []);
            }
            return $node;
        };
        $blocks = array_map($build, $roots);
        try {
            $validator->validate(['version' => 1, 'blocks' => $blocks]);
        } catch (Throwable) {
            throw new AiResponseValidationException('Block safety validation failed.');
        }
        return $blocks;
    }

    private function items(string $type, mixed $items, string $brief): array
    {
        $keys = self::ITEM_KEYS[$type] ?? null;
        if ($keys === null || ! is_array($items) || ! array_is_list($items) || count($items) < 1 || count($items) > 8) {
            throw new AiResponseValidationException('Invalid items.');
        }
        foreach ($items as &$item) {
            if (! is_array($item) || array_diff(array_keys($item), $keys) || count($item) !== count($keys)) {
                throw new AiResponseValidationException('Invalid item fields.');
            }
            foreach ($item as $key => $text) {
                if (! is_string($text) || mb_strlen($text) > 1000) {
                    throw new AiResponseValidationException('Invalid item text.');
                }
                if ($key === 'imageUrl') {
                    $this->assertBriefMedia($text, $brief);
                }
            }
            $item['id'] = 'ai_item_'.bin2hex(random_bytes(6));
            if ($type === 'BenefitsGridBlock') {
                $item['icon'] = 'CheckCircle';
            }
        }
        return $items;
    }

    private function assertBriefMedia(string $url, string $brief): void
    {
        if ($url !== '' && ! str_contains($brief, $url)) {
            throw new AiResponseValidationException('Media URL was not supplied in the brief.');
        }
    }

    private function safeDefaults(string $type): array
    {
        $defaults = BlockRegistry::getDefaultProps($type);
        return match ($type) {
            'HeroBlock' => array_replace($defaults, ['subheadline' => '', 'badgeText' => '', 'ctaText' => 'Order now']),
            'ProductSelectorBlock' => array_replace($defaults, ['showDiscountBadge' => false, 'badgeText' => '']),
            'CodCheckoutBlock' => array_replace($defaults, ['showDiscountBadge' => false, 'showTrustBadges' => false, 'showHeaderBadge' => false, 'headerTitle' => 'Place your order', 'headerSubtitle' => '', 'trustText1' => '', 'trustText2' => '']),
            'ReviewsBlock' => array_replace($defaults, ['items' => [], 'showRatingSummary' => false, 'ratingSummaryText' => '']),
            'TestimonialBlock' => array_replace($defaults, ['items' => [], 'quote' => 'Add a real customer testimonial', 'authorName' => 'Customer', 'verifiedPurchase' => false, 'showRating' => false]),
            'VideoBlock' => array_replace($defaults, ['videoUrl' => '']),
            'ImageCarouselBlock' => array_replace($defaults, ['images' => []]),
            'CountdownTimerBlock' => array_replace($defaults, ['targetDate' => '', 'headline' => 'Offer countdown', 'urgencyText' => '', 'expiryMessage' => '']),
            'StickyBarBlock' => array_replace($defaults, ['message' => 'Discover our products']),
            default => $defaults,
        };
    }
}
