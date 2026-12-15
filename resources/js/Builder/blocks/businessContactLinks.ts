/** Keep these conservative allowlists in sync with BusinessContactLinks.php. */
export function safeContactPhone(raw: string | undefined): string {
    const value = (raw || '').trim();
    if (!/^\+?[0-9() -]{3,32}$/.test(value)) return '';
    const digits = value.replace(/[^0-9]/g, '');
    if (digits.length < 3 || digits.length > 20) return '';
    return `${value.startsWith('+') ? '+' : ''}${digits}`;
}

export function safeContactEmail(raw: string | undefined): string {
    const value = (raw || '').trim();
    return value.length <= 254 && /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/.test(value) ? value : '';
}

export function safeContactWeb(raw: string | undefined): string {
    const value = (raw || '').trim();
    if (value.length > 2048 || /[\s\\"'<>]/.test(value)) return '';
    const match = value.match(/^https?:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::([0-9]{1,5}))?(?:[/?#][\x21-\x7e]*)?$/i);
    if (!match) return '';
    if (match[1] && (Number(match[1]) < 1 || Number(match[1]) > 65535)) return '';
    return value;
}
