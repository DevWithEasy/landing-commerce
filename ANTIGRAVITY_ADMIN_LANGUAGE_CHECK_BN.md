# Antigravity-এর জন্য হ্যান্ডঅফ: Admin বাংলা–English যাচাই

## কাজের লক্ষ্য

এই repository-র বর্তমান branch `arena/8b5e8f6a-landing-commerce`-এ admin বাংলা–English switcher ও অনুবাদের অসম্পূর্ণ যাচাই শেষ করুন। প্রথমে `AGENTS.md` এবং `ADMIN_LANGUAGE_PLAN_BN.md` পড়ুন; বর্তমান ফাইল ও `git status` দেখে অন্যের পরিবর্তন রক্ষা করুন। নতুন branch তৈরি বা `main`-এ merge করবেন না।

**সীমা:** শুধু admin/login UI, admin server validation/flash এবং builder-এর admin interface। Merchant-এর লেখা content, গ্রাহকের তথ্য, URL, provider-এর নিজস্ব বার্তা ও storefront content স্বয়ংক্রিয় অনুবাদ করবেন না। বাংলা UI-তে Width, Height, Padding, Margin, Font Size, Border, CSS-এর মতো পরিচিত technical term ইংরেজিতে রাখুন। AI HTML/CSS ও editable native builder উভয় mode এবং বিদ্যমান আচরণ অক্ষত রাখুন। ল্যান্ডিং পেজে inquiry form বা inbox যোগ করবেন না: ব্যবহারকারী এটি চান না।

## নিরাপদ পরিবেশ প্রস্তুতি

- আগে `git status --short`, `php -v`, `composer --version`, `node --version`, `npm --version` পরীক্ষা করুন। `composer.json` অনুযায়ী PHP 8.3+ ও প্রয়োজনীয় extension, বিশেষত testing-এর জন্য PDO SQLite, দরকার। Composer এবং npm lockfile অনুযায়ী dependency install করুন (`composer install`, `npm ci`)। ব্যর্থ হলে কারণ রিপোর্ট করুন; PHP configuration নিজে বদলাবেন না।
- `.env` বা production database পরিবর্তন, key regenerate, migration, seeding, data মুছে ফেলা বা `migrate:fresh` চালানোর আগে পরিবেশ যাচাই ও প্রয়োজনীয় অনুমতি নিন। বিদ্যমান `.env` কখনো overwrite করবেন না; credentials chat বা Git-এ রাখবেন না। `composer run setup` স্বয়ংক্রিয়ভাবে key generate ও migration চালায়, তাই বিদ্যমান পরিবেশে নির্বিচারে চালাবেন না।
- Laravel tests চালানোর আগে নিশ্চিত করুন testing configuration সত্যিই আলাদা ও নিরাপদ database ব্যবহার করছে। Repository-র `phpunit.xml` SQLite `:memory:` নির্ধারণ করে; বাইরের environment variable বা cached configuration সেটি override করছে কি না যাচাই করুন। Production database দিয়ে test চালাবেন না। Browser review-এর জন্যও শুধু আলাদা local/test database ও dummy data ব্যবহার করুন।
- Browser-এ app চালাতে হলে বিদ্যমান স্থানীয় সেটআপ অনুসরণ করুন; একান্ত নতুন test environment প্রয়োজন হলে `.env.example` থেকে আলাদা configuration তৈরি, app key, migration ও test account প্রস্তুতির আগে পরিবেশ/অনুমতি নিশ্চিত করুন। বাস্তব merchant/customer data বা provider API ব্যবহার করবেন না।

## পরীক্ষা ও সংশোধনের তালিকা

1. Login, sidebar, dashboard, products, categories, media, orders, shipping, payment, checkout fields, landing pages, builder, settings, tracking, appearance, sliders ও policy pages-এ বাংলা/English দুটোই দেখুন। Buttons, hints, placeholders, validation, flash, empty/loading/error ও dynamic labels পরীক্ষা করুন। ভাষা বদলালে খোলা form-এর মান, নির্বাচন ও builder draft অক্ষত থাকে কি না দেখুন।
2. Server-side validation ও success/error flash দুই ভাষায় পরীক্ষা করুন। ভাষা বদলানোর আগে পাওয়া opaque server/provider message পরে নিজে বদলাবে এমন অনুমান করবেন না; provider response অপরিবর্তিত রাখুন। সংশোধন করলে বাংলা ও English এবং merchant data অপরিবর্তিত থাকার regression test যোগ করুন।
3. তারিখ/সময় ও invalid date fallback যাচাই করুন। `/admin` ও `/login` language preference, refresh ও cross-tab আচরণ পরীক্ষা করুন; storefront-এ admin preference ব্যবহার করা হচ্ছে কি না দেখুন।
4. কেবল keyboard দিয়ে navigation, দৃশ্যমান focus, dialog-এর accessible name, Tab/Shift+Tab focus trap, Escape ও focus restore পরীক্ষা করুন; nested dialog-এ শুধু উপরের dialog বন্ধ হওয়া নিশ্চিত করুন। প্রকৃত screen reader দিয়ে label, error ও status ঘোষণা পরীক্ষা করুন।
5. বাস্তব mobile browser/device-এ এবং desktop/tablet viewport-এ modal overflow, zoom, touch, form ও builder preview পরীক্ষা করুন। Browser simulator বা jsdom-কে বাস্তব device/screen-reader পরীক্ষা বলে রিপোর্ট করবেন না।
6. প্রয়োজনমতো সংশোধন করুন; storefront ও provider behaviour বদলাবেন না। প্রতিটি ব্যর্থ পরীক্ষা/সমস্যার reproduction ও সমাধান নথিভুক্ত করুন। `ADMIN_LANGUAGE_PLAN_BN.md`-এ কোনটা সত্যিই সম্পন্ন আর কী বাকি আছে তা হালনাগাদ করুন।

## Automated verification

যদি dependency ও নিরাপদ test environment উপলব্ধ থাকে:

```sh
npm run type-check
node --test tests/js/*.test.mjs
npm run build
php artisan test
```

প্রয়োজনে `tests/Feature/AdminValidationLanguageTest.php`, `AdminPaymentLanguageTest.php`, `AdminShippingLanguageTest.php`, `CategoryManagementTest.php`, `MediaLibraryTest.php`, `PolicyPagesTest.php`, `TrackingAndPixelsTest.php`, `AiDesignGeneratorTest.php` এবং সংশ্লিষ্ট order/builder tests আলাদাভাবে চালান। SQLite-এ পাস করা test MySQL concurrency প্রমাণ করে না। Test output, versions, ব্যবহৃত browser/device/screen reader, failure ও চালানো যায়নি এমন পরীক্ষাগুলো আলাদা করে জানান; বানানো সাফল্য দেখাবেন না।

## Antigravity-তে পাঠানোর অনুরোধ

> `ANTIGRAVITY_ADMIN_LANGUAGE_CHECK_BN.md` ও `ADMIN_LANGUAGE_PLAN_BN.md` পড়ে এই branch-এ বাংলা–English admin feature-এর অসমাপ্ত অনুবাদ, accessibility ও নিরাপদ test environment যাচাই করুন। প্রয়োজনীয় সংশোধন এবং regression test যোগ করুন, অন্যের পরিবর্তন রক্ষা করুন, বাস্তবে যা চালিয়েছেন শুধু সেটির ফল জানান। Production data/credentials ব্যবহার করবেন না; inquiry form যোগ করবেন না; main-এ merge করবেন না।
