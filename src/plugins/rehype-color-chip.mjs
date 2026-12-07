/**
 * 为行内 <code> 中的 HEX / RGB / HSL 颜色值自动附带 GitHub 风格的小色块预览。
 */
const COLOR_RE =
    /^(?:#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\(\s*\d{1,3}%?(?:\s*,\s*|\s+)\d{1,3}%?(?:\s*,\s*|\s+)\d{1,3}%?(?:\s*[,/]\s*[\d.]+%?)?\s*\)|hsla?\(\s*\d{1,3}(?:deg|rad|grad|turn)?(?:\s*,\s*|\s+)\d{1,3}%(?:\s*,\s*|\s+)\d{1,3}%(?:\s*[,/]\s*[\d.]+%?)?\s*\))$/;

export default function rehypeColorChip() {
    /** @param {any} node @param {boolean} inPre */
    const walk = (node, inPre = false) => {
        if (!node || typeof node !== 'object') return;
        const nextInPre = inPre || (node.type === 'element' && node.tagName === 'pre');
        if (
            !nextInPre &&
            node.type === 'element' &&
            node.tagName === 'code' &&
            Array.isArray(node.children) &&
            node.children.length === 1 &&
            node.children[0]?.type === 'text'
        ) {
            const val = node.children[0].value.trim();
            if (COLOR_RE.test(val)) {
                node.children.push({
                    type: 'element',
                    tagName: 'span',
                    properties: {
                        className: ['color-chip'],
                        style: `background-color: ${val};`,
                        'aria-hidden': 'true',
                    },
                    children: [],
                });
                return;
            }
        }
        if (Array.isArray(node.children)) {
            for (const child of node.children) walk(child, nextInPre);
        }
    };

    return (tree) => {
        walk(tree, false);
    };
}
