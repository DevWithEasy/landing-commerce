<?php

declare(strict_types=1);

namespace App\Modules\SystemUpdate\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Setup\Services\PreflightCheckService;
use App\Modules\SystemUpdate\Services\SchemaUpdateService;
use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Throwable;

class SystemUpdateController extends Controller
{
    public function __construct(
        protected SchemaUpdateService $schemaUpdateService,
        protected PreflightCheckService $preflightService
    ) {}

    /**
     * Standalone WordPress-style Database Update page.
     * Uses minimal Blade rendering without Inertia or storefront queries.
     */
    public function index(Request $request): View
    {
        $isAuthorized = $this->isAuthorizedSuperAdmin($request);
        $codeState = $this->schemaUpdateService->getCodeState();

        $pendingMigrations = [];
        $dbError = null;

        try {
            $pendingMigrations = $this->schemaUpdateService->getPendingMigrations();
        } catch (Throwable $e) {
            $dbError = 'Could not inspect database migration status: '.$e->getMessage();
        }

        return view('system_update.index', [
            'isAuthorized' => $isAuthorized,
            'adminEmail' => $this->resolvedAdminEmail($request),
            'codeState' => $codeState,
            'pendingMigrations' => $pendingMigrations,
            'dbError' => $dbError,
            'preflight' => $this->preflightService->runAllChecks(),
        ]);
    }

    /**
     * Verify Super Admin credentials directly against the users table when
     * no active Super Admin session exists.
     */
    public function authenticate(Request $request): RedirectResponse
    {
        $throttleKey = 'system-update-auth:'.$request->ip();
        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return back()->with('error', "Too many login attempts. Try again in {$seconds} seconds.");
        }

        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        try {
            $user = DB::table('users')
                ->select(['id', 'email', 'password', 'role'])
                ->where('email', strtolower(trim((string) $validated['email'])))
                ->first();
        } catch (Throwable $e) {
            return back()->with('error', 'Unable to verify administrator credentials: '.$e->getMessage());
        }

        if (! $user || ($user->role ?? '') !== 'super_admin' || ! password_verify((string) $validated['password'], (string) $user->password)) {
            RateLimiter::hit($throttleKey, 900);

            return back()
                ->withInput($request->only('email'))
                ->with('error', 'Invalid Super Admin credentials.');
        }

        RateLimiter::clear($throttleKey);
        $request->session()->put('system_update.verified_admin_id', (int) $user->id);
        $request->session()->put('system_update.verified_admin_email', (string) $user->email);

        return redirect()->route('system-update.index')
            ->with('success', 'Super Admin verified. You can now safely run pending database updates.');
    }

    /**
     * Run automatic pre-update pure-PHP backup + migrations + cache clear.
     */
    public function run(Request $request): RedirectResponse
    {
        if (! $this->isAuthorizedSuperAdmin($request)) {
            abort(403, 'Only an authenticated Super Admin may run database updates.');
        }

        try {
            $result = $this->schemaUpdateService->runPendingUpdates(true);

            $message = $result['applied_count'] > 0
                ? "Database updated successfully ({$result['applied_count']} migration(s) applied). Backup saved: {$result['backup_filename']}."
                : 'Database schema is already up to date. Compiled caches cleared cleanly.';

            return redirect()->route('system-update.index')
                ->with('success', $message)
                ->with('update_result', $result);
        } catch (Throwable $e) {
            return back()->with('error', 'Database update failed: '.$e->getMessage());
        }
    }

    protected function isAuthorizedSuperAdmin(Request $request): bool
    {
        $webUser = $request->user('web');
        if ($webUser && $webUser->role === 'super_admin') {
            return true;
        }

        $verifiedId = (int) $request->session()->get('system_update.verified_admin_id', 0);
        if ($verifiedId <= 0) {
            return false;
        }

        try {
            $row = DB::table('users')
                ->select(['id', 'role'])
                ->where('id', $verifiedId)
                ->first();

            return $row !== null && ($row->role ?? '') === 'super_admin';
        } catch (Throwable) {
            return false;
        }
    }

    protected function resolvedAdminEmail(Request $request): ?string
    {
        $webUser = $request->user('web');
        if ($webUser && $webUser->role === 'super_admin') {
            return (string) $webUser->email;
        }

        $email = $request->session()->get('system_update.verified_admin_email');

        return is_string($email) && $email !== '' ? $email : null;
    }
}
