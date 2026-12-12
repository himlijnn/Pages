import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../config';

function escapeXml(str: string): string {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function toPlainExcerpt(md: string): string {
    const plain = md
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/~~~[\s\S]*?~~~/g, ' ')
        .replace(/\$\$[\s\S]*?\$\$/g, ' ')
        .replace(/\$[^$\n]+\$/g, ' ')
        .replace(/^\s*>.*$/gm, '')
        .replace(/^\s*\[\^[^\]]+\]:.*$/gm, '')
        .replace(/\[\^[^\]]+\]/g, '')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^\s*([-*_])\s*(\1\s*){2,}$/gm, ' ')
        .replace(/^\s*[-*+]\s+(\[[ xX]\]\s+)?/gm, '')
        .replace(/^\s*\d+\.\s+/gm, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
        .replace(/https?:\/\/\S+/g, ' ')
        .replace(/[`*~_#|\\]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    return plain.length > 200 ? `${plain.slice(0, 200)}…` : plain;
}

export const GET: APIRoute = async ({ site }) => {
    const base = (site ?? new URL(SITE.url)).href.replace(/\/+$/, '');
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

    const itemsXml = posts
        .map((post) => {
            const link = `${base}/blogs/${post.id}/`;
            const desc = post.data.description ?? toPlainExcerpt(post.body ?? '');
            return [
                '    <item>',
                `      <title>${escapeXml(post.data.title)}</title>`,
                `      <link>${link}</link>`,
                `      <guid isPermaLink="true">${link}</guid>`,
                `      <pubDate>${post.data.pubDate.toUTCString()}</pubDate>`,
                `      <description>${escapeXml(desc)}</description>`,
                '    </item>',
            ].join('\n');
        })
        .join('\n');

    const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        '  <channel>',
        `    <title>${escapeXml(SITE.homeTitle)}</title>`,
        `    <link>${base}/</link>`,
        `    <description>${escapeXml(SITE.homeDescription)}</description>`,
        '    <language>zh-cn</language>',
        `    <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml" />`,
        itemsXml,
        '  </channel>',
        '</rss>',
        '',
    ].join('\n');

    return new Response(xml, {
        headers: {
            'Content-Type': 'application/xml; charset=utf-8',
        },
    });
};
