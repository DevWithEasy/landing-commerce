/** Semantic surface presets shared by Phase 4 blocks (absence keeps the classic look). */
export function surfaceBackground(surfaceStyle: string | undefined, accentColor: string): string | undefined {
    switch (surfaceStyle) {
        case 'light':
            return '#ffffff';
        case 'soft':
            return '#f8fafc';
        case 'tinted':
            return `color-mix(in srgb, ${accentColor} 7%, #ffffff)`;
        case 'dark':
            return '#0f172a';
        default:
            return undefined;
    }
}
