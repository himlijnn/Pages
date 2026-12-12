import { ThemeProvider } from '@primer/react';
import { MoonIcon, RssIcon, SunIcon } from '@primer/octicons-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { NAV, SITE } from '../config';
import { getMode, toggleTheme, type Mode } from '../scripts/theme';

function normalizePath(path: string): string {
    return path.replace(/\/+$/, '') || '/';
}

function getActiveNavHref(pathname: string): string {
    const p = normalizePath(pathname);
    for (const item of NAV) {
        const href = normalizePath(item.href);
        if (p === href) return href;
        if (item.matchPrefix && href !== '/' && p.startsWith(`${href}/`)) {
            return href;
        }
    }
    return '';
}

function setBlogSheetState(open: boolean, push = true): void {
    const root = document.documentElement;
    root.setAttribute('data-blog-open', open ? 'true' : 'false');
    const sheet = document.getElementById('blog-sheet');
    if (sheet) {
        sheet.setAttribute('aria-hidden', open ? 'false' : 'true');
        if (open) sheet.scrollTop = 0;
    }
    document.title = open ? `博客${SITE.titleSuffix}` : SITE.homeTitle;
    if (push) {
        const target = open ? '/blogs' : '/';
        if (normalizePath(window.location.pathname) !== target) {
            window.history.pushState({ blogOpen: open }, '', target);
        }
    }
}

declare global {
    interface Window {
        __navIndicatorRect?: { left: number; width: number };
    }
}

