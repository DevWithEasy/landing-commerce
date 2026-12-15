# ল্যান্ডিং পেজ বিল্ডার উন্নয়ন পরিকল্পনা

## লক্ষ্য
কোডিং না জানা একজন ব্যবসায়ী যেন পণ্য, ছবি ও ব্যবসার প্রকৃত তথ্য দিয়ে drag-and-drop করে মোবাইল-উপযোগী, সম্পাদনাযোগ্য ও প্রকাশযোগ্য ল্যান্ডিং পেজ তৈরি করতে পারেন। সবগুলো কাজ একবারে নয়: **নিচের একটি নম্বরের কাজ শেষ ও যাচাই করে ফল জানানো হবে; ব্যবহারকারী `next` বললে পরের নম্বরে যাওয়া হবে।** প্রয়োজন হলে কোনো ধাপে সীমাবদ্ধতা বা বাকি কাজ স্পষ্ট জানাতে হবে।

## বর্তমান অবস্থা
- বিল্ডারে ইতোমধ্যে অনেক native block, drag-and-drop, সার্চ, undo/redo, duplicate, responsive preview, revision এবং কিছু পূর্ণ পেজ template আছে। প্রতিটি কাজের আগে বর্তমান কোড ও ব্যবহারকারীর পরবর্তী পরিবর্তন যাচাই করতে হবে।
- আটটি **Ready Section preset** রয়েছে: Image + Text, Delivery & Payment, Specifications, Size Guide, Contact, Footer, Image Gallery এবং Delivery & Return Policy। প্রতিটি একটি container-এর মধ্যে আলাদা heading/divider ও সংশ্লিষ্ট purpose-built native block-এর সমন্বয়; এগুলো আলাদা block type নয়।
- কোনো কাজের চেকবক্স পরীক্ষা ও সংশ্লিষ্ট acceptance criteria পূরণ না করে শেষ বলে চিহ্নিত করা যাবে না।

## সব ধাপের সাধারণ নিয়ম
- বর্তমান কাজ, checkout ও ব্যবহারকারীর অন্য পরিবর্তন অক্ষত রাখতে হবে। পরিবর্তনের আগে সংশ্লিষ্ট কোড ও git status পরীক্ষা করতে হবে।
- বর্তমান দুই AI mode—HTML/CSS এবং editable native builder blocks—রাখতে হবে। সব অনুমোদিত native block AI generation-এ সমর্থন করতে হবে; native AI design-এর content, রং, font size ও অন্যান্য উপলব্ধ controls ব্যবহার করে সম্পাদনা সম্ভব হতে হবে।
- নতুন native block-এর ক্ষেত্রে registry/defaults, AST validation, React editor, প্রকাশিত Blade renderer, inspector controls, responsive styling, AI generation, security ও tests একসঙ্গে সম্পূর্ণ করতে হবে। শুধু palette-এ নাম যোগ করলেই হবে না।
- Content, Style ও Advanced controls সহজ এবং Elementor-এর মতো collapsible রাখতে হবে; প্রথম section শুরুতে খোলা থাকবে। Checkout layout control Content tab-এ থাকবে।
- Desktop, tablet ও mobile-এর স্বতন্ত্র styling এবং preview বজায় রাখতে হবে। প্রতিটি পরিবর্তনে editor preview ও published output-এর পার্থক্য পরীক্ষা করতে হবে।
- নিরাপদ AST allowlist, URL/CSS sanitization, media security এবং অনুমোদন বজায় থাকবে; arbitrary JavaScript বা অনিরাপদ HTML অনুমোদন করা যাবে না। বিক্রির সংখ্যা, রিভিউ, ছাড়, countdown, delivery ও guarantee সম্পর্কে ভুয়া দাবি ডিফল্ট হিসেবে বসানো যাবে না।
- প্রতিটি ধাপে প্রাসঙ্গিক automated tests ও type-check চালাতে হবে; প্রয়োজনীয় backend বা browser test না চালানো গেলে সুনির্দিষ্টভাবে জানাতে হবে। কাজ শেষে শুধু সংশ্লিষ্ট পরিবর্তন commit ও active branch-এ push করতে হবে; main-এ merge করা যাবে না।

## কাজের তালিকা ও ক্রম

