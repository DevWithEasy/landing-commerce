import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Copy, Download, ExternalLink, ImagePlus, Trash2, X } from 'lucide-react';
import { SafeImage } from '@/Shared/SafeImage';
import { useAdminDialogFocus } from '@/Shared/useAdminDialogFocus';
import type { MediaLibraryItem } from '@/types';

interface MediaDetailsProps {
    item: MediaLibraryItem;
    typeLabel: string;
    sourceLabel: string;
    dateLabel: string;
    bn: boolean;
    copied: boolean;
    onCopy: () => void;
    onDelete: () => void;
    onClose: () => void;
    onPrevious?: () => void;
    onNext?: () => void;
}

const ACTION = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50';
const STEP = 'absolute top-1/2 -translate-y-1/2 rounded-full bg-white p-2 text-gray-700 shadow-md hover:text-gray-900 disabled:opacity-40';

/** Full preview, link and actions for one image in the media library. */
export function MediaDetails({ item, typeLabel, sourceLabel, dateLabel, bn, copied, onCopy, onDelete, onClose, onPrevious, onNext }: MediaDetailsProps) {
    const dialog = useAdminDialogFocus(true, onClose);
    const [size, setSize] = useState<{ key: string; width: number; height: number } | null>(null);
    const number = (value: number) => value.toLocaleString(bn ? 'bn-BD' : 'en-IN', { useGrouping: false });
    const rows: Array<[string, string]> = [
        [bn ? 'ফাইলের নাম' : 'File name', item.name],
        [bn ? 'ধরন' : 'Type', item.is_primary ? `${typeLabel} (${bn ? 'প্রধান' : 'Primary'})` : typeLabel],
        [bn ? 'কোথায় আছে' : 'Source', sourceLabel],
        [bn ? 'মাপ' : 'Dimensions', size?.key === item.key ? `${number(size.width)} × ${number(size.height)} px` : ''],
        [bn ? 'যোগ হয়েছে' : 'Added', dateLabel],
        [bn ? 'ছবির বর্ণনা' : 'Alt text', item.alt_text ?? ''],
    ];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
            <div className="absolute inset-0 bg-gray-900/60" onClick={onClose} />
            <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="media-details-title" className="relative flex max-h-full w-full max-w-4xl flex-col overflow-y-auto rounded-2xl bg-white shadow-xl md:grid md:grid-cols-5 md:overflow-hidden">
                <div className="relative flex h-64 shrink-0 items-center justify-center bg-gray-100 sm:h-80 md:col-span-3 md:h-auto md:min-h-[28rem]">
                    <SafeImage
                        key={item.key}
                        src={item.url}
                        alt={item.alt_text || item.name}
                        className="absolute inset-0 h-full w-full object-contain"
                        fallbackIcon={<ImagePlus className="h-8 w-8" />}
                        fallbackText={bn ? 'ছবি পাওয়া যাচ্ছে না' : 'Image unavailable'}
                        onLoad={(event) => setSize({ key: item.key, width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
                    />
                    <button type="button" onClick={onPrevious} disabled={!onPrevious} aria-label={bn ? 'আগের ছবি' : 'Previous image'} className={`${STEP} left-3`}><ChevronLeft className="h-5 w-5" /></button>
                    <button type="button" onClick={onNext} disabled={!onNext} aria-label={bn ? 'পরের ছবি' : 'Next image'} className={`${STEP} right-3`}><ChevronRight className="h-5 w-5" /></button>
                </div>

                <div className="flex min-w-0 flex-col gap-5 p-5 md:col-span-2 md:max-h-[85vh] md:overflow-y-auto">
                    <div className="flex items-center justify-between gap-3">
                        <h3 id="media-details-title" className="text-base font-semibold text-gray-900">{bn ? 'ছবির বিস্তারিত' : 'Image details'}</h3>
                        <button type="button" onClick={onClose} aria-label={bn ? 'বন্ধ করুন' : 'Close'} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"><X className="h-5 w-5" /></button>
                    </div>

                    <div>
                        <label htmlFor="media-details-link" className="text-xs font-medium text-gray-500">{bn ? 'ছবির লিংক' : 'Image link'}</label>
                        <input id="media-details-link" readOnly value={item.url} onFocus={(event) => event.currentTarget.select()} className="mt-1 h-10 w-full truncate rounded-lg border border-gray-200 bg-gray-50 px-3 text-xs text-gray-700" />
                        <button type="button" onClick={onCopy} className={`mt-2 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-white ${copied ? 'bg-emerald-700' : 'bg-primary-600 hover:bg-primary-700'}`}>
                            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            {copied ? (bn ? 'কপি হয়েছে!' : 'Copied!') : (bn ? 'লিংক কপি করুন' : 'Copy Link')}
                        </button>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                            <a href={item.url} target="_blank" rel="noopener noreferrer" className={ACTION}><ExternalLink className="h-4 w-4" />{bn ? 'নতুন ট্যাবে' : 'Open'}</a>
                            <a href={item.url} download={item.name} className={ACTION}><Download className="h-4 w-4" />{bn ? 'ডাউনলোড' : 'Download'}</a>
                        </div>
                    </div>

                    <dl className="space-y-3 text-sm">
                        {rows.filter(([, value]) => value).map(([label, value]) => (
                            <div key={label}>
                                <dt className="text-xs text-gray-500">{label}</dt>
                                <dd className="mt-0.5 break-words font-medium text-gray-900">{value}</dd>
                            </div>
                        ))}
                    </dl>

                    <button type="button" onClick={onDelete} className="mt-auto inline-flex shrink-0 min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium text-red-700 hover:bg-red-50">
                        <Trash2 className="h-4 w-4" />{bn ? 'এই ছবি মুছুন' : 'Delete this image'}
                    </button>
                </div>
            </div>
        </div>
    );
}
