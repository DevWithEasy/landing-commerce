<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Services;

use App\Modules\Settings\Support\HeaderFooterConfig;
use Illuminate\Validation\ValidationException;

class PageAstValidator
{
    /**
     * Allowed CSS property names in style dictionaries (both camelCase and kebab-case).
     *
     * @var list<string>
     */
    public const ALLOWED_CSS_PROPERTIES = [
        // Core layout & sizing
        'display',
        'position',
        'top',
        'right',
        'bottom',
        'left',
        'zindex',
        'width',
        'height',
        'minwidth',
        'minheight',
        'maxwidth',
        'maxheight',
        'overflow',
        'overflowx',
        'overflowy',
        'boxsizing',
        'aspectratio',
        'verticalalign',
        // Flex / grid
        'flex',
        'flexdirection',
        'flexwrap',
        'flexgrow',
        'flexshrink',
        'flexbasis',
        'justifycontent',
        'alignitems',
        'aligncontent',
        'alignself',
        'justifyself',
        'gap',
        'rowgap',
        'columngap',
        'gridcolumn',
        'gridrow',
        // Spacing
        'padding',
        'paddingtop',
        'paddingright',
        'paddingbottom',
        'paddingleft',
        'margin',
        'margintop',
        'marginright',
        'marginbottom',
        'marginleft',
        // Typography
        'color',
        'fontfamily',
        'fontsize',
        'fontweight',
        'fontstyle',
        'lineheight',
        'letterspacing',
        'textalign',
        'texttransform',
        'textdecoration',
        'textdecorationcolor',
        'textunderlineoffset',
        'textshadow',
        'whitespace',
        'wordbreak',
        'overflowwrap',
        'liststyletype',
        // Background & effects
        'background',
        'backgroundcolor',
        'backgroundsize',
        'backgroundposition',
        'backgroundrepeat',
        'opacity',
        'boxshadow',
        'transform',
        'transformorigin',
        'transition',
        'filter',
        'backdropfilter',
        'cursor',
        'objectfit',
        'objectposition',
        // Borders
        'borderradius',
        'bordertopleftradius',
        'bordertoprightradius',
        'borderbottomrightradius',
        'borderbottomleftradius',
        'bordercolor',
        'borderwidth',
        'borderstyle',
        'bordertopwidth',
        'borderrightwidth',
        'borderbottomwidth',
        'borderleftwidth',
        'bordertopcolor',
        'borderrightcolor',
        'borderbottomcolor',
        'borderleftcolor',
    ];

    /**
     * Non-CSS style keys stored in the builder AST.
     *
     * @var list<string>
     */
    public const STRUCTURAL_STYLE_KEYS = [
        'responsive',
        'elements',
        'selfalign',
        'buttonbgcolor',
        'buttontextcolor',
        'buttonborderradius',
        'buttonpulseanimation',
        'backgroundimageurl',
        'backgroundoverlaycolor',
        'backgroundoverlayopacity',
        'hoverbackgroundcolor',
        'hovercolor',
        'hoverbordercolor',
        'hoverboxshadow',
        'hovertransform',
        'transitionduration',
        'anchorid',
        'entranceanimation',
        'animationduration',
        'animationdelay',
    ];

    /**
     * Strict whitelist of permitted URL protocols.
     *
     * @var list<string>
     */
    public const ALLOWED_PROTOCOLS = [
        'http',
        'https',
        'tel',
        'mailto',
    ];

    /**
     * Maximum permitted z-index to prevent clickjacking overlay attacks.
     */
    public const MAX_Z_INDEX = 50;

    /**
     * Maximum permitted block nesting depth (root = level 1, deepest child = level 5).
     */
    public const MAX_NESTING_DEPTH = 5;

    /**
     * Per-block allowlist of optional `designVariant` slugs (additive premium
     * styling presets introduced by the Page Builder Premium Block Upgrade).
     * Blocks missing from this map accept no `designVariant`. Slugs must match
     * `/^[a-z0-9-]{1,40}$/` and stay in sync with `resources/js/types/builder.ts`.
     *
     * @var array<string, list<string>>
     */
    public const DESIGN_VARIANTS = [
        'HeroBlock' => ['editorial-split', 'centered-minimal', 'immersive-banner', 'spotlight-dark'],
        'OfferBundleBlock' => ['spotlight-cards', 'clean-horizontal', 'dark-luxury'],
        'PriceBoxBlock' => ['card', 'ticket', 'banner'],
        'ButtonBlock' => ['pill-glow', 'soft-glass'],
        'ReviewsBlock' => ['verified-cards', 'quote-wall', 'compact-strip'],
        'ComparisonTableBlock' => ['elevated-columns', 'classic-table'],
        'BenefitsGridBlock' => ['bento-soft', 'accent-top', 'glass'],
        'CountdownTimerBlock' => ['clean-pill', 'flip-cards', 'dark-urgency'],
        'ProductSelectorBlock' => ['split-spotlight', 'clean-cards', 'dark-edition'],
        'ProductsBlock' => ['minimal-card', 'elevated-shadow', 'dark-studio', 'glass-badge'],
    ];

    /** Allowed semantic surface presets for the optional `surfaceStyle` prop. */
    public const SURFACE_STYLES = ['light', 'soft', 'tinted', 'dark'];

    /**
     * Validate the entire page AST.
     *
     * @param  array<string, mixed>  $ast
     * @return array<string, mixed> The validated AST
     *
     * @throws ValidationException
     */
    public function validate(array $ast): array
    {
        $errors = [];

        // 1. Root structure validation
        if (! isset($ast['version']) || ! is_int($ast['version']) || $ast['version'] < 1) {
            $errors['version'] = ['The AST version must be a positive integer.'];
        }

        if (! isset($ast['blocks']) || ! is_array($ast['blocks'])) {
            $errors['blocks'] = ['The AST must contain a blocks array.'];
            throw ValidationException::withMessages($errors);
        }

        // Validate settings if provided
        if (isset($ast['settings']) && is_array($ast['settings'])) {
            $this->validateSettings($ast['settings'], $errors);
        }

        // 2. Validate individual blocks and nested child trees recursively
        foreach ($ast['blocks'] as $index => $block) {
            $this->validateBlock($block, "blocks.{$index}", $errors, 1);
        }

        if (! empty($errors)) {
            throw ValidationException::withMessages($errors);
        }

        return $ast;
    }

