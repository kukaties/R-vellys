import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Upload, Copy, Check, X, Loader2, Trash2, Plus, ClipboardPaste, AlertCircle } from 'lucide-react';

export type ScoreboardRole = 'Top' | 'Jungle' | 'Mid' | 'Bottom' | 'Support';
export type ScoreboardTeam = 'Team 1' | 'Team 2' | 'Unknown';

export interface ExtractedScoreboardPlayer {
    team: ScoreboardTeam;
    playerName: string;
    champion: string;
    role: ScoreboardRole;
}

type CopyFormat = 'tsv' | 'pipe' | 'csv';

interface AfterGameScreenshotModalProps {
    isOpen: boolean;
    onClose: () => void;
    draftedPlayers: string[];
    isHellMode?: boolean;
}

const ROLE_OPTIONS: ScoreboardRole[] = ['Top', 'Jungle', 'Mid', 'Bottom', 'Support'];
const TEAM_OPTIONS: ScoreboardTeam[] = ['Team 1', 'Team 2', 'Unknown'];

function getCurrentLocalDateString(): string {
    return new Date().toLocaleDateString('en-CA');
}

function escapeCsvCell(value: string): string {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
}

async function fileToPayload(
    file: File
): Promise<{ imageBase64: string; mimeType: string; previewUrl: string }> {
    const rawDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result);
            } else {
                reject(new Error('Failed to read image file.'));
            }
        };
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
    });

    // Resize only very large images (> 4MB or > 2560px) to stay well within upload limits while preserving crisp text
    if (file.size <= 4 * 1024 * 1024) {
        const base64 = rawDataUrl.split(',')[1] || '';
        return {
            imageBase64: base64,
            mimeType: file.type || 'image/png',
            previewUrl: rawDataUrl,
        };
    }

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Invalid image file.'));
        image.src = rawDataUrl;
    });

    const maxDim = 2560;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        const base64 = rawDataUrl.split(',')[1] || '';
        return { imageBase64: base64, mimeType: file.type || 'image/png', previewUrl: rawDataUrl };
    }
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    const compressedUrl = canvas.toDataURL('image/jpeg', 0.92);
    return {
        imageBase64: compressedUrl.split(',')[1] || '',
        mimeType: 'image/jpeg',
        previewUrl: compressedUrl,
    };
}

