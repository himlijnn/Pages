export const SITE = {
    /** 首页标题 */
    homeTitle: "lijnn's blog!",
    /** 首页描述 */
    homeDescription: "李津的个人博客，平时写点奇思妙想？",
    /** 子页标题后缀 */
    titleSuffix: " | lijnn's blog!",
    /** 部署地址 */
    url: "https://lijnn.fyi",
    /** 页面语言 */
    lang: "zh-CN",
} as const;

export interface NavItem {
    label: string;
    href: string;
    /** 是否匹配同前缀子路由（如 /blog 匹配 /blog/*） */
    matchPrefix?: boolean;
}

export const NAV: readonly NavItem[] = [
    { label: '首页', href: '/' },
    { label: '工具', href: '/tools', matchPrefix: true },
    { label: '博客', href: '/blogs', matchPrefix: true },
    { label: '关于', href: '/about' },
];