### ১. Image + Text ব্লক
**অবস্থা:** বাস্তবায়িত; JavaScript tests ও type-check পাস। PHP runtime ও browser end-to-end test এখানে চালানো সম্ভব হয়নি, তাই backend ও বাস্তব-device যাচাই বাকি।
- [ ] ছবির বামে/ডানে অবস্থান, heading, description ও ঐচ্ছিক CTA-সহ একটি সহজ native block।
- [ ] Media picker, image alt text, CTA text ও নিরাপদ destination; মোবাইলে ছবির ক্রম ও stack নিয়ন্ত্রণ।
- [ ] Content ও responsive style controls, AI integration এবং editor/published parity test।
**শেষ হলে:** template বা কোড ছাড়াই ছবি, লেখা, বাটন ও তাদের রং/স্টাইল বদলে দুই ধরনের layout তৈরি করা যাবে।

### ২. Delivery & Payment Information ব্লক
**অবস্থা:** বাস্তবায়িত; JavaScript tests ও type-check পাস। PHP runtime ও browser end-to-end test এখানে চালানো সম্ভব হয়নি, তাই backend ও বাস্তব-device যাচাই বাকি।
- [ ] ব্যবসায়ীর দেওয়া delivery এলাকা, সময়, চার্জ ও payment তথ্যের editable অংশ; অপ্রয়োজনীয় অংশ hide/add/remove।
- [ ] পরিচ্ছন্ন card/list layout, theme ও responsive controls; কোনো মনগড়া delivery বা payment দাবি নয়।
**শেষ হলে:** ক্রেতা স্পষ্ট তথ্য দেখতে পারবেন এবং ব্যবসায়ী কোড ছাড়া তথ্য পরিবর্তন করতে পারবেন।

### ৩. Product Details / Specifications ব্লক
**অবস্থা:** বাস্তবায়িত; JavaScript tests ও type-check পাস। PHP runtime ও browser end-to-end test এখানে চালানো সম্ভব হয়নি, তাই backend ও বাস্তব-device যাচাই বাকি।
- [ ] নাম–মানের editable rows add/remove/reorder; শিরোনাম ও ঐচ্ছিক বর্ণনা।
- [ ] মোবাইলে পাঠযোগ্য table/card layout, accessible markup ও style controls।
**শেষ হলে:** উপাদান, ওজন, রং ইত্যাদি বাস্তব তথ্য সহজে সাজানো যাবে।

### ৪. Size Guide ব্লক
**অবস্থা:** বাস্তবায়িত; JavaScript tests ও type-check পাস। PHP runtime ও browser end-to-end test এখানে চালানো সম্ভব হয়নি, তাই backend ও বাস্তব-device যাচাই বাকি।
- [ ] editable row ও column-সহ size chart, units, নির্দেশনা ও ঐচ্ছিক image/media picker।
- [ ] ছোট পর্দায় accessible horizontal scroll বা উপযুক্ত responsive layout; কোনো কল্পিত মাপ নয়।
**শেষ হলে:** ব্যবসায়ী নিজের chart তৈরি করতে পারবেন এবং ক্রেতা মোবাইলেও তা পড়তে পারবেন।

### ৫. Contact & Business Information ব্লক
- [x] ব্যবসার নাম, ঠিকানা, ফোন, ইমেইল, ওয়েবসাইট, সময় ও নিরাপদ social/contact links আলাদাভাবে edit ও hide করা।
- [x] অনুমোদিত ফোন/ইমেইল/ওয়েব link সঠিক validation ও clickable output; responsive layout।
**শেষ হলে:** প্রাসঙ্গিক যোগাযোগের তথ্য সহজে যোগ ও ব্যবহার করা যাবে।

### ৬. Footer ব্লক
- [x] editable brand text, যোগাযোগ ও link groups; link add/remove/reorder ও নিরাপদ destination।
- [x] copyright, policy links, theme/style ও desktop/mobile layout controls।
**শেষ হলে:** বিদ্যমান footer preset-এর সীমাবদ্ধতা ছাড়াই কোড ছাড়া সম্পূর্ণ footer সাজানো যাবে।

### ৭. Image Gallery ব্লক
- [x] একাধিক ছবি media picker দিয়ে যোগ, বদল, সাজানো ও সরানো; প্রতিটির alt text।
- [x] responsive grid ও নির্ভরযোগ্য published output; স্থির গ্যালারিতে বাধ্যতামূলক enlargement নেই।
**শেষ হলে:** carousel ছাড়াও সম্পাদনাযোগ্য স্থির পণ্যের গ্যালারি বানানো যাবে।

