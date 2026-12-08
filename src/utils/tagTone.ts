const TAG_TONES = [
    'blue',
    'cyan',
    'teal',
    'pine',
    'green',
    'lime',
    'olive',
    'lemon',
    'yellow',
    'orange',
    'coral',
    'red',
    'pink',
    'plum',
    'purple',
    'indigo',
    'auburn',
    'brown',
] as const;

export type TagTone = (typeof TAG_TONES)[number];

/** 根据标签文本确定性映射到一个 Primer Display 语义变体，保证列表页与文章页同标签同色。 */
export function getTagTone(tag: string): TagTone {
    let h = 2166136261;
    for (let i = 0; i < tag.length; i++) {
        h ^= tag.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return TAG_TONES[(h >>> 0) % TAG_TONES.length];
}
