<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>Store Update in Progress - {{ $appName ?? 'Landing Commerce' }}</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #faf7f2;
            color: #1c1917;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
        }
        .card {
            max-width: 480px;
            width: 100%;
            background: #ffffff;
            border: 1px solid #e7e5e4;
            border-radius: 16px;
            padding: 36px 28px;
            text-align: center;
            box-shadow: 0 10px 30px rgba(11, 59, 46, 0.06);
        }
        .badge {
            display: inline-block;
            background: #fff7ed;
            color: #ea580c;
            border: 1px solid #fed7aa;
            font-size: 12px;
            font-weight: 700;
            padding: 4px 12px;
            border-radius: 999px;
            margin-bottom: 16px;
        }
        h1 { font-size: 22px; color: #0b3b2e; margin-bottom: 10px; }
        p { font-size: 14px; line-height: 1.6; color: #57534e; margin-bottom: 16px; }
        .meta { font-size: 12px; color: #78716c; }
    </style>
</head>
<body>
    <main class="card">
        <span class="badge">Scheduled Update</span>
        <h1>We'll Be Back in a Moment</h1>
        <p>{{ $appName ?? 'Our store' }} is applying a quick software &amp; database update to serve you better. Please refresh this page in a minute.</p>
        <p class="meta">সাইটটি আপডেট হচ্ছে—অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।</p>
    </main>
</body>
</html>
