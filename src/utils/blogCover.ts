const blogImages = import.meta.glob<{ default: { src: string } }>(
    '../assets/blogs/**/*.{png,jpg,jpeg,webp,avif,svg,gif}',
    { eager: true },
);

/** 根据文章 id 与相对路径解析文章目录内的图片资源 */
export function resolveBlogAsset(id: string, relPath: string): string | undefined {
    const clean = relPath.replace(/^\.\//, '').replace(/^\/+/, '');
    const key = `../assets/blogs/${id}/${clean}`;
    return blogImages[key]?.default?.src;
}

/** 根据文章 id 与 cover 配置解析封面图片地址 */
export function resolveBlogCover(id: string, cover: boolean | string): string | undefined {
    if (!cover) return undefined;
    if (typeof cover === 'string') {
        if (/^(https?:)?\//.test(cover)) return cover;
        return resolveBlogAsset(id, cover);
    }
    const pngSrc = resolveBlogAsset(id, 'cover.png');
    if (pngSrc) return pngSrc;
    const prefix = `../assets/blogs/${id}/cover.`;
    const fallback = Object.entries(blogImages).find(([k]) => k.startsWith(prefix));
    return fallback?.[1]?.default?.src;
}

/** 将渲染后的 HTML 中指向文章目录内的相对图片 src 替换为打包后的资源地址 */
export function resolveBlogHtmlAssets(id: string, html: string): string {
    return html.replace(
        /(<img\b[^>]*\bsrc=["'])([^"']+)(["'][^>]*>)/gi,
        (full, prefix: string, src: string, suffix: string) => {
            if (/^(https?:|data:|\/\/|\/)/i.test(src)) return full;
            const resolved = resolveBlogAsset(id, src);
            return resolved ? `${prefix}${resolved}${suffix}` : full;
        },
    );
}