### ৮. Delivery / Return Policy ব্লক
- [x] ব্যবসায়ীর প্রকৃত শর্তের জন্য পৃথক editable অংশ, ঐচ্ছিক শিরোনাম ও policy-page links।
- [x] compact/full layout ও responsive style controls; বাস্তব নীতি ছাড়া কোনো guarantee দাবি নয়।
**শেষ হলে:** গ্রাহক অর্ডারের আগে শর্ত সহজে বুঝতে পারবেন।

### ৯. Builder onboarding
- [x] খালি বা নতুন draft পেজে স্পষ্টভাবে template, AI design এবং blank page—এই তিনটি শুরুর পথ। নতুন draft খালি থাকে; সরাসরি published পেজে পূর্বের starter design বজায় থাকে।
- [x] বর্তমান পেজে কাজ থাকলে template replace-এর আগে স্পষ্ট সতর্কতা; cancel, append ও undo সমর্থন। দুই AI mode ও existing workflow অক্ষত।
**শেষ হলে:** নতুন ব্যবহারকারী বিভ্রান্ত না হয়ে শুরুর পদ্ধতি নির্বাচন করতে পারবেন।

### ১০. Section preset library উন্নয়ন
- [x] বর্তমানে থাকা আটটি preset পর্যালোচনা; উপযোগী ready section, বাংলা/ইংরেজি নাম, সার্চ ও স্পষ্ট বর্ণনা।
- [x] এক ক্লিকে ও drag-and-drop-এ যুক্ত করা, স্বতন্ত্র inner blocks সম্পাদনা, duplicate/undo; নিরাপদ nesting ও published parity-এর স্বয়ংক্রিয় পরীক্ষা যোগ।
- [x] প্রতিটি preset-এর সঙ্গে native block-এর সম্পর্ক স্পষ্ট রাখা; ব্যবসার তথ্য ও পরিমাপ নিজেদের লিখতে হবে।
**শেষ হলে:** একাধিক ব্লক হাতে সাজানো ছাড়াই সাধারণ section তৈরি ও পরিবর্তন করা যাবে।

### ১১. সরাসরি কনটেন্ট সম্পাদনা
- [x] ক্যানভাসে heading/text সরাসরি edit, নির্ভরযোগ্য save, undo/redo ও keyboard accessibility।
- [x] ছবিতে সহজ Replace Image এবং বাটনের লেখা/লিংক বদলের সহজ access।
- [x] সাধারণ block selection, drag, nested selection ও responsive preview-তে বাধা না দেওয়া।
**শেষ হলে:** নন-কোডার মূল content খুঁজে বের করে সহজে বদলাতে পারবেন।

### ১২. সহজ CTA গন্তব্য নির্বাচন
- [x] Checkout, call, WhatsApp ও নিরাপদ custom link-এর অর্থবোধক নির্বাচন; উপযোগী নম্বর/URL validation।
- [x] বাটন ও প্রযোজ্য CTA blocks-এ existing targets বজায় রেখে consistent editor ও published আচরণ।
**শেষ হলে:** ব্যবহারকারী anchor বা URL না বুঝেও সাধারণ CTA নির্ধারণ করতে পারবেন।

### ১৩. সহজ ও Advanced controls
- [x] প্রথমে content, ছবি, রং, সাইজ, alignment ও spacing-এর প্রয়োজনীয় controls; বিস্তারিত controls আলাদা collapsible section-এ।
- [x] Content → Style → Advanced বিন্যাস, প্রাসঙ্গিক বাংলা সাহায্য, প্রথম section খোলা; checkout layout Content-এ।
- [x] বিদ্যমান ব্লকের উপলব্ধ settings হারানো ছাড়া একই ব্যবহারযোগ্যতা নিশ্চিত।
**শেষ হলে:** নতুন ব্যবহারকারী সহজ controls খুঁজবেন, অভিজ্ঞ ব্যবহারকারী বিস্তারিত controls-ও পাবেন।