    /**
     * Validate an individual block and its nested children recursively.
     *
     * @param  array<string, list<string>>  $errors
     */
    protected function validateBlock(mixed $block, string $prefix, array &$errors, int $depth = 1): void
    {
        if ($depth > self::MAX_NESTING_DEPTH) {
            $errors[$prefix] = ['Block nesting depth exceeds maximum permitted limit of '.self::MAX_NESTING_DEPTH.' levels.'];

            return;
        }

        if (! is_array($block)) {
            $errors[$prefix] = ["Block at {$prefix} must be an object."];

            return;
        }

        // Block ID
        if (empty($block['id']) || ! is_string($block['id'])) {
            $errors["{$prefix}.id"] = ["Block at {$prefix} must have a valid string ID."];
        }

        // Block Type
        $type = $block['type'] ?? null;
        if (empty($type) || ! is_string($type) || ! BlockRegistry::isApproved($type)) {
            $errors["{$prefix}.type"] = [
                "Block type '{$type}' is not recognized or permitted. Must be one of the approved registry types.",
            ];

            return; // Cannot validate unknown block further
        }

        // Block Props
        $props = $block['props'] ?? [];
        if (! is_array($props)) {
            $errors["{$prefix}.props"] = ['Block props must be an object/array.'];
        } else {
            $this->validateProps($props, $prefix, $type, $errors);
        }

        // Block Styles
        $styles = $block['styles'] ?? [];
        if (! is_array($styles)) {
            $errors["{$prefix}.styles"] = ['Block styles must be an object/array.'];
        } else {
            $this->validateStyles($styles, "{$prefix}.styles", $type, $errors);
        }

        // Block Children (Optional, but if present must be an array of child blocks)
        if (array_key_exists('children', $block)) {
            if (! is_array($block['children'])) {
                $errors["{$prefix}.children"] = ['Block children must be an array.'];
            } else {
                foreach ($block['children'] as $childIndex => $childBlock) {
                    $this->validateBlock($childBlock, "{$prefix}.children.{$childIndex}", $errors, $depth + 1);
                }
            }
        }
    }

    /**
     * Validate global page settings.
     *
     * @param  array<string, mixed>  $settings
     * @param  array<string, list<string>>  $errors
     */
    protected function validateSettings(array $settings, array &$errors): void
    {
        foreach ($settings as $key => $value) {
            if (is_string($value)) {
                $this->assertSafeString($value, "settings.{$key}", $errors);
            }
        }
    }

    /**
     * Validate block properties.
     *
     * @param  array<string, mixed>  $props
     * @param  array<string, list<string>>  $errors
     */
    protected function validateProps(array $props, string $prefix, string $blockType, array &$errors): void
    {
        // -----------------------------------------------------------------
        // Additive premium styling props (optional on every block; absence or
        // an empty value keeps the block's classic look). See
        // PAGE_BUILDER_UPGRADE_SPEC.md Phase 1.
        // -----------------------------------------------------------------
        if (array_key_exists('designVariant', $props) && $props['designVariant'] !== '') {
            $variant = $props['designVariant'];
            $allowedVariants = self::DESIGN_VARIANTS[$blockType] ?? [];
            if (! is_string($variant) || preg_match('/^[a-z0-9-]{1,40}$/', $variant) !== 1) {
                $errors["{$prefix}.props.designVariant"] = ['Design variant must be a lowercase alphanumeric slug of at most 40 characters.'];
            } elseif (! in_array($variant, $allowedVariants, true)) {
                $errors["{$prefix}.props.designVariant"] = ["Design variant '{$variant}' is not available for {$blockType}."];
            }
        }

        if (array_key_exists('surfaceStyle', $props) && $props['surfaceStyle'] !== '') {
            if (! is_string($props['surfaceStyle']) || ! in_array($props['surfaceStyle'], self::SURFACE_STYLES, true)) {
                $errors["{$prefix}.props.surfaceStyle"] = ['Surface style must be one of: light, soft, tinted, dark.'];
            }
        }

        if (array_key_exists('eyebrowText', $props)) {
            if (! is_string($props['eyebrowText'])) {
                $errors["{$prefix}.props.eyebrowText"] = ['Eyebrow text must be a plain text string.'];
            } elseif (mb_strlen($props['eyebrowText']) > 80) {
                $errors["{$prefix}.props.eyebrowText"] = ['Eyebrow text may not exceed 80 characters.'];
            } else {
                $this->assertSafeString($props['eyebrowText'], "{$prefix}.props.eyebrowText", $errors);
            }
        }

        $deliveryPaymentIcons = ['none', 'truck', 'shield-check', 'credit-card', 'package', 'map-pin', 'banknote', 'clock', 'check-circle'];
        if ($blockType === 'DeliveryPaymentBlock' && isset($props['items']) && is_array($props['items'])) {
            foreach ($props['items'] as $k => $row) {
                if (! is_array($row)) {
                    continue;
                }
                if (isset($row['icon']) && is_string($row['icon']) && $row['icon'] !== '' && ! in_array($row['icon'], $deliveryPaymentIcons, true)) {
                    $errors["{$prefix}.props.items.{$k}.icon"] = ['Delivery/payment item icon is not supported.'];
                }
            }
        }

        if ($blockType === 'ImageTextBlock' && isset($props['metrics']) && is_array($props['metrics'])) {
            foreach ($props['metrics'] as $k => $row) {
                if (! is_array($row)) {
                    $errors["{$prefix}.props.metrics.{$k}"] = ['Image/text metric must be an object.'];

                    continue;
                }
                foreach (['value', 'label'] as $mk) {
                    if (array_key_exists($mk, $row) && ! is_string($row[$mk])) {
                        $errors["{$prefix}.props.metrics.{$k}.{$mk}"] = [$mk === 'value' ? 'Image/text metric value must be text.' : 'Image/text metric label must be text.'];
                    }
                }
            }
        }

        if ($blockType === 'FaqBlock' && isset($props['layout']) && $props['layout'] !== '' && ! in_array($props['layout'], ['centered', 'split'], true)) {
            $errors["{$prefix}.props.layout"] = ['FAQ layout must be centered or split.'];
        }

        if ($blockType === 'StatsCounterBlock' && isset($props['stats']) && is_array($props['stats'])) {
            foreach ($props['stats'] as $i => $stat) {
                if (! is_array($stat)) {
                    continue;
                }
                if (array_key_exists('icon', $stat) && $stat['icon'] !== '' && (! is_string($stat['icon']) || ! in_array($stat['icon'], ['none', 'users', 'truck', 'shield-check', 'star', 'map-pin', 'package', 'heart', 'award'], true))) {
                    $errors["{$prefix}.props.stats.{$i}.icon"] = ['Choose a valid stat icon.'];
                }
                if (array_key_exists('showAccentBar', $stat) && ! is_bool($stat['showAccentBar'])) {
                    $errors["{$prefix}.props.stats.{$i}.showAccentBar"] = ['Accent bar visibility must be true or false.'];
                }
            }
        }

        if (in_array($blockType, ['ProductSelectorBlock', 'CodCheckoutBlock'], true) && isset($props['usePageProductFallback']) && ! is_bool($props['usePageProductFallback'])) {
            $errors["{$prefix}.props.usePageProductFallback"] = ['Product fallback must be true or false.'];
        }

        if ($blockType === 'CodCheckoutBlock') {
            if (isset($props['usePredefinedProducts']) && ! is_bool($props['usePredefinedProducts'])) {
                $errors["{$prefix}.props.usePredefinedProducts"] = ['Pre-load products flag must be true or false.'];
            }
            foreach (['emptyTitle' => 160, 'emptyProductMessage' => 500, 'emptyActionText' => 120] as $field => $limit) {
                if (isset($props[$field]) && (! is_string($props[$field]) || mb_strlen($props[$field]) > $limit)) {
                    $errors["{$prefix}.props.{$field}"] = ['Invalid empty checkout text.'];
                }
            }
            if (isset($props['productSectionTarget']) && is_string($props['productSectionTarget'])) {
                $rawTarget = trim($props['productSectionTarget']);
                if ($rawTarget !== '' && CtaLinks::target($rawTarget) === '') {
                    $errors["{$prefix}.props.productSectionTarget"] = ['Product section target must be a safe anchor or URL.'];
                }
            }
        }

        if ($blockType === 'HtmlBlock') {
            if (isset($props['html']) && is_string($props['html'])) {
                $this->assertSafeHtml($props['html'], "{$prefix}.props.html", $errors);
            }
            if (isset($props['css']) && is_string($props['css'])) {
                $this->assertSafeCustomCss($props['css'], "{$prefix}.props.css", $errors);
            }
            if (array_key_exists('containerWidth', $props)
                && ! in_array($props['containerWidth'], ['contained', 'boxed', 'full'], true)) {
                $errors["{$prefix}.props.containerWidth"] = ['Container width must be contained, boxed, or full.'];
            }

            return;
        }

        if ($blockType === 'DeliveryReturnPolicyBlock') {
            foreach (['title' => 120, 'deliveryTitle' => 120, 'returnTitle' => 120, 'deliveryText' => 3000, 'returnText' => 3000, 'deliveryLinkLabel' => 120, 'returnLinkLabel' => 120] as $field => $limit) {
                if (isset($props[$field]) && (! is_string($props[$field]) || mb_strlen($props[$field]) > $limit)) {
                    $errors["{$prefix}.props.{$field}"] = ['Invalid policy text.'];
                }
            }
            foreach (['showDelivery', 'showReturn'] as $field) {
                if (isset($props[$field]) && ! is_bool($props[$field])) {
                    $errors["{$prefix}.props.{$field}"] = ['Visibility must be true or false.'];
                }
            }
            foreach (['deliveryLink', 'returnLink'] as $field) {
                if (isset($props[$field]) && (! is_string($props[$field]) || (trim($props[$field]) !== '' && BusinessContactLinks::navigation($props[$field]) === ''))) {
                    $errors["{$prefix}.props.{$field}"] = ['Enter a safe policy URL, root path or anchor.'];
                }
            }
            if (isset($props['policyLayout']) && ! in_array($props['policyLayout'], ['full', 'compact'], true)) {
                $errors["{$prefix}.props.policyLayout"] = ['Choose a valid policy layout.'];
            }
            if (isset($props['accentColor']) && (! is_string($props['accentColor']) || ($props['accentColor'] !== '' && ! preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $props['accentColor'])))) {
                $errors["{$prefix}.props.accentColor"] = ['Accent color must be a hex color.'];
            }
        }

