import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
    const base = (site ?? new URL('https://lijnn.fyi')).href.replace(/\/+$/, '');
    const body = [
        '# Are you a CTFer?',
        'User-agent: *',
        'Allow: /',
        '',
        `Sitemap: ${base}/sitemap.xml`,
        '',
    ].join('\n');

    return new Response(body, {
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
        },
    });
};
