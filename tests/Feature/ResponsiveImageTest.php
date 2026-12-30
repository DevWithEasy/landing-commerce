<?php

declare(strict_types=1);

use App\Modules\PageBuilder\Support\ResponsiveImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('uploads offer their smaller copies and everything else is left alone', function () {
    Storage::fake('public');
    $disk = Storage::disk('public');
    $image = fn (int $width) => UploadedFile::fake()->image('x.jpg', $width, 100)->getContent();
    $disk->put('media/shoe.jpg', $image(1600));
    $disk->put('media/shoe-medium.jpg', $image(800));
    $disk->put('media/plain.jpg', $image(200));

    $attributes = ResponsiveImage::attributes($disk->url('media/shoe.jpg'), '100vw');
    expect($attributes)->toContain('shoe-medium.jpg 800w, ')->toContain('shoe.jpg 1600w"')->toContain('sizes="100vw"');
    foreach ([null, '', $disk->url('media/plain.jpg'), $disk->url('media/missing.jpg'), 'https://cdn.example.com/a.jpg', $disk->url('../.env'), 'javascript:alert(1)'] as $url) {
        expect(ResponsiveImage::attributes($url, '100vw'))->toBe('');
    }
});
