import { useEffect, useRef } from 'react';

/** Focus management for admin-only modal dialogs; language changes do not reset the dialog. */
export function useAdminDialogFocus(open: boolean, onClose: () => void) {
    const dialog = useRef<HTMLDivElement>(null);
    const close = useRef(onClose);
    close.current = onClose;

    useEffect(() => {
        if (!open) return;
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const element = dialog.current;
        if (!element) return;
        const focusable = () => [...element.querySelectorAll<HTMLElement>(
            'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [contenteditable="true"], [tabindex]:not([tabindex="-1"])'
        )].filter(item => !item.closest('[hidden]') && item.getAttribute('aria-hidden') !== 'true');
        (focusable()[0] ?? element).focus();
        const keydown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') { event.preventDefault(); close.current(); return; }
            if (event.key !== 'Tab') return;
            const controls = focusable();
            if (!controls.length) { event.preventDefault(); element.focus(); return; }
            const index = controls.indexOf(document.activeElement as HTMLElement);
            if (event.shiftKey && index <= 0) { event.preventDefault(); controls[controls.length - 1].focus(); }
            else if (!event.shiftKey && (index < 0 || index === controls.length - 1)) { event.preventDefault(); controls[0].focus(); }
        };
        document.addEventListener('keydown', keydown);
        return () => { document.removeEventListener('keydown', keydown); if (previous?.isConnected) previous.focus(); };
    }, [open]);
    return dialog;
}
