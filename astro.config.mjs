// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import rehypeGithubAlerts from './src/plugins/rehype-github-alerts.mjs';

// https://astro.build/config
export default defineConfig({
    site: 'https://lijnn.fyi',
    integrations: [react(), sitemap()],
    markdown: {
        rehypePlugins: [rehypeGithubAlerts],
        shikiConfig: {
            themes: {
                light: 'github-light',
                dark: 'github-dark-dimmed',
            },
        },
    },
    vite: {
        ssr: {
            noExternal: ['@primer/react', '@primer/octicons-react'],
        },
    },
});
