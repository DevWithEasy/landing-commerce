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
        'HeroBlock' => [
            'headline', 'subheadline', 'badgeText', 'ctaText', 'ctaTarget',
            'secondaryCtaText', 'secondaryCtaTarget', 'secondaryCtaStyle', 'trustNote',
            'headlineColor', 'headlineFontSize', 'headlineFontWeight', 'headlineLineHeight', 'headlineAlign',
            'subheadlineColor', 'subheadlineFontSize', 'subheadlineFontWeight',
            'badgeTextColor', 'badgeBgColor', 'badgeBorderRadius',
            'buttonSize', 'buttonWidth', 'buttonBgColor', 'buttonTextColor', 'buttonBorderRadius',
            'imageUrl', 'imagePosition',
        ],
        'ProductsBlock' => ['title', 'subtitle', 'orderButtonText', 'loadMoreText', 'accentColor', 'columns', 'tabletColumns', 'mobileColumns'],
        'FloatingChatBlock' => ['buttonLabel', 'greetingTitle', 'greetingSubtitle', 'primaryColor', 'callLabel', 'whatsappLabel', 'messengerLabel', 'telegramLabel', 'emailLabel'],
        'ProductSelectorBlock' => ['badgeText', 'orderButtonText', 'displayMode'],
        'CodCheckoutBlock' => [
            'buttonText', 'headerTitle', 'headerSubtitle', 'headerBadgeText', 'headerAlign',
            'highlightColor', 'accentColor', 'buttonBgColor', 'buttonTextColor',
            'cardBgColor', 'cardBorderColor', 'titleColor', 'subtitleColor',
            'badgeBgColor', 'badgeTextColor',
        ],
        'BenefitsGridBlock' => [
            'title', 'items', 'columns', 'layout',
            'sectionTitleColor', 'cardBgColor', 'cardBorderColor', 'iconBgColor', 'iconColor', 'titleColor', 'textColor',
        ],
        'ReviewsBlock' => ['title'],
        'VideoBlock' => ['videoUrl', 'aspectRatio', 'posterUrl', 'caption', 'playButtonColor'],
        'FaqBlock' => ['title', 'items'],
        'AccordionBlock' => ['title', 'items'],
        'CountdownTimerBlock' => [
            'targetDate', 'timerMode', 'evergreenMinutes', 'headline', 'urgencyText', 'expiryMessage',
            'daysLabel', 'hoursLabel', 'minutesLabel', 'secondsLabel',
            'accentColor', 'sectionBgColor', 'boxBgColor', 'boxTextColor', 'labelColor', 'borderColor',
        ],
        'StickyBarBlock' => [
            'message', 'buttonText', 'buttonTarget', 'placement',
            'priceText', 'oldPriceText', 'discountBadge',
            'secondaryActionType', 'secondaryActionLabel', 'secondaryActionTarget',
        ],
        'HtmlBlock' => ['html', 'css'],
        'ContainerBlock' => ['direction', 'wrap', 'justifyContent', 'alignItems', 'gap'],
        'GridBlock' => ['columns', 'tabletColumns', 'mobileColumns', 'columnGap', 'rowGap', 'alignItems', 'justifyItems'],
        'HeadingBlock' => ['text', 'tag', 'align', 'color', 'fontSize', 'fontWeight'],
        'TextBlock' => ['content', 'align', 'color', 'fontSize', 'lineHeight'],
        'BusinessContactBlock' => ['title', 'displayLayout', 'accentColor'],
        'FooterBlock' => ['backgroundColor', 'textColor', 'linkColor'],
        'ImageGalleryBlock' => ['title', 'description'],
        'DeliveryReturnPolicyBlock' => ['policyLayout', 'accentColor'],
        'SizeGuideBlock' => ['title', 'imageUrl', 'altText', 'guideImagePosition', 'accentColor'],
        'ProductSpecificationsBlock' => ['title', 'specLayout', 'accentColor'],
        'DeliveryPaymentBlock' => ['title', 'displayLayout', 'accentColor'],
        'ImageTextBlock' => ['title', 'description', 'imageUrl', 'altText', 'imagePosition', 'mobileImagePosition', 'buttonText', 'buttonTarget', 'buttonBgColor', 'buttonTextColor'],
        'ImageBlock' => ['imageUrl', 'altText', 'caption', 'aspectRatio', 'linkUrl', 'align'],
        'ButtonBlock' => [
            'text', 'subText', 'target', 'variant', 'gradientEndColor', 'icon', 'iconPosition',
            'size', 'width', 'align', 'backgroundColor', 'textColor', 'borderRadius',
        ],
        'IconListBlock' => ['title', 'listType', 'items'],
        'ImageCarouselBlock' => ['title', 'images'],
        'TestimonialBlock' => [],
        'ScreenshotReviewCarouselBlock' => ['title', 'subtitle'],
        'PriceBoxBlock' => ['salePrice', 'regularPrice', 'discountBadge', 'offerNote', 'layout', 'align', 'salePriceColor', 'salePriceFontSize', 'regularPriceColor', 'badgeBgColor', 'badgeTextColor', 'cardBgColor', 'cardBorderColor', 'borderRadius'],
        'FeatureBadgeListBlock' => ['layout', 'iconType', 'iconColor', 'textColor', 'pillStyle', 'pillBgColor', 'fontSize', 'gap', 'items'],
        'ComparisonTableBlock' => ['title', 'subtitle', 'leftHeader', 'rightHeader', 'leftAccentColor', 'rightAccentColor', 'rows'],
        'AnnouncementBarBlock' => ['badgeText', 'message', 'linkText', 'linkUrl', 'icon', 'backgroundColor', 'textColor', 'badgeBgColor', 'badgeTextColor', 'fontSize', 'align'],
        'DividerBlock' => ['lineStyle', 'color', 'thickness', 'widthPercent', 'spacingY', 'mobileSpacingY', 'align', 'label', 'labelColor'],
        'StepsTimelineBlock' => ['title', 'subtitle', 'layout', 'accentColor', 'cardBgColor', 'cardBorderColor', 'titleColor', 'textColor', 'steps'],
        'GuaranteeBannerBlock' => ['layout', 'icon', 'sealText', 'headline', 'description', 'highlights', 'accentColor', 'bgColor', 'borderColor', 'titleColor', 'textColor'],
        'WhatsAppCallCtaBlock' => ['layout', 'headline', 'subtitle', 'phoneNumber', 'callButtonLabel', 'whatsappNumber', 'whatsappMessage', 'whatsappButtonLabel', 'availabilityNote', 'bgColor', 'borderColor', 'titleColor', 'callButtonBgColor', 'whatsappButtonBgColor'],
        'StatsCounterBlock' => ['title', 'layout', 'columns', 'accentColor', 'cardBgColor', 'cardBorderColor', 'labelColor', 'sublabelColor', 'stats'],
        'BeforeAfterBlock' => ['title', 'subtitle', 'beforeImageUrl', 'afterImageUrl', 'beforeLabel', 'afterLabel', 'initialPosition', 'aspectRatio', 'accentColor'],
        'OfferBundleBlock' => ['title', 'subtitle', 'accentColor', 'cardBgColor', 'borderColor', 'bundles'],
    ];

    private const STYLES = [
        'backgroundColor', 'background', 'color',
        'width', 'minWidth', 'maxWidth', 'height', 'minHeight', 'maxHeight',
        'padding', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight',
        'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight',
        'display', 'flexDirection', 'flexWrap', 'justifyContent', 'alignItems', 'alignContent', 'alignSelf', 'justifySelf',
        'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'gap', 'rowGap', 'columnGap',
        'borderRadius', 'borderWidth', 'borderColor', 'borderStyle',
        'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
        'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor',
        'boxShadow', 'opacity', 'overflow', 'aspectRatio', 'objectFit',
        'fontSize', 'fontFamily', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing',
        'textAlign', 'textTransform', 'textDecoration', 'whiteSpace',
    ];

    private const INTEGER_PROP_BOUNDS = [
        'columns' => [1, 6],
        'tabletColumns' => [1, 6],
        'mobileColumns' => [1, 6],
        'evergreenMinutes' => [1, 10080],
        'thickness' => [1, 8],
        'widthPercent' => [10, 100],
        'spacingY' => [4, 120],
        'mobileSpacingY' => [4, 80],
        'initialPosition' => [10, 90],
    ];

    private const ENUM_PROPS = [
        'policyLayout' => ['full', 'compact'],
        'guideImagePosition' => ['above', 'below'],
        'specLayout' => ['table', 'cards'],
        'displayLayout' => ['cards', 'list'],
        'mobileImagePosition' => ['first', 'last'],
        'tag' => ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
        'align' => ['left', 'center', 'right', 'justify'],
        'headlineAlign' => ['left', 'center', 'right'],
        'headerAlign' => ['left', 'center', 'right'],
        'listType' => ['ul', 'ol'],
        'placement' => ['top', 'bottom'],
        'timerMode' => ['fixed', 'evergreen'],
        'variant' => ['solid', 'outline', 'gradient'],
        'icon' => ['none', 'arrow', 'cart', 'phone', 'whatsapp', 'sparkles', 'truck', 'flame', 'tag', 'gift', 'shield', 'award', 'check', 'refresh'],
        'iconPosition' => ['left', 'right'],
        'secondaryActionType' => ['none', 'call', 'whatsapp'],
        'lineStyle' => ['solid', 'dashed', 'dotted', 'gradient', 'none'],
        'displayMode' => ['grid', 'list'],
        'imagePosition' => ['left', 'right', 'background'],
        'secondaryCtaStyle' => ['outline', 'ghost', 'soft'],
        'buttonSize' => ['sm', 'md', 'lg'],
        'size' => ['sm', 'md', 'lg'],
        'buttonWidth' => ['auto', 'full'],
        'width' => ['auto', 'full'],
        'direction' => ['row', 'column', 'row-reverse', 'column-reverse'],
        'wrap' => ['nowrap', 'wrap', 'wrap-reverse'],
        'iconType' => ['check', 'shield', 'truck', 'star', 'sparkles'],
        'pillStyle' => ['none', 'soft', 'bordered'],
    ];

    private const ITEM_KEYS = [
        'BenefitsGridBlock' => ['title', 'description'],
        'FaqBlock' => ['question', 'answer'],
        'AccordionBlock' => ['title', 'content'],
        'IconListBlock' => ['text'],
        'ImageCarouselBlock' => ['imageUrl', 'altText'],
        'FeatureBadgeListBlock' => ['text'],
        'ComparisonTableBlock' => ['feature', 'leftValue', 'rightValue'],
        'StepsTimelineBlock' => ['title', 'description'],
        'GuaranteeBannerBlock' => ['text'],
        'StatsCounterBlock' => ['value', 'label'],
        'OfferBundleBlock' => ['name', 'salePrice', 'regularPrice', 'savingsText', 'featuresText'],
    ];

    /** Approved block type that most recently triggered validation failure (never untrusted text). */
    private ?string $lastFailedBlockType = null;

    public function lastFailedBlockType(): ?string
    {
        return $this->lastFailedBlockType;
    }

    /** @return list<string> */
    public static function allowedPropsFor(string $type): array
    {
        return self::PROPS[$type] ?? [];
    }

    /** @return list<string> */
    public static function allowedStyles(): array
    {
        return self::STYLES;
    }

    /**
     * Minimal per-block style keys for responseSchema so Gemini's constrained
     * JSON grammar compiles in milliseconds instead of stalling on large state graphs.
     *
     * @return list<string>
     */
    private static function schemaStylesFor(string $type): array
    {
        return match ($type) {
            'GridBlock', 'ContainerBlock' => ['backgroundColor', 'background', 'padding', 'margin', 'maxWidth', 'borderRadius', 'boxShadow'],
            'HeadingBlock', 'TextBlock' => ['width', 'backgroundColor', 'padding', 'margin', 'borderRadius', 'fontWeight', 'fontStyle', 'textDecoration'],
            'ImageBlock' => ['minHeight', 'borderRadius', 'backgroundColor', 'maxWidth'],
            default => ['backgroundColor', 'padding', 'margin', 'borderRadius', 'maxWidth'],
        };
    }

    public static function schema(string $brief = ''): array
    {
        $briefHasUrl = $brief === '' || preg_match('#(?:https?://|/[a-zA-Z0-9._~/-]{2,})#', $brief) === 1;
        $briefHasDate = $brief === '' || preg_match('/\d/', $brief) === 1;

        $requiredContentByType = [
            'HeroBlock' => ['headline'],
            'ImageTextBlock' => ['title'],
            'HeadingBlock' => ['text'],
            'ButtonBlock' => ['text'],
            'TextBlock' => ['content'],
            'BenefitsGridBlock' => ['title', 'items'],
            'FaqBlock' => ['title', 'items'],
            'AccordionBlock' => ['title', 'items'],
            'IconListBlock' => ['title', 'items'],
            'HtmlBlock' => ['html'],
            'PriceBoxBlock' => ['salePrice'],
            'FeatureBadgeListBlock' => ['items'],
            'ComparisonTableBlock' => ['rows'],
            'StepsTimelineBlock' => ['steps'],
            'StatsCounterBlock' => ['stats'],
            'OfferBundleBlock' => ['bundles'],
        ];

        $branches = [];
        foreach (self::PROPS as $type => $propNames) {
            $blockProps = [];
            foreach ($propNames as $name) {
                if (! $briefHasUrl && in_array($name, ['imageUrl', 'videoUrl', 'beforeImageUrl', 'afterImageUrl'], true)) {
                    continue;
                }
                if (! $briefHasDate && $name === 'targetDate') {
                    continue;
                }

                if (in_array($name, ['items', 'images', 'rows', 'steps', 'highlights', 'stats', 'bundles'], true)) {
                    $itemKeys = self::ITEM_KEYS[$type] ?? ['text'];
                    if (! $briefHasUrl && in_array('imageUrl', $itemKeys, true)) {
                        continue;
                    }
                    $blockProps[$name] = [
                        'type' => 'array',
                        'items' => [
                            'type' => 'object',
                            'properties' => array_fill_keys($itemKeys, ['type' => 'string']),
                            'required' => $itemKeys,
                        ],
                    ];
                } elseif (isset(self::INTEGER_PROP_BOUNDS[$name])) {
                    $blockProps[$name] = ['type' => 'integer'];
                } elseif (isset(self::ENUM_PROPS[$name])) {
                    $enumValues = $type === 'ImageTextBlock' && $name === 'imagePosition' ? ['left', 'right'] : self::ENUM_PROPS[$name];
                    $blockProps[$name] = ['type' => 'string', 'enum' => $enumValues];
                } else {
                    $blockProps[$name] = ['type' => 'string'];
                }
            }

            $propsSchema = ['type' => 'object'];
            if ($blockProps !== []) {
                $propsSchema['properties'] = $blockProps;
                if (isset($requiredContentByType[$type])) {
                    $propsSchema['required'] = $requiredContentByType[$type];
                }
            }

            $branchProperties = [
                'type' => ['type' => 'string', 'enum' => [$type]],
                'parentKey' => ['type' => 'string'],
                'props' => $propsSchema,
                'styles' => [
                    'type' => 'object',
                    'properties' => array_fill_keys(self::schemaStylesFor($type), ['type' => 'string']),
                ],
            ];
            if (in_array($type, ['ContainerBlock', 'GridBlock'], true)) {
                $branchProperties['key'] = ['type' => 'string'];
            }

            $branches[] = [
                'type' => 'object',
                'properties' => $branchProperties,
                'required' => ['type', 'props'],
            ];
        }

        return [
            'type' => 'object',
            'properties' => [
                'blocks' => [
                    'type' => 'array',
                    'items' => [
                        'anyOf' => $branches,
                    ],
                ],
            ],
            'required' => ['blocks'],
        ];
    }

    public function validate(array $payload, PageAstValidator $validator, string $brief = ''): array
    {
        $this->lastFailedBlockType = null;

        if (array_diff(array_keys($payload), ['blocks']) || ! isset($payload['blocks']) || ! is_array($payload['blocks']) || ! array_is_list($payload['blocks']) || count($payload['blocks']) < 1 || count($payload['blocks']) > 40) {
            throw new AiResponseValidationException('Invalid block list.');
        }

        $knownPropNames = [];
        foreach (self::PROPS as $propList) {
            foreach ($propList as $propName) {
                $knownPropNames[$propName] = true;
            }
        }

        $nodes = [];
        $children = [];
        $roots = [];
        $depths = [];
        $keyToIndex = [];
        foreach ($payload['blocks'] as $index => $candidate) {
            if (! is_array($candidate) || array_diff(array_keys($candidate), ['type', 'props', 'styles', 'parentIndex', 'key', 'parentKey'])) {
                throw new AiResponseValidationException('Invalid block.');
            }
            $type = $candidate['type'] ?? null;
            $props = $candidate['props'] ?? (is_string($type) && (self::PROPS[$type] ?? null) === [] ? [] : null);
            $styles = $candidate['styles'] ?? [];
            if (! is_string($type) || ! isset(self::PROPS[$type]) || ! BlockRegistry::isApproved($type)) {
                throw new AiResponseValidationException('Unsupported block fields.');
            }
            if (! is_array($props) || ! is_array($styles)) {
                $this->lastFailedBlockType = $type;
                throw new AiResponseValidationException('Unsupported block fields.');
            }

            if (array_key_exists('parentIndex', $candidate) && $candidate['parentIndex'] === null) {
                unset($candidate['parentIndex']);
            }
            if (array_key_exists('parentKey', $candidate) && ($candidate['parentKey'] === null || $candidate['parentKey'] === '')) {
                unset($candidate['parentKey']);
            }
            if (array_key_exists('key', $candidate) && ($candidate['key'] === null || $candidate['key'] === '')) {
                unset($candidate['key']);
            }

            if (array_key_exists('key', $candidate)) {
                $blockKey = $candidate['key'];
                if (! is_string($blockKey) || strlen($blockKey) > 60 || ! preg_match('/^[a-zA-Z0-9_-]+$/', $blockKey) || isset($keyToIndex[$blockKey])) {
                    $this->lastFailedBlockType = $type;
                    throw new AiResponseValidationException('Invalid parent block.');
                }
                if (in_array($type, ['ContainerBlock', 'GridBlock'], true)) {
                    $keyToIndex[$blockKey] = $index;
                }
            }

            $styles = array_filter($styles, static fn (mixed $v): bool => $v !== null);
            $props = array_filter($props, static fn (mixed $v): bool => $v !== null);

            $allowedProps = self::PROPS[$type];
            if (isset($props['align']) && ! in_array('align', $allowedProps, true)) {
                if (in_array('headlineAlign', $allowedProps, true) && ! isset($props['headlineAlign'])) {
                    $props['headlineAlign'] = $props['align'];
                    unset($props['align']);
                } elseif (in_array('headerAlign', $allowedProps, true) && ! isset($props['headerAlign'])) {
                    $props['headerAlign'] = $props['align'];
                    unset($props['align']);
                }
            }
            foreach ($props as $key => $value) {
                if (in_array($key, $allowedProps, true)) {
                    continue;
                }

                if (($value === '' || $value === []) && isset($knownPropNames[$key])) {
                    unset($props[$key]);

                    continue;
                }

                if (in_array($key, self::STYLES, true) && is_string($value)) {
                    $styles[$key] = $value;
                    unset($props[$key]);
                }
            }

            if (array_diff(array_keys($props), $allowedProps) || array_diff(array_keys($styles), self::STYLES)) {
                $this->lastFailedBlockType = $type;
                throw new AiResponseValidationException('Unsupported block fields.');
            }

            if (array_key_exists('parentKey', $candidate)) {
                $parentKey = $candidate['parentKey'];
                if (! is_string($parentKey) || ! isset($keyToIndex[$parentKey])) {
                    $this->lastFailedBlockType = $type;
                    throw new AiResponseValidationException('Invalid parent block.');
                }
                $parent = $keyToIndex[$parentKey];
                $depths[$index] = $depths[$parent] + 1;
                if ($depths[$index] > PageAstValidator::MAX_NESTING_DEPTH) {
                    $this->lastFailedBlockType = $type;
                    throw new AiResponseValidationException('Block nesting is too deep.');
                }
                $children[$parent][] = $index;
            } elseif (array_key_exists('parentIndex', $candidate)) {
                $parent = $candidate['parentIndex'];
                if (! is_int($parent) || $parent < 0 || $parent >= $index || ! in_array($nodes[$parent]['type'], ['ContainerBlock', 'GridBlock'], true)) {
                    $this->lastFailedBlockType = $type;
                    throw new AiResponseValidationException('Invalid parent block.');
                }
                $depths[$index] = $depths[$parent] + 1;
                if ($depths[$index] > PageAstValidator::MAX_NESTING_DEPTH) {
                    $this->lastFailedBlockType = $type;
                    throw new AiResponseValidationException('Block nesting is too deep.');
                }
                $children[$parent][] = $index;
            } else {
                $depths[$index] = 1;
                $roots[] = $index;
            }

            foreach ($props as $key => $value) {
                if (in_array($key, ['items', 'images', 'rows', 'steps', 'highlights', 'stats', 'bundles'], true)) {
                    $props[$key] = $this->items($type, $value, $brief);
                } elseif (isset(self::INTEGER_PROP_BOUNDS[$key])) {
                    if (is_string($value) && ctype_digit(trim($value))) {
                        $value = (int) trim($value);
                        $props[$key] = $value;
                    }
                    [$minVal, $maxVal] = self::INTEGER_PROP_BOUNDS[$key];
                    if (! is_int($value) || $value < $minVal || $value > $maxVal) {
                        $this->lastFailedBlockType = $type;
                        throw new AiResponseValidationException('Invalid numeric property.');
                    }
                } elseif (! is_string($value) || mb_strlen($value) > ($key === 'html' ? 80000 : ($key === 'css' ? 40000 : 2000))) {
                    $this->lastFailedBlockType = $type;
                    throw new AiResponseValidationException('Invalid property.');
                } elseif (in_array($key, ['imageUrl', 'videoUrl', 'targetDate', 'beforeImageUrl', 'afterImageUrl'], true)) {
                    $this->assertBriefMedia($value, $brief);
                } elseif (isset(self::ENUM_PROPS[$key])) {
                    $normalizedEnum = strtolower(trim($value));
                    if ($normalizedEnum === '') {
                        unset($props[$key]);
                    } elseif (! in_array($normalizedEnum, $type === 'ImageTextBlock' && $key === 'imagePosition' ? ['left', 'right'] : self::ENUM_PROPS[$key], true)) {
                        $this->lastFailedBlockType = $type;
                        if ($key === 'align' || $key === 'headlineAlign' || $key === 'headerAlign') {
                            throw new AiResponseValidationException('Invalid alignment.');
                        }
                        if ($key === 'tag') {
                            throw new AiResponseValidationException('Invalid heading tag.');
                        }
                        throw new AiResponseValidationException('Invalid property.');
                    } else {
                        $props[$key] = $normalizedEnum;
                    }
                }
            }

            foreach ($styles as $value) {
                if (! is_string($value) || strlen($value) > 200) {
                    $this->lastFailedBlockType = $type;
                    throw new AiResponseValidationException('Invalid style.');
                }
            }

            $cssProps = [
                'headlineColor' => 'color', 'headlineFontSize' => 'fontSize',
                'headlineFontWeight' => 'fontWeight', 'headlineLineHeight' => 'lineHeight',
                'subheadlineColor' => 'color', 'subheadlineFontSize' => 'fontSize',
                'subheadlineFontWeight' => 'fontWeight',
                'badgeTextColor' => 'color', 'badgeBgColor' => 'backgroundColor', 'badgeBorderRadius' => 'borderRadius',
                'buttonBgColor' => 'backgroundColor', 'buttonTextColor' => 'color', 'buttonBorderRadius' => 'borderRadius',
                'highlightColor' => 'color', 'accentColor' => 'color', 'textColor' => 'color',
                'cardBgColor' => 'backgroundColor', 'cardBorderColor' => 'borderColor',
                'titleColor' => 'color', 'subtitleColor' => 'color',
                'salePriceColor' => 'color', 'salePriceFontSize' => 'fontSize',
                'regularPriceColor' => 'color', 'iconColor' => 'color', 'iconBgColor' => 'backgroundColor',
                'pillBgColor' => 'backgroundColor', 'leftAccentColor' => 'color', 'rightAccentColor' => 'color',
                'bgColor' => 'backgroundColor', 'borderColor' => 'borderColor',
                'callButtonBgColor' => 'backgroundColor', 'whatsappButtonBgColor' => 'backgroundColor',
                'primaryColor' => 'color',
                'color' => 'color', 'fontSize' => 'fontSize', 'fontWeight' => 'fontWeight',
                'lineHeight' => 'lineHeight', 'backgroundColor' => 'backgroundColor',
                'borderRadius' => 'borderRadius', 'direction' => 'flexDirection', 'wrap' => 'flexWrap',
                'justifyContent' => 'justifyContent', 'alignItems' => 'alignItems',
                'justifyItems' => 'justifyContent', 'gap' => 'gap', 'columnGap' => 'columnGap', 'rowGap' => 'rowGap',
            ];
            foreach ($cssProps as $key => $cssKey) {
                if (isset($props[$key]) && $props[$key] !== '') {
                    try {
                        $validator->validate(['version' => 1, 'blocks' => [[
                            'id' => 'ai_style_check', 'type' => $type, 'props' => [], 'styles' => [$cssKey => $props[$key]],
                        ]]]);
                    } catch (Throwable) {
                        $this->lastFailedBlockType = $type;
                        throw new AiResponseValidationException('Invalid property style.');
                    }
                }
            }

            if (isset($props['targetDate']) && $props['targetDate'] !== '' && strtotime($props['targetDate']) === false) {
                $this->lastFailedBlockType = $type;
                throw new AiResponseValidationException('Invalid countdown date.');
            }
            if (isset(self::ITEM_KEYS[$type]) && ! in_array($type, ['ImageCarouselBlock', 'ComparisonTableBlock', 'StepsTimelineBlock', 'GuaranteeBannerBlock', 'StatsCounterBlock', 'OfferBundleBlock'], true) && ! isset($props['items'])) {
                $this->lastFailedBlockType = $type;
                throw new AiResponseValidationException('Missing items.');
            }
            if ($type === 'ComparisonTableBlock' && ! isset($props['rows'])) {
                $this->lastFailedBlockType = $type;
                throw new AiResponseValidationException('Missing items.');
            }
            if ($type === 'StepsTimelineBlock' && ! isset($props['steps'])) {
                $this->lastFailedBlockType = $type;
                throw new AiResponseValidationException('Missing items.');
            }
            if ($type === 'StatsCounterBlock' && ! isset($props['stats'])) {
                $this->lastFailedBlockType = $type;
                throw new AiResponseValidationException('Missing items.');
            }
            if ($type === 'OfferBundleBlock' && ! isset($props['bundles'])) {
                $this->lastFailedBlockType = $type;
                throw new AiResponseValidationException('Missing items.');
            }

            $required = match ($type) {
                'HeroBlock' => 'headline',
                'ImageTextBlock' => 'title',
                'HeadingBlock', 'ButtonBlock' => 'text',
                'TextBlock' => 'content',
                'BenefitsGridBlock', 'FaqBlock', 'AccordionBlock', 'IconListBlock' => 'title',
                'HtmlBlock' => 'html',
                'PriceBoxBlock' => 'salePrice',
                default => null,
            };
            if ($required !== null && (! isset($props[$required]) || trim($props[$required]) === '')) {
                $this->lastFailedBlockType = $type;
                throw new AiResponseValidationException('Missing block content.');
            }

            $defaults = $this->safeDefaults($type);
            if ($type === 'HtmlBlock') {
                $html = app(AiAstValidator::class)->validate(['html' => $props['html'], 'css' => $props['css'] ?? '']);
                $props = $html[0]['props'];
            }
            $nodes[$index] = [
                'id' => 'blk_ai_'.bin2hex(random_bytes(8)),
                'type' => $type,
                'props' => array_replace($defaults, $props),
                'styles' => array_replace(BlockRegistry::getDefaultStyles($type), $styles),
            ];
        }

        $build = function (int $index) use (&$build, $nodes, $children): array {
            $node = $nodes[$index];
            if (in_array($node['type'], ['ContainerBlock', 'GridBlock'], true)) {
                $node['children'] = array_map($build, $children[$index] ?? []);
            }

            return $node;
        };
        $blocks = array_map($build, $roots);

        if (count($blocks) === 1 && in_array($blocks[0]['type'], ['GridBlock', 'ContainerBlock'], true) && empty($blocks[0]['children'])) {
            $this->lastFailedBlockType = $blocks[0]['type'];
            throw new AiResponseValidationException('Missing block content.');
        }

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
            if (! is_array($item)) {
                throw new AiResponseValidationException('Invalid item fields.');
            }
            foreach ($item as $itemKey => $itemVal) {
                if (! in_array($itemKey, $keys, true) && ($itemVal === '' || $itemVal === null)) {
                    unset($item[$itemKey]);
                }
            }
            if (array_diff(array_keys($item), $keys) || count($item) !== count($keys)) {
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
                $item['icon'] = 'CheckCircle2';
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
            'FloatingChatBlock' => array_replace($defaults, ['showCall' => false, 'showWhatsApp' => false, 'showMessenger' => false, 'phoneNumber' => '', 'whatsappNumber' => '', 'messengerUsername' => '']),
            'HeroBlock' => array_replace($defaults, ['subheadline' => '', 'badgeText' => '', 'ctaText' => 'Order now']),
            'ProductSelectorBlock' => array_replace($defaults, ['showDiscountBadge' => false, 'badgeText' => '']),
            'CodCheckoutBlock' => array_replace($defaults, ['showDiscountBadge' => false, 'showTrustBadges' => false, 'showHeaderBadge' => false, 'headerTitle' => 'Place your order', 'headerSubtitle' => '', 'trustText1' => '', 'trustText2' => '']),
            'ReviewsBlock' => array_replace($defaults, ['items' => [], 'showRatingSummary' => false, 'ratingSummaryText' => '']),
            'ScreenshotReviewCarouselBlock' => array_replace($defaults, ['items' => []]),
            'TestimonialBlock' => array_replace($defaults, ['items' => [], 'quote' => 'Add a real customer testimonial', 'authorName' => 'Customer', 'verifiedPurchase' => false, 'showRating' => false]),
            'VideoBlock' => array_replace($defaults, ['videoUrl' => '']),
            'ImageCarouselBlock' => array_replace($defaults, ['images' => []]),
            'CountdownTimerBlock' => array_replace($defaults, ['targetDate' => '', 'headline' => 'Offer countdown', 'urgencyText' => '', 'expiryMessage' => '']),
            'StickyBarBlock' => array_replace($defaults, ['message' => 'Discover our products']),
            default => $defaults,
        };
    }
}