        if ($blockType === 'ScreenshotReviewCarouselBlock') {
            foreach (['showTitle', 'showSubtitle'] as $field) {
                if (isset($props[$field]) && ! is_bool($props[$field])) {
                    $errors["{$prefix}.props.{$field}"] = ['Visibility must be true or false.'];
                }
            }
            foreach (['title' => 120, 'subtitle' => 300] as $field => $limit) {
                if (isset($props[$field]) && (! is_string($props[$field]) || mb_strlen($props[$field]) > $limit)) {
                    $errors["{$prefix}.props.{$field}"] = ['Invalid text length.'];
                }
            }
            foreach (['titleColor', 'subtitleColor', 'cardColor', 'textColor', 'accentColor', 'labelColor'] as $field) {
                if (isset($props[$field]) && (! is_string($props[$field]) || ($props[$field] !== '' && ! preg_match('/^#[0-9a-f]{6}$/i', $props[$field])))) {
                    $errors["{$prefix}.props.{$field}"] = ['Color must be a six-digit hex color.'];
                }
            }
            foreach (['titleSize' => 96, 'cardRadius' => 60] as $field => $max) {
                if (isset($props[$field]) && (! is_string($props[$field]) || ($props[$field] !== '' && (! preg_match('/^\d+(?:\.\d+)?px$/', $props[$field]) || (float) $props[$field] > $max)))) {
                    $errors["{$prefix}.props.{$field}"] = ['Invalid pixel value.'];
                }
            }
            if (isset($props['autoplay']) && ! is_bool($props['autoplay'])) {
                $errors["{$prefix}.props.autoplay"] = ['Autoplay must be true or false.'];
            }
            if (isset($props['autoplayInterval']) && (! is_int($props['autoplayInterval']) || $props['autoplayInterval'] < 2000 || $props['autoplayInterval'] > 15000)) {
                $errors["{$prefix}.props.autoplayInterval"] = ['Interval must be between 2000 and 15000 milliseconds.'];
            }
            if (isset($props['items'])) {
                $items = $props['items'];
                $ids = [];
                if (! is_array($items) || ! array_is_list($items) || count($items) > 20) {
                    $errors["{$prefix}.props.items"] = ['Reviews must be a list of at most 20 items.'];
                } else {
                    foreach ($items as $i => $item) {
                        $path = "{$prefix}.props.items.{$i}";
                        if (! is_array($item) || array_diff(array_keys($item), ['id', 'imageUrl', 'authorName', 'source', 'label']) || ! is_string($item['id'] ?? null) || ! preg_match('/^[a-zA-Z0-9_-]{1,80}$/', $item['id'])) {
                            $errors[$path] = ['Invalid review item.'];

                            continue;
                        }
                        if (isset($ids[$item['id']])) {
                            $errors[$path] = ['Review IDs must be unique.'];
                        }
                        $ids[$item['id']] = true;
                        foreach (['authorName' => 120, 'source' => 120, 'label' => 60] as $field => $limit) {
                            if (isset($item[$field]) && (! is_string($item[$field]) || mb_strlen($item[$field]) > $limit)) {
                                $errors["{$path}.{$field}"] = ['Invalid review text.'];
                            }
                        }
                        $url = $item['imageUrl'] ?? null;
                        $safe = is_string($url) ? HeaderFooterConfig::sanitizeSafeUrl($url) : '';
                        $urlPath = $safe !== '' ? parse_url($safe, PHP_URL_PATH) : null;
                        if ($url !== null && (! is_string($url) || ($url !== '' && ($safe !== $url || ! preg_match('~^(?:/(?!/)|https?://)~i', $url) || ! is_string($urlPath) || ! preg_match('/\.(png|jpe?g|webp)$/i', $urlPath))))) {
                            $errors["{$path}.imageUrl"] = ['Choose a safe PNG, JPEG, or WebP image URL.'];
                        }
                    }
                }
            }
        }

