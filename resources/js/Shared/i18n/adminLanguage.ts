import { useSyncExternalStore } from 'react';

export type AdminLanguage = 'en' | 'bn';
const STORAGE_KEY = 'admin-language';
const listeners = new Set<() => void>();
let language: AdminLanguage = readLanguage();

function readLanguage(): AdminLanguage {
    try { return typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY) === 'bn' ? 'bn' : 'en'; }
    catch { return 'en'; }
}

function syncServerLanguage(next: AdminLanguage) {
    if (typeof document === 'undefined') return;
    try {
        const secure = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = `admin_language=${next}; Path=/admin; Max-Age=31536000; SameSite=Lax${secure}`;
        document.cookie = `admin_language=${next}; Path=/login; Max-Age=31536000; SameSite=Lax${secure}`;
    } catch { /* The UI remains usable if cookies are blocked. */ }
}

export function setAdminLanguage(next: AdminLanguage) {
    language = next;
    syncServerLanguage(next);
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* Keep the choice for this session. */ }
    listeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
    syncServerLanguage(language);
    window.addEventListener('storage', (event) => {
        if (event.key !== STORAGE_KEY && event.key !== null) return;
        language = readLanguage();
        syncServerLanguage(language);
        listeners.forEach((listener) => listener());
    });
}

export function useAdminLanguage() {
    return useSyncExternalStore(
        (listener) => { listeners.add(listener); return () => listeners.delete(listener); },
        () => language,
        () => 'en' as AdminLanguage,
    );
}
