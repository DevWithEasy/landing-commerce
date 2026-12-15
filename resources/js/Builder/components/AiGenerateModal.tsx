import {
    AlertTriangle,
    CheckCircle2,
    ExternalLink,
    ImagePlus,
    Loader2,
    Plus,
    RefreshCw,
    Sparkles,
    Trash2,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ClipboardEvent, DragEvent } from 'react';
import { renderAstBlock } from '../blocks';
import type { Block, BuilderAiConfig } from '@/types/builder';

export interface AiGenerateModalProps {
    isOpen: boolean;
    onClose: () => void;
    onInsert: (blocks: Block[]) => string | void;
    landingPageId: number;
    aiConfig: BuilderAiConfig;
}

function countBlocks(blocks: Block[]): number {
    return blocks.reduce((total, block) => total + 1 + countBlocks(block.children ?? []), 0);
}

interface GenerateDesignResponse {
    success?: boolean;
    message?: string;
    blocks?: Block[];
    count?: number;
    errors?: Record<string, string[]>;
}

export function AiGenerateModal({
    isOpen,
    onClose,
    onInsert,
    landingPageId,
    aiConfig,
}: AiGenerateModalProps) {
    const [prompt, setPrompt] = useState('');
    const [mode, setMode] = useState<'html' | 'blocks'>('html');
    const [blocks, setBlocks] = useState<Block[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [referenceFile, setReferenceFile] = useState<File | null>(null);
    const [referencePreviewUrl, setReferencePreviewUrl] = useState<string | null>(null);
    const [isDraggingImage, setIsDraggingImage] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const requestIdRef = useRef(0);
    const dialogRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useEffect(() => {
        if (!isOpen) return;
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        closeRef.current?.focus();
        const key = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                requestIdRef.current += 1;
                abortRef.current?.abort();
                abortRef.current = null;
                setIsGenerating(false);
                onCloseRef.current();
                return;
            }
            if (event.key !== 'Tab' || !dialogRef.current) return;
            const controls = [...dialogRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])')]
                .filter(element => !element.closest('[hidden]') && element.getAttribute('aria-hidden') !== 'true' && !(element instanceof HTMLInputElement && element.type === 'hidden'));
            if (!controls.length) return;
            const index = controls.indexOf(document.activeElement as HTMLElement);
            if (event.shiftKey && index <= 0) { event.preventDefault(); controls[controls.length - 1].focus(); }
            else if (!event.shiftKey && (index < 0 || index === controls.length - 1)) { event.preventDefault(); controls[0].focus(); }
        };
        document.addEventListener('keydown', key);
        return () => { document.removeEventListener('keydown', key); if (previous?.isConnected) previous.focus(); };
    }, [isOpen]);


    useEffect(() => {
        if (!referenceFile) {
            setReferencePreviewUrl(null);
            return;
        }
        const objectUrl = URL.createObjectURL(referenceFile);
        setReferencePreviewUrl(objectUrl);
        return () => {
            URL.revokeObjectURL(objectUrl);
        };
    }, [referenceFile]);

    const attachReferenceImage = (file: File | null | undefined) => {
        if (!file) return;
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            setError('শুধু JPEG, PNG বা WebP ছবি ব্যবহার করুন।');
            return;
        }
        if (file.size > 4 * 1024 * 1024) {
            setError('ছবির আকার সর্বোচ্চ ৪ MB হতে হবে।');
            return;
        }
        setError(null);
        setReferenceFile(file);
    };

    const clearReferenceImage = () => {
        setReferenceFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handlePaste = (event: ClipboardEvent<HTMLElement>) => {
        const items = event.clipboardData?.items;
        if (!items) return;
        for (const item of Array.from(items)) {
            if (item.type.startsWith('image/')) {
                const pastedFile = item.getAsFile();
                if (pastedFile) {
                    event.preventDefault();
                    attachReferenceImage(pastedFile);
                    return;
                }
            }
        }
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDraggingImage(false);
        const droppedFile = event.dataTransfer.files?.[0];
        if (droppedFile) {
            attachReferenceImage(droppedFile);
        }
    };

    useEffect(() => {
        if (!isGenerating) {
            setElapsedSeconds(0);
            return;
        }

        const startedAt = Date.now();
        const timer = window.setInterval(() => {
            setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
        }, 1000);

        return () => {
            window.clearInterval(timer);
        };
    }, [isGenerating]);

    useEffect(() => {
        if (!isOpen) {
            abortRef.current?.abort();
            abortRef.current = null;
            requestIdRef.current += 1;
            setIsGenerating(false);
        } else {
            setError(null);
        }
    }, [isOpen]);

    useEffect(
        () => () => {
            abortRef.current?.abort();
        },
        []
    );

    if (!isOpen) return null;

    const isReady = aiConfig.configured && aiConfig.enabled;
    const canGenerate = isReady && prompt.trim().length >= 5 && !isGenerating;
    const canInsert = blocks.length > 0 && !isGenerating;

    const cancelGeneration = () => {
        requestIdRef.current += 1;
        abortRef.current?.abort();
        abortRef.current = null;
        setIsGenerating(false);
    };

    const handleClose = () => {
        cancelGeneration();
        onClose();
    };

    const handleGenerate = async (promptText: string = prompt) => {
        const cleanPrompt = promptText.trim();

        if (!aiConfig.configured) {
            setError('প্রথমে AI Settings-এ Gemini API key যোগ করুন।');
            return;
        }

        if (!aiConfig.enabled) {
            setError('প্রথমে AI Settings-এ AI generation চালু করুন।');
            return;
        }

        if (cleanPrompt.length < 5) {
            setError('কেমন ডিজাইন চান অন্তত ৫টি অক্ষরে লিখুন।');
            return;
        }

        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const requestId = requestIdRef.current + 1;
        requestIdRef.current = requestId;

        setIsGenerating(true);
        setError(null);
        setBlocks([]);

        try {
            const csrfToken =
                (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content ||
                '';

            let response: Response;
            if (referenceFile) {
                const formData = new FormData();
                formData.append('prompt', cleanPrompt);
                formData.append('landing_page_id', String(landingPageId));
                formData.append('mode', mode);
                formData.append('reference_image', referenceFile);

                response = await fetch('/admin/ai/generate-design', {
                    method: 'POST',
                    headers: {
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                    },
                    body: formData,
                    signal: controller.signal,
                });
            } else {
                response = await fetch('/admin/ai/generate-design', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                    },
                    body: JSON.stringify({
                        prompt: cleanPrompt,
                        landing_page_id: landingPageId,
                        mode,
                    }),
                    signal: controller.signal,
                });
            }

            let data: GenerateDesignResponse = {};
            try {
                data = (await response.json()) as GenerateDesignResponse;
            } catch {
                data = {};
            }

            if (requestIdRef.current !== requestId) return;

            if (!response.ok || !data.success) {
                const firstValidationError = data.errors
                    ? Object.values(data.errors).flat()[0]
                    : undefined;

                setError(
                    firstValidationError ||
                        data.message ||
                        'The design could not be generated. Please try again.'
                );
                return;
            }

            if (!Array.isArray(data.blocks) || data.blocks.length === 0) {
                setError('কোনো ডিজাইন পাওয়া যায়নি। অন্যভাবে লিখে আবার চেষ্টা করুন।');
                return;
            }

            setBlocks(data.blocks);
        } catch (caught) {
            if (caught instanceof DOMException && caught.name === 'AbortError') return;
            if (requestIdRef.current !== requestId) return;
            setError('ডিজাইন তৈরি করা যায়নি। ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।');
        } finally {
            if (requestIdRef.current === requestId) {
                setIsGenerating(false);
            }
        }
    };

    const handleInsert = () => {
        if (!canInsert) return;
        const problem = onInsert(blocks);
        if (problem) setError(problem);
    };

    return (
        <div
            ref={dialogRef}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-designer-title"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) handleClose();
            }}
        >
            <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
                    <div className="flex items-center space-x-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-sm">
                            <Sparkles className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 id="ai-designer-title" className="text-sm font-bold text-gray-900">
                                AI দিয়ে ডিজাইন তৈরি
                            </h2>
                            <p className="text-xs text-gray-500">
                                HTML/CSS বা আলাদাভাবে সম্পাদনাযোগ্য block বেছে নিন · যোগ করার আগে দেখুন
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        ref={closeRef}
                        aria-label="AI ডিজাইনার বন্ধ করুন"
                        onClick={handleClose}
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                        title="Close AI designer"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="grid flex-1 grid-cols-1 gap-0 overflow-y-auto lg:grid-cols-2">
                    <div className="space-y-4 border-b border-gray-200 p-5 lg:border-b-0 lg:border-r">
                        {!aiConfig.configured && (
                            <div className="flex items-start space-x-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                <div>
                                    <p className="font-semibold">Gemini API key প্রয়োজন</p>
                                    <p className="mt-0.5 leading-relaxed">
                                        AI Settings-এ আপনার Google AI Studio key যোগ করুন। এতে পুরোনো পেজ বা block বদলাবে না।
                                    </p>
                                    <a
                                        href="/admin/settings"
                                        className="mt-1.5 inline-flex items-center font-semibold text-amber-800 underline"
                                    >
                                        AI Settings খুলুন
                                        <ExternalLink className="ml-1 h-3 w-3" />
                                    </a>
                                </div>
                            </div>
                        )}

                        {aiConfig.configured && !aiConfig.enabled && (
                            <div className="flex items-start space-x-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                <div>
                                    <p className="font-semibold">AI generation বন্ধ আছে</p>
                                    <p className="mt-0.5 leading-relaxed">
                                        ব্যবহার করতে AI Settings-এ AI generation চালু করুন।
                                    </p>
                                    <a
                                        href="/admin/settings"
                                        className="mt-1.5 inline-flex items-center font-semibold text-amber-800 underline"
                                    >
                                        AI Settings খুলুন
                                        <ExternalLink className="ml-1 h-3 w-3" />
                                    </a>
                                </div>
                            </div>
                        )}

                        <fieldset disabled={isGenerating}>
                            <legend className="mb-2 text-xs font-semibold text-gray-700">ডিজাইনের ধরন</legend>
                            <div className="grid grid-cols-2 gap-2">
                                {([
                                    ['html', 'HTML + CSS', 'একটি কাস্টম কোড ব্লক'],
                                    ['blocks', 'Editable blocks', 'প্রতিটি অংশ আলাদাভাবে সম্পাদনা করুন'],
                                ] as const).map(([value, label, description]) => (
                                    <label key={value} className={`cursor-pointer rounded-xl border p-3 ${mode === value ? 'border-violet-500 bg-violet-50' : 'border-gray-200 bg-white'}`}>
                                        <input type="radio" name="ai-design-mode" value={value} checked={mode === value}
                                            onChange={() => { setMode(value); setBlocks([]); setError(null); }} className="mr-2 text-violet-600" />
                                        <span className="text-xs font-bold text-gray-800">{label}</span>
                                        <span className="mt-1 block text-[11px] text-gray-500">{description}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        <div>
                            <label
                                htmlFor="ai-design-prompt"
                                className="mb-1.5 block text-xs font-semibold text-gray-700"
                            >
                                কেমন ডিজাইন চান লিখুন
                            </label>
                            <textarea
                                id="ai-design-prompt"
                                value={prompt}
                                onChange={(event) => setPrompt(event.target.value)}
                                onPaste={handlePaste}
                                maxLength={2000}
                                rows={6}
                                placeholder="Example: Create a product hero section like the attached reference image with my product title, features, price, and COD button. (Tip: you can press Ctrl+V here to paste a reference screenshot!)"
                                className="w-full resize-y rounded-xl border border-gray-300 px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary-500 focus:ring-primary-500"
                            />
                            <div className="mt-1 flex items-center justify-between text-[11px] text-gray-400">
                                <span>পণ্যের তথ্য ও ডিজাইনের নির্দেশনা লিখুন · Ctrl+V দিয়ে ছবি যোগ করা যায়</span>
                                <span>{prompt.length}/2000</span>
                            </div>
                        </div>

                        <div>
                            <div className="mb-1.5 flex items-center justify-between">
                                <label
                                    htmlFor="ai-reference-image"
                                    className="block text-xs font-semibold text-gray-700"
                                >
                                    নমুনা ডিজাইনের ছবি{' '}
                                    <span className="font-normal text-gray-400">(ঐচ্ছিক)</span>
                                </label>
                                {referenceFile && (
                                    <button
                                        type="button"
                                        onClick={clearReferenceImage}
                                        disabled={isGenerating}
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
                                    >
                                        <Trash2 className="h-3 w-3" />
                                        Remove
                                    </button>
                                )}
                            </div>
                            <input
                                ref={fileInputRef}
                                id="ai-reference-image"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                disabled={isGenerating}
                                onChange={(event) => {
                                    attachReferenceImage(event.target.files?.[0]);
                                }}
                                className="sr-only focus:not-sr-only focus:block focus:rounded focus:ring-2 focus:ring-violet-600"
                            />
                            {referencePreviewUrl ? (
                                <div className="flex items-center gap-3 rounded-xl border border-violet-200 bg-violet-50/50 p-2.5">
                                    <img
                                        src={referencePreviewUrl}
                                        alt="Reference design preview"
                                        className="h-16 w-24 shrink-0 rounded-lg border border-gray-200 object-cover bg-white"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-semibold text-gray-800">
                                            {referenceFile?.name || 'Pasted reference image'}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-gray-500">
                                            AI will match this layout, colors &amp; hierarchy using
                                            your prompt copy.
                                        </p>
                                        <button
                                            type="button"
                                            disabled={isGenerating}
                                            onClick={() => fileInputRef.current?.click()}
                                            className="mt-1 text-[11px] font-semibold text-violet-700 underline hover:text-violet-800"
                                        >
                                            Change image
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div
                                    role="button"
                                    tabIndex={isGenerating ? -1 : 0}
                                    aria-disabled={isGenerating}
                                    onClick={() => !isGenerating && fileInputRef.current?.click()}
                                    onKeyDown={(event) => {
                                        if (
                                            !isGenerating &&
                                            (event.key === 'Enter' || event.key === ' ')
                                        ) {
                                            event.preventDefault();
                                            fileInputRef.current?.click();
                                        }
                                    }}
                                    onDragOver={(event) => {
                                        event.preventDefault();
                                        setIsDraggingImage(true);
                                    }}
                                    onDragLeave={() => setIsDraggingImage(false)}
                                    onDrop={handleDrop}
                                    onPaste={handlePaste}
                                    className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed px-3.5 py-3 transition ${
                                        isDraggingImage
                                            ? 'border-violet-500 bg-violet-50'
                                            : 'border-gray-300 bg-gray-50/70 hover:border-violet-400 hover:bg-violet-50/40'
                                    }`}
                                >
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-violet-600 shadow-xs border border-gray-200">
                                        <ImagePlus className="h-4 w-4" />
                                    </div>
                                    <div className="text-left">
                                        <p className="text-xs font-semibold text-gray-700">
                                            নমুনা ছবি বেছে নিন, টেনে আনুন বা Ctrl+V চাপুন
                                        </p>
                                        <p className="text-[11px] text-gray-400">
                                            PNG, JPG বা WebP, সর্বোচ্চ ৪ MB · উভয় ডিজাইন ধরনে ব্যবহারযোগ্য
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {error && (
                            <div role="alert" className="flex items-start space-x-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                <span className="leading-relaxed">{error}</span>
                            </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                            {isGenerating ? (
                                <>
                                    <button
                                        type="button"
                                        className="inline-flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-bold text-white opacity-80"
                                        disabled
                                    >
                                        <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                                        {elapsedSeconds > 0
                                            ? `Generating and validating... (${elapsedSeconds}s)`
                                            : 'Generating and validating...'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={cancelGeneration}
                                        className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                                    >
                                        Cancel
                                    </button>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => void handleGenerate()}
                                    disabled={!canGenerate}
                                    className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:from-violet-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {blocks.length > 0 ? (
                                        <>
                                            <RefreshCw className="mr-1.5 h-4 w-4" />
                                            Regenerate
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles className="mr-1.5 h-4 w-4" />
                                            ডিজাইন তৈরি করুন
                                        </>
                                    )}
                                </button>
                            )}

                            {blocks.length > 0 && !isGenerating && (
                                <button
                                    type="button"
                                    onClick={handleInsert}
                                    className="inline-flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Plus className="mr-1.5 h-4 w-4" />
                                    পেজে যোগ করুন
                                </button>
                            )}
                        </div>

                        <div className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
                            {mode === 'html'
                                ? 'AI HTML and CSS are sanitized, scoped and validated before preview.'
                                : 'Generated native blocks are validated before preview. Select blocks on the canvas to edit them. Add real products, media, reviews and deadlines yourself; review all claims before publishing.'}
                        </div>
                    </div>

                    <div className="min-h-[320px] bg-slate-100 p-4 sm:p-5">
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500">
                                প্রিভিউ
                            </h3>
                            {blocks.length > 0 && (
                                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                    <CheckCircle2 className="mr-1 h-3 w-3" />
                                    Validated · {mode === 'html' ? '1 Custom HTML / CSS block' : `${countBlocks(blocks)} editable blocks`}
                                </span>
                            )}
                        </div>

                        {blocks.length > 0 ? (
                            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                                {blocks.map((block) => (
                                    <div key={block.id}>{renderAstBlock(block, true)}</div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-white/70 p-8 text-center">
                                <Sparkles className="mb-2 h-8 w-8 text-violet-300" />
                                <p className="text-xs font-semibold text-gray-600">
                                    তৈরি ডিজাইন এখানে দেখা যাবে
                                </p>
                                <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-gray-400">
                                    প্রিভিউ দেখে পেজে যোগ না করা পর্যন্ত বিদ্যমান পেজ বদলাবে না।
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
