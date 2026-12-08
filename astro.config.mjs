// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import remarkMath from 'remark-math';
import remarkEmoji from 'remark-emoji';
import rehypeKatex from 'rehype-katex';
import remarkMathCodeblock from './src/plugins/remark-math-codeblock.mjs';
import rehypeGithubAlerts from './src/plugins/rehype-github-alerts.mjs';
import rehypeHeadingLinks from './src/plugins/rehype-heading-links.mjs';
import rehypeColorChip from './src/plugins/rehype-color-chip.mjs';
import rehypeCodeCopy from './src/plugins/rehype-code-copy.mjs';

// https://astro.build/config
export default defineConfig({
    site: 'https://lijnn.fyi',
    prefetch: {
        prefetchAll: true,
        defaultStrategy: 'viewport',
    },
    integrations: [react()],
    markdown: {
        remarkPlugins: [remarkMathCodeblock, remarkMath, remarkEmoji],
        rehypePlugins: [
            rehypeGithubAlerts,
            rehypeHeadingLinks,
            rehypeColorChip,
            rehypeCodeCopy,
            rehypeKatex,
        ],
        shikiConfig: {
            themes: {
                light: 'github-light',
                dark: 'github-dark-dimmed',
            },
            langAlias: {
                armasm: 'asm',
            },
        },
    },
    vite: {
        ssr: {
            noExternal: ['@primer/react', '@primer/octicons-react'],
        },
    },
});
