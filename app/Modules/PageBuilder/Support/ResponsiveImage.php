<?php

declare(strict_types=1);

namespace App\Modules\PageBuilder\Support;

use App\Modules\Media\Services\MediaLibraryService;
use Illuminate\Support\Facades\Storage;

/**
 * Lets phones download the smaller copies that every upload already has.
 * External images and files without copies get no srcset and load as before.
 */
final class ResponsiveImage
{
    private const VARIANTS = ['thumb' => 300, 'medium' => 800];

    /** Escaped ` srcset="…" sizes="…"` for an <img>, or an empty string. */
    public static function attributes(?string $url, string $sizes): string
    {
        $path = app(MediaLibraryService::class)->extractStorageFilePath((string) $url);
        if ($path === '' || str_contains($path, '..') || preg_match('/\.(?:webp|png|jpe?g)\z/i', $path, $match) !== 1) {
            return '';
        }

        $disk = Storage::disk('public');
        $base = substr($path, 0, -strlen($match[0]));
        $candidates = [];
        foreach (self::VARIANTS as $name => $width) {
            $variant = "{$base}-{$name}{$match[0]}";
            if ($disk->exists($variant)) {
                $candidates[] = self::url($disk->url($variant))." {$width}w";
            }
        }
        $size = $candidates !== [] && $disk->exists($path) ? @getimagesize($disk->path($path)) : false;
        if ($size === false) {
            return '';
        }
        $candidates[] = self::url($disk->url($path))." {$size[0]}w";

        return ' srcset="'.e(implode(', ', $candidates)).'" sizes="'.e($sizes).'"';
    }

    /** Spaces and commas separate srcset entries, so they cannot stay in a URL. */
    private static function url(string $url): string
    {
        return str_replace([' ', ','], ['%20', '%2C'], $url);
    }
}