### ১৪. Drag-and-drop অভিজ্ঞতা
- [x] insertion line/drop highlight, section-এর কাছে Add Section, move up/down, duplicate ও delete-পরবর্তী undo।
- [x] nested container-এ প্রবেশ/বের হওয়ার স্পষ্ট সংকেত, keyboard বিকল্প ও নিরাপদ nesting limit।
**শেষ হলে:** কোথায় section বসবে বা সরবে তা আগেই পরিষ্কার থাকবে।

### ১৫. Responsive workflow
- [x] desktop/tablet/mobile আলাদা style indicator, reset ও নির্দিষ্ট device থেকে copy করার সুবিধা।
- [x] preview width/zoom অক্ষত রাখা; মোবাইলে সমস্যা যেমন ছোট CTA বা overflow-এর বাস্তবসম্মত সতর্কতা।
- [x] responsive cascade এবং editor/published parity-এর automated tests।
**শেষ হলে:** ব্যবহারকারী বিভিন্ন ডিভাইসে আলাদা নকশা বুঝে নিয়ন্ত্রণ করতে পারবেন।

### ১৬. প্রকাশের আগে চেকলিস্ট
- [x] প্রযোজ্য ক্ষেত্রে পণ্য, মূল্য, checkout, CTA destination, যোগাযোগ ও delivery তথ্যের actionable যাচাই।
- [x] mobile preview দেখা এবং সংশ্লিষ্ট ব্লকে যাওয়ার সুবিধা; ভুল positive এড়াতে পেজের ধরন অনুযায়ী warning।
- [x] বিদ্যমান save/revision/publish আচরণ যাচাই করে live page অনিচ্ছায় পরিবর্তন ঠেকানোর পরিকল্পনা; প্রয়োজনে নিরাপদ draft/publish flow।
**শেষ হলে:** ব্যবহারকারী কোথায় সমস্যা আছে ও কীভাবে ঠিক করবেন তা বুঝতে পারবেন।

### ১৭. ব্যবসাভিত্তিক পূর্ণ পেজ template
- [x] বিদ্যমান template যাচাই ও ফ্যাশন, কসমেটিকস, ইলেকট্রনিকস ও সাধারণ single-product-এর উপযোগী editable template।
- [x] product/image/business data সেটআপ সহজ করা; placeholder স্পষ্ট, মিথ্যা ব্যবসায়িক দাবি নয়।
- [x] Replace/append বাছাই ও ভুলবশত data loss প্রতিরোধ।
**শেষ হলে:** কয়েকটি তথ্য দিয়ে শুরু করা যায় এমন বাস্তবসম্মত পেজ পাওয়া যাবে।

### ১৮. বাংলা নির্দেশনা ও usability পরীক্ষা
- [x] প্রধান builder workflow-এর সহজ বাংলা label/help, অর্থবোধক empty state ও ভুলের বার্তা।
- [ ] নন-টেকনিক্যাল ব্যবহারকারীর মূল কাজগুলোর usability ও accessibility পরীক্ষা; সমস্যা অনুযায়ী সংশোধন। (DOM/keyboard-কেন্দ্রিক স্বয়ংক্রিয় যাচাই ও সংশোধন করা হয়েছে; প্রকৃত ব্যবহারকারী, বাস্তব browser/device ও screen-reader পরীক্ষা বাকি।)
**শেষ হলে:** একজন নতুন ব্যবহারকারী নির্দেশনা অনুসরণ করে পেজ তৈরি, preview ও প্রকাশ করতে পারবেন।

### ১৯. অতিরিক্ত ভবিষ্যৎ ব্লক — পুনর্মূল্যায়ন
- [x] logo/brand strip এবং “কাদের জন্য” section বাস্তব প্রয়োজন অনুযায়ী native editable block বা উপযুক্ত preset হিসেবে সম্পূর্ণ করা।
- [ ] প্রশ্ন পাঠানোর form যোগ করার আগে submission destination, server-side validation, spam protection, privacy ও data handling সম্পূর্ণ নকশা ও বাস্তবায়ন। শুধু দেখানোর form দেওয়া যাবে না। (নিচে নিরাপদ নকশা ও সিদ্ধান্তের প্রয়োজন লেখা আছে; কোনো form, endpoint বা তথ্য সংগ্রহ চালু করা হয়নি।)
**শেষ হলে:** অতিরিক্ত ফিচারগুলো বাস্তব কাজ করবে এবং বিদ্যমান security অক্ষত থাকবে।

