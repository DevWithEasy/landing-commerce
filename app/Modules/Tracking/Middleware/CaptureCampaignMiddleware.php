<?php

declare(strict_types=1);

namespace App\Modules\Tracking\Middleware;

use App\Modules\Tracking\Support\CampaignAttribution;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Notes the campaign of storefront and landing page visits, never of admin pages. */
final class CaptureCampaignMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->isMethod('GET') && ! $request->is('admin', 'admin/*', 'login', 'install*', 'system-update*')) {
            CampaignAttribution::capture($request);
        }

        return $next($request);
    }
}
