@extends('installer.layout', ['title' => 'Manual Configuration Required - Landing Commerce', 'step' => 4])

@section('content')
    <h2 class="step-title" style="color: #b45309;">Manual File Configuration Required</h2>
    <p class="step-subtitle">
        Database and Super Admin account have been created, but your server filesystem permissions prevented automatically writing to <code style="background: #ede9e1; color: #0b3b2e; padding: 1px 6px; border-radius: 4px;">.env</code>.
    </p>

    <div class="alert alert-warning">
        Please complete this one-time step via <strong>cPanel &gt; File Manager</strong> before accessing your store.
    </div>

    <div class="info-box" style="margin-top: 0;">
        <ol style="padding-left: 18px; font-size: 13px; line-height: 1.8; color: #292524;">
            <li>Log into your cPanel account and open <strong>File Manager</strong>.</li>
            <li>Navigate to the root directory where your application is installed.</li>
            <li>Locate or create the file named <code>.env</code>.</li>
            <li>Ensure the following settings are updated with your MySQL database details:
                <pre style="background: #1c1917; padding: 12px; border-radius: 8px; margin: 8px 0; color: #d1fae5; font-family: monospace; font-size: 12px; overflow-x: auto;">
DB_CONNECTION=mysql
DB_HOST={{ $dbHost ?? '127.0.0.1' }}
DB_PORT={{ $dbPort ?? 3306 }}
DB_DATABASE={{ $dbDatabase ?? 'your_database_name' }}
DB_USERNAME={{ $dbUsername ?? 'your_database_user' }}
DB_PASSWORD="[Your Database Password]"
APP_ENV=production
APP_DEBUG=false
                </pre>
            </li>
            <li>Set file permissions on <code style="color: #a7f3d0;">.env</code> to <strong>0640</strong> or <strong>0644</strong>.</li>
        </ol>
    </div>

    <div style="margin-top: 24px;">
        <a href="{{ route('login') }}" class="btn">I Have Configured .env &mdash; Proceed to Login &rarr;</a>
    </div>
@endsection
