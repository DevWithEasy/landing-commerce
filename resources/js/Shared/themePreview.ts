import { router } from '@inertiajs/react';

const PREVIEW_QUERY = 'theme_preview';

/** Keeps an admin's theme preview on while browsing, and stops it from changing carts or placing orders. */
export function startThemePreview(presetId: string): void {
    router.on('before', (event) => {
        const { visit } = event.detail;
        if (visit.method !== 'get') return false;
        visit.url.searchParams.set(PREVIEW_QUERY, presetId);
        return true;
    });

    const originalFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
        const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
        if (method === 'GET' || method === 'HEAD') return originalFetch(input, init);
        return Promise.resolve(new Response(
            JSON.stringify({ message: 'This is a theme preview. Orders and cart changes are off.' }),
            { status: 423, headers: { 'Content-Type': 'application/json' } },
        ));
    };
}
