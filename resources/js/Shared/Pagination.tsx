import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationLink } from '@/types';

export interface PaginationProps {
    links: PaginationLink[];
    from: number | null;
    to: number | null;
    total: number;
    language?: 'en' | 'bn';
    resultLabel?: string;
}

export function Pagination({ links, from, to, total, language = 'en', resultLabel }: PaginationProps) {
    const bn = language === 'bn';
    if (links.length <= 3) {
        return null;
    }

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
            <div className="text-xs sm:text-sm text-gray-500">
                {from && to ? (
                    <span>
                        {bn ? 'দেখানো হচ্ছে' : 'Showing'} <span className="font-semibold text-gray-800">{from}–{to}</span> {bn ? 'মোট' : 'of'}{' '}
                        <span className="font-semibold text-gray-800">{total}</span> {resultLabel ?? (bn ? 'টি ফলাফল' : 'products')}
                    </span>
                ) : (
                    <span>{bn ? 'কোনো ফলাফল পাওয়া যায়নি' : 'No results found'}</span>
                )}
            </div>

            <nav className="inline-flex items-center gap-1.5" aria-label={bn ? 'পৃষ্ঠা নির্বাচন' : 'Pagination'}>
                {links.map((link, index) => {
                    const isPrev = link.label.includes('Previous') || link.label.includes('&laquo;');
                    const isNext = link.label.includes('Next') || link.label.includes('&raquo;');
                    const cleanLabel = link.label
                        .replace('&laquo; Previous', '')
                        .replace('Next &raquo;', '')
                        .replace('&laquo;', '')
                        .replace('&raquo;', '')
                        .trim();

                    const content = isPrev ? (
                        <ChevronLeft className="w-4 h-4" />
                    ) : isNext ? (
                        <ChevronRight className="w-4 h-4" />
                    ) : (
                        cleanLabel
                    );

                    if (!link.url) {
                        return (
                            <span
                                key={index}
                                className="inline-flex items-center justify-center min-w-[34px] h-[34px] px-2.5 text-xs font-medium text-gray-300 bg-white border border-stone-200 rounded-lg cursor-not-allowed select-none"
                            >
                                {content}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={index}
                            href={link.url}
                            preserveScroll
                            preserveState
                            className={`inline-flex items-center justify-center min-w-[34px] h-[34px] px-2.5 text-xs font-semibold rounded-lg border transition-colors ${
                                link.active
                                    ? 'bg-cta border-highlight text-cta-text shadow-xs'
                                    : 'bg-white border-stone-200 text-gray-700 hover:bg-page hover:border-stone-300'
                            }`}
                        >
                            {content}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
