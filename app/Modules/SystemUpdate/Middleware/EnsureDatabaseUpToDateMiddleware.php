<?php

declare(strict_types=1);

namespace App\Modules\SystemUpdate\Middleware;

use App\Modules\SystemUpdate\Services\SchemaUpdateService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureDatabaseUpToDateMiddleware
{
    public function __construct(
        protected SchemaUpdateService $schemaUpdateService
    ) {}

    /**
     * Redirect admins to /system-update and show a safe 503 screen to visitors
     * whenever uploaded code introduces pending database migrations.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (app()->environment('testing') && ! config('updater.enforce_in_testing', false)) {
            return $next($request);
        }

        $path = ltrim($request->path(), '/');
        if (
            str_starts_with($path, 'system-update') ||
            str_starts_with($path, 'install') ||
            str_starts_with($path, 'up') ||
            str_starts_with($path, 'build') ||
            str_starts_with($path, 'storage') ||
            $path === 'favicon.ico'
        ) {
            return $next($request);
        }

        if (! $this->schemaUpdateService->isUpdatePending()) {
            return $next($request);
        }

        if ($request->is('admin*') || $request->is('login*')) {
            return redirect()->route('system-update.index');
        }

        if ($request->is('api/*') || $request->expectsJson()) {
            return response()->json([
                'message' => 'Store update in progress. Please try again shortly.',
            ], 503)->header('Retry-After', '60');
        }

        return response()
            ->view('system_update.maintenance', [
                'appName' => (string) config('app.name', 'Landing Commerce'),
            ], 503)
            ->header('Retry-After', '60');
    }
}