#### প্রশ্ন পাঠানোর form — বাস্তবায়নের পূর্বশর্ত ও সিদ্ধান্ত

বর্তমান অ্যাপে নিরাপদ inquiry inbox বা সম্মত নির্দিষ্ট submission destination পাওয়া যায়নি। ব্যবসার পক্ষ থেকে destination ও তথ্য রাখার মেয়াদ নির্ধারণ ছাড়া ব্যক্তিগত তথ্য সংগ্রহ করা হবে না। প্রশ্নের form-কে HTML-only preset হিসেবে যোগ করা হয়নি। সিদ্ধান্তের জন্য: (১) admin inbox, নাকি নির্দিষ্ট সেবায় প্রেরণ; (২) প্রয়োজনীয় field ও privacy notice; (৩) retention ও deletion নীতি; (৪) কে inquiry দেখতে/মুছতে পারবেন এবং notification চাই কি না। বিদ্যমান ফোন/WhatsApp/contact block প্রয়োজন অনুসারে ব্যবহার করা যায়।

প্রস্তাবিত বাস্তবায়ন নকশা (এখনো বাস্তবায়িত নয়):
- **গন্তব্য ও নিরাপদ জীবনচক্র:** যদি admin inbox নির্বাচিত হয়, পৃথক server-side table-এ শুধু প্রয়োজনীয় তথ্য ও সংশ্লিষ্ট প্রকাশিত page reference থাকবে। সঠিক authorization-সহ তালিকা/বিস্তারিত/মোছা, retention policy অনুযায়ী নির্ধারিত পরিশোধন এবং backup-এ data retention সম্পর্কিত স্পষ্ট নীতি দরকার। Email notification ঐচ্ছিক; email পাঠানোকে সফল সংরক্ষণ বলে ধরে নেওয়া যাবে না।
- **পাবলিক submission:** শুধু প্রথম-পক্ষের POST route, CSRF ও server-side validation; নাম ও যোগাযোগের নির্বাচিত মাধ্যমের bounded length/format, bounded message, সর্বোচ্চ request size, unexpected field বাতিল, নির্দিষ্ট published page ও enabled form server থেকে যাচাই। Draft/preview বা নিষ্ক্রিয় form থেকে লেখা গ্রহণ নয়। কোনো merchant-defined script বা arbitrary action URL নয়।
- **Spam ও অপব্যবহার:** route-level rate limit, আলাদা network ও page ভিত্তিক সীমা, honeypot এবং প্রয়োজনে কার্যকর additional challenge; নকল সফলতার বদলে নিরাপদ 429/validation বার্তা। Rate limiter-এর cache ও trusted proxy বাস্তব deployment-এ যাচাই করতে হবে; নির্ভরযোগ্য deduplication ও concurrency test পরিকল্পনার অংশ।
- **Privacy ও নিরাপত্তা:** জমা দেওয়ার আগে বাস্তব privacy notice ও নীতির লিংক; প্রয়োজন না হলে sensitive fields, raw IP, attachments ও raw request log সংরক্ষণ নয়। Output escaped; input থেকে HTML/script চালানো যাবে না। Admin route-এ authentication, role/policy এবং CSRF, প্রয়োজনমতো audit log (message body ছাড়া) ও deletion প্রয়োজন। তথ্য বিক্রেতার দায়িত্বে কোথায় ও কতদিন থাকবে তা জানাতে হবে।
- **Builder ও testing:** allowlisted native block-এ কেবল safe content/style; editor preview-তে বাস্তব submission নয়, published Blade form-এ বাস্তব endpoint; loading, failure, success, keyboard ও screen reader state। Form destination/capability সক্রিয় না থাকলে submission বন্ধ ও স্পষ্ট ব্যাখ্যা। Laravel feature tests-এ validation, auth, ownership, CSRF, disabled/draft, escaping, throttling, deletion/retention; বাস্তব browser, MySQL এবং deployment/cache test আবশ্যক। পূর্ণ বাস্তবায়ন ও নিরাপত্তা যাচাই ছাড়া checkbox সম্পন্ন হবে না।

