import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import toolListData from '../assets/tools/toollist.json';

interface ToolListEntry {
    id: string;
    idx?: number;
    has_page: boolean;
    href?: string;
}

export const GET: APIRoute = async ({ site }) => {
    const base = (site ?? new URL('https://lijnn.fyi')).href.replace(/\/+$/, '');
    const now = new Date();

    const posts = (
        await getCollection('blogs', (entry) => {
            if (entry.id === 'about' || entry.data.draft) return false;
            if (entry.data.hidden_until === 'always') return false;
            if (
                entry.data.hidden_until === 'date' &&
                now.getTime() < entry.data.pubDate.getTime()
            ) {
                return false;
            }
            return true;
        })
    ).sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

    const toolPages = ((toolListData.tools ?? []) as ToolListEntry[])
        .filter((t) => t.has_page)
        .sort((a, b) => (b.idx ?? 0) - (a.idx ?? 0))
        .map((t) => {
            const path = (t.href ?? `/tools/${t.id}`).replace(/\/+$/, '');
            return `${base}${path}/`;
        });

    const urls = [
        `${base}/`,
        `${base}/tools/`,
        ...toolPages,
        `${base}/blogs/`,
        ...posts.map((post) => `${base}/blogs/${post.id}/`),
        `${base}/about/`,
    ];

    const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls.map((loc) => `  <url><loc>${loc}</loc></url>`),
        '</urlset>',
        '',
    ].join('\n');

    return new Response(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
        },
    });
};
