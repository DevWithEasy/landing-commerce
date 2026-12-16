/** Format admin timestamps in the viewer's timezone; preserve unparseable server values. */
export function formatAdminDate(
    value: string | null | undefined,
    locale: string | undefined,
    options?: Intl.DateTimeFormatOptions,
    dateOnly = false,
): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return dateOnly ? date.toLocaleDateString(locale, options) : date.toLocaleString(locale, options);
}
