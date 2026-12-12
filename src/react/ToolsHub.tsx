import { CounterLabel, TextInput } from '@primer/react';
import {
    CheckIcon,
    ChevronRightIcon,
    CodeSquareIcon,
    CopyIcon,
    SearchIcon,
    UploadIcon,
    ZapIcon,
} from '@primer/octicons-react';
import { useMemo, useRef, useState } from 'react';
import { md5, md5Bytes } from '../utils/md5';
import { getTagTone } from '../utils/tagTone';

export interface ToolItem {
    id: string;
    idx?: number;
    has_page: boolean;
    title: string;
    description?: string;
    href?: string;
    placeholder?: string;
    tags?: string[];
    badge?: string;
}

interface Props {
    tools: ToolItem[];
}

const MAX_INPUT_LEN = 65535;

function bytesToBase64(bytes: Uint8Array): string {
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
    const bin = atob(b64.trim());
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
}

function InstantMd5Box({ placeholder }: { placeholder?: string }) {
    const [val, setVal] = useState('');
    const [fileDigest, setFileDigest] = useState<{ name: string; hash: string } | null>(null);
    const [upper, setUpper] = useState(false);
    const [copied, setCopied] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const digest = useMemo(() => {
        const raw = fileDigest ? fileDigest.hash : val ? md5(val) : '';
        if (!raw) return '';
        return upper ? raw.toUpperCase() : raw;
    }, [val, fileDigest, upper]);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const buf = await file.arrayBuffer();
        const hash = md5Bytes(new Uint8Array(buf));
        setFileDigest({ name: file.name, hash });
        setVal('');
        e.target.value = '';
    };

    const copyDigest = async () => {
        if (!digest) return;
        try {
            await navigator.clipboard.writeText(digest);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
        } catch {
            /* ignore */
        }
    };

    return (
        <div className="tool-instant">
            <div className="tool-instant__input-row">
                <input
                    type="text"
                    className="tool-instant__input"
                    value={val}
                    maxLength={MAX_INPUT_LEN}
                    onChange={(e) => {
                        setFileDigest(null);
                        setVal(e.target.value);
                    }}
                    placeholder={
                        fileDigest
                            ? `已选择文件: ${fileDigest.name}`
                            : (placeholder ?? '输入内容或上传文件')
                    }
                    aria-label="MD5 输入文本"
                    spellCheck={false}
                />
                <input
                    ref={fileInputRef}
                    type="file"
                    className="tool-instant__file-hidden"
                    onChange={handleFileChange}
                    aria-label="选择文件计算 MD5"
                />
                <button
                    type="button"
                    className={`tool-instant__upload${fileDigest ? ' is-active' : ''}`}
                    onClick={() => fileInputRef.current?.click()}
                    title={fileDigest ? `已选文件：${fileDigest.name}（点击更换）` : '上传文件计算 MD5'}
                    aria-label="上传文件"
                >
                    <UploadIcon size={14} />
                </button>
            </div>
            <div className="tool-instant__result">
                <code className="tool-instant__code">{digest || '…'}</code>
                <button
                    type="button"
                    className={`tool-instant__switch${upper ? ' is-active' : ''}`}
                    onClick={() => setUpper((v) => !v)}
                    aria-pressed={upper}
                    title={'切换大写或小写'}
                >
                    {upper ? 'A' : 'A'}
                </button>
                <button
                    type="button"
                    className={`tool-instant__copy${copied ? ' is-copied' : ''}`}
                    onClick={copyDigest}
                    disabled={!digest}
                    aria-label="复制 MD5 结果"
                    title="复制"
                >
                    {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                </button>
            </div>
        </div>
    );
}

