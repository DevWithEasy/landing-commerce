import { useSyncExternalStore } from 'react';

export type AdminLanguage = 'en' | 'bn';
const STORAGE_KEY = 'admin-language';
const listeners = new Set<() => void>();
let language: AdminLanguage = readLanguage();

function readLanguage(): AdminLanguage {
    try { return typeof window !== 'undefined' && window.localStorage.getItem(STORAGE_KEY) === 'bn' ? 'bn' : 'en'; }
    catch { return 'en'; }
}

export function setAdminLanguage(next: AdminLanguage) {
    language = next;
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* Keep the choice for this session. */ }
    listeners.forEach((listener) => listener());
}

if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
        if (event.key !== STORAGE_KEY && event.key !== null) return;
        language = readLanguage();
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
