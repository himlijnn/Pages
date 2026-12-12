import {
    CounterLabel,
    SegmentedControl,
    TextInput,
} from '@primer/react';
import { CalendarIcon, SearchIcon } from '@primer/octicons-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getTagTone } from '../utils/tagTone';

export interface PostItem {
    slug: string;
    title: string;
    dateLabel: string;
    dateISO: string;
    tags: string[];
    cover?: string;
    excerpt: string;
    searchText: string;
    year: number;
    month: number;
}

interface Props {
    posts: PostItem[];
}

type ViewMode = 'card' | 'toc';

export default function PostList({ posts }: Props) {
    const [viewMode, setViewMode] = useState<ViewMode>('card');
    const [query, setQuery] = useState('');
    const [activeStopIdx, setActiveStopIdx] = useState(0);
    const railRef = useRef<HTMLDivElement>(null);
    const pointerStartYRef = useRef<number | null>(null);
    const draggingRef = useRef(false);
    const scrollLockUntilRef = useRef(0);
    const viewReadyRef = useRef(false);
    const scrollRestoredRef = useRef(false);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const qView = params.get('view');
        const saved = sessionStorage.getItem('blog-view');
        if (qView === 'timeline' || saved === 'toc') {
            setViewMode('toc');
        } else if (qView === 'list' || saved === 'card') {
            setViewMode('card');
        }
        viewReadyRef.current = true;
    }, []);

    useEffect(() => {
        if (!viewReadyRef.current || scrollRestoredRef.current) return;
        const savedScroll = sessionStorage.getItem('blog-sheet-scroll');
        if (savedScroll === null) {
            scrollRestoredRef.current = true;
            return;
        }
        const top = Number(savedScroll);
        const sheet = document.getElementById('blog-sheet');
        if (!sheet || !Number.isFinite(top)) return;
        const rafId = requestAnimationFrame(() => {
            sheet.scrollTop = top;
            sessionStorage.removeItem('blog-sheet-scroll');
            scrollRestoredRef.current = true;
        });
        return () => cancelAnimationFrame(rafId);
    }, [viewMode]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return posts;
        const terms = q.split(/\s+/).filter(Boolean);
        return posts.filter((p) =>
            terms.every((term) => p.searchText.includes(term)),
        );
    }, [posts, query]);

    const yearGroups = useMemo(() => {
        const yearMap = new Map<number, Map<number, PostItem[]>>();
        for (const p of filtered) {
            if (!yearMap.has(p.year)) yearMap.set(p.year, new Map());
            const monthMap = yearMap.get(p.year)!;
            if (!monthMap.has(p.month)) monthMap.set(p.month, []);
            monthMap.get(p.month)!.push(p);
        }
        return [...yearMap.entries()]
            .sort((a, b) => b[0] - a[0])
            .map(([year, monthMap]) => ({
                year,
                months: [...monthMap.entries()].sort((a, b) => b[0] - a[0]),
            }));
    }, [filtered]);

    const timelineStops = useMemo(
        () =>
            yearGroups.flatMap(({ year, months }) =>
                months.map(([month]) => ({
                    key: `${year}-${month}`,
                    year,
                    month,
                })),
            ),
        [yearGroups],
    );

    const safeStopIdx = Math.min(
        activeStopIdx,
        Math.max(0, timelineStops.length - 1),
    );

    const jumpToStop = useCallback(
        (idx: number, smooth = true) => {
            const clamped = Math.max(0, Math.min(idx, timelineStops.length - 1));
            const stop = timelineStops[clamped];
            if (!stop) return;
            scrollLockUntilRef.current = smooth ? Date.now() + 700 : 0;
            setActiveStopIdx(clamped);
            const target = document.getElementById(`ym-${stop.key}`);
            if (!target) return;
            const sheet = document.getElementById('blog-sheet');
            const behavior: ScrollBehavior = smooth ? 'smooth' : 'auto';
            if (sheet && document.documentElement.getAttribute('data-blog-open') === 'true') {
                const top =
                    sheet.scrollTop +
                    (target.getBoundingClientRect().top - sheet.getBoundingClientRect().top) -
                    20;
                sheet.scrollTo({ top: Math.max(0, top), behavior });
            } else {
                const top = window.scrollY + target.getBoundingClientRect().top - 123;
                window.scrollTo({ top: Math.max(0, top), behavior });
            }
        },
        [timelineStops],
    );

    useEffect(() => {
        if (viewMode !== 'toc' || timelineStops.length === 0) return;
        const onScroll = () => {
            if (draggingRef.current || Date.now() < scrollLockUntilRef.current) return;
            const sheet = document.getElementById('blog-sheet');
            const anchorY = sheet ? sheet.getBoundingClientRect().top + 96 : 160;
            let bestIdx = 0;
            for (let i = 0; i < timelineStops.length; i++) {
                const el = document.getElementById(`ym-${timelineStops[i].key}`);
                if (!el) continue;
                if (el.getBoundingClientRect().top <= anchorY) {
                    bestIdx = i;
                } else {
                    break;
                }
            }
            setActiveStopIdx(bestIdx);
        };
        const sheet = document.getElementById('blog-sheet');
        sheet?.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            sheet?.removeEventListener('scroll', onScroll);
            window.removeEventListener('scroll', onScroll);
        };
    }, [viewMode, timelineStops]);

    const pickIdxFromPointerY = useCallback(
        (clientY: number) => {
            const rail = railRef.current;
            if (!rail || timelineStops.length <= 1) return 0;
            const rect = rail.getBoundingClientRect();
            const ratio = Math.max(
                0,
                Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)),
            );
            return Math.round(ratio * (timelineStops.length - 1));
        },
        [timelineStops.length],
    );

    return (
        <div className="blog">
                <div className="blog__header">
                    <h2 className="blog__title">博客</h2>
                    <CounterLabel>{filtered.length}</CounterLabel>
                </div>

                <div className="blog__controls">
                    <SegmentedControl
                        aria-label="文章视图切换"
                        onChange={(idx) => {
                            const next: ViewMode = idx === 0 ? 'card' : 'toc';
                            setViewMode(next);
                            try {
                                sessionStorage.setItem('blog-view', next);
                            } catch {
                                /* ignore */
                            }
                        }}
                    >
                        <SegmentedControl.Button selected={viewMode === 'card'}>
                            列表
                        </SegmentedControl.Button>
                        <SegmentedControl.Button selected={viewMode === 'toc'}>
                            时间线
                        </SegmentedControl.Button>
                    </SegmentedControl>

                    {viewMode === 'card' && (
                        <div className="blog__search">
                            <TextInput
                                leadingVisual={SearchIcon}
                                value={query}
                                maxLength={65535}
                                onChange={(e) => {
                                    setQuery(e.target.value);
                                }}
                                placeholder="搜索标题或内容…"
                                aria-label="搜索博客"
                                block
                            />
                        </div>
                    )}
                </div>

                {filtered.length === 0 ? (
                    <div className="blog__empty">
                        <p>这里什么也没有</p>
                    </div>
                ) : viewMode === 'card' ? (
                    <div className="blog__grid" key={`grid-${query}`}>
                        {filtered.map((p, idx) => (
                                <a
                                    key={p.slug}
                                    className="blog-card primer-enter"
                                    style={{ animationDelay: `${idx * 35}ms` }}
                                    href={`/blogs/${p.slug}`}
                                >
                                    {p.cover && (
                                        <img
                                            className="blog-card__cover"
                                            src={p.cover}
                                            alt=""
                                            loading="lazy"
                                            decoding="async"
                                        />
                                    )}
                                    <h3 className="blog-card__title">{p.title}</h3>
                                    <p className="blog-card__meta">
                                        <span className="blog-card__date">
                                            <CalendarIcon size={14} />
                                            <time dateTime={p.dateISO}>
                                                {p.dateLabel}
                                            </time>
                                        </span>
                                        {p.tags.map((t) => (
                                            <span
                                                key={t}
                                                className={`primer-label primer-label--${getTagTone(t)}`}
                                            >
                                                {t}
                                            </span>
                                        ))}
                                    </p>
                                    {p.excerpt && (
                                        <p className="blog-card__excerpt">
                                            {p.excerpt}
                                        </p>
                                    )}
                                </a>
                        ))}
                    </div>
                ) : (
                    <div className="timeline-layout primer-enter" key={`toc-${query}`}>
                        <div className="blog__toc">
                            {yearGroups.map(({ year, months }) => (
                                <section key={year} className="blog__toc-year-group">
                                    <h3 className="blog__toc-year">
                                        <span
                                            className="timeline-node timeline-node--year"
                                            aria-hidden="true"
                                        />
                                        <span>{year} 年</span>
                                    </h3>
                                    <div className="blog__toc-months">
                                        {months.map(([month, list]) => (
                                            <div
                                                key={month}
                                                id={`ym-${year}-${month}`}
                                                className="blog__toc-group"
                                            >
                                                <h4 className="blog__toc-month">
                                                    <span
                                                        className="timeline-node timeline-node--month"
                                                        aria-hidden="true"
                                                    />
                                                    <span>{month} 月</span>
                                                </h4>
                                                <ul className="blog__toc-list">
                                                    {list.map((p) => (
                                                        <li key={p.slug}>
                                                            <a
                                                                className="blog__toc-link"
                                                                href={`/blogs/${p.slug}`}
                                                            >
                                                                <span className="blog__toc-title">
                                                                    {p.title}
                                                                </span>
                                                                <time
                                                                    className="blog__toc-date"
                                                                    dateTime={p.dateISO}
                                                                >
                                                                    {p.dateLabel.replace(/^\d{4}\s*\/\s*/, '')}
                                                                </time>
                                                            </a>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            ))}
                        </div>

                        {timelineStops.length > 1 && (
                            <aside
                                className="timeline-scrubber"
                                aria-label="时间线年月滑条"
                            >
                                <div className="timeline-scrubber__current">
                                    {timelineStops[safeStopIdx]?.year} 年{' '}
                                    {timelineStops[safeStopIdx]?.month} 月
                                </div>

                                <input
                                    type="range"
                                    className="timeline-scrubber__range"
                                    min={0}
                                    max={timelineStops.length - 1}
                                    step={1}
                                    value={safeStopIdx}
                                    aria-label="拖动选择年月"
                                    onChange={(e) => jumpToStop(Number(e.target.value))}
                                />

                                <div
                                    ref={railRef}
                                    className="timeline-scrubber__rail"
                                    onPointerDown={(e) => {
                                        pointerStartYRef.current = e.clientY;
                                        draggingRef.current = false;
                                    }}
                                    onPointerMove={(e) => {
                                        if (pointerStartYRef.current === null) return;
                                        if (
                                            !draggingRef.current &&
                                            Math.abs(e.clientY - pointerStartYRef.current) > 4
                                        ) {
                                            draggingRef.current = true;
                                            (e.currentTarget as HTMLElement).setPointerCapture(
                                                e.pointerId,
                                            );
                                        }
                                        if (draggingRef.current) {
                                            jumpToStop(pickIdxFromPointerY(e.clientY), false);
                                        }
                                    }}
                                    onPointerUp={(e) => {
                                        if (
                                            !draggingRef.current &&
                                            !(e.target as Element | null)?.closest(
                                                '.timeline-scrubber__tick',
                                            )
                                        ) {
                                            jumpToStop(pickIdxFromPointerY(e.clientY), true);
                                        }
                                        pointerStartYRef.current = null;
                                        draggingRef.current = false;
                                    }}
                                    onPointerCancel={() => {
                                        pointerStartYRef.current = null;
                                        draggingRef.current = false;
                                    }}
                                >
                                    {timelineStops.map((stop, idx) => {
                                        const isNewYear =
                                            idx === 0 ||
                                            timelineStops[idx - 1]?.year !== stop.year;
                                        return (
                                            <button
                                                key={stop.key}
                                                type="button"
                                                className={`timeline-scrubber__tick${idx === safeStopIdx ? ' is-active' : ''}${isNewYear ? ' is-year' : ''}`}
                                                onClick={() => jumpToStop(idx)}
                                                title={`${stop.year} 年 ${stop.month} 月`}
                                            >
                                                <span className="timeline-scrubber__label">
                                                    {isNewYear
                                                        ? `${stop.year}.${String(stop.month).padStart(2, '0')}`
                                                        : `${stop.month} 月`}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </aside>
                        )}
                    </div>
                )}
        </div>
    );
}
