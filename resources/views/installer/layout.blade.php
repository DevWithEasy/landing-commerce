<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title ?? 'Landing Commerce - Web Installer' }}</title>
    <style>
        *, ::after, ::before { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background: linear-gradient(160deg, #faf7f2 0%, #f3ede4 100%);
            color: #1c1917;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px 16px;
        }
        .installer-container {
            width: 100%;
            max-width: 720px;
            background: #ffffff;
            border: 1px solid #e7e5e4;
            border-radius: 18px;
            box-shadow: 0 20px 45px -15px rgba(11, 59, 46, 0.12);
            overflow: hidden;
        }
        .installer-header {
            background: linear-gradient(135deg, #0b3b2e 0%, #115e49 100%);
            padding: 26px 32px;
            text-align: center;
        }
        .installer-header h1 {
            font-size: 22px;
            font-weight: 700;
            color: #ffffff;
            margin-bottom: 6px;
            letter-spacing: -0.02em;
        }
        .installer-header p {
            font-size: 13px;
            color: #d1fae5;
        }
        .stepper {
            display: flex;
            background: #faf7f2;
            border-bottom: 1px solid #e7e5e4;
        }
        .step-item {
            flex: 1;
            padding: 12px 8px;
            text-align: center;
            font-size: 12px;
            font-weight: 600;
            color: #78716c;
            border-bottom: 2px solid transparent;
        }
        .step-item.active {
            color: #0b3b2e;
            border-bottom-color: #f96d16;
            background: #ffffff;
        }
        .step-item.completed {
            color: #059669;
        }
        .installer-body {
            padding: 28px 32px 32px;
        }
        .step-title {
            font-size: 18px;
            font-weight: 700;
            color: #0b3b2e;
            margin-bottom: 6px;
        }
        .step-subtitle {
            font-size: 13px;
            line-height: 1.55;
            color: #57534e;
            margin-bottom: 20px;
        }
        .alert {
            padding: 12px 16px;
            border-radius: 10px;
            font-size: 13px;
            margin-bottom: 20px;
            line-height: 1.55;
        }
        .alert-error {
            background: #fef2f2;
            border: 1px solid #fecaca;
            color: #991b1b;
        }
        .alert-success {
            background: #ecfdf5;
            border: 1px solid #a7f3d0;
            color: #065f46;
        }
        .alert-warning {
            background: #fffbeb;
            border: 1px solid #fde68a;
            color: #92400e;
        }
        .option-card {
            background: #faf7f2;
            border: 1px solid #e7e5e4;
            border-radius: 12px;
            padding: 16px 18px;
            margin-bottom: 16px;
            transition: border-color 0.15s, background-color 0.15s;
        }
        .option-card:has(input:checked) {
            background: #f0fdf4;
            border-color: #059669;
        }
        .option-card-title {
            color: #1c1917;
            font-size: 14px;
            font-weight: 600;
        }
        .option-card-desc {
            font-size: 12px;
            line-height: 1.5;
            color: #57534e;
            margin-top: 4px;
        }
        .info-box {
            background: #faf7f2;
            border: 1px solid #e7e5e4;
            border-radius: 10px;
            padding: 14px 16px;
            margin-top: 16px;
            margin-bottom: 22px;
            font-size: 12px;
            line-height: 1.6;
            color: #57534e;
        }
        .info-box code {
            background: #ede9e1;
            color: #0b3b2e;
            padding: 1px 6px;
            border-radius: 4px;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        }
        .form-group {
            margin-bottom: 18px;
        }
        .form-group label {
            display: block;
            font-size: 13px;
            font-weight: 600;
            margin-bottom: 6px;
            color: #292524;
        }
        .form-control {
            width: 100%;
            padding: 10px 14px;
            background: #ffffff;
            border: 1px solid #d6d3d1;
            border-radius: 10px;
            color: #1c1917;
            font-size: 14px;
            outline: none;
            transition: border-color 0.15s, box-shadow 0.15s;
        }
        .form-control:focus {
            border-color: #0b3b2e;
            box-shadow: 0 0 0 3px rgba(11, 59, 46, 0.12);
        }
        .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
        }
        .help-text {
            font-size: 11px;
            color: #78716c;
            margin-top: 4px;
        }
        .btn {
            display: inline-block;
            width: 100%;
            padding: 12px 20px;
            background: #f96d16;
            color: #ffffff;
            font-size: 14px;
            font-weight: 600;
            border: none;
            border-radius: 10px;
            cursor: pointer;
            text-align: center;
            text-decoration: none;
            transition: background 0.15s;
        }
        .btn:hover:not(:disabled) {
            background: #ea580c;
        }
        .btn:disabled {
            background: #d6d3d1;
            color: #78716c;
            cursor: not-allowed;
        }
        .btn-secondary {
            background: #f5f5f4;
            color: #292524;
            border: 1px solid #d6d3d1;
        }
        .btn-secondary:hover {
            background: #e7e5e4;
        }
        .badge {
            display: inline-block;
            padding: 3px 8px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
        }
        .badge-pass { background: #dcfce7; color: #166534; }
        .badge-warn { background: #fef3c7; color: #92400e; }
        .badge-fail { background: #fee2e2; color: #991b1b; }
        .preflight-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
            margin-bottom: 24px;
            border: 1px solid #e7e5e4;
            border-radius: 10px;
            overflow: hidden;
        }
        .preflight-table td, .preflight-table th {
            padding: 9px 12px;
            border-bottom: 1px solid #f5f5f4;
        }
        .preflight-table tr:last-child td {
            border-bottom: none;
        }
        .preflight-table th {
            text-align: left;
            background: #faf7f2;
            color: #57534e;
            font-weight: 600;
            border-bottom: 1px solid #e7e5e4;
        }
        @media (max-width: 600px) {
            .installer-body { padding: 20px; }
            .form-row { grid-template-columns: 1fr; gap: 0; }
        }
    </style>
</head>
<body>
    <div class="installer-container">
        <div class="installer-header">
            <h1>Landing Commerce</h1>
            <p>One-Time cPanel Web Installation Wizard</p>
        </div>

        <div class="stepper">
            <div class="step-item {{ ($step ?? 1) >= 1 ? ($step == 1 ? 'active' : 'completed') : '' }}">1. Database</div>
            <div class="step-item {{ ($step ?? 1) >= 2 ? ($step == 2 ? 'active' : 'completed') : '' }}">2. Schema Import</div>
            <div class="step-item {{ ($step ?? 1) >= 3 ? ($step == 3 ? 'active' : 'completed') : '' }}">3. Super Admin</div>
            <div class="step-item {{ ($step ?? 1) >= 4 ? 'active' : '' }}">4. Ready</div>
        </div>

        <div class="installer-body">
            @if(session('error'))
                <div class="alert alert-error">
                    {{ session('error') }}
                </div>
            @endif

            @if(session('success'))
                <div class="alert alert-success">
                    {{ session('success') }}
                </div>
            @endif

            @if($errors->any())
                <div class="alert alert-error">
                    <ul style="padding-left: 18px;">
                        @foreach($errors->all() as $error)
                            <li>{{ $error }}</li>
                        @endforeach
                    </ul>
                </div>
            @endif

            @yield('content')
        </div>
    </div>
</body>
</html>
