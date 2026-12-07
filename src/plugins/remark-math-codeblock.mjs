/**
 * 将 GitHub 风格的 ```math 代码块转换为 remark-math 的 display math 节点，
 * 以便 rehype-katex 统一渲染。
 */
export default function remarkMathCodeblock() {
    /** @param {any} node */
    const walk = (node) => {
        if (!node || typeof node !== 'object') return;
        if (node.type === 'code' && node.lang === 'math') {
            node.type = 'math';
            node.data = {
                hName: 'div',
                hProperties: { className: ['math', 'math-display'] },
                hChildren: [{ type: 'text', value: node.value ?? '' }],
            };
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
