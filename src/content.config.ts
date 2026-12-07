import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { defineCollection, z } from 'astro:content';

interface BlogListItem {
    id: string;
    title: string;
    date: [number, number, number];
    tags?: string[];
    cover?: boolean | string;
    hidden_until?: 'date' | 'always';
    description?: string;
    draft?: boolean;
}

interface BlogListFile {
    blogs: BlogListItem[];
}

function stripFrontmatter(md: string): string {
    return md.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
}

const BLOGS_DIR = path.resolve('src/assets/blogs');
const BLOGLIST_PATH = path.join(BLOGS_DIR, 'bloglist.json');

const blogs = defineCollection({
    loader: {
        name: 'bloglist-loader',
        load: async ({ store, parseData, renderMarkdown, generateDigest, watcher, logger }) => {
            const syncAll = async () => {
                const rawJson = await readFile(BLOGLIST_PATH, 'utf-8');
                const parsedJson = JSON.parse(rawJson.replace(/^\uFEFF/, '')) as BlogListFile;
                const entries = Array.isArray(parsedJson.blogs) ? parsedJson.blogs : [];

                const untouched = new Set(store.keys());

                for (const item of entries) {
                    const [year, month, day] = item.date;
                    const pubDate = new Date(year, month - 1, day);
                    const mdPath = path.join(BLOGS_DIR, item.id, 'base.md');
                    let rawMd: string;
                    try {
                        rawMd = await readFile(mdPath, 'utf-8');
                    } catch (err) {
                        if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
                            logger.warn(`Skipping "${item.id}": missing ${mdPath}`);
                            continue;
                        }
                        throw err;
                    }
                    untouched.delete(item.id);
                    const body = stripFrontmatter(rawMd);
                    const filePath = `src/assets/blogs/${item.id}/base.md`;

                    const data = await parseData({
                        id: item.id,
                        filePath,
                        data: {
                            title: item.title,
                            pubDate,
                            description: item.description,
                            tags: item.tags ?? [],
                            cover: item.cover ?? false,
                            hidden_until: item.hidden_until,
                            draft: item.draft ?? false,
                        },
                    });

                    const rendered = await renderMarkdown(body);
                    const digest = generateDigest({
                        id: item.id,
                        data,
                        body,
                    });

                    store.set({
                        id: item.id,
                        data,
                        body,
                        filePath,
                        rendered,
                        digest,
                    });

                    if (watcher) {
                        watcher.add(mdPath);
                    }
                }

                for (const staleId of untouched) {
                    store.delete(staleId);
                }
            };

            await syncAll();

            if (watcher) {
                watcher.add(BLOGLIST_PATH);
                const normalizedDir = path.normalize(BLOGS_DIR).toLowerCase();
                const onFsChange = async (changedPath: string) => {
                    const norm = path.normalize(changedPath).toLowerCase();
                    if (
                        norm === path.normalize(BLOGLIST_PATH).toLowerCase() ||
                        (norm.startsWith(normalizedDir + path.sep) && norm.endsWith(`${path.sep}base.md`))
                    ) {
                        await syncAll();
                        logger.info(`Reloaded blogs from ${path.relative(BLOGS_DIR, changedPath) || 'bloglist.json'}`);
                    }
                };
                watcher.on('change', onFsChange);
                watcher.on('add', onFsChange);
                watcher.on('unlink', onFsChange);
            }
        },
    },
    schema: z.object({
        title: z.string(),
        pubDate: z.coerce.date(),
        description: z.string().optional(),
        tags: z.array(z.string()).default([]),
        cover: z.union([z.boolean(), z.string()]).default(false),
        hidden_until: z.enum(['date', 'always']).optional(),
        draft: z.boolean().default(false),
    }),
});

export const collections = { blogs };