### ২০. শেষ থেকে শেষ যাচাই
- [ ] খালি পেজ, template ও উভয় AI mode থেকে সম্পূর্ণ পেজ তৈরি; ব্লক যোগ/বদল/সরানো, undo, save, preview, publish ও revision পরীক্ষা। (React/jsdom-এ সমন্বিত পরীক্ষা করা হয়েছে; বাস্তব browser/backend এখনো বাকি।)
- [ ] desktop/tablet/mobile, editor ও published parity; checkout ও order flow regression test। (device switch ও বিদ্যমান JS regression পরীক্ষা হয়েছে; বাস্তব published page, order ও device পরীক্ষা বাকি।)
- [ ] automated test, নিরাপত্তা ও accessibility পর্যালোচনা; যা চালানো যায়নি বা বাকি আছে তা জানানো। (নিচে পরীক্ষার ফল ও অসম্পূর্ণ অংশ লেখা আছে; পূর্ণ Laravel, screen-reader ও নিরাপত্তা audit বাকি।)
**শেষ হলে:** ব্যবহারকারীকে পূর্ণ ফলাফল, সীমাবদ্ধতা ও পরবর্তী করণীয় জানানো হবে।

### ধাপ ২০: পরীক্ষার ফল ও বাকি যাচাই

- `node --test tests/js/*.test.mjs`: ১০২/১০২ পাস। নতুন integration test-এ বাস্তব editor component-এর সঙ্গে jsdom ও mock HTTP ব্যবহার করে blank/template, add/edit/delete/undo, তিনটি preview mode, draft/publish, পুরোনো revision ও stale-save, এবং HTML/CSS ও native AI mode-এর request/insert পরীক্ষা হয়েছে। Mock AI/backend বা jsdom-কে বাস্তব browser/E2E হিসেবে ধরা যাবে না।
- `npm run type-check` পাস; `npm run lint`-এ error নেই, checkout-সংশ্লিষ্ট ৪টি বিদ্যমান hook-dependency warning আছে। `npm run build` পাস; বড় editor chunk-এর সতর্কতা আছে। অব্যবহৃত Instrument Sans-এর build-time remote download বাদ দেওয়ায় স্বাভাবিক build আর ওই বাহ্যিক font service-এর উপর নির্ভর করে না; app-এর বর্তমান font stack বদলানো হয়নি।
- PHP-WASM-এ ২০টি বাস্তব registry-default থেকে তৈরি template/preset AST, shared CTA-এর ১৭টি নিরাপত্তা vector, ৬টি unsafe AST প্রত্যাখ্যান এবং nested primary product helper পরীক্ষা হয়েছে। পরিবর্তিত ৫৫টি non-Blade PHP file parse হয়েছে। এটি Laravel feature, Blade rendering, database, checkout বা পূর্ণ security test-এর বিকল্প নয়।
- এই sandbox-এ PHP CLI, Composer/vendor ও বাস্তব browser নেই; ফলে `php artisan test`, migration, বাস্তব checkout/order, published Blade parity, touch/keyboard drag, real mobile/screen reader এবং MySQL parallel concurrency চালানো যায়নি। বর্তমান JS test ও সীমিত checklist সম্পূর্ণ accessibility বা security audit নয়।
- **পরবর্তী যাচাই:** PHP 8.3+, Composer ও আলাদা test database প্রস্তুত করে `php artisan test` চালান (test database ছাড়া production data-তে পরীক্ষা চালাবেন না)। Backup ও staging যাচাইয়ের পর deployment-এ পূর্ববর্তী `2026_12_15_000001_pin_existing_published_revisions.php` migration চালাতে হবে। সক্রিয় shipping method সেট করুন; না থাকলে landing-page checkout UI অর্ডার বাটন নিষ্ক্রিয় রাখে।
- বাস্তব browser-এ blank/template/দুই AI mode, edit/undo/restore/preview/publish, stale draft, desktop/tablet/mobile এবং বাস্তব assistive technology পরীক্ষা; প্রকাশিত পেজে পণ্য/variant/কুপন থাকলে সেটি ও checkout, shipping, order, stock এবং authorization/security যাচাই করুন। Stock concurrency অবশ্যই পৃথক test MySQL-এ বাস্তব parallel request দিয়ে পরীক্ষা করুন। প্রশ্ন পাঠানোর form-এর destination/privacy সিদ্ধান্ত ও নিরাপদ বাস্তবায়ন ধাপ ১৯-এ অসম্পূর্ণ রয়ে গেছে।