export default function SiteHeader() {
    const [activeHref, setActiveHref] = useState('');
    const [mode, setMode] = useState<Mode>('light');

    const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
    const linksRef = useRef<HTMLDivElement>(null);
    const indicatorRef = useRef<HTMLSpanElement>(null);
    const mountedRef = useRef(false);
    const skipCssTransitionRef = useRef(false);
    const activeHrefRef = useRef('');
    activeHrefRef.current = activeHref;

    useEffect(() => {
        setActiveHref(getActiveNavHref(window.location.pathname));
        setMode(getMode());

        const onPopState = () => {
            const p = normalizePath(window.location.pathname);
            setActiveHref(getActiveNavHref(p));
            if (document.getElementById('blog-sheet')) {
                setBlogSheetState(p === '/blogs', false);
            }
        };
        const onSheetChange = (ev: Event) => {
            const detail = (ev as CustomEvent<{ path: string }>).detail;
            if (detail?.path) setActiveHref(getActiveNavHref(detail.path));
        };
        const onAfterSwap = () => {
            const nextHref = getActiveNavHref(window.location.pathname);
            const ind = indicatorRef.current;
            const nextEl = nextHref ? itemRefs.current[nextHref] : null;
            if (ind && nextEl) {
                const nextRect = {
                    left: nextEl.offsetLeft,
                    width: nextEl.offsetWidth,
                };
                ind.style.transition = 'none';
                ind.style.width = `${nextRect.width}px`;
                ind.style.transform = `translate3d(${nextRect.left}px, 0, 0)`;
                ind.style.opacity = '1';
                window.__navIndicatorRect = nextRect;
            }
            skipCssTransitionRef.current = true;
            setActiveHref(nextHref);
            setMode(getMode());
        };
        const onThemeChange = (ev: Event) => {
            const detail = (ev as CustomEvent<{ mode: Mode }>).detail;
            if (detail?.mode) setMode(detail.mode);
        };
        window.addEventListener('popstate', onPopState);
        window.addEventListener('blog-sheet-change', onSheetChange);
        window.addEventListener('theme-mode-change', onThemeChange);
        document.addEventListener('astro:after-swap', onAfterSwap);
        return () => {
            window.removeEventListener('popstate', onPopState);
            window.removeEventListener('blog-sheet-change', onSheetChange);
            window.removeEventListener('theme-mode-change', onThemeChange);
            document.removeEventListener('astro:after-swap', onAfterSwap);
        };
    }, []);

    useLayoutEffect(() => {
        const ind = indicatorRef.current;
        if (!ind || !activeHref) return;
        const activeEl = itemRefs.current[activeHref];
        if (!activeEl) {
            ind.style.opacity = '0';
            return;
        }

        const target = {
            left: activeEl.offsetLeft,
            width: activeEl.offsetWidth,
        };

        const applyPos = (rect: { left: number; width: number }, animate: boolean) => {
            ind.style.transition = animate ? '' : 'none';
            ind.style.width = `${rect.width}px`;
            ind.style.transform = `translate3d(${rect.left}px, 0, 0)`;
            ind.style.opacity = '1';
        };

        const prev = window.__navIndicatorRect;
        let rafId = 0;
        if (!mountedRef.current) {
            mountedRef.current = true;
            if (prev && (prev.left !== target.left || prev.width !== target.width)) {
                applyPos(prev, false);
                rafId = requestAnimationFrame(() => applyPos(target, true));
            } else {
                applyPos(target, false);
                void ind.offsetWidth;
                ind.style.transition = '';
            }
        } else if (skipCssTransitionRef.current) {
            skipCssTransitionRef.current = false;
            applyPos(target, false);
            void ind.offsetWidth;
            ind.style.transition = '';
        } else {
            rafId = requestAnimationFrame(() => applyPos(target, true));
        }
        window.__navIndicatorRect = target;
        return () => {
            if (rafId) cancelAnimationFrame(rafId);
        };
    }, [activeHref]);

    useEffect(() => {
        const updateCurrentPos = () => {
            const ind = indicatorRef.current;
            const activeEl = itemRefs.current[activeHrefRef.current];
            if (!ind || !activeEl) return;
            const resized = {
                left: activeEl.offsetLeft,
                width: activeEl.offsetWidth,
            };
            window.__navIndicatorRect = resized;
            ind.style.transition = 'none';
            ind.style.width = `${resized.width}px`;
            ind.style.transform = `translate3d(${resized.left}px, 0, 0)`;
            ind.style.opacity = '1';
        };
        let firstRo = true;
        const ro = new ResizeObserver(() => {
            if (firstRo) {
                firstRo = false;
                return;
            }
            updateCurrentPos();
        });
        if (linksRef.current) ro.observe(linksRef.current);
        window.addEventListener('resize', updateCurrentPos);
        return () => {
            ro.disconnect();
            window.removeEventListener('resize', updateCurrentPos);
        };
    }, []);

    return (
        <ThemeProvider colorMode={mode} nightScheme="dark_dimmed">
            <nav className="site-top__nav" aria-label="主导航">
                <div className="site-top__links" ref={linksRef}>
                    {NAV.map((item) => {
                        const target = normalizePath(item.href);
                        const active = activeHref === target;
                        return (
                            <a
                                key={item.href}
                                ref={(el) => {
                                    itemRefs.current[target] = el;
                                }}
                                href={item.href}
                                className="site-top__link"
                                aria-current={active ? 'page' : undefined}
                            >
                                {item.label}
                            </a>
                        );
                    })}
                    <span
                        ref={indicatorRef}
                        className="site-top__indicator"
                        aria-hidden="true"
                    />
                </div>
                <div className="site-top__actions">
                    <a
                        href="/rss.xml"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-astro-reload
                        className="site-top__action site-top__rss-btn"
                        aria-label="RSS 订阅"
                        title="RSS 订阅"
                    >
                        <RssIcon size={20} />
                    </a>
                    <button
                        type="button"
                        className="site-top__action site-top__theme-btn"
                        aria-label={mode === 'dark' ? '切换到亮色模式' : '切换到暗色模式'}
                        title={mode === 'dark' ? '切换到亮色模式' : '切换到暗色模式'}
                        onClick={(e) => {
                            const next: Mode = mode === 'dark' ? 'light' : 'dark';
                            setMode(next);
                            void toggleTheme(e);
                        }}
                    >
                        {mode === 'dark' ? <MoonIcon size={20} /> : <SunIcon size={20} />}
                    </button>
                </div>
            </nav>
        </ThemeProvider>
    );
}
