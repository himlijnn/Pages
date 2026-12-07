import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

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

    const urls = [
        `${base}/`,
        `${base}/about/`,
        `${base}/blogs/`,
        ...posts.map((post) => `${base}/blogs/${post.id}/`),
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
