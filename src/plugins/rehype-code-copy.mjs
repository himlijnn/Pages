/**
 * 为 Markdown <pre> 代码块包裹 .code-block 容器并注入右上角一键复制按钮（使用 Primer Octicons）。
 */
const COPY_PATHS = [
    'M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z',
    'M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z',
];

const CHECK_PATH =
    'M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z';

const makeSvg = (cls, paths) => ({
    type: 'element',
    tagName: 'svg',
    properties: {
        className: ['octicon', cls],
        viewBox: '0 0 16 16',
        width: 16,
        height: 16,
        fill: 'currentColor',
        'aria-hidden': 'true',
    },
    children: paths.map((d) => ({
        type: 'element',
        tagName: 'path',
        properties: { d },
        children: [],
    })),
});

export default function rehypeCodeCopy() {
    /** @param {any} node */
    const walk = (node) => {
        if (!node || !Array.isArray(node.children)) return;
        for (let i = 0; i < node.children.length; i++) {
            const child = node.children[i];
            if (child?.type === 'element' && child.tagName === 'pre') {
                node.children[i] = {
                    type: 'element',
                    tagName: 'div',
                    properties: { className: ['code-block'] },
                    children: [
                        child,
                        {
                            type: 'element',
                            tagName: 'button',
                            properties: {
                                type: 'button',
                                className: ['code-copy-btn'],
                                'aria-label': '复制代码',
                                title: '复制代码',
                            },
                            children: [
                                makeSvg('octicon-copy', COPY_PATHS),
                                makeSvg('octicon-check', [CHECK_PATH]),
                            ],
                        },
                    ],
                };
            } else {
                walk(child);
            }
        }
    };

    return (tree) => {
        walk(tree);
    };
}
