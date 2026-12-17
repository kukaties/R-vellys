import React, { useState, useRef, useEffect, useMemo } from 'react';
import { X, Plus, Minus, Trash2, Check, Volume2, VolumeX, RotateCw } from 'lucide-react';

export interface WheelModeOption {
    id: string;
    label: string;
    enabled: boolean;
    isCustom?: boolean;
    votes?: number;
}

const MODE_DESCRIPTIONS: Record<string, string> = {
    'hardcore rävellys': 'Pick your strongest champions and hold nothing back.',
    'nemesis draft': 'Decide what champions your opponents have to play.',
    'impostor': "Each team picks one impostor after the draft. The impostor joins the opposite team's call and tries to help them win instead.",
    'region draft': "Each team chooses a League of Legends region after the draft. Everyone on the team must pick champions from that region.",
    'random champions': 'Every player rolls a random champion for their assigned role, with up to 3 rerolls per player.',
    'mirror mode': 'Both teams play the same champion in each role. Team 1 picks Top, Mid, and Support, while Team 2 picks Jungle and Bottom.',
};

export function getModeDescription(modeLabel: string | null | undefined): string | null {
    if (!modeLabel) return null;
    return MODE_DESCRIPTIONS[modeLabel.trim().toLowerCase()] ?? null;
}

interface ModeWheelModalProps {
    isOpen: boolean;
    onClose: () => void;
    modes: WheelModeOption[];
    onToggleMode: (id: string) => void;
    onAddMode: (label: string) => boolean;
    onRemoveMode: (id: string) => void;
    onSetAllEnabled: (enabled: boolean) => void;
    onUpdateModeVotes: (id: string, votes: number) => void;
    onResetAllVotes: () => void;
    selectedMode: string | null;
    onSelectMode: (mode: string | null) => void;
    isHellMode?: boolean;
}

const SLICE_COLORS = [
    '#1e3a5f',
    '#2a4d7a',
    '#172c49',
    '#345e8f',
    '#224168',
    '#3d4f73',
];

const HELL_SLICE_COLORS = [
    '#7f1d1d',
    '#991b1b',
    '#450a0a',
    '#9a3412',
    '#6b1313',
    '#7c2d12',
];

const SLICE_ACCENT_BORDERS = '#c89b3c';
const HELL_SLICE_ACCENT_BORDERS = '#f97316';

function polarToCartesian(cx: number, cy: number, r: number, angleInDegrees: number) {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
        x: cx + r * Math.cos(angleInRadians),
        y: cy + r * Math.sin(angleInRadians),
    };
}

function createSlicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
    const start = polarToCartesian(cx, cy, r, endAngle);
    const end = polarToCartesian(cx, cy, r, startAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
    return [
        'M', cx, cy,
        'L', start.x, start.y,
        'A', r, r, 0, largeArcFlag, 0, end.x, end.y,
        'Z',
    ].join(' ');
}

function getNormalizedVotes(votes?: number): number {
    if (typeof votes !== 'number' || !Number.isFinite(votes)) return 1;
    return Math.max(1, Math.min(99, Math.round(votes)));
}

