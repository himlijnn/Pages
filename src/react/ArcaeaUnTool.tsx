import { CheckIcon, CopyIcon, DownloadIcon, TrashIcon, UploadIcon } from '@primer/octicons-react';
import { useMemo, useRef, useState } from 'react';
import { md5 } from '../utils/md5';

interface UnPair {
    key: string;
    value: string;
}

const encoder = new TextEncoder();

/** 标准 UTF-8 字节字典序降序（与 memcmp + 长度比较一致） */
function compareKeysDesc(k1: string, k2: string): number {
    const b1 = encoder.encode(k1);
    const b2 = encoder.encode(k2);
    const len = Math.min(b1.length, b2.length);
    for (let i = 0; i < len; i++) {
        if (b1[i] > b2[i]) return -1;
        if (b1[i] < b2[i]) return 1;
    }
    if (b1.length > b2.length) return -1;
    if (b1.length < b2.length) return 1;
    return 0;
}

function parseAndSortUn(xml: string): { pairs: UnPair[]; result: string; hash: string } {
    const re = /<key>([\s\S]*?)<\/key>\s*<integer>([\s\S]*?)<\/integer>/g;
    const pairs: UnPair[] = [];
    let match: RegExpExecArray | null;
    while ((match = re.exec(xml)) !== null) {
        pairs.push({ key: match[1], value: match[2] });
    }
    pairs.sort((a, b) => compareKeysDesc(a.key, b.key));
    const result = pairs.map((p) => `${p.key}&${p.value}`).join('$');
    const hash = result ? md5(result) : '';
    return { pairs, result, hash };
}

export default function ArcaeaUnTool() {
    const [xml, setXml] = useState('');
    const [fileName, setFileName] = useState('');
    const [copied, setCopied] = useState(false);
    const [copiedMd5, setCopiedMd5] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const { pairs, result, hash } = useMemo(() => parseAndSortUn(xml), [xml]);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const text = await file.text();
        setFileName(file.name);
        setXml(text);
        e.target.value = '';
    };

    const handleCopy = async () => {
        if (!result) return;
        try {
            await navigator.clipboard.writeText(result);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
        } catch {
            /* ignore */
        }
    };

    const handleCopyMd5 = async () => {
        if (!hash) return;
        try {
            await navigator.clipboard.writeText(hash);
            setCopiedMd5(true);
            window.setTimeout(() => setCopiedMd5(false), 1500);
        } catch {
            /* ignore */
        }
    };

    const handleDownload = () => {
        if (!result) return;
        const blob = new Blob([result], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'un_za.txt';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="codec-tool">
            <div className="codec-tool__panel">
                <div className="codec-tool__bar">
                    <label className="codec-tool__label" htmlFor="un-input">
                        输入 un(.plist) 内容{fileName ? `（${fileName}）` : ''}
                    </label>
                    <div className="codec-tool__btns">
                        <input
                            ref={fileInputRef}
                            type="file"
                            className="tool-instant__file-hidden"
                            onChange={handleFileChange}
                            aria-label="选择 un 文件"
                        />
                        <button
                            type="button"
                            className="codec-tool__btn"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <UploadIcon size={14} />
                            <span>上传</span>
                        </button>
                        <button
                            type="button"
                            className="codec-tool__btn"
                            onClick={() => {
                                setXml('');
                                setFileName('');
                            }}
                            disabled={!xml}
                        >
                            <TrashIcon size={14} />
                            <span>清空</span>
                        </button>
                    </div>
                </div>
                <textarea
                    id="un-input"
                    className="codec-tool__textarea"
                    rows={6}
                    value={xml}
                    onChange={(e) => {
                        setFileName('');
                        setXml(e.target.value);
                    }}
                    placeholder={"输入内容或上传文件\n<key>aegleseeker_challenge|0|102</key>\n<integer>1</integer>\n…"}
                    spellCheck={false}
                />
            </div>

            <div className="codec-tool__panel">
                <div className="codec-tool__bar">
                    <span className="codec-tool__label">
                        Z-A 字典排序并处理
                    </span>
                    <div className="codec-tool__btns">
                        <button
                            type="button"
                            className={`codec-tool__btn${copied ? ' is-copied' : ''}`}
                            onClick={handleCopy}
                            disabled={!result}
                        >
                            {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                            <span>{copied ? '已复制' : '复制'}</span>
                        </button>
                        <button
                            type="button"
                            className="codec-tool__btn"
                            onClick={handleDownload}
                            disabled={!result}
                        >
                            <DownloadIcon size={14} />
                            <span>下载</span>
                        </button>
                    </div>
                </div>
                <textarea
                    id="un-output"
                    className="codec-tool__textarea codec-tool__textarea--out"
                    rows={5}
                    value={result}
                    readOnly
                    placeholder={"Z-A 降序排列并拼接为 key&value$\naegleseeker_challenge|0|102&1$\n…"}
                    spellCheck={false}
                />

            </div>

            <div className="codec-tool__panel">
                <div className="codec-tool__bar">
                    <span className="codec-tool__label">计算 un_k</span>
                    <button
                        type="button"
                        className={`codec-tool__btn${copiedMd5 ? ' is-copied' : ''}`}
                        onClick={handleCopyMd5}
                        disabled={!hash}
                    >
                        {copiedMd5 ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                        <span>{copiedMd5 ? '已复制' : '复制'}</span>
                    </button>
                </div>
                <div className="tool-instant__result">
                    <code className="tool-instant__code">
                        {hash || '…'}
                    </code>
                </div>
            </div>
        </div>
    );
}
