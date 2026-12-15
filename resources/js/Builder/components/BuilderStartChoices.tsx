import { LayoutTemplate, MousePointer2, Sparkles } from 'lucide-react';
import { useAdminLanguage } from '@/Shared/i18n/adminLanguage';

export interface BuilderStartChoicesProps {
    onTemplates: () => void;
    onAi: () => void;
    onBlank: () => void;
}

/** Editor-only choices: no page content changes until the user makes a choice. */
export function BuilderStartChoices({ onTemplates, onAi, onBlank }: BuilderStartChoicesProps) {
    const bn = useAdminLanguage() === 'bn';
    return <div className="mx-auto w-full max-w-3xl text-left" aria-labelledby="builder-start-title">
        <div className="mb-5 text-center">
            <h2 id="builder-start-title" className="text-xl font-bold text-slate-900">{bn ? 'আপনার পেজ কীভাবে শুরু করবেন?' : 'How would you like to start your page?'}</h2>
            <p className="mt-2 text-sm text-slate-600">{bn ? 'যেকোনো পথ বেছে নিন। পরে বেছে নেওয়া ডিজাইন পর্যালোচনা ও পরিবর্তন করতে পারবেন।' : 'Choose any starting point. You can review and change your design later.'}</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button type="button" onClick={onTemplates} className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-primary-400 focus-visible:outline-2 focus-visible:outline-primary-600">
                <LayoutTemplate aria-hidden="true" className="mb-3 h-6 w-6 text-primary-600" /><span className="block text-sm font-bold text-slate-900">{bn ? 'টেমপ্লেট দিয়ে শুরু' : 'Start with a template'}</span><span className="mt-1 block text-xs leading-relaxed text-slate-600">{bn ? 'তৈরি পেজ বেছে নিয়ে নিজের তথ্য বসান।' : 'Choose a ready-made page and add your own information.'}</span>
            </button>
            <button type="button" onClick={onAi} className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-violet-400 focus-visible:outline-2 focus-visible:outline-violet-600">
                <Sparkles aria-hidden="true" className="mb-3 h-6 w-6 text-violet-600" /><span className="block text-sm font-bold text-slate-900">{bn ? 'AI দিয়ে ডিজাইন' : 'Design with AI'}</span><span className="mt-1 block text-xs leading-relaxed text-slate-600">{bn ? 'HTML/CSS অথবা সম্পাদনাযোগ্য ব্লক তৈরি ও যাচাই করুন।' : 'Generate and review HTML/CSS or editable blocks.'}</span>
            </button>
            <button type="button" onClick={onBlank} className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-primary-400 focus-visible:outline-2 focus-visible:outline-primary-600">
                <MousePointer2 aria-hidden="true" className="mb-3 h-6 w-6 text-slate-600" /><span className="block text-sm font-bold text-slate-900">{bn ? 'খালি পেজ' : 'Blank page'}</span><span className="mt-1 block text-xs leading-relaxed text-slate-600">{bn ? 'নিজেই বাম পাশ থেকে সেকশন বা ব্লক যোগ করুন।' : 'Add sections or blocks yourself from the left panel.'}</span>
            </button>
        </div>
        <p className="mt-4 text-center text-xs text-slate-500">{bn ? 'ব্লক যোগ করে লেখা ও ছবি বদলান → খসড়া সংরক্ষণ করুন → মোবাইল প্রিভিউ দেখুন → প্রকাশের চেকলিস্ট থেকে প্রকাশ করুন। টেমপ্লেট ও AI-এর তথ্য নিজের বাস্তব তথ্য দিয়ে যাচাই করুন।' : 'Add blocks and edit text and images → save a draft → review the mobile preview → publish from the checklist. Verify template and AI content against your actual business information.'}</p>
    </div>;
}
