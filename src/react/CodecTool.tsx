import { SegmentedControl } from '@primer/react';
import { ArrowSwitchIcon, CheckIcon, CopyIcon, TrashIcon } from '@primer/octicons-react';
import { useEffect, useState } from 'react';

type Mode = 'b64-enc' | 'b64-dec' | 'url-enc' | 'url-dec' | 'hex-enc' | 'hex-dec' | 'sha256';

const MODES: readonly { id: Mode; label: string }[] = [
    { id: 'b64-enc', label: 'Base64 编码' },
    { id: 'b64-dec', label: 'Base64 解码' },
    { id: 'url-enc', label: 'URL 编码' },
    { id: 'url-dec', label: 'URL 解码' },
    { id: 'hex-enc', label: 'Hex 编码' },
    { id: 'hex-dec', label: 'Hex 解码' },
    { id: 'sha256', label: 'SHA-256' },
];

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

export default function CodecTool() {
    const [mode, setMode] = useState<Mode>('b64-enc');
    const [input, setInput] = useState('Hello, lijnn.fyi!');
    const [output, setOutput] = useState('');
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        let cancelled = false;
        const run = async () => {
            if (!input) {
                setOutput('');
                setError('');
                return;
            }
            try {
                const enc = new TextEncoder();
                const dec = new TextDecoder('utf-8', { fatal: true });
                let res = '';
                switch (mode) {
                    case 'b64-enc':
                        res = bytesToBase64(enc.encode(input));
                        break;
                    case 'b64-dec':
                        res = dec.decode(base64ToBytes(input));
                        break;
                    case 'url-enc':
                        res = encodeURIComponent(input);
                        break;
                    case 'url-dec':
                        res = decodeURIComponent(input);
                        break;
                    case 'hex-enc':
                        res = [...enc.encode(input)]
                            .map((b) => b.toString(16).padStart(2, '0'))
                            .join(' ');
                        break;
                    case 'hex-dec': {
                        const clean = input.replace(/\s+/g, '');
                        if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
                            throw new Error('无效的十六进制字符串');
                        }
                        const bytes = new Uint8Array(clean.length / 2);
                        for (let i = 0; i < bytes.length; i++) {
                            bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
                        }
                        res = dec.decode(bytes);
                        break;
                    }
                    case 'sha256': {
                        const buf = await crypto.subtle.digest('SHA-256', enc.encode(input));
                        res = [...new Uint8Array(buf)]
                            .map((b) => b.toString(16).padStart(2, '0'))
                            .join('');
                        break;
                    }
                }
                if (!cancelled) {
                    setOutput(res);
                    setError('');
                }
            } catch (e) {
                if (!cancelled) {
                    setOutput('');
                    setError(e instanceof Error ? e.message : '转换失败，请检查输入格式');
                }
            }
        };
        void run();
        return () => {
            cancelled = true;
        };
    }, [input, mode]);

    const handleCopy = async () => {
        if (!output) return;
        try {
            await navigator.clipboard.writeText(output);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
        } catch {
            /* ignore */
        }
    };

    const handleSwap = () => {
        if (!output) return;
        setInput(output);
        if (mode === 'b64-enc') setMode('b64-dec');
        else if (mode === 'b64-dec') setMode('b64-enc');
        else if (mode === 'url-enc') setMode('url-dec');
        else if (mode === 'url-dec') setMode('url-enc');
        else if (mode === 'hex-enc') setMode('hex-dec');
        else if (mode === 'hex-dec') setMode('hex-enc');
    };

    return (
        <div className="codec-tool">
            <div className="codec-tool__modes">
                <SegmentedControl
                    aria-label="选择转换模式"
                    size="small"
                    onChange={(idx) => {
                        const next = MODES[idx];
                        if (next) setMode(next.id);
                    }}
                >
                    {MODES.map((m) => (
                        <SegmentedControl.Button key={m.id} selected={mode === m.id}>
                            {m.label}
                        </SegmentedControl.Button>
                    ))}
                </SegmentedControl>
            </div>

            <div className="codec-tool__panel">
                <div className="codec-tool__bar">
                    <label className="codec-tool__label" htmlFor="codec-input">
                        输入内容
                    </label>
                    <div className="codec-tool__btns">
                        {mode !== 'sha256' && (
                            <button
                                type="button"
                                className="codec-tool__btn"
                                onClick={handleSwap}
                                disabled={!output}
                                title="将输出结果填入输入框并切换编解码方向"
                            >
                                <ArrowSwitchIcon size={14} />
                                <span>交换</span>
                            </button>
                        )}
                        <button
                            type="button"
                            className="codec-tool__btn"
                            onClick={() => setInput('')}
                            disabled={!input}
                        >
                            <TrashIcon size={14} />
                            <span>清空</span>
                        </button>
                    </div>
                </div>
                <textarea
                    id="codec-input"
                    className="codec-tool__textarea"
                    rows={5}
                    maxLength={65535}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="在此输入需要转换的文本…"
                    spellCheck={false}
                />
            </div>

            <div className="codec-tool__panel">
                <div className="codec-tool__bar">
                    <label className="codec-tool__label" htmlFor="codec-output">
                        输出结果
                    </label>
                    <button
                        type="button"
                        className={`codec-tool__btn${copied ? ' is-copied' : ''}`}
                        onClick={handleCopy}
                        disabled={!output}
                    >
                        {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                        <span>{copied ? '已复制' : '复制'}</span>
                    </button>
                </div>
                {error ? (
                    <div className="codec-tool__error" role="alert">
                        {error}
                    </div>
                ) : (
                    <textarea
                        id="codec-output"
                        className="codec-tool__textarea codec-tool__textarea--out"
                        rows={5}
                        value={output}
                        readOnly
                        placeholder="转换结果将实时显示在这里…"
                        spellCheck={false}
                    />
                )}
            </div>
        </div>
    );
}