export const AfterGameScreenshotModal: React.FC<AfterGameScreenshotModalProps> = ({
    isOpen,
    onClose,
    draftedPlayers,
    isHellMode = false,
}) => {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [submittedDate, setSubmittedDate] = useState<string>(getCurrentLocalDateString);
    const [players, setPlayers] = useState<ExtractedScoreboardPlayer[]>([]);
    const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
    const [copyFormat, setCopyFormat] = useState<CopyFormat>('tsv');
    const [includeHeaders, setIncludeHeaders] = useState<boolean>(false);
    const [copied, setCopied] = useState<boolean>(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const outputTextareaRef = useRef<HTMLTextAreaElement>(null);

    const analyzeFile = useCallback(
        async (file: File) => {
            if (!file.type.startsWith('image/')) {
                setError('Please select an image file (PNG, JPEG, or WebP).');
                return;
            }

            setError(null);
            setCopied(false);
            setIsAnalyzing(true);
            const submissionDate = getCurrentLocalDateString();
            setSubmittedDate(submissionDate);

            const controller = new AbortController();
            const timeoutId = window.setTimeout(() => controller.abort(), 35000);

            try {
                const payload = await fileToPayload(file);
                setPreviewUrl(payload.previewUrl);

                const response = await fetch('/api/analyze-postgame', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        imageBase64: payload.imageBase64,
                        mimeType: payload.mimeType,
                        draftedPlayers,
                    }),
                    signal: controller.signal,
                });

                const responseText = await response.text();
                let data: { players?: ExtractedScoreboardPlayer[]; error?: string } = {};
                if (responseText) {
                    try {
                        data = JSON.parse(responseText) as {
                            players?: ExtractedScoreboardPlayer[];
                            error?: string;
                        };
                    } catch {
                        if (!response.ok) {
                            throw new Error(`Server error (${response.status}). Please try again.`);
                        }
                        throw new Error('Received an unexpected response while reading the screenshot.');
                    }
                }

                if (!response.ok) {
                    throw new Error(data.error || 'Failed to read post-game screenshot.');
                }

                if (!Array.isArray(data.players) || data.players.length === 0) {
                    throw new Error('No players were detected in this screenshot.');
                }

                setPlayers(data.players);
            } catch (err) {
                if (err instanceof DOMException && err.name === 'AbortError') {
                    setError('Screenshot analysis timed out. Please try again.');
                } else {
                    const message =
                        err instanceof Error ? err.message : 'Unexpected error analyzing screenshot.';
                    setError(message);
                }
                setPlayers([]);
            } finally {
                window.clearTimeout(timeoutId);
                setIsAnalyzing(false);
            }
        },
        [draftedPlayers]
    );

    useEffect(() => {
        if (!isOpen) return;

        const handlePaste = (e: ClipboardEvent) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of Array.from(items)) {
                if (item.type.startsWith('image/')) {
                    const pastedFile = item.getAsFile();
                    if (pastedFile) {
                        e.preventDefault();
                        void analyzeFile(pastedFile);
                        break;
                    }
                }
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isAnalyzing) {
                onClose();
            }
        };

        window.addEventListener('paste', handlePaste);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('paste', handlePaste);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, isAnalyzing, onClose, analyzeFile]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            void analyzeFile(file);
        }
        e.target.value = '';
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDraggingOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
            void analyzeFile(file);
        }
    };

    const handleClear = () => {
        setPreviewUrl(null);
        setPlayers([]);
        setError(null);
        setCopied(false);
    };

    const handleUpdatePlayer = (
        index: number,
        field: keyof ExtractedScoreboardPlayer,
        value: string
    ) => {
        setPlayers(prev =>
            prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
        );
        setCopied(false);
    };

    const handleRemovePlayer = (index: number) => {
        setPlayers(prev => prev.filter((_, idx) => idx !== index));
        setCopied(false);
    };

    const handleAddPlayer = () => {
        setPlayers(prev => [
            ...prev,
            {
                team: prev.length < 5 ? 'Team 1' : 'Team 2',
                playerName: '',
                champion: '',
                role: ROLE_OPTIONS[prev.length % 5],
            },
        ]);
        setCopied(false);
    };

    const formattedOutput = useMemo(() => {
        if (players.length === 0) return '';

        const headerMap: Record<CopyFormat, string> = {
            tsv: ['Date', 'Player', 'Champion', 'Role'].join('\t'),
            pipe: 'Date | Player | Champion | Role',
            csv: 'Date,Player,Champion,Role',
        };

        const lines = players.map(player => {
            const cleanDate = submittedDate.trim() || getCurrentLocalDateString();
            const cleanName = player.playerName.trim();
            const cleanChamp = player.champion.trim();
            const cleanRole = player.role;

            if (copyFormat === 'tsv') {
                return [
                    cleanDate,
                    cleanName.replace(/[\t\r\n]+/g, ' '),
                    cleanChamp.replace(/[\t\r\n]+/g, ' '),
                    cleanRole,
                ].join('\t');
            }
            if (copyFormat === 'pipe') {
                return `${cleanDate} | ${cleanName} | ${cleanChamp} | ${cleanRole}`;
            }
            return [
                escapeCsvCell(cleanDate),
                escapeCsvCell(cleanName),
                escapeCsvCell(cleanChamp),
                escapeCsvCell(cleanRole),
            ].join(',');
        });

        return includeHeaders ? [headerMap[copyFormat], ...lines].join('\n') : lines.join('\n');
    }, [players, submittedDate, copyFormat, includeHeaders]);

    const handleCopyOutput = async () => {
        if (!formattedOutput) return;
        try {
            await navigator.clipboard.writeText(formattedOutput);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            if (outputTextareaRef.current) {
                outputTextareaRef.current.select();
                document.execCommand('copy');
                setCopied(true);
                setTimeout(() => setCopied(false), 2500);
            }
        }
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="after-game-modal-title"
        >
            <div
                className={`relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border shadow-2xl p-5 sm:p-7 ${
                    isHellMode
                        ? 'bg-gradient-to-b from-[#1f060a] to-[#0f0204] border-red-800/80 text-slate-100'
                        : 'bg-gradient-to-b from-slate-900 to-[#0a1224] border-blue-800/70 text-slate-100'
                }`}
            >
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
                    <div>
                        <h2
                            id="after-game-modal-title"
                            className={`text-xl sm:text-2xl font-bold ${
                                isHellMode ? 'text-orange-400' : 'text-[#fcc96b]'
                            }`}
                        >
                            After Game Screenshot
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-300 mt-1">
                            Upload or paste (Ctrl+V) a post-game scoreboard screenshot to extract date, player, champion, and role for all players.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isAnalyzing}
                        className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-40"
                        aria-label="Close modal"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="mt-5 space-y-5">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                    />

                    {!previewUrl ? (
                        <div
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDraggingOver(true);
                            }}
                            onDragLeave={() => setIsDraggingOver(false)}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    fileInputRef.current?.click();
                                }
                            }}
                            className={`cursor-pointer rounded-xl border-2 border-dashed p-8 sm:p-10 text-center transition-all ${
                                isDraggingOver
                                    ? isHellMode
                                        ? 'border-orange-400 bg-orange-950/35'
                                        : 'border-[#fcc96b] bg-blue-900/35'
                                    : isHellMode
                                      ? 'border-red-800/70 bg-red-950/20 hover:border-orange-500/80 hover:bg-red-950/35'
                                      : 'border-blue-700/70 bg-slate-800/40 hover:border-[#fcc96b]/80 hover:bg-slate-800/70'
                            }`}
                        >
                            <Upload
                                className={`w-10 h-10 mx-auto mb-3 ${
                                    isHellMode ? 'text-orange-400' : 'text-[#fcc96b]'
                                }`}
                            />
                            <p className="text-base font-semibold text-slate-100">
                                Click to upload screenshot or drag and drop
                            </p>
                            <p className="text-xs text-slate-400 mt-2 inline-flex items-center gap-1.5">
                                <ClipboardPaste className="w-3.5 h-3.5" />
                                Tip: Press Ctrl+V anywhere in this window to paste a screenshot directly
                            </p>
                        </div>
                    ) : (
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 rounded-xl bg-black/30 border border-white/10">
                            <img
                                src={previewUrl}
                                alt="Uploaded post-game scoreboard"
                                className="w-full sm:w-48 h-28 object-cover rounded-lg border border-white/10 shrink-0"
                            />
                            <div className="flex-1 min-w-0 space-y-2">
                                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                                    <span>Submitted Date:</span>
                                    <span
                                        className={`font-mono font-semibold px-2 py-0.5 rounded ${
                                            isHellMode
                                                ? 'bg-red-950 text-orange-300 border border-red-800/70'
                                                : 'bg-blue-950 text-[#fcc96b] border border-blue-800/70'
                                        }`}
                                    >
                                        {submittedDate}
                                    </span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={isAnalyzing}
                                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 transition-colors disabled:opacity-50"
                                    >
                                        Upload Another Screenshot
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleClear}
                                        disabled={isAnalyzing}
                                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-transparent hover:bg-white/10 border border-white/15 text-slate-300 transition-colors disabled:opacity-50"
                                    >
                                        Clear
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {isAnalyzing && (
                        <div className="flex items-center justify-center gap-3 py-8 rounded-xl bg-black/25 border border-white/10">
                            <Loader2
                                className={`w-6 h-6 animate-spin ${
                                    isHellMode ? 'text-orange-400' : 'text-[#fcc96b]'
                                }`}
                            />
                            <span className="text-sm font-medium text-slate-200">
                                Reading players, champions, and roles from screenshot...
                            </span>
                        </div>
                    )}

                    {error && (
                        <div
                            role="alert"
                            className="p-3.5 rounded-xl bg-red-950/60 border border-red-600/60 text-red-200 text-sm flex items-start gap-2.5"
                        >
                            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}

                    {!isAnalyzing && players.length > 0 && (
                        <>
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-sm font-semibold text-slate-200">
                                        Extracted Players ({players.length})
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={handleAddPlayer}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200 transition-colors"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Add Row
                                    </button>
                                </div>

                                <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/25">
                                    <table className="w-full text-left text-xs sm:text-sm">
                                        <thead className="bg-white/5 text-slate-300 text-xs uppercase">
                                            <tr>
                                                <th className="py-2 px-3">Team</th>
                                                <th className="py-2 px-3">Player</th>
                                                <th className="py-2 px-3">Champion</th>
                                                <th className="py-2 px-3">Role</th>
                                                <th className="py-2 px-2 w-9" aria-label="Remove row" />
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-white/10">
                                            {players.map((player, idx) => (
                                                <tr key={idx} className="hover:bg-white/5">
                                                    <td className="py-1.5 px-2">
                                                        <select
                                                            value={player.team}
                                                            onChange={(e) =>
                                                                handleUpdatePlayer(idx, 'team', e.target.value)
                                                            }
                                                            aria-label={`Row ${idx + 1} team`}
                                                            className="bg-slate-900/90 border border-white/15 rounded-md px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-[#fcc96b]"
                                                        >
                                                            {TEAM_OPTIONS.map(t => (
                                                                <option key={t} value={t}>
                                                                    {t}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="py-1.5 px-2">
                                                        <input
                                                            type="text"
                                                            value={player.playerName}
                                                            onChange={(e) =>
                                                                handleUpdatePlayer(idx, 'playerName', e.target.value)
                                                            }
                                                            aria-label={`Row ${idx + 1} player name`}
                                                            className="w-full min-w-[130px] bg-slate-900/90 border border-white/15 rounded-md px-2.5 py-1 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-[#fcc96b]"
                                                        />
                                                    </td>
                                                    <td className="py-1.5 px-2">
                                                        <input
                                                            type="text"
                                                            value={player.champion}
                                                            onChange={(e) =>
                                                                handleUpdatePlayer(idx, 'champion', e.target.value)
                                                            }
                                                            aria-label={`Row ${idx + 1} champion`}
                                                            className="w-full min-w-[115px] bg-slate-900/90 border border-white/15 rounded-md px-2.5 py-1 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-[#fcc96b]"
                                                        />
                                                    </td>
                                                    <td className="py-1.5 px-2">
                                                        <select
                                                            value={player.role}
                                                            onChange={(e) =>
                                                                handleUpdatePlayer(idx, 'role', e.target.value)
                                                            }
                                                            aria-label={`Row ${idx + 1} role`}
                                                            className="bg-slate-900/90 border border-white/15 rounded-md px-2 py-1 text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-[#fcc96b]"
                                                        >
                                                            {ROLE_OPTIONS.map(role => (
                                                                <option key={role} value={role}>
                                                                    {role}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="py-1.5 px-2 text-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemovePlayer(idx)}
                                                            className="p-1 rounded text-slate-400 hover:text-red-400 hover:bg-red-950/40 transition-colors"
                                                            title="Remove row"
                                                            aria-label={`Remove row ${idx + 1}`}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div className="space-y-2.5 pt-2 border-t border-white/10">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-semibold text-slate-200 mr-1">
                                            Copy-Pastable Format:
                                        </span>
                                        {(
                                            [
                                                { id: 'tsv', label: 'Spreadsheet (Tab)' },
                                                { id: 'pipe', label: 'Pipe ( | )' },
                                                { id: 'csv', label: 'CSV' },
                                            ] as const
                                        ).map(fmt => (
                                            <button
                                                key={fmt.id}
                                                type="button"
                                                onClick={() => setCopyFormat(fmt.id)}
                                                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                                                    copyFormat === fmt.id
                                                        ? isHellMode
                                                            ? 'bg-orange-500/25 border-orange-400 text-orange-200'
                                                            : 'bg-[#fcc96b]/20 border-[#fcc96b] text-[#fcc96b]'
                                                        : 'bg-slate-800/70 border-white/10 text-slate-300 hover:bg-slate-700/70'
                                                }`}
                                            >
                                                {fmt.label}
                                            </button>
                                        ))}
                                    </div>

                                    <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={includeHeaders}
                                            onChange={(e) => setIncludeHeaders(e.target.checked)}
                                            className="rounded border-white/25 bg-slate-900 text-[#fcc96b] focus:ring-0"
                                        />
                                        Include headers
                                    </label>
                                </div>

                                <textarea
                                    ref={outputTextareaRef}
                                    readOnly
                                    value={formattedOutput}
                                    rows={Math.min(12, Math.max(5, players.length + (includeHeaders ? 1 : 0)))}
                                    onClick={(e) => e.currentTarget.select()}
                                    aria-label="Copy-pastable match results"
                                    className="w-full rounded-xl bg-black/50 border border-white/15 p-3 font-mono text-xs sm:text-sm text-slate-100 focus:outline-none focus:border-[#fcc96b] whitespace-pre overflow-x-auto"
                                />

                                <div className="flex flex-wrap items-center justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200 transition-colors"
                                    >
                                        Close
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleCopyOutput}
                                        className={`inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all shadow-md ${
                                            copied
                                                ? 'bg-emerald-600 text-white'
                                                : isHellMode
                                                  ? 'bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 text-white'
                                                  : 'bg-[#fcc96b] hover:bg-[#eeb85a] text-blue-950'
                                        }`}
                                    >
                                        {copied ? (
                                            <>
                                                <Check className="w-4 h-4" />
                                                Copied!
                                            </>
                                        ) : (
                                            <>
                                                <Copy className="w-4 h-4" />
                                                Copy All
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
