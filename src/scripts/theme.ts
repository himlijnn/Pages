export type Mode = 'light' | 'dark';

const KEY = 'theme';

function rootEl(): HTMLElement {
    return document.documentElement;
}

export function getMode(): Mode {
    if (typeof document === 'undefined') return 'light';
    return rootEl().getAttribute('data-color-mode') === 'dark'
        ? 'dark'
        : 'light';
}

export function applyMode(mode: Mode): void {
    const root = rootEl();
    root.setAttribute('data-color-mode', mode);
    root.setAttribute('data-light-theme', 'light');
    root.setAttribute('data-dark-theme', 'dark_dimmed');
    try {
        localStorage.setItem(KEY, mode);
    } catch {
        /* ignore */
    }
}

function storedMode(): Mode {
    try {
        const t = localStorage.getItem(KEY);
        if (t === 'light' || t === 'dark') return t;
        return window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light';
    } catch {
        return 'light';
    }
}

if (typeof document !== 'undefined') {
    const syncDocTheme = (docEl: HTMLElement) => {
        const mode = storedMode();
        docEl.setAttribute('data-color-mode', mode);
        docEl.setAttribute('data-light-theme', 'light');
        docEl.setAttribute('data-dark-theme', 'dark_dimmed');
    };

    document.addEventListener('astro:before-swap', (ev) => {
        const newDoc = (ev as Event & { newDocument?: Document }).newDocument;
        if (newDoc) syncDocTheme(newDoc.documentElement);
    });

    document.addEventListener('astro:after-swap', () => {
        syncDocTheme(rootEl());
    });

    // 若用户未手动固定主题，则实时跟随浏览器/系统明暗偏好变化
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    mql.addEventListener('change', (ev) => {
        try {
            const saved = localStorage.getItem(KEY);
            if (saved === 'light' || saved === 'dark') return;
        } catch {
            /* ignore */
        }
        const next: Mode = ev.matches ? 'dark' : 'light';
        applyModeRaw(next);
        window.dispatchEvent(
            new CustomEvent('theme-mode-change', { detail: { mode: next } }),
        );
    });
}

function applyModeRaw(mode: Mode): void {
    const root = rootEl();
    root.setAttribute('data-color-mode', mode);
    root.setAttribute('data-light-theme', 'light');
    root.setAttribute('data-dark-theme', 'dark_dimmed');
}

export async function toggleTheme(e?: {
    currentTarget?: EventTarget | null;
}): Promise<Mode> {
    const next: Mode = getMode() === 'dark' ? 'light' : 'dark';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const el = e?.currentTarget as HTMLElement | null;
    const rect = el?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    const R =
        Math.hypot(
            Math.max(cx, window.innerWidth - cx),
            Math.max(cy, window.innerHeight - cy),
        ) + 40;

    rootEl().style.setProperty('--reveal-x', `${Math.round(cx)}px`);
    rootEl().style.setProperty('--reveal-y', `${Math.round(cy)}px`);
    rootEl().style.setProperty('--reveal-r', `${Math.ceil(R)}px`);

    const doc = document as Document & {
        startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };

    if (!reduced && doc.startViewTransition) {
        const namedEls = document.querySelectorAll<HTMLElement>(
            '.page-content, .site-top, .site-top__indicator',
        );
        try {
            rootEl().setAttribute('data-theme-anim', '');
            namedEls.forEach((node) => (node.style.viewTransitionName = 'none'));
            const vt = doc.startViewTransition(() => applyMode(next));
            const timeout = new Promise<void>((res) => setTimeout(res, 1400));
            await Promise.race([vt.finished, timeout]);
            return next;
        } catch {
            /* fallback */
        } finally {
            namedEls.forEach((node) => (node.style.viewTransitionName = ''));
            rootEl().removeAttribute('data-theme-anim');
        }
    }

    applyMode(next);
    return next;
}
