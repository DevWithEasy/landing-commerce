<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>Database &amp; System Update - Landing Commerce</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #0f172a;
            color: #f8fafc;
            min-height: 100vh;
            padding: 32px 16px;
        }
        .wrap { max-width: 720px; margin: 0 auto; }
        .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; gap: 12px; flex-wrap: wrap; }
        .title { font-size: 22px; font-weight: 700; color: #ffffff; }
        .version-pill {
            background: #1e293b;
            border: 1px solid #334155;
            color: #cbd5e1;
            padding: 5px 12px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 600;
        }
        .card {
            background: #1e293b;
            border: 1px solid #334155;
            border-radius: 16px;
            padding: 24px;
            margin-bottom: 18px;
        }
        .alert { border-radius: 10px; padding: 14px 16px; margin-bottom: 16px; font-size: 14px; line-height: 1.5; }
        .alert-success { background: #064e3b; border: 1px solid #059669; color: #ecfdf5; }
        .alert-error { background: #7f1d1d; border: 1px solid #dc2626; color: #fef2f2; }
        .alert-info { background: #1e3a8a; border: 1px solid #3b82f6; color: #eff6ff; }
        h2 { font-size: 17px; margin-bottom: 8px; color: #f8fafc; }
        p { font-size: 14px; line-height: 1.6; color: #cbd5e1; }
        ul.migrations { list-style: none; margin-top: 12px; max-height: 220px; overflow-y: auto; border: 1px solid #334155; border-radius: 10px; padding: 8px 12px; background: #0f172a; }
        ul.migrations li { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: #93c5fd; padding: 4px 0; border-bottom: 1px solid #1e293b; }
        ul.migrations li:last-child { border-bottom: 0; }
        .form-group { margin-bottom: 14px; }
        label { display: block; font-size: 13px; font-weight: 600; color: #e2e8f0; margin-bottom: 6px; }
        input[type="email"], input[type="password"] {
            width: 100%; padding: 10px 12px; border-radius: 8px;
            border: 1px solid #475569; background: #0f172a; color: #ffffff; font-size: 14px;
        }
        .btn {
            display: inline-flex; align-items: center; justify-content: center;
            padding: 11px 20px; border-radius: 10px; border: 0; cursor: pointer;
            font-size: 14px; font-weight: 700; text-decoration: none;
        }
        .btn-primary { background: #f96d16; color: #ffffff; }
        .btn-primary:hover { background: #ea580c; }
        .btn-secondary { background: #0b3b2e; color: #ffffff; border: 1px solid #14532d; }
        .pre-output { margin-top: 12px; background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 12px; font-family: monospace; font-size: 12px; color: #a7f3d0; white-space: pre-wrap; }
    </style>
</head>
<body>
    <div class="wrap">
        <div class="header">
            <h1 class="title">Landing Commerce — Database Update</h1>
            <span class="version-pill">v{{ $codeState['version'] }} · Schema Rev {{ $codeState['schema_revision'] }}</span>
        </div>

        @if(session('success'))
            <div class="alert alert-success">{{ session('success') }}</div>
        @endif
        @if(session('error'))
            <div class="alert alert-error">{{ session('error') }}</div>
        @endif
        @if($dbError)
            <div class="alert alert-error">{{ $dbError }}</div>
        @endif

        @if(session('update_result'))
            @php $res = session('update_result'); @endphp
            <div class="card">
                <h2>Update Complete</h2>
                <p>Applied <strong>{{ $res['applied_count'] }}</strong> migration(s). Storage link: <strong>{{ $res['symlink_ok'] ? 'Connected' : 'Check cPanel symlink' }}</strong>.</p>
                @if(!empty($res['migration_output']))
                    <pre class="pre-output">{{ $res['migration_output'] }}</pre>
                @endif
                <div style="margin-top: 16px;">
                    <a href="/admin" class="btn btn-secondary">Open Admin Dashboard →</a>
                </div>
            </div>
        @endif

        @if(! $isAuthorized)
            <div class="card">
                <h2>Super Admin Verification Required</h2>
                <p style="margin-bottom: 16px;">New code has been uploaded and pending database updates were detected. Verify your Super Admin account to safely back up and upgrade the database.</p>

                <form method="POST" action="{{ route('system-update.authenticate') }}">
                    @csrf
                    <div class="form-group">
                        <label for="email">Super Admin Email</label>
                        <input id="email" type="email" name="email" value="{{ old('email') }}" required autocomplete="email">
                    </div>
                    <div class="form-group">
                        <label for="password">Password</label>
                        <input id="password" type="password" name="password" required autocomplete="current-password">
                    </div>
                    <button type="submit" class="btn btn-primary">Verify &amp; Continue</button>
                </form>
            </div>
        @else
            <div class="card">
                <h2>Pending Database Updates ({{ count($pendingMigrations) }})</h2>
                <p>Verified as <strong>{{ $adminEmail }}</strong>. Before applying schema changes, the system will automatically create a pure-PHP SQL safety backup inside <code>storage/app/backups/</code>.</p>

                @if(count($pendingMigrations) > 0)
                    <ul class="migrations">
                        @foreach($pendingMigrations as $migration)
                            <li>{{ $migration }}</li>
                        @endforeach
                    </ul>

                    <form method="POST" action="{{ route('system-update.run') }}" style="margin-top: 18px;">
                        @csrf
                        <button type="submit" class="btn btn-primary">Backup &amp; Update Database Now</button>
                    </form>
                @else
                    <div class="alert alert-info" style="margin-top: 14px;">
                        Your database is already up to date with all {{ $codeState['migration_count'] }} migrations.
                    </div>
                    <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                        <form method="POST" action="{{ route('system-update.run') }}">
                            @csrf
                            <button type="submit" class="btn btn-primary">Sync Marker &amp; Clear Caches</button>
                        </form>
                        <a href="/admin" class="btn btn-secondary">Return to Admin Dashboard</a>
                    </div>
                @endif
            </div>
        @endif
    </div>
</body>
</html>