        if ($blockType === 'ImageGalleryBlock') {
            foreach (['title' => 120, 'description' => 1000] as $field => $limit) {
                if (isset($props[$field]) && (! is_string($props[$field]) || mb_strlen($props[$field]) > $limit)) {
                    $errors["{$prefix}.props.{$field}"] = ['Invalid text length.'];
                }
            }
            foreach (['desktopColumns' => ['1', '2', '3', '4', '5', '6'], 'tabletColumns' => ['1', '2', '3', '4'], 'mobileColumns' => ['1', '2'], 'imageRatio' => ['square', 'landscape', 'portrait', 'wide'], 'imageFit' => ['cover', 'contain'], 'galleryGap' => ['0', '8', '16', '24', '32']] as $field => $allowed) {
                if (isset($props[$field]) && ! in_array($props[$field], $allowed, true)) {
                    $errors["{$prefix}.props.{$field}"] = ['Invalid gallery option.'];
                }
            }
            if (isset($props['galleryImages'])) {
                $images = $props['galleryImages'];
                $ids = [];
                if (! is_array($images) || ! array_is_list($images) || count($images) > 24) {
                    $errors["{$prefix}.props.galleryImages"] = ['Gallery must be a list of at most 24 images.'];
                } else {
                    foreach ($images as $i => $image) {
                        $path = "{$prefix}.props.galleryImages.{$i}";
                        if (! is_array($image) || array_diff(array_keys($image), ['id', 'imageUrl', 'altText', 'caption', 'visible']) || ! is_string($image['id'] ?? null) || ! preg_match('/^[a-zA-Z0-9_-]{1,80}$/', $image['id']) || ! is_string($image['imageUrl'] ?? null) || (trim($image['imageUrl']) !== '' && BusinessContactLinks::galleryImage($image['imageUrl']) === '') || ! is_string($image['altText'] ?? null) || mb_strlen($image['altText']) > 200 || ! is_string($image['caption'] ?? null) || mb_strlen($image['caption']) > 300 || ! is_bool($image['visible'] ?? null)) {
                            $errors[$path] = ['Invalid gallery image.'];

                            continue;
                        }
                        if (isset($ids[$image['id']])) {
                            $errors[$path] = ['Image IDs must be unique.'];
                        }
                        $ids[$image['id']] = true;
                        foreach (['altText', 'caption', 'imageUrl'] as $key) {
                            $this->assertSafeString($image[$key], "{$path}.{$key}", $errors);
                        }
                    }
                }
            }
        }

