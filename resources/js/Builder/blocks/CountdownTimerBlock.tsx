import { Flame } from 'lucide-react';
import type { CSSProperties } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { BlockStyles, CountdownTimerBlockProps } from '@/types/builder';

export interface CountdownTimerBlockComponentProps {
    props: CountdownTimerBlockProps;
    styles?: BlockStyles;
    isEditor?: boolean;
}

interface TimeRemaining {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isExpired: boolean;
}

function splitMilliseconds(difference: number, showDays: boolean): TimeRemaining {
    if (difference <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
    }

    const totalSeconds = Math.floor(difference / 1000);
    const days = showDays ? Math.floor(totalSeconds / 86400) : 0;
    const remainingAfterDays = showDays ? totalSeconds % 86400 : totalSeconds;
    const hours = Math.floor(remainingAfterDays / 3600);
    const minutes = Math.floor((remainingAfterDays % 3600) / 60);
    const seconds = remainingAfterDays % 60;

    return { days, hours, minutes, seconds, isExpired: false };
}

export function CountdownTimerBlock({
    props,
    styles = {},
    isEditor = false,
}: CountdownTimerBlockComponentProps) {
    const timerMode = props.timerMode === 'evergreen' ? 'evergreen' : 'fixed';
    const evergreenMinutes = Math.min(10080, Math.max(1, Number(props.evergreenMinutes ?? 120)));
    const showDays = props.showDays !== false;

    const evergreenEndRef = useRef<number | null>(null);

    const resolveEvergreenEnd = useCallback((): number => {
        const durationMs = evergreenMinutes * 60 * 1000;
        if (isEditor) {
            return Date.now() + durationMs;
        }
        const storageKey = `lc_evergreen_timer_${evergreenMinutes}`;
        try {
            const stored = window.localStorage.getItem(storageKey);
            if (stored) {
                const parsed = Number.parseInt(stored, 10);
                if (Number.isFinite(parsed) && parsed > Date.now()) {
                    return parsed;
                }
            }
            const nextEnd = Date.now() + durationMs;
            window.localStorage.setItem(storageKey, String(nextEnd));
            return nextEnd;
        } catch {
            return Date.now() + durationMs;
        }
    }, [evergreenMinutes, isEditor]);

    const calculateTimeRemaining = useCallback((): TimeRemaining => {
        if (timerMode === 'evergreen') {
            if (evergreenEndRef.current === null) {
                evergreenEndRef.current = resolveEvergreenEnd();
            }
            return splitMilliseconds(evergreenEndRef.current - Date.now(), showDays);
        }

        if (!props.targetDate) {
            return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: false };
        }

        const parsed = new Date(props.targetDate).getTime();
        if (Number.isNaN(parsed)) {
            return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: false };
        }

        return splitMilliseconds(parsed - Date.now(), showDays);
    }, [props.targetDate, resolveEvergreenEnd, showDays, timerMode]);

    const [timeLeft, setTimeLeft] = useState<TimeRemaining>(() => calculateTimeRemaining());

    useEffect(() => {
        if (timerMode === 'evergreen') {
            evergreenEndRef.current = resolveEvergreenEnd();
        }
        setTimeLeft(calculateTimeRemaining());

        const timer = setInterval(() => {
            setTimeLeft(calculateTimeRemaining());
        }, 1000);

        return () => clearInterval(timer);
    }, [calculateTimeRemaining, resolveEvergreenEnd, timerMode]);

    const accentColor = props.accentColor || 'var(--lc-primary, #e11d48)';
    const sectionBgColor = props.sectionBgColor || 'var(--lc-primary-soft, #fff1f2)';
    const boxBgColor = props.boxBgColor || '#ffffff';
    const boxTextColor = props.boxTextColor || accentColor;
    const labelColor = props.labelColor || `color-mix(in srgb, ${accentColor} 35%, #0f172a)`;
    const borderColor = props.borderColor || `color-mix(in srgb, ${accentColor} 26%, #ffffff)`;

    const inlineStyles: CSSProperties = {
        backgroundColor:
            styles.backgroundColor || (styles.background ? 'transparent' : sectionBgColor),
        background: styles.background,
        color: styles.color || labelColor,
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
        borderColor: styles.borderColor || borderColor,
        textAlign: styles.textAlign,
        fontSize: styles.fontSize,
        fontWeight: styles.fontWeight,
    };

    if (timeLeft.isExpired && props.expiryAction === 'hide' && !isEditor) {
        return null;
    }

    const daysLabel = props.daysLabel || 'Days';
    const hoursLabel = props.hoursLabel || 'Hours';
    const minutesLabel = props.minutesLabel || 'Minutes';
    const secondsLabel = props.secondsLabel || 'Seconds';
    const designVariant = (props.designVariant ?? '').trim();
    const isVariantSpacing = designVariant === 'clean-pill' || designVariant === 'flip-cards' || designVariant === 'dark-urgency';

    return (
        <section
            style={inlineStyles}
            className="lc-block-root w-full py-8 border-y transition-colors"
        >
            <div className="max-w-4xl mx-auto px-4 @min-[640px]:px-6 text-center">
                {timeLeft.isExpired && !isEditor ? (
                    <div className="font-bold text-lg" style={{ color: accentColor }}>
                        {props.expiryMessage || 'This limited time promotion has concluded.'}
                    </div>
                ) : (
                    <div>
                        <div
                            data-lc-el="headline"
                            style={{
                                color: accentColor,
                                borderColor,
                                backgroundColor: `color-mix(in srgb, ${accentColor} 12%, transparent)`,
                            }}
                            className="inline-flex items-center space-x-1.5 px-3.5 py-1 rounded-full border text-xs font-bold uppercase tracking-wider mb-3"
                        >
                            <Flame
                                className="w-4 h-4 animate-pulse shrink-0"
                                style={{ color: accentColor }}
                            />
                            <span>{props.headline || 'Urgent Limited Deal'}</span>
                        </div>

                        {props.urgencyText && (
                            <p
                                data-lc-el="urgency"
                                style={{ color: labelColor }}
                                className="text-sm font-semibold mb-4"
                            >
                                {props.urgencyText}
                            </p>
                        )}

                        <div className={`flex items-center justify-center ${isVariantSpacing ? 'gap-3 @min-[640px]:gap-5' : 'space-x-2 @min-[640px]:space-x-4'}`}>
                            {showDays && (
                                <>
                                    <TimeBox
                                        label={daysLabel}
                                        value={timeLeft.days}
                                        boxBgColor={boxBgColor}
                                        boxTextColor={boxTextColor}
                                        labelColor={labelColor}
                                        borderColor={borderColor}
                                        variant={designVariant}
                                    />
                                    <span
                                        className="text-2xl font-bold opacity-60"
                                        style={{ color: accentColor }}
                                    >
                                        :
                                    </span>
                                </>
                            )}
                            <TimeBox
                                label={hoursLabel}
                                value={timeLeft.hours}
                                boxBgColor={boxBgColor}
                                boxTextColor={boxTextColor}
                                labelColor={labelColor}
                                borderColor={borderColor}
                                variant={designVariant}
                            />
                            <span
                                className="text-2xl font-bold opacity-60"
                                style={{ color: accentColor }}
                            >
                                :
                            </span>
                            <TimeBox
                                label={minutesLabel}
                                value={timeLeft.minutes}
                                boxBgColor={boxBgColor}
                                boxTextColor={boxTextColor}
                                labelColor={labelColor}
                                borderColor={borderColor}
                                variant={designVariant}
                            />
                            <span
                                className="text-2xl font-bold opacity-60"
                                style={{ color: accentColor }}
                            >
                                :
                            </span>
                            <TimeBox
                                label={secondsLabel}
                                value={timeLeft.seconds}
                                boxBgColor={boxBgColor}
                                boxTextColor={boxTextColor}
                                labelColor={labelColor}
                                borderColor={borderColor}
                                variant={designVariant}
                            />
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}

function TimeBox({
    label,
    value,
    boxBgColor,
    boxTextColor,
    labelColor,
    borderColor,
    variant,
}: {
    label: string;
    value: number;
    boxBgColor: string;
    boxTextColor: string;
    labelColor: string;
    borderColor: string;
    variant: string;
}) {
    const isPill = variant === 'clean-pill';
    const isFlip = variant === 'flip-cards';
    const isDark = variant === 'dark-urgency';

    const boxStyle: CSSProperties = {
        backgroundColor: boxBgColor,
        color: boxTextColor,
        borderColor,
        ...(isPill || isFlip || isDark
            ? {
                  boxShadow: isFlip
                      ? 'inset 0 2px 0 rgba(255, 255, 255, 0.3), inset 0 -2px 0 rgba(2, 6, 23, 0.15), 0 8px 18px rgba(2, 6, 23, 0.18)'
                      : isDark
                        ? `inset 0 2px 0 rgba(255, 255, 255, 0.16), 0 10px 22px -8px ${boxBgColor}`
                        : 'inset 0 2px 0 rgba(255, 255, 255, 0.25), 0 4px 10px rgba(2, 6, 23, 0.12)',
              }
            : {}),
        ...(isDark
            ? { backgroundImage: `linear-gradient(180deg, ${boxBgColor}, color-mix(in srgb, ${boxBgColor} 80%, black))` }
            : {}),
    };

    return (
        <div className="flex flex-col items-center">
            <div
                data-lc-el="timebox"
                style={boxStyle}
                className={`w-14 @min-[640px]:w-16 h-14 @min-[640px]:h-16 border flex items-center justify-center font-extrabold text-2xl @min-[640px]:text-3xl font-mono tabular-nums ${
                    isFlip ? 'rounded-lg' : 'rounded-xl'
                } ${isPill ? 'rounded-2xl' : ''} ${isPill || isFlip || isDark ? '' : 'shadow-md'}`}
            >
                {String(value).padStart(2, '0')}
            </div>
            <span
                data-lc-el="timer-label"
                style={{ color: labelColor }}
                className="text-[10px] @min-[640px]:text-xs font-bold uppercase tracking-wider mt-1.5"
            >
                {label}
            </span>
        </div>
    );
}
