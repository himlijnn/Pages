/**
 * 为带 id 的 h1~h6 标题右侧添加 GitHub 风格的 Octicon 锚点链接图标。
 */
const LINK_PATH =
    'm7.775 3.275 1.25-1.25a3.5 3.5 0 1 1 4.95 4.95l-2.5 2.5a3.5 3.5 0 0 1-4.95 0 .751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018 1.998 1.998 0 0 0 2.83 0l2.5-2.5a2.002 2.002 0 0 0-2.83-2.83l-1.25 1.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042Zm-4.69 9.64a1.998 1.998 0 0 0 2.83 0l1.25-1.25a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042l-1.25 1.25a3.5 3.5 0 1 1-4.95-4.95l2.5-2.5a3.5 3.5 0 0 1 4.95 0 .751.751 0 0 1-.018 1.042.751.751 0 0 1-1.042.018 1.998 1.998 0 0 0-2.83 0l-2.5 2.5a1.998 1.998 0 0 0 0 2.83Z';

const HEADING_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

export default function rehypeHeadingLinks() {
    /** @param {any} node */
    const walk = (node) => {
        if (!node || typeof node !== 'object') return;
        if (
            node.type === 'element' &&
            HEADING_TAGS.has(node.tagName) &&
            typeof node.properties?.id === 'string' &&
            node.properties.id.length > 0
        ) {
            const id = node.properties.id;
            node.children = node.children || [];
            node.children.push({
                type: 'element',
                tagName: 'a',
                properties: {
                    className: ['heading-anchor'],
                    href: `#${id}`,
                    'aria-label': `跳转至本节：${id}`,
                },
                children: [
                    {
                        type: 'element',
                        tagName: 'svg',
                        properties: {
                            className: ['octicon', 'octicon-link'],
                            viewBox: '0 0 16 16',
                            width: 16,
                            height: 16,
                            'aria-hidden': 'true',
                        },
                        children: [
                            {
                                type: 'element',
                                tagName: 'path',
                                properties: { d: LINK_PATH },
                                children: [],
                            },
                        ],
                    },
                ],
            });
            return;
        }
        if (Array.isArray(node.children)) {
            for (const child of node.children) walk(child);
        }
    };

    return (tree) => {
        walk(tree);
    };
}