export const ModeWheelModal: React.FC<ModeWheelModalProps> = ({
    isOpen,
    onClose,
    modes,
    onToggleMode,
    onAddMode,
    onRemoveMode,
    onSetAllEnabled,
    onUpdateModeVotes,
    onResetAllVotes,
    selectedMode,
    onSelectMode,
    isHellMode = false,
}) => {
    const [newModeText, setNewModeText] = useState('');
    const [inputError, setInputError] = useState<string | null>(null);
    const [rotation, setRotation] = useState(0);
    const [isSpinning, setIsSpinning] = useState(false);
    const [lastSpunResult, setLastSpunResult] = useState<string | null>(selectedMode);
    const [isMuted, setIsMuted] = useState(false);
    const [hoveredMode, setHoveredMode] = useState<WheelModeOption | null>(null);
    const [voteDrafts, setVoteDrafts] = useState<Record<string, string>>({});

    const spinTimeoutRef = useRef<number | null>(null);
    const tickTimersRef = useRef<number[]>([]);
    const audioCtxRef = useRef<AudioContext | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const activeModes = useMemo(() => modes.filter((m) => m.enabled), [modes]);
    const totalActiveVotes = useMemo(
        () => activeModes.reduce((sum, m) => sum + getNormalizedVotes(m.votes), 0),
        [activeModes]
    );

    const activeSlices = useMemo(() => {
        if (activeModes.length === 0 || totalActiveVotes <= 0) return [];
        let cursor = 0;
        return activeModes.map((mode) => {
            const weight = getNormalizedVotes(mode.votes);
            const sliceSpan = (weight / totalActiveVotes) * 360;
            const startAngle = cursor;
            const endAngle = cursor + sliceSpan;
            const midAngle = startAngle + sliceSpan / 2;
            cursor = endAngle;
            return { mode, weight, sliceSpan, startAngle, endAngle, midAngle };
        });
    }, [activeModes, totalActiveVotes]);

    const hoveredModeDescription =
        hoveredMode && !hoveredMode.isCustom ? getModeDescription(hoveredMode.label) : null;

    useEffect(() => {
        setLastSpunResult(selectedMode);
    }, [selectedMode]);

    useEffect(() => {
        if (!isOpen) setHoveredMode(null);
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isSpinning) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isSpinning, onClose]);

    useEffect(() => {
        return () => {
            if (spinTimeoutRef.current) window.clearTimeout(spinTimeoutRef.current);
            tickTimersRef.current.forEach((t) => window.clearTimeout(t));
            tickTimersRef.current = [];
        };
    }, []);

    const playTick = (freq = 520, duration = 0.025, volume = 0.05) => {
        if (isMuted) return;
        try {
            const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            if (!AudioCtx) return;
            if (!audioCtxRef.current) {
                audioCtxRef.current = new AudioCtx();
            }
            const ctx = audioCtxRef.current;
            if (ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
            }
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, ctx.currentTime);
            gain.gain.setValueAtTime(volume, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + duration);
        } catch {
            // Audio playback optional
        }
    };

    const scheduleSpinTicks = (durationMs: number, slicesCount: number) => {
        tickTimersRef.current.forEach((t) => window.clearTimeout(t));
        tickTimersRef.current = [];
        if (isMuted || slicesCount <= 1) return;

        const totalTicks = Math.min(34, Math.max(16, slicesCount * 4));
        for (let i = 0; i < totalTicks; i++) {
            const progress = i / totalTicks;
            // Inverse of ease-out curve so ticks slow down cleanly with the wheel
            const timeOffset = Math.pow(progress, 1.85) * (durationMs - 180);
            const timerId = window.setTimeout(() => {
                playTick(480 + (i % 2) * 80, 0.02, 0.04);
            }, timeOffset);
            tickTimersRef.current.push(timerId);
        }
    };

    const pickWeightedSlice = () => {
        if (activeSlices.length === 0) return null;
        let r = Math.random() * totalActiveVotes;
        for (const slice of activeSlices) {
            r -= slice.weight;
            if (r <= 0) return slice;
        }
        return activeSlices[activeSlices.length - 1];
    };

    const handleSpin = () => {
        if (isSpinning || activeSlices.length === 0) return;

        const winnerSlice = pickWeightedSlice();
        if (!winnerSlice) return;
        const winner = winnerSlice.mode;
        const jitter = activeSlices.length > 1 ? (Math.random() - 0.5) * winnerSlice.sliceSpan * 0.65 : 0;
        const targetSliceAngle = winnerSlice.midAngle + jitter;
        const desiredMod = (360 - (targetSliceAngle % 360) + 360) % 360;

        const currentMod = ((rotation % 360) + 360) % 360;
        const forwardDelta = (desiredMod - currentMod + 360) % 360;
        const extraSpins = 5 * 360;
        const nextRotation = rotation + extraSpins + forwardDelta;

        const spinDurationMs = 4000;
        setIsSpinning(true);
        setHoveredMode(null);
        setLastSpunResult(null);
        setRotation(nextRotation);
        scheduleSpinTicks(spinDurationMs, activeSlices.length);

        if (spinTimeoutRef.current) window.clearTimeout(spinTimeoutRef.current);
        spinTimeoutRef.current = window.setTimeout(() => {
            setIsSpinning(false);
            setLastSpunResult(winner.label);
            onSelectMode(winner.label);
            playTick(740, 0.14, 0.07);
        }, spinDurationMs);
    };

    const handleStopSpin = () => {
        if (!isSpinning || activeSlices.length === 0) return;
        if (spinTimeoutRef.current) window.clearTimeout(spinTimeoutRef.current);
        tickTimersRef.current.forEach((t) => window.clearTimeout(t));
        tickTimersRef.current = [];

        const winnerSlice = pickWeightedSlice();
        if (!winnerSlice) return;
        const winner = winnerSlice.mode;
        const targetSliceAngle = winnerSlice.midAngle;
        const desiredMod = (360 - (targetSliceAngle % 360) + 360) % 360;
        const currentMod = ((rotation % 360) + 360) % 360;
        const delta = (desiredMod - currentMod + 360) % 360;
        const finalRotation = rotation + delta;

        setIsSpinning(false);
        setRotation(finalRotation);
        setLastSpunResult(winner.label);
        onSelectMode(winner.label);
        playTick(740, 0.14, 0.07);
    };

    const handleAddSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = newModeText.trim();
        if (!trimmed) {
            setInputError('Enter a mode name first.');
            return;
        }
        if (trimmed.length > 48) {
            setInputError('Keep mode names under 48 characters.');
            return;
        }
        const added = onAddMode(trimmed);
        if (!added) {
            setInputError('That mode is already in the list.');
            return;
        }
        setNewModeText('');
        setInputError(null);
        inputRef.current?.focus();
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
            onClick={(e) => {
                if (e.target === e.currentTarget && !isSpinning) onClose();
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mode-wheel-title"
        >
            <div
                className={`w-full max-w-6xl border rounded-xl shadow-2xl overflow-hidden my-auto transition-colors duration-300 ${
                    isHellMode
                        ? 'bg-stone-950 border-red-800/80 shadow-red-950/60'
                        : 'bg-slate-900 border-blue-800/70'
                }`}
            >
                {/* Modal Header */}
                <div
                    className={`flex items-center justify-between px-6 py-4 border-b transition-colors duration-300 ${
                        isHellMode
                            ? 'border-red-900/70 bg-red-950/35'
                            : 'border-blue-900/70 bg-slate-900/90'
                    }`}
                >
                    <div>
                        <h2
                            id="mode-wheel-title"
                            className={`text-xl sm:text-2xl font-bold tracking-wide ${
                                isHellMode ? 'text-orange-400' : 'text-[#fcc96b]'
                            }`}
                        >
                            Rävellys Mode Wheel
                        </h2>
                        <p className={`text-xs sm:text-sm mt-0.5 ${isHellMode ? 'text-red-200/80' : 'text-blue-300'}`}>
                            Pick which modes go on the wheel, add your own, and spin to decide.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setIsMuted((m) => !m)}
                            className={`p-2 rounded-lg transition-colors ${
                                isHellMode
                                    ? 'text-red-200 hover:text-orange-300 hover:bg-red-900/40'
                                    : 'text-blue-300 hover:text-[#fcc96b] hover:bg-blue-900/40'
                            }`}
                            title={isMuted ? 'Unmute wheel sound' : 'Mute wheel sound'}
                            aria-label={isMuted ? 'Unmute wheel sound' : 'Mute wheel sound'}
                        >
                            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSpinning}
                            className={`p-2 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                                isHellMode
                                    ? 'text-red-200 hover:text-white hover:bg-red-900/40'
                                    : 'text-blue-300 hover:text-white hover:bg-blue-900/40'
                            }`}
                            aria-label="Close mode wheel"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Modal Body */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 p-6 sm:p-8 items-center">
                    {/* Left: Wheel & Spin */}
                    <div className="lg:col-span-7 flex flex-col items-center justify-center">
                        <div className="relative w-80 h-80 sm:w-[440px] sm:h-[440px] xl:w-[500px] xl:h-[500px] flex items-center justify-center">
                            {/* Top Pointer */}
                            <div
                                className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_4px_8px_rgba(0,0,0,0.7)]"
                                aria-hidden="true"
                            >
                                <svg width="36" height="40" viewBox="0 0 28 32">
                                    <polygon
                                        points="14,30 2,4 26,4"
                                        fill={isHellMode ? '#fb923c' : '#fcc96b'}
                                        stroke="#0a1428"
                                        strokeWidth="2.5"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </div>

                            {/* Rotating Wheel SVG */}
                            <div
                                className={`w-full h-full rounded-full border-4 overflow-hidden transition-colors duration-300 ${
                                    isHellMode
                                        ? 'border-orange-500 bg-stone-950 shadow-[0_0_45px_rgba(220,38,38,0.45)]'
                                        : 'border-[#c89b3c] bg-slate-950 shadow-[0_0_35px_rgba(10,20,40,0.9)]'
                                }`}
                                style={{
                                    transform: `rotate(${rotation}deg)`,
                                    transition: isSpinning
                                        ? 'transform 4000ms cubic-bezier(0.12, 0.85, 0.18, 1)'
                                        : 'none',
                                }}
                            >
                                {activeModes.length === 0 ? (
                                    <div className="w-full h-full flex items-center justify-center text-center px-8 text-blue-300 text-sm">
                                        Tick at least one mode to spin the wheel.
                                    </div>
                                ) : (
                                    <svg viewBox="0 0 400 400" className="w-full h-full">
                                        {activeModes.length === 1 ? (
                                            <g
                                                onMouseEnter={() => {
                                                    if (!isSpinning) setHoveredMode(activeModes[0]);
                                                }}
                                                onMouseLeave={() =>
                                                    setHoveredMode((prev) => (prev?.id === activeModes[0].id ? null : prev))
                                                }
                                            >
                                                <circle
                                                    cx="200"
                                                    cy="200"
                                                    r="198"
                                                    fill={SLICE_COLORS[0]}
                                                    stroke={SLICE_ACCENT_BORDERS}
                                                    strokeWidth="2"
                                                />
                                                <text
                                                    x="200"
                                                    y="120"
                                                    textAnchor="middle"
                                                    dominantBaseline="middle"
                                                    fill="#f8fafc"
                                                    fontSize="16"
                                                    fontWeight="700"
                                                >
                                                    {activeModes[0].label.length > 20
                                                        ? `${activeModes[0].label.slice(0, 19)}…`
                                                        : activeModes[0].label}
                                                </text>
                                            </g>
                                        ) : (
                                            activeSlices.map(({ mode, sliceSpan, startAngle, endAngle, midAngle }, idx) => {
                                                const isHardcoreSlice = mode.label.trim().toUpperCase() === 'HARDCORE RÄVELLYS';
                                                const isImpostorSlice = mode.label.trim().toLowerCase() === 'impostor';
                                                const isRegionSlice = mode.label.trim().toLowerCase() === 'region draft';
                                                const isRandomChampsSlice = mode.label.trim().toLowerCase() === 'random champions';
                                                const isMirrorSlice = mode.label.trim().toLowerCase() === 'mirror mode';
                                                const palette = isHellMode ? HELL_SLICE_COLORS : SLICE_COLORS;
                                                const fill = isHardcoreSlice && !isHellMode
                                                    ? '#7f1d1d'
                                                    : isImpostorSlice && !isHellMode
                                                        ? '#166534'
                                                        : isRegionSlice && !isHellMode
                                                            ? '#155e75'
                                                            : isRandomChampsSlice && !isHellMode
                                                                ? '#4c1d95'
                                                                : isMirrorSlice && !isHellMode
                                                                    ? '#78350f'
                                                                    : palette[idx % palette.length];
                                                const sliceStroke = isHellMode
                                                    ? HELL_SLICE_ACCENT_BORDERS
                                                    : SLICE_ACCENT_BORDERS;

                                                // Dynamic text truncation & font sizing based on slice angle width
                                                const maxChars = sliceSpan < 26 ? 12 : sliceSpan < 42 ? 16 : 22;
                                                const displayLabel =
                                                    mode.label.length > maxChars
                                                        ? `${mode.label.slice(0, maxChars - 1)}…`
                                                        : mode.label;
                                                const fontSize =
                                                    sliceSpan < 24 ? 11 : sliceSpan < 40 ? 13 : 15.5;

                                                return (
                                                    <g
                                                        key={mode.id}
                                                        onMouseEnter={() => {
                                                            if (!isSpinning) setHoveredMode(mode);
                                                        }}
                                                        onMouseLeave={() =>
                                                            setHoveredMode((prev) => (prev?.id === mode.id ? null : prev))
                                                        }
                                                    >
                                                        <path
                                                            d={createSlicePath(200, 200, 198, startAngle, endAngle)}
                                                            fill={fill}
                                                            stroke={sliceStroke}
                                                            strokeWidth="1.5"
                                                        />
                                                        <g transform={`rotate(${midAngle} 200 200)`}>
                                                            <text
                                                                x="200"
                                                                y="80"
                                                                textAnchor="middle"
                                                                dominantBaseline="middle"
                                                                fill="#f1f5f9"
                                                                fontSize={fontSize}
                                                                fontWeight="600"
                                                                transform={`rotate(-90 200 80)`}
                                                            >
                                                                {displayLabel}
                                                            </text>
                                                        </g>
                                                    </g>
                                                );
                                            })
                                        )}
                                        {/* Center Hub */}
                                        <circle
                                            cx="200"
                                            cy="200"
                                            r="24"
                                            fill={isHellMode ? '#1c0909' : '#0f172a'}
                                            stroke={isHellMode ? '#fb923c' : '#fcc96b'}
                                            strokeWidth="4"
                                        />
                                        <circle cx="200" cy="200" r="8" fill={isHellMode ? '#fb923c' : '#fcc96b'} />
                                    </svg>
                                )}
                            </div>
                        </div>

                        {/* Result Banner */}
                        <div className="mt-6 w-full min-h-[76px] flex items-center justify-center">
                            {isSpinning ? (
                                <p className={`text-base sm:text-lg font-medium tracking-wide ${isHellMode ? 'text-orange-300' : 'text-blue-300'}`}>
                                    Spinning the wheel...
                                </p>
                            ) : lastSpunResult ? (
                                <div
                                    className={`w-full max-w-lg border-2 rounded-xl px-6 py-3.5 text-center shadow-lg ${
                                        isHellMode
                                            ? 'bg-red-950/75 border-orange-500 shadow-red-950/60'
                                            : 'bg-blue-950/80 border-[#fcc96b]/80'
                                    }`}
                                >
                                    <p className={`text-xs uppercase tracking-wider ${isHellMode ? 'text-red-200' : 'text-blue-300'}`}>
                                        Selected Mode
                                    </p>
                                    <p className={`text-2xl sm:text-3xl font-extrabold truncate mt-0.5 ${isHellMode ? 'text-orange-400' : 'text-[#fcc96b]'}`}>
                                        {lastSpunResult}
                                    </p>
                                    {getModeDescription(lastSpunResult) && (
                                        <p className={`text-xs sm:text-sm mt-1.5 leading-snug ${isHellMode ? 'text-red-100/90' : 'text-blue-100/90'}`}>
                                            {getModeDescription(lastSpunResult)}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <p className={`text-sm sm:text-base ${isHellMode ? 'text-red-300/80' : 'text-blue-400'}`}>
                                    {activeModes.length} {activeModes.length === 1 ? 'mode' : 'modes'} ready on the wheel
                                </p>
                            )}
                        </div>

                        {/* Spin & Action Controls */}
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 w-full">
                            <button
                                type="button"
                                onClick={isSpinning ? handleStopSpin : handleSpin}
                                disabled={activeModes.length === 0}
                                className={`font-semibold py-2.5 px-6 rounded-lg shadow-lg transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${
                                    isHellMode
                                        ? 'bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 text-white'
                                        : 'bg-[#fcc96b] hover:bg-[#eeb85a] text-blue-950'
                                }`}
                            >
                                <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
                                {isSpinning ? 'Stop!' : lastSpunResult ? 'Spin Again' : 'Spin Wheel'}
                            </button>

                            {lastSpunResult && !isSpinning && (
                                <>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 px-5 rounded-lg transition-colors whitespace-nowrap shrink-0"
                                    >
                                        Use Mode
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setLastSpunResult(null);
                                            onSelectMode(null);
                                        }}
                                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium py-2.5 px-4 rounded-lg border border-slate-700 transition-colors whitespace-nowrap shrink-0"
                                    >
                                        Clear
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Right: Checkboxes + Add Custom Mode */}
                    <div
                        className={`lg:col-span-5 flex flex-col self-stretch border rounded-lg p-5 transition-colors duration-300 ${
                            isHellMode
                                ? 'bg-red-950/25 border-red-900/70'
                                : 'bg-slate-800/40 border-blue-900/60'
                        }`}
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <span className="text-sm font-semibold text-slate-100">
                                Wheel Options ({activeModes.length}/{modes.length})
                                {totalActiveVotes > activeModes.length && (
                                    <span className="ml-1.5 text-xs font-normal text-blue-300">
                                        · {totalActiveVotes} votes
                                    </span>
                                )}
                            </span>
                            <div className="flex items-center gap-2.5 text-xs">
                                {modes.some((m) => getNormalizedVotes(m.votes) !== 1) && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setVoteDrafts({});
                                                onResetAllVotes();
                                            }}
                                            disabled={isSpinning}
                                            className="text-amber-300 hover:text-[#fcc96b] transition-colors disabled:opacity-40"
                                            title="Reset all mode votes back to 1"
                                        >
                                            Reset votes
                                        </button>
                                        <span className="text-blue-800" aria-hidden="true">·</span>
                                    </>
                                )}
                                <button
                                    type="button"
                                    onClick={() => onSetAllEnabled(true)}
                                    disabled={isSpinning}
                                    className="text-blue-300 hover:text-[#fcc96b] transition-colors disabled:opacity-40"
                                >
                                    Select all
                                </button>
                                <span className="text-blue-800" aria-hidden="true">/</span>
                                <button
                                    type="button"
                                    onClick={() => onSetAllEnabled(false)}
                                    disabled={isSpinning}
                                    className="text-blue-300 hover:text-[#fcc96b] transition-colors disabled:opacity-40"
                                >
                                    None
                                </button>
                            </div>
                        </div>

                        {/* Add Custom Mode Input */}
                        <form onSubmit={handleAddSubmit} className="mb-3">
                            <div className="flex gap-2">
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={newModeText}
                                    onChange={(e) => {
                                        setNewModeText(e.target.value);
                                        if (inputError) setInputError(null);
                                    }}
                                    placeholder="Add your own mode..."
                                    disabled={isSpinning}
                                    maxLength={48}
                                    className="flex-1 min-w-0 px-3 py-2 bg-blue-950/70 border border-blue-800 rounded-lg text-sm text-slate-100 placeholder-blue-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 disabled:opacity-50"
                                    aria-label="Custom mode name"
                                />
                                <button
                                    type="submit"
                                    disabled={isSpinning}
                                    className="px-3.5 py-2 bg-blue-700 hover:bg-blue-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0"
                                >
                                    <Plus className="w-4 h-4" />
                                    Add
                                </button>
                            </div>
                            {inputError && (
                                <p className="text-xs text-red-400 mt-1.5">{inputError}</p>
                            )}
                        </form>

                        {/* Checkbox List */}
                        <ul className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1 flex-1">
                            {modes.length === 0 ? (
                                <li className="text-sm text-blue-400 italic py-6 text-center">
                                    No modes yet. Add one above!
                                </li>
                            ) : (
                                modes.map((mode) => {
                                    const description = !mode.isCustom ? getModeDescription(mode.label) : null;
                                    const votes = getNormalizedVotes(mode.votes);
                                    const draftValue = voteDrafts[mode.id];
                                    const inputValue = draftValue !== undefined ? draftValue : String(votes);
                                    const chancePercent =
                                        mode.enabled && totalActiveVotes > 0
                                            ? Math.round((votes / totalActiveVotes) * 100)
                                            : 0;

                                    return (
                                        <li
                                            key={mode.id}
                                            onMouseEnter={() => setHoveredMode(mode)}
                                            onMouseLeave={() =>
                                                setHoveredMode((prev) => (prev?.id === mode.id ? null : prev))
                                            }
                                            title={description ?? undefined}
                                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border transition-colors ${
                                                mode.enabled
                                                    ? 'bg-blue-950/60 border-blue-700/70 text-slate-100 hover:border-[#c89b3c]/70'
                                                    : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-600'
                                            }`}
                                        >
                                            <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer select-none">
                                                <input
                                                    type="checkbox"
                                                    checked={mode.enabled}
                                                    onChange={() => onToggleMode(mode.id)}
                                                    onFocus={() => setHoveredMode(mode)}
                                                    onBlur={() =>
                                                        setHoveredMode((prev) => (prev?.id === mode.id ? null : prev))
                                                    }
                                                    disabled={isSpinning}
                                                    className="sr-only"
                                                />
                                                <span
                                                    className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                                        mode.enabled
                                                            ? 'bg-[#fcc96b] border-[#fcc96b] text-blue-950'
                                                            : 'bg-slate-900 border-blue-700'
                                                    }`}
                                                >
                                                    {mode.enabled && <Check className="w-3 h-3 stroke-[3]" />}
                                                </span>
                                                <span className="text-sm truncate">{mode.label}</span>
                                            </label>

                                            <div className="flex items-center gap-1.5 shrink-0">
                                                {mode.enabled && totalActiveVotes > 0 && (
                                                    <span
                                                        className="text-[11px] text-blue-300/80 tabular-nums w-8 text-right hidden sm:inline"
                                                        title={`${votes} ${votes === 1 ? 'vote' : 'votes'} (${chancePercent}% chance)`}
                                                    >
                                                        {chancePercent}%
                                                    </span>
                                                )}
                                                <div
                                                    className={`inline-flex items-center rounded-md border overflow-hidden ${
                                                        isHellMode
                                                            ? 'bg-stone-950/90 border-red-900/70'
                                                            : 'bg-slate-900/90 border-blue-800/80'
                                                    }`}
                                                    title={`Votes for ${mode.label} (weight on wheel)`}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setVoteDrafts((prev) => {
                                                                const next = { ...prev };
                                                                delete next[mode.id];
                                                                return next;
                                                            });
                                                            onUpdateModeVotes(mode.id, Math.max(1, votes - 1));
                                                        }}
                                                        disabled={isSpinning || votes <= 1}
                                                        className="w-6 h-6 flex items-center justify-center text-slate-300 hover:text-white hover:bg-blue-800/60 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                                                        aria-label={`Decrease votes for ${mode.label}`}
                                                    >
                                                        <Minus className="w-3 h-3" />
                                                    </button>
                                                    <input
                                                        type="text"
                                                        inputMode="numeric"
                                                        value={inputValue}
                                                        disabled={isSpinning}
                                                        onChange={(e) => {
                                                            const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 2);
                                                            setVoteDrafts((prev) => ({ ...prev, [mode.id]: digits }));
                                                            if (digits !== '') {
                                                                const parsed = parseInt(digits, 10);
                                                                if (parsed >= 1) {
                                                                    onUpdateModeVotes(mode.id, Math.min(99, parsed));
                                                                }
                                                            }
                                                        }}
                                                        onBlur={() => {
                                                            const raw = voteDrafts[mode.id];
                                                            setVoteDrafts((prev) => {
                                                                const next = { ...prev };
                                                                delete next[mode.id];
                                                                return next;
                                                            });
                                                            if (raw !== undefined) {
                                                                const parsed = parseInt(raw, 10);
                                                                const clamped = Number.isFinite(parsed) && parsed >= 1 ? Math.min(99, parsed) : 1;
                                                                onUpdateModeVotes(mode.id, clamped);
                                                            }
                                                        }}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'Enter') {
                                                                e.currentTarget.blur();
                                                            } else if (e.key === 'ArrowUp') {
                                                                e.preventDefault();
                                                                onUpdateModeVotes(mode.id, Math.min(99, votes + 1));
                                                            } else if (e.key === 'ArrowDown') {
                                                                e.preventDefault();
                                                                onUpdateModeVotes(mode.id, Math.max(1, votes - 1));
                                                            }
                                                        }}
                                                        aria-label={`Votes for ${mode.label}`}
                                                        className="w-8 h-6 text-center text-xs font-semibold tabular-nums bg-transparent text-slate-100 focus:outline-none focus:bg-blue-950/80 disabled:opacity-50"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setVoteDrafts((prev) => {
                                                                const next = { ...prev };
                                                                delete next[mode.id];
                                                                return next;
                                                            });
                                                            onUpdateModeVotes(mode.id, Math.min(99, votes + 1));
                                                        }}
                                                        disabled={isSpinning || votes >= 99}
                                                        className="w-6 h-6 flex items-center justify-center text-slate-300 hover:text-white hover:bg-blue-800/60 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                                                        aria-label={`Increase votes for ${mode.label}`}
                                                    >
                                                        <Plus className="w-3 h-3" />
                                                    </button>
                                                </div>

                                                {mode.isCustom && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onRemoveMode(mode.id)}
                                                        disabled={isSpinning}
                                                        className="p-1 text-slate-400 hover:text-red-400 rounded transition-colors disabled:opacity-40 shrink-0"
                                                        title={`Remove ${mode.label}`}
                                                        aria-label={`Remove ${mode.label}`}
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </li>
                                    );
                                })
                            )}
                        </ul>

                        {/* Hover Explanation Box */}
                        <div
                            className={`mt-3 pt-3 border-t min-h-[62px] flex flex-col justify-center ${
                                isHellMode ? 'border-red-900/60' : 'border-blue-900/60'
                            }`}
                        >
                            {hoveredMode && hoveredModeDescription ? (
                                <>
                                    <p
                                        className={`text-xs font-bold uppercase tracking-wide truncate ${
                                            isHellMode ? 'text-orange-400' : 'text-[#fcc96b]'
                                        }`}
                                    >
                                        {hoveredMode.label}
                                    </p>
                                    <p
                                        className={`text-xs sm:text-sm mt-0.5 leading-snug ${
                                            isHellMode ? 'text-red-100/90' : 'text-blue-100/90'
                                        }`}
                                    >
                                        {hoveredModeDescription}
                                    </p>
                                </>
                            ) : (
                                <p className={`text-xs italic ${isHellMode ? 'text-red-300/60' : 'text-blue-300/70'}`}>
                                    Hover a mode to see its rules.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
