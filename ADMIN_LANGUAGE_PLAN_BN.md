# অ্যাডমিন বাংলা–English ভাষা পরিকল্পনা

ভাষা পরিবর্তন কেবল অ্যাডমিন UI-এর নির্দিষ্ট লেখা বদলাবে; পণ্য, গ্রাহক, অর্ডার, URL, সংরক্ষিত ডেটা বা storefront অনুবাদ/পরিবর্তন করবে না। প্রতিটি ধাপে English ও বাংলা উভয় ভাষা, ছোট স্ক্রিন এবং আচরণ পরীক্ষা করতে হবে। পরবর্তী ধাপে যাওয়ার আগে অনুমোদনের জন্য অপেক্ষা করা হবে।

1. ভাষা নির্বাচন ও ব্রাউজারে পছন্দ সংরক্ষণ; sidebar ও সাধারণ layout নিয়ন্ত্রণ অনুবাদ। **সম্পন্ন**।
2. Dashboard-এর static লেখা, status ও উপযুক্ত সংখ্যা/তারিখের ভাষা; server থেকে আসা ব্যবহারকারীর ডেটা অপরিবর্তিত। **সম্পন্ন** (বাংলায় সাম্প্রতিক অর্ডারের নির্দিষ্ট তারিখ ও সময় দেখানো হয়)।
3. পণ্য, ক্যাটাগরি ও মিডিয়া পেজসহ form, validation ও shared dialogs। **চলমান:** ক্যাটাগরি, মিডিয়া, পণ্যের তালিকা ও পণ্য তৈরি/সম্পাদনার মূল ফর্ম এবং ক্যাটাগরি ও পণ্য ফর্মের মিডিয়া পিকার image uploader, combo, variant ও পণ্য ফর্মের rich-text controls অনুবাদ হয়েছে। পণ্য, ক্যাটাগরি ও মিডিয়ার FormRequest validation-এর বাংলা বার্তা যোগ হয়েছে; পণ্যের image upload ও matrix preview controller validation-ও অনুবাদ হয়েছে; Laravel feature test চালানো বাকি। অন্যান্য dialogs ও server flash messages বাকি।
4. অর্ডার, shipping, payment ও checkout fields; status এবং কার্যক্রম পরীক্ষা। **চলমান:** অর্ডার তালিকা, ফিল্টার, bulk status, delete confirmation, বিস্তারিত drawer, courier/SMS dialogs এবং shipping ও payment methods এবং checkout fields পেজ এবং checkout field settings-এর validation/সফলতার server বার্তা অনূদিত; Laravel feature test চালানো বাকি। shipping ও payment methods-এর server validation ও flash বার্তাও অনূদিত; Laravel feature test চালানো বাকি। অর্ডারের transition request ও bulk delete validation এবং deletion server বার্তা অনূদিত; status transition-এর সফলতা ও ব্যর্থতার server বার্তাও অনূদিত; কুরিয়ার dispatch/track-এর নিজস্ব server বার্তা ও validation অনূদিত; provider-এর নিজস্ব বার্তা অপরিবর্তিত। SMS-এর server বার্তা ও Laravel feature যাচাই বাকি।
5. landing pages ও builder (উভয় AI mode, সব block controls, dialogs ও responsive preview সহ)।
6. settings, tracking, appearance, sliders ও policy pages; login ও অন্যান্য admin shared components।
7. সার্ভারের validation/flash message ও date formatting পর্যালোচনা, অনুপস্থিত অনুবাদ চিহ্নিতকরণ, keyboard/screen-reader ও বাস্তব মোবাইল ব্রাউজার পরীক্ষা।

Sidebar, Dashboard, ক্যাটাগরি, মিডিয়া, পণ্য পেজের মূল লেখা ও অর্ডার তালিকা, বিস্তারিত drawer ও courier/SMS dialogs অনূদিত; অন্যান্য dialogs ও পেজের অনুবাদ বাকি। অনুবাদ পর্যায়ক্রমে যুক্ত না হওয়া পর্যন্ত নির্বাচিত ভাষা সত্ত্বেও সেসব অংশে মূল ভাষা থাকবে। সার্ভারে সংরক্ষিত user-generated content স্বয়ংক্রিয়ভাবে অনুবাদ করা হবে না।
