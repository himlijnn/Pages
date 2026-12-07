export const SITE = {
    /** 首页标题 */
    homeTitle: "lijnn's blog!",
    /** 子页标题后缀 */
    titleSuffix: ' | lijnn',
    /** 部署地址 */
    url: 'https://lijnn.fyi',
    /** 页面语言 */
    lang: 'zh-CN',
} as const;

export interface NavItem {
    label: string;
    href: string;
    /** 是否匹配同前缀子路由（如 /blog 匹配 /blog/*） */
    matchPrefix?: boolean;
}

export const NAV: readonly NavItem[] = [
    { label: '首页', href: '/' },
    { label: '博客', href: '/blogs', matchPrefix: true },
    { label: '关于', href: '/about' },
];
