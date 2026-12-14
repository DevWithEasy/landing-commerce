import { Play } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useState } from 'react';
import type { BlockStyles, VideoBlockProps } from '@/types/builder';

export interface VideoBlockComponentProps {
    props: VideoBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

const YT_REGEX =
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|live\/|watch\?v=|watch\?.+&v=))([\w-]{11})/;

const VIMEO_REGEX =
    /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|)(\d+)/;

function extractYoutubeId(rawUrl: string): string | null {
    const match = (rawUrl || '').trim().match(YT_REGEX);
    return match ? match[1] : null;
}

function getEmbedUrl(rawUrl: string): string {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) return '';

    const ytId = extractYoutubeId(trimmed);
    if (ytId) {
        return `https://www.youtube-nocookie.com/embed/${ytId}?rel=0`;
    }

    const vimeoMatch = trimmed.match(VIMEO_REGEX);
    if (vimeoMatch) {
        return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }

    if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
        return trimmed;
    }

    return '';
}

export function VideoBlock({ props, styles = {}, isEditor = false }: VideoBlockComponentProps) {
    const [facadePlaying, setFacadePlaying] = useState(false);

    const inlineStyles: CSSProperties = {
        backgroundColor: styles.backgroundColor,
        background: styles.background,
        color: styles.color,
        paddingTop: styles.paddingTop,
        paddingBottom: styles.paddingBottom,
        paddingLeft: styles.paddingLeft,
        paddingRight: styles.paddingRight,
        marginTop: styles.marginTop,
        marginBottom: styles.marginBottom,
        minHeight: styles.minHeight,
        borderRadius: styles.borderRadius,
        maxWidth: styles.maxWidth,
        boxShadow: styles.boxShadow,
        borderWidth: styles.borderWidth,
        borderStyle: styles.borderStyle,
        borderColor: styles.borderColor,
        textAlign: styles.textAlign,
        fontSize: styles.fontSize,
        fontWeight: styles.fontWeight,
    };

    const isVertical = props.aspectRatio === '9:16';
    const aspectRatioClass =
        props.aspectRatio === '9:16'
            ? 'aspect-[9/16]'
            : props.aspectRatio === '4:3'
              ? 'aspect-4/3'
              : props.aspectRatio === '1:1'
                ? 'aspect-square'
                : 'aspect-video';

    const embedUrl = getEmbedUrl(props.videoUrl);
    const ytId = extractYoutubeId(props.videoUrl);
    const posterSrc =
        (props.posterUrl || '').trim() ||
        (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '');
    const playButtonColor = props.playButtonColor || '#dc2626';
    const useFacade = Boolean(props.useFacade) || Boolean((props.posterUrl || '').trim());

    const autoplayEmbedUrl = embedUrl
        ? `${embedUrl}${embedUrl.includes('?') ? '&' : '?'}autoplay=1`
        : '';

    return (
        <section style={inlineStyles} className="lc-block-root w-full py-10">
            <div className="w-full max-w-7xl mx-auto px-4 @min-[640px]:px-6 @min-[1024px]:px-8 [.lc-container_&]:max-w-none [.lc-container_&]:px-0 [.lc-grid_&]:max-w-none [.lc-grid_&]:px-0">
                <div className={isVertical ? 'max-w-[380px] mx-auto w-full' : 'w-full'}>
                    <div
                        data-lc-el="video"
                        className={`relative w-full rounded-2xl overflow-hidden shadow-2xl bg-slate-950 border border-gray-800 ${aspectRatioClass}`}
                    >
                        {isEditor ? (
                            <div className="relative w-full h-full flex flex-col items-center justify-center text-white bg-slate-900 p-6 text-center">
                                {posterSrc && (
                                    <img
                                        src={posterSrc}
                                        alt={props.caption || 'Video preview'}
                                        className="absolute inset-0 w-full h-full object-cover opacity-60"
                                    />
                                )}
                                <div className="relative z-10 flex flex-col items-center">
                                    <div
                                        style={{ backgroundColor: playButtonColor }}
                                        className="w-16 h-16 rounded-full text-white flex items-center justify-center mb-3 shadow-xl ring-4 ring-white/25"
                                    >
                                        <Play className="w-7 h-7 fill-current ml-1" />
                                    </div>
                                    <span className="font-semibold text-sm bg-black/55 backdrop-blur-xs px-3 py-1 rounded-full">
                                        {isVertical ? 'Vertical Reel / Shorts Preview' : 'Video Player Preview'}
                                    </span>
                                    {!posterSrc && (
                                        <span className="text-xs text-slate-300 mt-1.5 max-w-sm truncate">
                                            {props.videoUrl ||
                                                'Enter a YouTube, Shorts, or Vimeo URL in the inspector'}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ) : embedUrl ? (
                            useFacade && !facadePlaying ? (
                                <button
                                    type="button"
                                    onClick={() => setFacadePlaying(true)}
                                    aria-label={props.caption || 'Play video'}
                                    className="group relative w-full h-full flex items-center justify-center bg-slate-950 cursor-pointer"
                                >
                                    {posterSrc && (
                                        <img
                                            src={posterSrc}
                                            alt={props.caption || 'Video thumbnail'}
                                            loading="lazy"
                                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-85"
                                        />
                                    )}
                                    <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition-colors" />
                                    <span
                                        style={{ backgroundColor: playButtonColor }}
                                        className="relative z-10 w-16 h-16 @min-[640px]:w-20 @min-[640px]:h-20 rounded-full text-white flex items-center justify-center shadow-2xl ring-4 ring-white/30 transition-transform duration-200 group-hover:scale-110"
                                    >
                                        <Play className="w-8 h-8 fill-current ml-1" />
                                    </span>
                                </button>
                            ) : (
                                <iframe
                                    src={facadePlaying ? autoplayEmbedUrl : embedUrl}
                                    title={props.caption || 'Product Video Showcase'}
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    className="w-full h-full border-0"
                                />
                            )
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-500">
                                <span>No video URL configured</span>
                            </div>
                        )}
                    </div>

                    {props.caption && (
                        <p
                            data-lc-el="caption"
                            className="mt-3 text-center text-sm text-slate-600 font-medium"
                        >
                            {props.caption}
                        </p>
                    )}
                </div>
            </div>
        </section>
    );
}
