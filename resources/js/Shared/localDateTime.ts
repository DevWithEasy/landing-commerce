/** ISO time → value for a datetime-local field in the viewer's own time zone. */
export function toLocalInput(iso: string | null | undefined): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

/** datetime-local value → ISO time in UTC, or null when the field is empty. */
export function fromLocalInput(value: string): string | null {
    const date = new Date(value);
    return value && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
}
