import React, { useState } from 'react';
import { Check, Shuffle } from 'lucide-react';
import { UserIcon, TrollFaceIcon } from './Icons';
import {
    LOL_REGIONS,
    DEFAULT_DDRAGON_VERSION,
    getChampionIconUrl,
    type RegionChampion,
} from '../data/lolRegions';
import type { PlayerDragInfo } from '../App';

export interface RoleIconInfo {
    name: string;
    imgSrc: string;
    alt: string;
}

const ChampionTile: React.FC<{
    champion: RegionChampion;
    ddVersion: string;
    isHellMode: boolean;
}> = ({ champion, ddVersion, isHellMode }) => {
    const [imgFailed, setImgFailed] = useState(false);
    const initials = champion.name
        .split(/[\s'&.-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');

    return (
        <div
            className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border transition-colors ${
                isHellMode
                    ? 'bg-red-950/35 border-red-900/50 hover:border-orange-500/60'
                    : 'bg-slate-900/65 border-blue-900/50 hover:border-[#c89b3c]/60'
            }`}
            title={champion.name}
        >
            {imgFailed ? (
                <div
                    className={`w-10 h-10 rounded-md flex items-center justify-center text-xs font-bold border ${
                        isHellMode
                            ? 'bg-red-950 border-orange-500/70 text-orange-300'
                            : 'bg-blue-950 border-[#c89b3c]/70 text-[#fcc96b]'
                    }`}
                    aria-hidden="true"
                >
                    {initials}
                </div>
            ) : (
                <img
                    src={getChampionIconUrl(champion.id, ddVersion)}
                    alt={`${champion.name} icon`}
                    crossOrigin="anonymous"
                    loading="lazy"
                    onError={() => setImgFailed(true)}
                    className={`w-10 h-10 rounded-md object-cover border ${
                        isHellMode ? 'border-orange-500/40' : 'border-[#c89b3c]/50'
                    }`}
                />
            )}
            <span className="text-[11px] leading-tight text-center text-slate-200 font-medium line-clamp-2">
                {champion.name}
            </span>
        </div>
    );
};

interface TeamDisplayCardProps {
    title: string;
    players: string[];
    icon: React.ReactNode;
    borderColor?: string;
    playerIconColor?: string;
    teamId: 'teamA' | 'teamB' | 'alternates';
    onPlayerSwap: (sourceInfo: PlayerDragInfo, targetInfo: PlayerDragInfo) => void;
    isDraggable?: boolean;
    isScreenshotting?: boolean;
    isHellMode?: boolean;
    showChampionInputs?: boolean;
    playerChampions?: Record<string, string>;
    onChampionChange?: (playerName: string, champion: string) => void;
    roleIcons?: RoleIconInfo[];
    allRoles?: RoleIconInfo[];
    playerPreferences?: Record<string, string[]>;
    showImpostorCheckboxes?: boolean;
    impostorPlayers?: Record<string, boolean>;
    onToggleImpostor?: (playerName: string) => void;
    showRegionSelector?: boolean;
    selectedRegionId?: string;
    onSelectRegion?: (regionId: string) => void;
    ddVersion?: string;
}

export const TeamDisplayCard: React.FC<TeamDisplayCardProps> = ({
    title,
    players,
    icon,
    borderColor = 'border-slate-600',
    playerIconColor = 'text-yellow-400',
    teamId,
    onPlayerSwap,
    isDraggable = false,
    isScreenshotting = false,
    isHellMode = false,
    showChampionInputs = false,
    playerChampions = {},
    onChampionChange,
    roleIcons,
    allRoles,
    playerPreferences = {},
    showImpostorCheckboxes = false,
    impostorPlayers = {},
    onToggleImpostor,
    showRegionSelector = false,
    selectedRegionId = '',
    onSelectRegion,
    ddVersion = DEFAULT_DDRAGON_VERSION,
}) => {
    const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
    const selectedRegion = LOL_REGIONS.find((r) => r.id === selectedRegionId) ?? null;

    const handleRandomRegion = () => {
        if (!onSelectRegion) return;
        const pool = LOL_REGIONS.filter((r) => r.id !== selectedRegionId);
        const pick = pool[Math.floor(Math.random() * pool.length)] ?? LOL_REGIONS[0];
        onSelectRegion(pick.id);
    };

    const handleDragStart = (event: React.DragEvent<HTMLLIElement>, playerName: string, playerIndex: number) => {
        if (!isDraggable) return;
        if ((event.target as HTMLElement).closest('input, label')) {
            event.preventDefault();
            return;
        }
        const dragInfo: PlayerDragInfo = { name: playerName, teamId, indexInTeam: playerIndex };
        event.dataTransfer.setData('application/json', JSON.stringify(dragInfo));
        event.dataTransfer.effectAllowed = 'move';
        event.currentTarget.classList.add('opacity-50');
    };

    const handleDragOver = (event: React.DragEvent<HTMLLIElement>) => {
        if (!isDraggable) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    };

    const handleDragEnter = (event: React.DragEvent<HTMLLIElement>) => {
        if (!isDraggable) return;
        event.currentTarget.classList.add('ring-2', 'ring-yellow-500', 'ring-inset');
    };

    const handleDragLeave = (event: React.DragEvent<HTMLLIElement>) => {
        if (!isDraggable) return;
        event.currentTarget.classList.remove('ring-2', 'ring-yellow-500', 'ring-inset');
    };

    const handleDrop = (event: React.DragEvent<HTMLLIElement>, targetPlayerName: string, targetPlayerIndex: number) => {
        if (!isDraggable) return;
        event.preventDefault();
        event.currentTarget.classList.remove('ring-2', 'ring-yellow-500', 'ring-inset');
        const sourceInfoString = event.dataTransfer.getData('application/json');
        if (sourceInfoString) {
            try {
                const sourceInfo: PlayerDragInfo = JSON.parse(sourceInfoString);
                const targetInfo: PlayerDragInfo = { name: targetPlayerName, teamId, indexInTeam: targetPlayerIndex };
                onPlayerSwap(sourceInfo, targetInfo);
            } catch (e) {
                console.error("Error parsing drag data:", e);
            }
        }
    };

    const handleDragEnd = (event: React.DragEvent<HTMLLIElement>) => {
        if (!isDraggable) return;
        event.currentTarget.classList.remove('opacity-50');
    };

    return (
        <div
            className={`backdrop-blur-sm p-6 rounded-xl shadow-xl border-t-4 ${borderColor} h-full flex flex-col transition-colors duration-300 ${
                isHellMode ? 'bg-stone-950/80 shadow-red-950/50' : 'bg-slate-800/70'
            }`}
        >
            <div className="flex items-center justify-between gap-2 mb-5">
                <div className="flex items-center">
                    {icon}
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-100">{title}</h2>
                </div>
                {showImpostorCheckboxes && !isScreenshotting && teamId !== 'alternates' && (
                    <span className="text-xs font-medium text-lime-300/85">
                        {players.some((p) => impostorPlayers[p]) ? 'Impostor marked' : 'Pick impostor'}
                    </span>
                )}
            </div>

            {showRegionSelector && teamId !== 'alternates' && (
                <div
                    className={`mb-4 p-3 rounded-lg border flex flex-wrap items-center gap-2 ${
                        isHellMode
                            ? 'bg-red-950/35 border-red-900/60'
                            : 'bg-slate-900/60 border-blue-800/60'
                    }`}
                >
                    <label
                        htmlFor={`region-select-${teamId}`}
                        className={`text-xs font-semibold uppercase tracking-wider shrink-0 ${
                            isHellMode ? 'text-red-200' : 'text-blue-300'
                        }`}
                    >
                        Region
                    </label>
                    {isScreenshotting ? (
                        <span className={`text-sm font-bold ${isHellMode ? 'text-orange-300' : 'text-[#fcc96b]'}`}>
                            {selectedRegion ? selectedRegion.name : 'Not selected'}
                        </span>
                    ) : (
                        <>
                            <select
                                id={`region-select-${teamId}`}
                                value={selectedRegionId}
                                onChange={(e) => onSelectRegion?.(e.target.value)}
                                className={`flex-1 min-w-[140px] px-3 py-1.5 rounded-md border text-sm text-slate-100 focus:outline-none focus:ring-2 focus:border-transparent ${
                                    isHellMode
                                        ? 'bg-red-950/80 border-red-800 focus:ring-orange-500'
                                        : 'bg-blue-950/80 border-blue-700 focus:ring-yellow-500'
                                }`}
                            >
                                <option value="">Select a region...</option>
                                {LOL_REGIONS.map((region) => (
                                    <option key={region.id} value={region.id}>
                                        {region.name} ({region.champions.length})
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                onClick={handleRandomRegion}
                                className={`px-2.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                                    isHellMode
                                        ? 'bg-red-900/60 hover:bg-red-800/70 border-red-700 text-red-100'
                                        : 'bg-blue-900/60 hover:bg-blue-800/70 border-blue-700 text-blue-100'
                                }`}
                                title="Roll random region"
                            >
                                <Shuffle className="w-3.5 h-3.5" />
                                Random
                            </button>
                        </>
                    )}
                </div>
            )}
            {players.length > 0 ? (
                <ul className="space-y-3 flex-grow">
                    {players.map((player, index) => {
                        const championValue = playerChampions[player] ?? '';
                        const rowDraggable = isDraggable && focusedIndex !== index;
                        const role = roleIcons?.[index];
                        const selectedRoleNames = playerPreferences[player] ?? [];
                        const preferredRoles = (allRoles ?? []).filter((r) => selectedRoleNames.includes(r.name));
                        const isImpostor = Boolean(showImpostorCheckboxes && impostorPlayers[player]);
                        return (
                            <li
                                key={`${player}-${index}-${teamId}`}
                                className={`flex flex-wrap sm:flex-nowrap items-center gap-2.5 text-slate-100 p-3 rounded-md transition-all duration-200 ${
                                    isImpostor
                                        ? 'bg-gradient-to-r from-lime-950/95 via-emerald-950/90 to-fuchsia-950/85 border-2 border-lime-400 shadow-[0_0_20px_rgba(163,230,53,0.4)] -rotate-[0.75deg]'
                                        : isHellMode
                                            ? 'bg-red-950/45 border border-red-900/40'
                                            : 'bg-slate-800/70'
                                } ${rowDraggable ? 'cursor-grab' : ''}`}
                                draggable={rowDraggable}
                                onDragStart={(e) => handleDragStart(e, player, index)}
                                onDragOver={handleDragOver}
                                onDragEnter={handleDragEnter}
                                onDragLeave={handleDragLeave}
                                onDrop={(e) => handleDrop(e, player, index)}
                                onDragEnd={handleDragEnd}
                            >
                                <div className="flex items-center min-w-[90px] flex-1 gap-2">
                                    {role ? (
                                        <img
                                            src={role.imgSrc}
                                            alt={role.alt}
                                            title={`Assigned: ${role.name}`}
                                            className={`w-6 h-6 mr-1 flex-shrink-0 object-contain transition-transform duration-200 ${
                                                isImpostor ? '-rotate-12 drop-shadow-[0_0_6px_rgba(163,230,53,0.75)]' : ''
                                            }`}
                                        />
                                    ) : (
                                        <UserIcon
                                            className={`w-5 h-5 mr-1 flex-shrink-0 ${
                                                isImpostor ? 'text-lime-400 -rotate-12' : playerIconColor
                                            }`}
                                        />
                                    )}

                                    {showImpostorCheckboxes && !isScreenshotting && (
                                        <label
                                            onMouseDown={(e) => e.stopPropagation()}
                                            className="inline-flex items-center cursor-pointer shrink-0"
                                            title={isImpostor ? `Unmark ${player} as impostor` : `Mark ${player} as impostor`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={isImpostor}
                                                onChange={() => onToggleImpostor?.(player)}
                                                aria-label={`Mark ${player} as impostor`}
                                                className="sr-only"
                                            />
                                            <span
                                                className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                                                    isImpostor
                                                        ? 'bg-lime-400 border-lime-300 text-lime-950 shadow-[0_0_8px_rgba(163,230,53,0.6)]'
                                                        : 'bg-slate-900/90 border-slate-500 hover:border-lime-400'
                                                }`}
                                            >
                                                {isImpostor && <Check className="w-3 h-3 stroke-[3]" />}
                                            </span>
                                        </label>
                                    )}

                                    <span
                                        className={`truncate ${
                                            isImpostor
                                                ? 'text-lime-300 font-extrabold tracking-wide drop-shadow-[0_0_8px_rgba(163,230,53,0.6)]'
                                                : ''
                                        }`}
                                    >
                                        {player}
                                    </span>

                                    {isImpostor && (
                                        <span className="inline-flex items-center gap-1 shrink-0 ml-1">
                                            <TrollFaceIcon
                                                className="w-5 h-5 animate-troll-wiggle shrink-0"
                                                aria-hidden="true"
                                            />
                                            <span className="text-[11px] font-black uppercase tracking-wider text-fuchsia-300">
                                                IMPOSTOR
                                            </span>
                                        </span>
                                    )}
                                </div>

                                {allRoles && (
                                    preferredRoles.length > 0 ? (
                                        <div
                                            className="flex items-center gap-1 shrink-0"
                                            title={`Selected roles: ${preferredRoles.map((r) => r.name).join(', ')}`}
                                            aria-label={`Selected roles: ${preferredRoles.map((r) => r.name).join(', ')}`}
                                        >
                                            {preferredRoles.map((prefRole) => {
                                                const isAssignedMatch = role?.name === prefRole.name;
                                                return (
                                                    <img
                                                        key={prefRole.name}
                                                        src={prefRole.imgSrc}
                                                        alt={prefRole.name}
                                                        title={prefRole.name}
                                                        className={`w-4 h-4 object-contain transition-opacity ${
                                                            isAssignedMatch ? 'opacity-100' : 'opacity-65'
                                                        }`}
                                                    />
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <span
                                            className={`text-xs italic shrink-0 ${
                                                isHellMode ? 'text-red-300/60' : 'text-slate-400'
                                            }`}
                                            title="No roles selected"
                                        >
                                            Any
                                        </span>
                                    )
                                )}

                                {showChampionInputs && (
                                    isScreenshotting ? (
                                        championValue.trim() ? (
                                            <span className="text-sm font-semibold text-[#fcc96b] shrink-0">
                                                {championValue.trim()}
                                            </span>
                                        ) : null
                                    ) : (
                                        <input
                                            type="text"
                                            value={championValue}
                                            onChange={(e) => onChampionChange?.(player, e.target.value)}
                                            onFocus={() => setFocusedIndex(index)}
                                            onBlur={() => setFocusedIndex((prev) => (prev === index ? null : prev))}
                                            onMouseDown={(e) => e.stopPropagation()}
                                            placeholder="Champion..."
                                            maxLength={28}
                                            aria-label={`Champion for ${player}`}
                                            className="w-32 sm:w-40 shrink-0 px-2.5 py-1.5 text-xs sm:text-sm rounded-md bg-blue-950/70 border border-blue-700/80 text-slate-100 placeholder-blue-400/80 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                                        />
                                    )
                                )}
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className={`italic text-center py-4 flex-grow flex items-center justify-center ${isHellMode ? 'text-red-300/70' : 'text-blue-400'}`}>
                    No summoners assigned yet.
                </p>
            )}

            {showRegionSelector && teamId !== 'alternates' && selectedRegion && (
                <div
                    className={`mt-5 pt-4 border-t ${
                        isHellMode ? 'border-red-900/60' : 'border-blue-900/60'
                    }`}
                >
                    <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className={`text-sm font-bold tracking-wide ${isHellMode ? 'text-orange-300' : 'text-[#fcc96b]'}`}>
                            {selectedRegion.name} Champions
                        </h3>
                        <span className={`text-xs ${isHellMode ? 'text-red-200/80' : 'text-blue-300'}`}>
                            {selectedRegion.champions.length} champions
                        </span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {selectedRegion.champions.map((champ) => (
                            <ChampionTile
                                key={champ.id}
                                champion={champ}
                                ddVersion={ddVersion}
                                isHellMode={isHellMode}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