## অগ্রগতি নোট
- পরিকল্পনা প্রস্তুত; উপরের কোনো নম্বরের পূর্ণাঙ্গ কাজ এই ফাইল তৈরির সঙ্গে সম্পন্ন বলে দাবি করা হচ্ছে না।
- ১–১৬ নম্বরের implementation করা হয়েছে; পূর্ণ PHP/backend ও বাস্তব browser যাচাই এখনো বাকি। ১১ নম্বরে heading/text-এ double-click বা নির্বাচিত block-এর Edit text দিয়ে edit, Enter (heading)/blur-এ commit এবং Escape-এ বাতিল; edit চলাকালে native undo, পরে builder undo/redo। Save-এর আগে সক্রিয় edit commit হয়। Image-এর Replace image ও Button-এর Text & link quick controls যোগ করা হয়েছে। JS DOM tests পাস হলেও বাস্তব browser-এ drag, IME, paste, keyboard ও সব responsive preview যাচাই বাকি। ১২ নম্বরে Button, Hero (উভয় CTA), Image + Text, Offer Bundle ও Sticky Bar-এ checkout, ফোন, WhatsApp এবং custom নিরাপদ গন্তব্য বেছে Apply করা যায়; অসম্পূর্ণ draft আগের target বদলায় না। Call/WhatsApp CTA ও Floating Chat-এ নম্বরের সতর্কতা এবং React/Blade-এ একই নম্বর যাচাই আছে। বিদ্যমান নিরাপদ target রাখা হয়; অবৈধ target checkout-এ পাঠানোর বদলে নিষ্ক্রিয় থাকে। JS ও standalone PHP-WASM helper পরীক্ষা এবং font-fetch বাদে offline build পাস; পূর্ণ Laravel ও বাস্তব browser/publish পরীক্ষা বাকি। ১৩ নম্বরে আগে দীর্ঘ flat content inspector-গুলোর জন্য মূল লেখা/প্রাসঙ্গিক ছবি ও দরকারি controls আগে এবং অবশিষ্ট সব controls পৃথক খোলা যায় এমন section-এ রাখা হয়েছে; পূর্বের grouped inspector অক্ষত। Style-এ সাধারণ রং/আকার/alignment, Advanced-এ spacing ও size, ডিভাইসভিত্তিক বাংলা সহায়তা এবং keyboard tab navigation যোগ করা হয়েছে। Checkout layout Content-এই আছে। Spacing shorthand সম্পাদনায় বাকি দিক ও ডিভাইসের মান রাখা হয়। JS DOM tests ও font-fetch বাদে offline build পাস; বাস্তব browser ও পূর্ণ Laravel পরীক্ষা বাকি। ১৪ নম্বরে আগে/পরে insertion marker ও container highlight, section-এর পরে preset বেছে নেওয়া, Parent/Enter/Move out, move/duplicate/delete undo এবং server-এর সর্বোচ্চ পাঁচ স্তরের সঙ্গে সামঞ্জস্যপূর্ণ সুরক্ষা যোগ হয়েছে। Store ও JS DOM পরীক্ষা করা হয়েছে; বাস্তব browser-এ mouse/touch/keyboard drag ও responsive অবস্থায় যাচাই এখনো বাকি। ১৫ নম্বরে device অনুযায়ী block ও inner element-এর নিজস্ব style সংখ্যা, নিশ্চিতকরণসহ এক device-এর নিজস্ব layer অন্যটিতে copy/reset ও undo যোগ হয়েছে; inherited মান copy হয় না। Preview-র device width/zoom অক্ষত থাকে। Mobile preview-তে চাহিদামতো দৃশ্যমান CTA ও overflow মাপের আনুমানিক সতর্কতা থেকে block নির্বাচন করা যায়; এটি পূর্ণ accessibility audit নয়। Shorthand cascade সংশোধন ও JS পরীক্ষার পাশাপাশি প্রকাশিত renderer-এর CSS-এর PHP-WASM বিচ্ছিন্ন পরীক্ষা এবং Laravel feature test যোগ হয়েছে। পূর্ণ Laravel ও বাস্তব browser/device/published page পরীক্ষা এখনো বাকি। ১৬ নম্বরে সীমিত প্রাসঙ্গিক সতর্কতাসহ checklist ও block/mobile preview-তে যাওয়ার ব্যবস্থা করা হয়েছে। Builder-এর Save ও পুরোনো revision restore এখন draft; নির্দিষ্ট সর্বশেষ saved revision নিশ্চিত করে প্রকাশ করতে হয়, stale revision হলে conflict দেখায়। বিদ্যমান live pointer না থাকা প্রকাশিত পেজের আগের দৃশ্যমান revision pin করার migration যোগ হয়েছে; migration চালানো প্রয়োজন। পণ্য, checkout fields ও অন্যান্য page/global settings আলাদাভাবে live-এ প্রভাব ফেলতে পারে। JS DOM/logic পরীক্ষা ও বিচ্ছিন্ন PHP-WASM helper/syntax পরীক্ষা করা হয়েছে; পূর্ণ Laravel feature/migration, বাস্তব browser ও MySQL concurrency পরীক্ষা এখানে করা যায়নি—স্থানীয়ভাবে যাচাই জরুরি। ১৭ নম্বরে পাঁচটি editable পূর্ণ-পেজ template, ঐচ্ছিক product/image ও ব্যবসার তথ্য, নিরপেক্ষ placeholder, replace/append confirmation ও undo এবং অসম্পূর্ণ তথ্যের checklist যোগ হয়েছে। নতুন template-এ অনির্বাচিত product পুরোনো page product দিয়ে পূরণ হয় না। Checkout-এ সক্রিয় shipping method না থাকলে বানানো রেট না দেখিয়ে order বন্ধ থাকে; editor-এর নমুনা রেট চিহ্নিত। ৯২টি JS পরীক্ষা, TypeScript, focused lint ও বাস্তব registry defaults-সহ ১০টি AST-এর standalone PHP-WASM validation করা হয়েছে; Laravel feature tests, migration ও বাস্তব browser পরীক্ষা এই পরিবেশে করা যায়নি। প্রকাশের আগে নিজের পণ্য, delivery/payment ও নীতি যাচাই এবং সক্রিয় shipping method সেট করা জরুরি। ১৮ নম্বরে নতুনদের জন্য পেজ তৈরি থেকে প্রকাশের বাংলা নির্দেশনা, খসড়া/প্রিভিউ/প্রকাশের পার্থক্য, স্থিতি ও ত্রুটির বার্তা, ছোট পর্দায় প্যানেল ও পেজ দেখার আলাদা controls যোগ হয়েছে। AI ও revision dialog-এ keyboard focus trap, Escape, focus ফেরত এবং নামযুক্ত controls; প্রকাশের checklist ছোট পর্দায় scroll করা যায়। AI-এর দুটি mode অক্ষত। JS DOM-এ শুরু, template, draft/publish, controls, সতর্কতা ও dialog keyboard পরীক্ষা এবং font-fetch বাদ দিয়ে offline build করা হয়েছে। বাস্তব non-technical ব্যবহারকারী, screen reader ও browser/device পরীক্ষা এই পরিবেশে করা যায়নি—ওই যাচাই এবং এর ভিত্তিতে সংশোধন বাকি; এটিকে পূর্ণ usability/accessibility audit বলা যাবে না। ১৯ নম্বরে বিদ্যমান Gallery ও Icon List-এর উপর ভিত্তি করে editable logo strip ও কাদের জন্য preset যোগ হয়েছে; কোনো লোগো, অংশীদারিত্ব বা ক্রেতা-সংক্রান্ত দাবি বানানো হয়নি। Empty list শুধু editor-এ নির্দেশনা দেখায়; checklist-এ খালি ছবি/তালিকার সতর্কতা আছে। Form-এর গন্তব্য ও privacy সিদ্ধান্ত অনির্ধারিত, তাই উপরের নকশা ছাড়া কোনো form/endpoint যোগ করা হয়নি এবং সংশ্লিষ্ট checkbox অসম্পন্ন। নতুন preset-এর JS tests ও বাস্তব registry defaults-সহ standalone PHP validator পরীক্ষা হয়েছে; পূর্ণ Laravel/browser পরীক্ষা বাকি। ২০ নম্বরের এই পরিবেশে সম্ভব পরীক্ষাগুলো উপরে নথিবদ্ধ; বাস্তব Laravel/browser/order/accessibility/MySQL যাচাই এখনও বাকি। Form-এর সিদ্ধান্ত ও বাস্তবায়ন আলাদাভাবে বাকি থাকবে।
