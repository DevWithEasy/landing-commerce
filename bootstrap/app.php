<?php

use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\SecurityHeadersMiddleware;
use App\Modules\Installer\Middleware\EnsureInstalledMiddleware;
use App\Modules\Settings\Middleware\PreviewThemePresetMiddleware;
use App\Modules\SystemUpdate\Middleware\EnsureDatabaseUpToDateMiddleware;
use App\Modules\Tracking\Middleware\CaptureCampaignMiddleware;
use Illuminate\Contracts\Auth\Middleware\AuthenticatesRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Client-readable values, never used for authorization: UI languages and the Meta Pixel's own browser ids.
        $middleware->encryptCookies(except: ['admin_language', 'storefront_language', '_fbp', '_fbc']);
        $middleware->redirectGuestsTo(function (Request $request) {
            if ($request->is('customer/*') || $request->is('customer')) {
                return route('customer.login');
            }

            return route('login');
        });

        $middleware->web(append: [
            EnsureInstalledMiddleware::class,
            EnsureDatabaseUpToDateMiddleware::class,
            SecurityHeadersMiddleware::class,
            PreviewThemePresetMiddleware::class,
            CaptureCampaignMiddleware::class,
            HandleInertiaRequests::class,
        ]);

        $middleware->prependToPriorityList(
            AuthenticatesRequests::class,
            EnsureDatabaseUpToDateMiddleware::class
        );
        $middleware->prependToPriorityList(
            EnsureDatabaseUpToDateMiddleware::class,
            EnsureInstalledMiddleware::class
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