function InstantBase64Box({ placeholder }: { placeholder?: string }) {
    const [val, setVal] = useState('');
    const [decode, setDecode] = useState(false);
    const [copied, setCopied] = useState(false);

    const { result, error } = useMemo(() => {
        if (!val) return { result: '', error: '' };
        try {
            if (decode) {
                const text = new TextDecoder('utf-8', { fatal: true }).decode(
                    base64ToBytes(val),
                );
                return { result: text, error: '' };
            }
            return {
                result: bytesToBase64(new TextEncoder().encode(val)),
                error: '',
            };
        } catch {
            return { result: '', error: '无效的 Base64 输入' };
        }
    }, [val, decode]);

    const copyResult = async () => {
        if (!result) return;
        try {
            await navigator.clipboard.writeText(result);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
        } catch {
            /* ignore */
        }
    };

    return (
        <div className="tool-instant">
            <input
                type="text"
                className="tool-instant__input"
                value={val}
                maxLength={MAX_INPUT_LEN}
                onChange={(e) => setVal(e.target.value)}
                placeholder={placeholder ?? '输入文本或 Base64…'}
                aria-label="Base64 输入文本"
                spellCheck={false}
            />
            <div className="tool-instant__result">
                <code
                    className={`tool-instant__code${error ? ' tool-instant__code--err' : ''}`}
                >
                    {error || result || '等待输入…'}
                </code>
                <button
                    type="button"
                    className={`tool-instant__switch${decode ? ' is-active' : ''}`}
                    onClick={() => setDecode((v) => !v)}
                    aria-pressed={decode}
                    title="切换编码或解码"
                >
                    {decode ? '解码' : '编码'}
                </button>
                <button
                    type="button"
                    className={`tool-instant__copy${copied ? ' is-copied' : ''}`}
                    onClick={copyResult}
                    disabled={!result}
                    aria-label="复制 Base64 结果"
                    title="复制结果"
                >
                    {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                </button>
            </div>
        </div>
    );
}

export default function ToolsHub({ tools }: Props) {
    const [query, setQuery] = useState('');

    const sorted = useMemo(
        () => [...tools].sort((a, b) => (b.idx ?? 0) - (a.idx ?? 0)),
        [tools],
    );

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return sorted;
        return sorted.filter((t) => {
            const hay = `${t.title} ${t.description ?? ''} ${(t.tags ?? []).join(' ')}`.toLowerCase();
            return hay.includes(q);
        });
    }, [sorted, query]);

    return (
        <div className="tools-hub">
            <div className="blog__header primer-enter" style={{ animationDelay: '40ms' }}>
                <h2 className="blog__title">工具</h2>
                <CounterLabel>{filtered.length}</CounterLabel>
            </div>

            <div className="blog__controls">
                <div className="blog__search tools-search">
                    <TextInput
                        leadingVisual={SearchIcon}
                        value={query}
                        maxLength={MAX_INPUT_LEN}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="搜索工具名称、描述或标签…"
                        aria-label="搜索工具"
                        block
                    />
                </div>
            </div>

            {filtered.length === 0 ? (
                <p className="blog__empty">没有匹配的工具。</p>
            ) : (
                <div className="tools-grid">
                    {filtered.map((tool, idx) =>
                        !tool.has_page ? (
                            <div
                                key={tool.id}
                                className="tool-card tool-card--instant primer-enter"
                                style={{ animationDelay: `${80 + idx * 35}ms` }}
                            >
                                <div className="tool-card__head">
                                    <span className="tool-card__icon" aria-hidden="true">
                                        <ZapIcon size={18} />
                                    </span>
                                    <h2 className="tool-card__title">{tool.title}</h2>
                                    {tool.badge && (
                                        <span className="tool-card__badge">{tool.badge}</span>
                                    )}
                                </div>
                                {tool.tags && tool.tags.length > 0 && (
                                    <div className="tool-card__tags">
                                        {tool.tags.map((tag) => (
                                            <span
                                                key={tag}
                                                className={`primer-label primer-label--${getTagTone(tag)}`}
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {tool.description && (
                                    <p className="tool-card__desc">{tool.description}</p>
                                )}
                                {tool.id === 'md5' && (
                                    <InstantMd5Box placeholder={tool.placeholder} />
                                )}
                                {tool.id === 'base64' && (
                                    <InstantBase64Box placeholder={tool.placeholder} />
                                )}
                            </div>
                        ) : (
                            <a
                                key={tool.id}
                                className="tool-card primer-enter"
                                style={{ animationDelay: `${80 + idx * 35}ms` }}
                                href={tool.href ?? `/tools/${tool.id}`}
                            >
                                <div className="tool-card__head">
                                    <span className="tool-card__icon" aria-hidden="true">
                                        <CodeSquareIcon size={18} />
                                    </span>
                                    <h2 className="tool-card__title">{tool.title}</h2>
                                    {tool.badge && (
                                        <span className="tool-card__badge">{tool.badge}</span>
                                    )}
                                    <span className="tool-card__ext" aria-hidden="true">
                                        <ChevronRightIcon size={16} />
                                    </span>
                                </div>
                                {tool.tags && tool.tags.length > 0 && (
                                    <div className="tool-card__tags">
                                        {tool.tags.map((tag) => (
                                            <span
                                                key={tag}
                                                className={`primer-label primer-label--${getTagTone(tag)}`}
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {tool.description && (
                                    <p className="tool-card__desc">{tool.description}</p>
                                )}
                            </a>
                        ),
                    )}
                </div>
            )}
        </div>
    );
}
