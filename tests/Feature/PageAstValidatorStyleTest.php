<?php

declare(strict_types=1);

use App\Modules\PageBuilder\Services\PageAstValidator;
use Illuminate\Validation\ValidationException;

beforeEach(function () {
    $this->validator = app(PageAstValidator::class);
});

function responsiveStyleAst(array $styles): array
{
    return [
        'version' => 1,
        'blocks' => [
            [
                'id' => 'style-block-1',
                'type' => 'HeroBlock',
                'props' => [
                    'headline' => 'Responsive Hero',
                    'ctaText' => 'Order Now',
                    'ctaTarget' => '#cod-checkout',
                ],
                'styles' => $styles,
            ],
        ],
    ];
}

test('validator accepts responsive overrides, element styles and block geometry', function () {
    $ast = responsiveStyleAst([
        'width' => '80%',
        'selfAlign' => 'center',
        'responsive' => [
            'tablet' => ['fontSize' => '36px'],
            'mobile' => ['fontSize' => '24px', 'width' => '100%'],
        ],
        'elements' => [
            'title' => [
                'color' => '#b91c1c',
                'fontSize' => '48px',
                'responsive' => [
                    'mobile' => ['fontSize' => '30px'],
                ],
            ],
            'cta' => [
                'backgroundColor' => '#16a34a',
                'borderRadius' => '14px',
            ],
        ],
    ]);

    $validated = $this->validator->validate($ast);

    expect($validated['blocks'][0]['styles']['elements']['title']['color'])->toBe('#b91c1c');
});

test('validator rejects unsafe css inside inner element styles', function () {
    $ast = responsiveStyleAst([
        'elements' => [
            'title' => [
                'color' => 'url(https://evil.test/payload.css)',
            ],
        ],
    ]);

    try {
        $this->validator->validate($ast);
        $this->fail('Unsafe inner element CSS should have been rejected.');
    } catch (ValidationException $exception) {
        expect($exception->errors())->toHaveKey('blocks.0.styles.elements.title.color');
    }
});

test('validator rejects element maps nested inside responsive overrides', function () {
    $ast = responsiveStyleAst([
        'responsive' => [
            'mobile' => [
                'elements' => [
                    'title' => ['color' => '#ffffff'],
                ],
            ],
        ],
    ]);

    try {
        $this->validator->validate($ast);
        $this->fail('Nested responsive element maps should have been rejected.');
    } catch (ValidationException $exception) {
        expect($exception->errors())->toHaveKey('blocks.0.styles.responsive.mobile.elements');
    }
});

test('validator rejects element maps nested inside another element style', function () {
    $ast = responsiveStyleAst([
        'elements' => [
            'title' => [
                'elements' => [
                    'cta' => ['color' => '#ffffff'],
                ],
            ],
        ],
    ]);

    try {
        $this->validator->validate($ast);
        $this->fail('Nested element maps should have been rejected.');
    } catch (ValidationException $exception) {
        expect($exception->errors())->toHaveKey('blocks.0.styles.elements.title.elements');
    }
});

test('validator rejects invalid block alignment and unsafe overlay positioning', function () {
    $invalidAlignment = responsiveStyleAst(['selfAlign' => 'absolute']);

    try {
        $this->validator->validate($invalidAlignment);
        $this->fail('Invalid self alignment should have been rejected.');
    } catch (ValidationException $exception) {
        expect($exception->errors())->toHaveKey('blocks.0.styles.selfAlign');
    }

    $fixedHero = responsiveStyleAst(['position' => 'fixed']);

    try {
        $this->validator->validate($fixedHero);
        $this->fail('Fixed positioning on a HeroBlock should have been rejected.');
    } catch (ValidationException $exception) {
        expect($exception->errors())->toHaveKey('blocks.0.styles.position');
    }
});

test('validator accepts optional designVariant, surfaceStyle and eyebrowText styling props', function () {
    $ast = responsiveStyleAst([]);
    $ast['blocks'][0]['props']['designVariant'] = 'editorial-split';
    $ast['blocks'][0]['props']['surfaceStyle'] = 'soft';
    $ast['blocks'][0]['props']['eyebrowText'] = 'সীমিত সময়ের অফার';

    $validated = $this->validator->validate($ast);

    expect($validated['blocks'][0]['props']['designVariant'])->toBe('editorial-split')
        ->and($validated['blocks'][0]['props']['surfaceStyle'])->toBe('soft')
        ->and($validated['blocks'][0]['props']['eyebrowText'])->toBe('সীমিত সময়ের অফার');
});

test('validator keeps backward compatibility when new styling props are absent or empty', function () {
    $ast = responsiveStyleAst([]);
    $ast['blocks'][0]['props']['designVariant'] = '';
    $ast['blocks'][0]['props']['surfaceStyle'] = '';

    $validated = $this->validator->validate($ast);

    expect($validated['blocks'][0]['props']['designVariant'])->toBe('')
        ->and($validated['blocks'][0]['props'])->not->toHaveKey('eyebrowText');
});

test('validator rejects unknown or malformed designVariant slugs', function () {
    $malformed = responsiveStyleAst([]);
    $malformed['blocks'][0]['props']['designVariant'] = 'Editorial Split!';

    try {
        $this->validator->validate($malformed);
        $this->fail('Malformed designVariant slug should have been rejected.');
    } catch (ValidationException $exception) {
        expect($exception->errors())->toHaveKey('blocks.0.props.designVariant');
    }

    $notAllowlisted = responsiveStyleAst([]);
    $notAllowlisted['blocks'][0]['props']['designVariant'] = 'spotlight-cards';

    try {
        $this->validator->validate($notAllowlisted);
        $this->fail('designVariant not allowlisted for HeroBlock should have been rejected.');
    } catch (ValidationException $exception) {
        expect($exception->errors())->toHaveKey('blocks.0.props.designVariant');
    }
});

test('validator rejects invalid surfaceStyle values', function () {
    $ast = responsiveStyleAst([]);
    $ast['blocks'][0]['props']['surfaceStyle'] = 'neon';

    try {
        $this->validator->validate($ast);
        $this->fail('Invalid surfaceStyle should have been rejected.');
    } catch (ValidationException $exception) {
        expect($exception->errors())->toHaveKey('blocks.0.props.surfaceStyle');
    }
});

test('validator enforces eyebrowText safety and maximum length', function () {
    $tooLong = responsiveStyleAst([]);
    $tooLong['blocks'][0]['props']['eyebrowText'] = str_repeat('ক', 81);

    try {
        $this->validator->validate($tooLong);
        $this->fail('Eyebrow text over 80 characters should have been rejected.');
    } catch (ValidationException $exception) {
        expect($exception->errors())->toHaveKey('blocks.0.props.eyebrowText');
    }

    $unsafe = responsiveStyleAst([]);
    $unsafe['blocks'][0]['props']['eyebrowText'] = '<script>alert(1)</script>';

    try {
        $this->validator->validate($unsafe);
        $this->fail('Unsafe eyebrow text should have been rejected.');
    } catch (ValidationException $exception) {
        expect($exception->errors())->toHaveKey('blocks.0.props.eyebrowText');
    }
});
