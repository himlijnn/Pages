import { useCallback, useEffect, useRef, useState } from 'react';

export interface HeadingItem {
    depth: number;
    slug: string;
    text: string;
}

interface Props {
    headings: HeadingItem[];
}

export default function ArticleToc({ headings }: Props) {
    const [activeIdx, setActiveIdx] = useState(0);
    const scrollLockUntilRef = useRef(0);

    const items = headings.filter((h) => h.depth >= 1 && h.depth <= 4);
    const minDepth = items.reduce((m, h) => Math.min(m, h.depth), 6);

    const jumpTo = useCallback(
        (idx: number) => {
            const h = items[idx];
            if (!h) return;
            scrollLockUntilRef.current = Date.now() + 700;
            setActiveIdx(idx);
            const target = document.getElementById(h.slug);
            if (!target) return;
            const main = document.getElementById('content');
            if (main && document.documentElement.getAttribute('data-home') === 'false') {
                const top =
                    main.scrollTop +
                    (target.getBoundingClientRect().top - main.getBoundingClientRect().top) -
                    24;
                main.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
            } else {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        },
        [items],
    );

    useEffect(() => {
        if (items.length === 0) return;
        const onScroll = () => {
            if (Date.now() < scrollLockUntilRef.current) return;
            const main = document.getElementById('content');
            const anchorY = main ? main.getBoundingClientRect().top + 96 : 160;
            let best = 0;
            for (let i = 0; i < items.length; i++) {
                const el = document.getElementById(items[i].slug);
                if (!el) continue;
                if (el.getBoundingClientRect().top <= anchorY) {
                    best = i;
                } else {
                    break;
                }
            }
            setActiveIdx(best);
        };
        const main = document.getElementById('content');
        main?.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            main?.removeEventListener('scroll', onScroll);
            window.removeEventListener('scroll', onScroll);
        };
    }, [items]);

    if (items.length === 0) return null;

    return (
        <aside className="timeline-scrubber article-toc" aria-label="文章目录">
            <div className="timeline-scrubber__current">目录</div>
            <div className="timeline-scrubber__rail article-toc__rail">
                {items.map((h, idx) => {
                    const level = Math.max(0, h.depth - minDepth);
                    return (
                        <button
                            key={h.slug}
                            type="button"
                            className={`timeline-scrubber__tick${idx === activeIdx ? ' is-active' : ''}`}
                            style={{ paddingLeft: `${8 + level * 12}px` }}
                            onClick={() => jumpTo(idx)}
                            title={h.text}
                        >
                            <span className="timeline-scrubber__label">{h.text}</span>
                        </button>
                    );
                })}
            </div>
        </aside>
    );
}