        if ($blockType === 'FooterBlock') {
            foreach (['brandName' => 120, 'brandDescription' => 1000, 'contactHeading' => 120, 'address' => 500, 'copyright' => 500] as $field => $limit) {
                if (isset($props[$field]) && (! is_string($props[$field]) || mb_strlen($props[$field]) > $limit)) {
                    $errors["{$prefix}.props.{$field}"] = ['Invalid text length.'];
                }
            }
            foreach (['phone' => 'phone', 'email' => 'email'] as $field => $method) {
                if (isset($props[$field]) && (! is_string($props[$field]) || (trim($props[$field]) !== '' && BusinessContactLinks::$method($props[$field]) === ''))) {
                    $errors["{$prefix}.props.{$field}"] = ['Invalid contact value.'];
                }
            }
            foreach (['backgroundColor', 'textColor', 'linkColor'] as $field) {
                if (isset($props[$field]) && (! is_string($props[$field]) || ($props[$field] !== '' && ! preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $props[$field])))) {
                    $errors["{$prefix}.props.{$field}"] = ['Color must be a hex color.'];
                }
            }
            foreach (['desktopColumns' => ['2', '3', '4'], 'mobileColumns' => ['1', '2']] as $field => $allowed) {
                if (isset($props[$field]) && ! in_array($props[$field], $allowed, true)) {
                    $errors["{$prefix}.props.{$field}"] = ['Invalid column count.'];
                }
            }
            if (isset($props['groups'])) {
                $groups = $props['groups'];
                $groupIds = [];
                if (! is_array($groups) || ! array_is_list($groups) || count($groups) > 6) {
                    $errors["{$prefix}.props.groups"] = ['Groups must be a list of at most 6.'];
                } else {
                    foreach ($groups as $i => $group) {
                        $path = "{$prefix}.props.groups.{$i}";
                        if (! is_array($group) || array_diff(array_keys($group), ['id', 'title', 'visible', 'links']) || ! is_string($group['id'] ?? null) || ! preg_match('/^[a-zA-Z0-9_-]{1,80}$/', $group['id']) || ! is_string($group['title'] ?? null) || mb_strlen($group['title']) > 120 || ! is_bool($group['visible'] ?? null) || ! is_array($group['links'] ?? null) || ! array_is_list($group['links']) || count($group['links']) > 12) {
                            $errors[$path] = ['Invalid footer link group.'];

                            continue;
                        }
                        if (isset($groupIds[$group['id']])) {
                            $errors[$path] = ['Group IDs must be unique.'];
                        }
                        $groupIds[$group['id']] = true;
                        $this->assertSafeString($group['title'], "{$path}.title", $errors);
                        $ids = [];
                        foreach ($group['links'] as $j => $link) {
                            $linkPath = "{$path}.links.{$j}";
                            if (! is_array($link) || array_diff(array_keys($link), ['id', 'label', 'url', 'visible']) || ! is_string($link['id'] ?? null) || ! preg_match('/^[a-zA-Z0-9_-]{1,80}$/', $link['id']) || ! is_string($link['label'] ?? null) || mb_strlen($link['label']) > 120 || ! is_string($link['url'] ?? null) || (trim($link['url']) !== '' && BusinessContactLinks::navigation($link['url']) === '') || ! is_bool($link['visible'] ?? null)) {
                                $errors[$linkPath] = ['Invalid footer link.'];

                                continue;
                            }
                            if (isset($ids[$link['id']])) {
                                $errors[$linkPath] = ['Link IDs must be unique within a group.'];
                            }
                            $ids[$link['id']] = true;
                            $this->assertSafeString($link['label'], "{$linkPath}.label", $errors);
                            $this->assertSafeString($link['url'], "{$linkPath}.url", $errors);
                        }
                    }
                }
            }
        }

        if ($blockType === 'BusinessContactBlock') {
            foreach (['title' => 120, 'businessName' => 120, 'address' => 500, 'businessHours' => 500] as $field => $maxLength) {
                if (isset($props[$field]) && (! is_string($props[$field]) || mb_strlen($props[$field]) > $maxLength)) {
                    $errors["{$prefix}.props.{$field}"] = ["Text must be at most {$maxLength} characters."];
                }
            }
            foreach (['showBusinessName', 'showAddress', 'showPhone', 'showEmail', 'showBusinessHours', 'showWebsite'] as $field) {
                if (isset($props[$field]) && ! is_bool($props[$field])) {
                    $errors["{$prefix}.props.{$field}"] = ['Visibility must be true or false.'];
                }
            }
            if (isset($props['displayLayout']) && ! in_array($props['displayLayout'], ['cards', 'list'], true)) {
                $errors["{$prefix}.props.displayLayout"] = ['Choose cards or list layout.'];
            }
            if (isset($props['accentColor']) && (! is_string($props['accentColor']) || ($props['accentColor'] !== '' && ! preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $props['accentColor'])))) {
                $errors["{$prefix}.props.accentColor"] = ['Accent color must be a hex color.'];
            }
            foreach (['phone' => 'phone', 'email' => 'email', 'websiteUrl' => 'web'] as $field => $method) {
                if (isset($props[$field]) && (! is_string($props[$field]) || (trim($props[$field]) !== '' && BusinessContactLinks::$method($props[$field]) === ''))) {
                    $errors["{$prefix}.props.{$field}"] = ['Enter a valid contact value.'];
                }
            }
            if (isset($props['contactLinks'])) {
                $links = $props['contactLinks'];
                if (! is_array($links) || ! array_is_list($links) || count($links) > 12) {
                    $errors["{$prefix}.props.contactLinks"] = ['Links must be a list of at most 12 entries.'];
                } else {
                    $seen = [];
                    foreach ($links as $index => $link) {
                        $path = "{$prefix}.props.contactLinks.{$index}";
                        if (! is_array($link) || array_diff(array_keys($link), ['id', 'label', 'url', 'visible'])
                            || ! is_string($link['id'] ?? null) || ! preg_match('/^[a-zA-Z0-9_-]{1,80}$/', $link['id'])
                            || ! is_string($link['label'] ?? null) || mb_strlen($link['label']) > 120
                            || ! is_string($link['url'] ?? null) || (trim($link['url']) !== '' && BusinessContactLinks::web($link['url']) === '')
                            || ! is_bool($link['visible'] ?? null)) {
                            $errors[$path] = ['Invalid contact link.'];
                        } elseif (isset($seen[$link['id']])) {
                            $errors[$path] = ['Contact link IDs must be unique.'];
                        } else {
                            $seen[$link['id']] = true;
                        }
                    }
                }
            }
        }

        if ($blockType === 'SizeGuideBlock') {
            foreach (['title' => 120, 'instructions' => 2000, 'altText' => 200] as $field => $maxLength) {
                if (isset($props[$field]) && (! is_string($props[$field]) || mb_strlen($props[$field]) > $maxLength)) {
                    $errors["{$prefix}.props.{$field}"] = ["Text must be at most {$maxLength} characters."];
                }
            }
            if (isset($props['sizeUnit']) && ! in_array($props['sizeUnit'], ['', 'cm', 'in'], true)) {
                $errors["{$prefix}.props.sizeUnit"] = ['Choose cm, inches, or no unit.'];
            }
            if (isset($props['guideImagePosition']) && ! in_array($props['guideImagePosition'], ['above', 'below'], true)) {
                $errors["{$prefix}.props.guideImagePosition"] = ['Choose above or below.'];
            }
            if (isset($props['accentColor']) && (! is_string($props['accentColor']) || ($props['accentColor'] !== '' && ! preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $props['accentColor'])))) {
                $errors["{$prefix}.props.accentColor"] = ['Accent color must be a hex color.'];
            }
            if (isset($props['imageUrl'])) {
                $url = $props['imageUrl'];
                if (! is_string($url) || ($url !== '' && (preg_match('/[\s\x00-\x1f\x7f\\\\]/', $url) || ! preg_match('~^(?:/(?!/)|https?://[^/]+)~i', $url)))) {
                    $errors["{$prefix}.props.imageUrl"] = ['Choose a safe image URL.'];
                }
            }
            if (isset($props['sizeChart'])) {
                $chart = $props['sizeChart'];
                $cols = is_array($chart) ? ($chart['columns'] ?? null) : null;
                $rows = is_array($chart) ? ($chart['rows'] ?? null) : null;
                if (! is_array($chart) || array_diff(array_keys($chart), ['columns', 'rows']) || ! is_array($cols) || ! array_is_list($cols) || count($cols) < 1 || count($cols) > 8 || ! is_array($rows) || ! array_is_list($rows) || count($rows) > 30) {
                    $errors["{$prefix}.props.sizeChart"] = ['Chart needs 1–8 columns and at most 30 rows.'];
                } else {
                    $seenCols = [];
                    foreach ($cols as $index => $col) {
                        $path = "{$prefix}.props.sizeChart.columns.{$index}";
                        if (! is_array($col) || array_diff(array_keys($col), ['id', 'label']) || ! is_string($col['id'] ?? null) || ! preg_match('/^[a-zA-Z0-9_-]{1,80}$/', $col['id']) || ! is_string($col['label'] ?? null) || mb_strlen($col['label']) > 120) {
                            $errors[$path] = ['Invalid size column.'];
                        } elseif (isset($seenCols[$col['id']])) {
                            $errors[$path] = ['Column IDs must be unique.'];
                        } else {
                            $seenCols[$col['id']] = true;
                        }
                    }
                    $seenRows = [];
                    foreach ($rows as $index => $row) {
                        $path = "{$prefix}.props.sizeChart.rows.{$index}";
                        if (! is_array($row) || array_diff(array_keys($row), ['id', 'cells', 'visible']) || ! is_string($row['id'] ?? null) || ! preg_match('/^[a-zA-Z0-9_-]{1,80}$/', $row['id']) || ! is_bool($row['visible'] ?? null) || ! is_array($row['cells'] ?? null) || ! array_is_list($row['cells']) || count($row['cells']) !== count($cols)) {
                            $errors[$path] = ['Invalid size row or mismatched cell count.'];

                            continue;
                        }
                        if (isset($seenRows[$row['id']])) {
                            $errors[$path] = ['Row IDs must be unique.'];
                        }
                        $seenRows[$row['id']] = true;
                        foreach ($row['cells'] as $cellIndex => $cell) {
                            if (! is_string($cell) || mb_strlen($cell) > 120) {
                                $errors["{$path}.cells.{$cellIndex}"] = ['Cell must be text of at most 120 characters.'];
                            }
                        }
                    }
                }
            }
        }

        if ($blockType === 'ProductSpecificationsBlock') {
            foreach (['title' => 120, 'description' => 2000] as $field => $maxLength) {
                if (isset($props[$field]) && (! is_string($props[$field]) || mb_strlen($props[$field]) > $maxLength)) {
                    $errors["{$prefix}.props.{$field}"] = ["Text must be at most {$maxLength} characters."];
                }
            }
            if (isset($props['specLayout']) && ! in_array($props['specLayout'], ['table', 'cards'], true)) {
                $errors["{$prefix}.props.specLayout"] = ['Choose table or cards layout.'];
            }
            if (isset($props['accentColor']) && (! is_string($props['accentColor']) || ($props['accentColor'] !== '' && ! preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $props['accentColor'])))) {
                $errors["{$prefix}.props.accentColor"] = ['Accent color must be a hex color.'];
            }
            if (isset($props['specRows'])) {
                $rows = $props['specRows'];
                if (! is_array($rows) || ! array_is_list($rows) || count($rows) > 30) {
                    $errors["{$prefix}.props.specRows"] = ['Specifications must be a list of at most 30 rows.'];
                } else {
                    $seen = [];
                    foreach ($rows as $index => $row) {
                        $path = "{$prefix}.props.specRows.{$index}";
                        if (! is_array($row) || array_diff(array_keys($row), ['id', 'label', 'value', 'visible'])
                            || ! is_string($row['id'] ?? null) || ! preg_match('/^[a-zA-Z0-9_-]{1,80}$/', $row['id'])
                            || ! is_string($row['label'] ?? null) || mb_strlen($row['label']) > 120
                            || ! is_string($row['value'] ?? null) || mb_strlen($row['value']) > 1000
                            || ! is_bool($row['visible'] ?? null)) {
                            $errors[$path] = ['Invalid specification row.'];
                        } elseif (isset($seen[$row['id']])) {
                            $errors[$path] = ['Specification row IDs must be unique.'];
                        } else {
                            $seen[$row['id']] = true;
                        }
                    }
                }
            }
        }

        if ($blockType === 'DeliveryPaymentBlock') {
            if (isset($props['title']) && (! is_string($props['title']) || mb_strlen($props['title']) > 120)) {
                $errors["{$prefix}.props.title"] = ['Section heading must be text of at most 120 characters.'];
            }
            if (isset($props['accentColor']) && (! is_string($props['accentColor']) || ($props['accentColor'] !== '' && ! preg_match('/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $props['accentColor'])))) {
                $errors["{$prefix}.props.accentColor"] = ['Accent color must be a hex color.'];
            }
            if (isset($props['displayLayout']) && ! in_array($props['displayLayout'], ['cards', 'list'], true)) {
                $errors["{$prefix}.props.displayLayout"] = ['Choose cards or list layout.'];
            }
            if (isset($props['items'])) {
                $items = $props['items'];
                if (! is_array($items) || ! array_is_list($items) || count($items) > 12) {
                    $errors["{$prefix}.props.items"] = ['Information items must be a list of at most 12 entries.'];
                } else {
                    $seen = [];
                    foreach ($items as $index => $item) {
                        $path = "{$prefix}.props.items.{$index}";
                        if (! is_array($item) || array_diff(array_keys($item), ['id', 'title', 'description', 'visible'])
                            || ! is_string($item['id'] ?? null) || ! preg_match('/^[a-zA-Z0-9_-]{1,80}$/', $item['id'])
                            || ! is_string($item['title'] ?? null) || mb_strlen($item['title']) > 120
                            || ! is_string($item['description'] ?? null) || mb_strlen($item['description']) > 2000
                            || ! is_bool($item['visible'] ?? null)) {
                            $errors[$path] = ['Invalid information item.'];
                        } elseif (isset($seen[$item['id']])) {
                            $errors[$path] = ['Information item IDs must be unique.'];
                        } else {
                            $seen[$item['id']] = true;
                        }
                    }
                }
            }
        }

        if ($blockType === 'GridBlock' && isset($props['columnTemplate'])) {
            $tmpl = $props['columnTemplate'];
            if (! is_string($tmpl) || mb_strlen($tmpl) > 64 || ($tmpl !== '' && ! preg_match('/^[0-9\s.%frpxminmax(),]+$/i', $tmpl))) {
                $errors["{$prefix}.props.columnTemplate"] = ['Grid column template contains invalid characters.'];
            }
        }

        foreach ($props as $key => $value) {
            $propPath = "{$prefix}.props.{$key}";

            // These fields are rendered as escaped plain text, never as URLs.
            // Do not interpret ordinary headings such as "Payment: cash" as URI schemes.
            if ($blockType === 'DeliveryReturnPolicyBlock' && in_array($key, ['title', 'deliveryTitle', 'returnTitle', 'deliveryText', 'returnText', 'deliveryLinkLabel', 'returnLinkLabel'], true) && is_string($value)) {
                $this->assertSafeString($value, $propPath, $errors);

                continue;
            }
            if ($blockType === 'ImageGalleryBlock' && $key === 'galleryImages') {
                continue;
            } // Bounded validation above.
            if ($blockType === 'ImageGalleryBlock' && in_array($key, ['title', 'description'], true) && is_string($value)) {
                $this->assertSafeString($value, $propPath, $errors);

                continue;
            }
            if ($blockType === 'FooterBlock' && $key === 'groups') {
                continue;
            } // Validated above with bounded traversal.
            if ($blockType === 'FooterBlock' && in_array($key, ['brandName', 'brandDescription', 'contactHeading', 'address', 'copyright'], true) && is_string($value)) {
                $this->assertSafeString($value, $propPath, $errors);

                continue;
            }
            if ($blockType === 'BusinessContactBlock' && in_array($key, ['title', 'businessName', 'address', 'businessHours'], true) && is_string($value)) {
                $this->assertSafeString($value, $propPath, $errors);

                continue;
            }
            if ($blockType === 'BusinessContactBlock' && $key === 'contactLinks' && is_array($value)) {
                foreach (array_slice($value, 0, 12) as $index => $link) {
                    if (! is_array($link)) {
                        continue;
                    }
                    foreach (['id', 'label', 'url'] as $field) {
                        if (is_string($link[$field] ?? null)) {
                            $this->assertSafeString($link[$field], "{$propPath}.{$index}.{$field}", $errors);
                        }
                    }
                }

                continue;
            }
            if ($blockType === 'SizeGuideBlock' && in_array($key, ['title', 'instructions', 'altText'], true) && is_string($value)) {
                $this->assertSafeString($value, $propPath, $errors);

                continue;
            }
            if ($blockType === 'SizeGuideBlock' && $key === 'sizeChart' && is_array($value)) {
                foreach (is_array($value['columns'] ?? null) ? array_slice($value['columns'], 0, 8) : [] as $index => $col) {
                    if (! is_array($col)) {
                        continue;
                    }
                    foreach (['id', 'label'] as $field) {
                        if (is_string($col[$field] ?? null)) {
                            $this->assertSafeString($col[$field], "{$propPath}.columns.{$index}.{$field}", $errors);
                        }
                    }
                }
                foreach (is_array($value['rows'] ?? null) ? array_slice($value['rows'], 0, 30) : [] as $index => $row) {
                    if (! is_array($row)) {
                        continue;
                    }
                    if (is_string($row['id'] ?? null)) {
                        $this->assertSafeString($row['id'], "{$propPath}.rows.{$index}.id", $errors);
                    }
                    if (is_array($row['cells'] ?? null)) {
                        foreach (array_slice($row['cells'], 0, 8) as $cellIndex => $cell) {
                            if (is_string($cell)) {
                                $this->assertSafeString($cell, "{$propPath}.rows.{$index}.cells.{$cellIndex}", $errors);
                            }
                        }
                    }
                }

                continue;
            }
            if ($blockType === 'ProductSpecificationsBlock' && in_array($key, ['title', 'description'], true) && is_string($value)) {
                $this->assertSafeString($value, $propPath, $errors);

                continue;
            }
            if ($blockType === 'ProductSpecificationsBlock' && $key === 'specRows' && is_array($value)) {
                foreach ($value as $index => $row) {
                    if (! is_array($row)) {
                        continue;
                    }
                    foreach (['id', 'label', 'value'] as $field) {
                        if (is_string($row[$field] ?? null)) {
                            $this->assertSafeString($row[$field], "{$propPath}.{$index}.{$field}", $errors);
                        }
                    }
                }

                continue;
            }
            if ($blockType === 'DeliveryPaymentBlock' && $key === 'title' && is_string($value)) {
                $this->assertSafeString($value, $propPath, $errors);

                continue;
            }
            if ($blockType === 'DeliveryPaymentBlock' && $key === 'items' && is_array($value)) {
                foreach ($value as $index => $item) {
                    if (! is_array($item)) {
                        continue;
                    }
                    foreach (['id', 'title', 'description'] as $field) {
                        if (is_string($item[$field] ?? null)) {
                            $this->assertSafeString($item[$field], "{$propPath}.{$index}.{$field}", $errors);
                        }
                    }
                }

                continue;
            }

            if (is_string($value)) {
                // Assert no unsafe HTML or scripts
                $this->assertSafeString($value, $propPath, $errors);

                // Assert URL protocol safety for URL-like fields
                $this->assertSafeUrl($value, $propPath, $errors);
            } elseif (is_array($value)) {
                // Recursively validate nested props (e.g. FAQ items, features grid)
                $this->validateNestedProps($value, $propPath, $errors);
            }
        }
    }

    /**
     * Validate merchant-provided HTML content for HtmlBlock, enforcing strict XSS prevention.
     *
     * @param  array<string, list<string>>  $errors
     */
    protected function assertSafeHtml(string $value, string $path, array &$errors): void
    {
        // 1. Reject <script> tags
        if (preg_match('/<\s*\/?\s*script/i', $value)) {
            $errors[$path] = ['Unsanitized <script> tags are strictly forbidden in HTML block.'];

            return;
        }

        // 2. Reject dangerous embedding tags
        if (preg_match('/<\s*(iframe|object|embed|applet|meta|link)/i', $value)) {
            $errors[$path] = ['Dangerous HTML embedding tags (iframe, object, embed, applet, meta, link) are strictly forbidden in HTML block.'];

            return;
        }

        // 3. Reject inline event handlers: onerror=, onload=, onclick=, etc.
        if (preg_match('/\bon[a-zA-Z]+\s*=/i', $value)) {
            $errors[$path] = ['Inline JavaScript event handlers (e.g. onerror, onclick) are strictly forbidden in HTML block.'];

            return;
        }

        // 4. Reject javascript:, vbscript:, and data: URI execution vectors
        if (preg_match('/(javascript|vbscript|data\s*:\s*text\/html)\s*:/i', $value)) {
            $errors[$path] = ['JavaScript and executable URI schemes are strictly forbidden in HTML block.'];
        }
    }

    /**
     * Validate merchant-provided scoped CSS for HtmlBlock.
     *
     * @param  array<string, list<string>>  $errors
     */
    protected function assertSafeCustomCss(string $value, string $path, array &$errors): void
    {
        if (preg_match('/(expression\s*\(|@import|javascript\s*:|behavior\s*:|-moz-binding|<\s*script)/i', $value)) {
            $errors[$path] = ['Unsafe CSS expression, external @import, or script vector detected in custom CSS.'];
        }

        if (preg_match('/position\s*:\s*(fixed|sticky)/i', $value)) {
            $errors[$path] = ['Fixed or sticky position overlays are strictly forbidden in custom CSS.'];
        }
    }

    /**
     * Recursively validate nested array props (e.g. lists of reviews, FAQs).
     *
     * @param  array<string, mixed>  $items
     * @param  array<string, list<string>>  $errors
     */
    protected function validateNestedProps(array $items, string $prefix, array &$errors): void
    {
        foreach ($items as $k => $v) {
            $path = "{$prefix}.{$k}";
            if (is_string($v)) {
                $this->assertSafeString($v, $path, $errors);
                $this->assertSafeUrl($v, $path, $errors);
            } elseif (is_array($v)) {
                $this->validateNestedProps($v, $path, $errors);
            }
        }
    }

    /**
     * Validate block CSS styles dictionary against strict whitelist and safety rules.
     *
     * @param  array<string, mixed>  $styles
     * @param  array<string, list<string>>  $errors
     */
    protected function validateStyles(
        array $styles,
        string $stylePathPrefix,
        string $blockType,
        array &$errors,
        bool $allowMeta = true,
        int $depth = 0
    ): void {
        foreach ($styles as $prop => $value) {
            if (! is_string($prop)) {
                $errors[$stylePathPrefix] = ['Style keys must be strings.'];

                continue;
            }

            $stylePath = "{$stylePathPrefix}.{$prop}";
            $normalizedProp = strtolower(str_replace(['-', '_'], '', $prop));

            if ($normalizedProp === 'responsive') {
                if (! $allowMeta) {
                    $errors[$stylePath] = ['Nested responsive style blocks are not permitted.'];

                    continue;
                }

                if (! is_array($value)) {
                    $errors[$stylePath] = ['Responsive styles must be an object.'];

                    continue;
                }

                foreach ($value as $device => $deviceStyles) {
                    if (! in_array($device, ['tablet', 'mobile'], true)) {
                        $errors["{$stylePath}.{$device}"] = ['Responsive device must be tablet or mobile.'];

                        continue;
                    }

                    if (! is_array($deviceStyles)) {
                        $errors["{$stylePath}.{$device}"] = ['Responsive style overrides must be an object.'];

                        continue;
                    }

                    $this->validateStyles(
                        $deviceStyles,
                        "{$stylePath}.{$device}",
                        $blockType,
                        $errors,
                        false
                    );
                }

                continue;
            }

            if ($normalizedProp === 'elements') {
                if (! $allowMeta || $depth > 0) {
                    $errors[$stylePath] = ['Nested element style blocks are not permitted here.'];

                    continue;
                }

                if (! is_array($value)) {
                    $errors[$stylePath] = ['Element styles must be an object.'];

                    continue;
                }

                foreach ($value as $elementKey => $elementStyles) {
                    if (! is_string($elementKey) || ! preg_match('/^[a-z][a-z0-9-]{0,39}$/', $elementKey)) {
                        $errors["{$stylePath}.{$elementKey}"] = ['Invalid inner element style key.'];

                        continue;
                    }

                    if (! is_array($elementStyles)) {
                        $errors["{$stylePath}.{$elementKey}"] = ['Inner element styles must be an object.'];

                        continue;
                    }

                    $this->validateStyles(
                        $elementStyles,
                        "{$stylePath}.{$elementKey}",
                        $blockType,
                        $errors,
                        true,
                        $depth + 1
                    );
                }

                continue;
            }

            if ($normalizedProp === 'selfalign') {
                if (! in_array($value, ['left', 'center', 'right'], true)) {
                    $errors[$stylePath] = ['Block self alignment must be left, center or right.'];
                }

                continue;
            }

            if ($normalizedProp === 'backgroundimageurl') {
                if (is_array($value) || is_object($value)) {
                    $errors[$stylePath] = ["CSS property '{$prop}' must have a scalar URL string."];

                    continue;
                }

                $strVal = trim((string) $value);
                if ($strVal !== '') {
                    $this->assertSafeString($strVal, $stylePath, $errors);
                    $this->assertSafeUrl($strVal, $stylePath, $errors);

                    if (! preg_match('/^(?:\/(?!\/)|https?:\/\/)[^\s"\'()<>{};\\\\]+$/i', $strVal)) {
                        $errors[$stylePath] = [
                            "Background image URL '{$prop}' must be a valid relative path (/storage/...) or http(s) image URL.",
                        ];
                    }
                }

                continue;
            }

            if ($normalizedProp === 'backgroundoverlayopacity') {
                if (is_array($value) || is_object($value)) {
                    $errors[$stylePath] = ["Property '{$prop}' must be numeric between 0 and 1."];

                    continue;
                }

                $strVal = trim((string) $value);
                if ($strVal !== '' && (! is_numeric($strVal) || (float) $strVal < 0 || (float) $strVal > 1)) {
                    $errors[$stylePath] = ["Property '{$prop}' must be between 0 and 1."];
                }

                continue;
            }

            if ($normalizedProp === 'anchorid') {
                if (! is_string($value)) {
                    $errors[$stylePath] = ['Anchor ID must be a string.'];

                    continue;
                }

                $cleanAnchor = trim($value);
                if ($cleanAnchor !== '' && preg_match('/^[A-Za-z][A-Za-z0-9_-]{0,63}$/', $cleanAnchor) !== 1) {
                    $errors[$stylePath] = [
                        'Anchor ID must start with a letter and use only letters, digits, hyphens, or underscores (max 64 characters).',
                    ];
                } elseif (in_array(strtolower($cleanAnchor), ['cod-checkout', 'landing-cod-form'], true)) {
                    $errors[$stylePath] = [
                        "Anchor ID '{$cleanAnchor}' is reserved by the checkout system.",
                    ];
                }

                continue;
            }

            if ($normalizedProp === 'entranceanimation') {
                if (! is_string($value) || ! in_array($value, ['', 'none', 'fade-in', 'fade-up', 'zoom-soft', 'slide-left', 'slide-right'], true)) {
                    $errors[$stylePath] = ['Entrance animation must be one of the approved presets.'];
                }

                continue;
            }

            if (in_array($normalizedProp, ['animationduration', 'animationdelay'], true)) {
                if (is_array($value) || is_object($value)) {
                    $errors[$stylePath] = ["Property '{$prop}' must be a valid duration string (e.g. 500ms)."];

                    continue;
                }

                $strVal = trim((string) $value);
                if ($strVal !== '' && ! preg_match('/^(?:\d+(?:\.\d+)?)(?:ms|s)$/i', $strVal)) {
                    $errors[$stylePath] = ["Property '{$prop}' must be a CSS time such as 500ms or 0.5s."];
                }

                continue;
            }

            if (in_array($normalizedProp, [
                'backgroundoverlaycolor',
                'hoverbackgroundcolor',
                'hovercolor',
                'hoverbordercolor',
                'hoverboxshadow',
                'hovertransform',
                'transitionduration',
            ], true)) {
                if (is_array($value) || is_object($value)) {
                    $errors[$stylePath] = ["CSS property '{$prop}' must have a scalar value."];

                    continue;
                }

                $strVal = is_string($value) ? $value : (string) $value;
                if (preg_match('/(expression\s*\(|@import|url\s*\(|behavior\s*:|-moz-binding|<script|onerror\s*=|[;{}<>\\\\])/i', $strVal)) {
                    $errors[$stylePath] = [
                        "Unsafe CSS expression, import, or script vector detected in property '{$prop}'.",
                    ];
                }

                continue;
            }

            // Legacy builder style shortcuts are not emitted as raw CSS.
            if (in_array($normalizedProp, self::STRUCTURAL_STYLE_KEYS, true)) {
                continue;
            }

            // 1. Whitelist property check
            if (! in_array($normalizedProp, self::ALLOWED_CSS_PROPERTIES, true)) {
                $errors[$stylePath] = [
                    "Disallowed CSS property '{$prop}'. Only approved styling properties are permitted.",
                ];

                continue;
            }

            if (is_array($value) || is_object($value)) {
                $errors[$stylePath] = ["CSS property '{$prop}' must have a scalar value."];

                continue;
            }

            $strVal = is_string($value) ? $value : (string) $value;

            // 2. Reject unsafe CSS injection vectors.
            if (preg_match('/(expression\s*\(|@import|url\s*\(|behavior\s*:|-moz-binding|<script|onerror\s*=|[;{}<>\\\\])/i', $strVal)) {
                $errors[$stylePath] = [
                    "Unsafe CSS expression, import, or script vector detected in property '{$prop}'.",
                ];

                continue;
            }

            // 3. Prohibit fixed/sticky/absolute overlays on all blocks except StickyBarBlock
            if ($normalizedProp === 'position') {
                $cleanVal = strtolower(trim($strVal));
                if (in_array($cleanVal, ['fixed', 'sticky', 'absolute'], true) && $blockType !== 'StickyBarBlock') {
                    $errors[$stylePath] = [
                        "CSS 'position: {$cleanVal}' overlays are strictly prohibited on '{$blockType}'. Fixed positioning is reserved exclusively for StickyBarBlock.",
                    ];
                }
            }

            // 4. Validate z-index: must not exceed MAX_Z_INDEX (50) to prevent clickjacking
            if ($normalizedProp === 'zindex') {
                $zVal = is_numeric($value) ? (int) $value : null;
                if ($zVal === null || $zVal > self::MAX_Z_INDEX) {
                    $errors[$stylePath] = [
                        "z-index value '{$strVal}' exceeds maximum permitted limit of ".self::MAX_Z_INDEX.' to prevent clickjacking overlays.',
                    ];
                }
            }
        }
    }

    /**
     * Assert that a string value does not contain HTML tags, scripts, or inline event handlers.
     *
     * @param  array<string, list<string>>  $errors
     */
    protected function assertSafeString(string $value, string $path, array &$errors): void
    {
        // 1. Reject <script> tags
        if (preg_match('/<\s*\/?\s*script/i', $value)) {
            $errors[$path] = ['Unsanitized <script> tags are strictly forbidden in page builder content.'];

            return;
        }

        // 2. Reject dangerous embedding tags
        if (preg_match('/<\s*(iframe|object|embed|applet|meta|link|svg)/i', $value)) {
            $errors[$path] = ['Dangerous HTML embedding tags are strictly forbidden in page builder content.'];

            return;
        }

        // 3. Reject inline event handlers: onerror=, onload=, onclick=, etc.
        if (preg_match('/\bon[a-zA-Z]+\s*=/i', $value)) {
            $errors[$path] = ['Inline JavaScript event handlers (e.g. onerror, onclick) are strictly forbidden.'];

            return;
        }

        // 4. Reject javascript: or vbscript: pseudoprotocols anywhere in text
        if (preg_match('/(javascript|vbscript)\s*:/i', $value)) {
            $errors[$path] = ['JavaScript and VBScript execution URIs are strictly forbidden.'];
        }
    }

    /**
     * Assert that if a string is a URL or link target, it conforms strictly to the protocol whitelist.
     *
     * @param  array<string, list<string>>  $errors
     */
    protected function assertSafeUrl(string $value, string $path, array &$errors): void
    {
        $trimmed = trim($value);

        // Internal anchor hashes (#cod-checkout) or relative paths (/checkout) are always safe
        if (str_starts_with($trimmed, '#') || str_starts_with($trimmed, '/')) {
            return;
        }

        // If string matches protocol format: 'scheme:...'
        if (preg_match('/^([a-zA-Z][a-zA-Z0-9+.-]*):(.*)$/s', $trimmed, $matches)) {
            $scheme = strtolower($matches[1]);

            // Specifically reject dangerous schemes immediately
            if (in_array($scheme, ['javascript', 'data', 'vbscript', 'file', 'about'], true)) {
                $errors[$path] = [
                    "Disallowed URL protocol '{$scheme}:'. Only http, https, tel, mailto, and internal anchors are permitted.",
                ];

                return;
            }

            // Must be in whitelist
            if (! in_array($scheme, self::ALLOWED_PROTOCOLS, true)) {
                $errors[$path] = [
                    "Disallowed URL protocol '{$scheme}:'. Only http, https, tel, mailto, and internal anchors are permitted.",
                ];
            }
        }
    }
}
