import {
    CounterLabel,
    Pagination,
    SegmentedControl,
    TextInput,
} from '@primer/react';
import { CalendarIcon, SearchIcon } from '@primer/octicons-react';
import { useEffect, useMemo, useState } from 'react';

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

const PER_PAGE = 12;
type ViewMode = 'card' | 'toc';

export default function PostList({ posts }: Props) {
    const [viewMode, setViewMode] = useState<ViewMode>('card');
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(1);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const qView = params.get('view');
        const saved = sessionStorage.getItem('blog-view');
        if (qView === 'timeline' || saved === 'toc') {
            setViewMode('toc');
        } else if (qView === 'list' || saved === 'card') {
            setViewMode('card');
        }
    }, []);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return posts;
        const terms = q.split(/\s+/).filter(Boolean);
        return posts.filter((p) =>
            terms.every((term) => p.searchText.includes(term)),
        );
    }, [posts, query]);

    const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
    const safePage = Math.min(page, pageCount);
    const pagePosts = filtered.slice(
        (safePage - 1) * PER_PAGE,
        safePage * PER_PAGE,
    );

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
                            setPage(1);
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
                                onChange={(e) => {
                                    setQuery(e.target.value);
                                    setPage(1);
                                }}
                                placeholder="搜索标题、正文或标签…"
                                aria-label="搜索博客"
                                block
                            />
                        </div>
                    )}
                </div>

                {filtered.length === 0 ? (
                    <div className="blog__empty">
                        <p>没有匹配的博客，换个关键词试试。</p>
                    </div>
                ) : viewMode === 'card' ? (
                    <>
                        <div className="blog__grid" key={`grid-${safePage}-${query}`}>
                            {pagePosts.map((p, idx) => (
                                <a
                                    key={p.slug}
                                    className="blog-card primer-enter"
                                    style={{ animationDelay: `${idx * 35}ms` }}
                                    href={`/blog/${p.slug}`}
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
                                            <span key={t} className="primer-label">
                                                {t}
                                            </span>
                                        ))}
                                    </p>
                                    <p className="blog-card__excerpt">
                                        {p.excerpt || '\u00A0'}
                                    </p>
                                </a>
                            ))}
                        </div>
                        {pageCount > 1 && (
                            <div className="blog__pager">
                                <Pagination
                                    pageCount={pageCount}
                                    currentPage={safePage}
                                    onPageChange={(_, n) => setPage(n)}
                                />
                            </div>
                        )}
                    </>
                ) : (
                    <div className="blog__toc" key={`toc-${query}`}>
                        {yearGroups.map(({ year, months }, yIdx) => (
                            <section
                                key={year}
                                className="blog__toc-year-group primer-enter"
                                style={{ animationDelay: `${yIdx * 45}ms` }}
                            >
                                <h3 className="blog__toc-year">{year} 年</h3>
                                <div className="blog__toc-months">
                                    {months.map(([month, list]) => (
                                        <div key={month} className="blog__toc-group">
                                            <h4 className="blog__toc-month">{month} 月</h4>
                                            <ul className="blog__toc-list">
                                                {list.map((p) => (
                                                    <li key={p.slug}>
                                                        <a
                                                            className="blog__toc-link"
                                                            href={`/blog/${p.slug}`}
                                                        >
                                                            <span className="blog__toc-title">
                                                                {p.title}
                                                            </span>
                                                            <time
                                                                className="blog__toc-date"
                                                                dateTime={p.dateISO}
                                                            >
                                                                {p.dateLabel}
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
                )}
        </div>
    );
}
