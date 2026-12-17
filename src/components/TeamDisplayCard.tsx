import React, { useState, useMemo } from 'react';
import { Check, Shuffle, RotateCw } from 'lucide-react';
import { UserIcon, TrollFaceIcon } from './Icons';
import {
    LOL_REGIONS,
    DEFAULT_DDRAGON_VERSION,
    getChampionIconUrl,
    type RegionChampion,
} from '../data/lolRegions';
import { ROLE_CHAMPIONS, type RolledChampionSlot } from '../data/lolRoleChampions';
import type { PlayerDragInfo } from '../App';

const CHAMPION_BY_NORMALIZED_NAME: Record<string, RegionChampion> = (() => {
    const map: Record<string, RegionChampion> = {};
    const add = (champ: RegionChampion) => {
        const clean = champ.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!map[clean]) map[clean] = champ;
    };
    LOL_REGIONS.forEach((r) => r.champions.forEach(add));
    Object.values(ROLE_CHAMPIONS).forEach((list) => list.forEach(add));
    return map;
})();

function findChampionByText(text: string): RegionChampion | null {
    const withoutMeme = text.replace(/\(0\/10.*?\)/gi, '').trim();
    const clean = withoutMeme.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!clean) return null;
    if (CHAMPION_BY_NORMALIZED_NAME[clean]) {
        return CHAMPION_BY_NORMALIZED_NAME[clean];
    }
    const allChamps = Object.values(CHAMPION_BY_NORMALIZED_NAME);
    const prefixMatch = allChamps.find((c) =>
        c.name.toLowerCase().replace(/[^a-z0-9]/g, '').startsWith(clean)
    );
    if (prefixMatch) return prefixMatch;
    const substringMatch = allChamps.find((c) =>
        c.name.toLowerCase().replace(/[^a-z0-9]/g, '').includes(clean)
    );
    return substringMatch ?? null;
}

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

const RolledChampionBadge: React.FC<{
    slot: RolledChampionSlot;
    ddVersion: string;
    isHellMode: boolean;
    isScreenshotting: boolean;
    onReroll: () => void;
}> = ({ slot, ddVersion, isHellMode, isScreenshotting, onReroll }) => {
    const [imgFailed, setImgFailed] = useState(false);
    const { champion, rerollsLeft } = slot;
    const initials = champion.name
        .split(/[\s'&.-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');

    return (
        <div className="flex items-center gap-2 shrink-0">
            {imgFailed ? (
                <div
                    className={`w-8 h-8 rounded-md flex items-center justify-center text-[11px] font-bold border shrink-0 ${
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
                    key={`${champion.id}-${ddVersion}`}
                    src={getChampionIconUrl(champion.id, ddVersion)}
                    alt={`${champion.name} icon`}
                    crossOrigin="anonymous"
                    onError={() => setImgFailed(true)}
                    className={`w-8 h-8 rounded-md object-cover border shrink-0 ${
                        isHellMode ? 'border-orange-500/50' : 'border-[#c89b3c]/60'
                    }`}
                />
            )}
            <span
                className={`text-xs sm:text-sm font-semibold max-w-[100px] sm:max-w-[115px] truncate ${
                    isHellMode ? 'text-orange-300' : 'text-[#fcc96b]'
                }`}
                title={champion.name}
            >
                {champion.name}
            </span>
            {!isScreenshotting && (
                <button
                    type="button"
                    onClick={onReroll}
                    onMouseDown={(e) => e.stopPropagation()}
                    disabled={rerollsLeft <= 0}
                    title={rerollsLeft > 0 ? `Reroll champion (${rerollsLeft} left)` : 'No rerolls left'}
                    aria-label={rerollsLeft > 0 ? `Reroll ${champion.name} (${rerollsLeft} left)` : 'No rerolls left'}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-xs font-semibold transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
                        isHellMode
                            ? 'bg-red-950/80 hover:bg-red-900/90 border-red-700/80 text-orange-200'
                            : 'bg-blue-950/80 hover:bg-blue-900/90 border-blue-700/80 text-blue-100 hover:border-[#c89b3c]'
                    }`}
                >
                    <RotateCw className="w-3 h-3" aria-hidden="true" />
                    <span>{rerollsLeft}</span>
                </button>
            )}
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
    playerSecondaryPreferences?: Record<string, string[]>;
    showImpostorCheckboxes?: boolean;
    impostorPlayers?: Record<string, boolean>;
    onToggleImpostor?: (playerName: string) => void;
    showRegionSelector?: boolean;
    selectedRegionId?: string;
    onSelectRegion?: (regionId: string) => void;
    ddVersion?: string;
    showRolledChampions?: boolean;
    rolledChampions?: Record<string, RolledChampionSlot>;
    onRerollChampion?: (teamId: 'teamA' | 'teamB', slotIndex: number) => void;
    showMirrorMode?: boolean;
    mirrorChampions?: Record<number, string>;
    onMirrorChampionChange?: (slotIndex: number, champion: string) => void;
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
    playerSecondaryPreferences = {},
    showImpostorCheckboxes = false,
    impostorPlayers = {},
    onToggleImpostor,
    showRegionSelector = false,
    selectedRegionId = '',
    onSelectRegion,
    ddVersion = DEFAULT_DDRAGON_VERSION,
    showRolledChampions = false,
    rolledChampions = {},
    onRerollChampion,
    showMirrorMode = false,
    mirrorChampions = {},
    onMirrorChampionChange,
}) => {
    const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
    const [failedMirrorIcons, setFailedMirrorIcons] = useState<Record<string, boolean>>({});
    const [failedChampionIcons, setFailedChampionIcons] = useState<Record<string, boolean>>({});
    const selectedRegion = useMemo(
        () => LOL_REGIONS.find((r) => r.id === selectedRegionId) ?? null,
        [selectedRegionId]
    );

    const handleRandomRegion = () => {
        if (!onSelectRegion) return;
        const pool = LOL_REGIONS.filter((r) => r.id !== selectedRegionId);
        const pick = pool[Math.floor(Math.random() * pool.length)] ?? LOL_REGIONS[0];
        onSelectRegion(pick.id);
    };

    const handleDragStart = (event: React.DragEvent<HTMLLIElement>, playerName: string, playerIndex: number) => {
        if (!isDraggable) return;
        if ((event.target as HTMLElement).closest('input, label, button')) {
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
            {(() => {
                const isAllImpostors =
                    showImpostorCheckboxes &&
                    players.length === 5 &&
                    players.every((p) => impostorPlayers[p]);
                const displayTitle = isAllImpostors ? 'Among Us (Everyone is sus)' : title;

                return (
                    <div className="flex items-center justify-between gap-2 mb-5">
                        <div className="flex items-center">
                            {icon}
                            <h2
                                className={`text-2xl sm:text-3xl font-bold transition-colors ${
                                    isAllImpostors
                                        ? 'text-lime-400 drop-shadow-[0_0_12px_rgba(163,230,53,0.6)]'
                                        : 'text-slate-100'
                                }`}
                            >
                                {displayTitle}
                            </h2>
                        </div>
                        {showImpostorCheckboxes && !isScreenshotting && teamId !== 'alternates' && (
                            <span className="text-xs font-medium text-lime-300/85">
                                {isAllImpostors
                                    ? 'Everyone is an Impostor!'
                                    : players.some((p) => impostorPlayers[p])
                                        ? 'Impostor marked'
                                        : 'Pick impostor'}
                            </span>
                        )}
                    </div>
                );
            })()}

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
                        const secondaryRoleNames = playerSecondaryPreferences[player] ?? [];
                        const preferredRoles = (allRoles ?? []).filter(
                            (r) => selectedRoleNames.includes(r.name) || secondaryRoleNames.includes(r.name)
                        );
                        const isAllSecondary = secondaryRoleNames.length === 5 && selectedRoleNames.length === 0;
                        const isImpostor = Boolean(showImpostorCheckboxes && impostorPlayers[player]);
                        return (
                            <li
                                key={`${player}-${index}-${teamId}`}
                                className={`flex flex-wrap sm:flex-nowrap items-center gap-2.5 text-slate-100 p-3 rounded-md transition-all duration-200 ${
                                    isImpostor
                                        ? 'bg-gradient-to-r from-lime-950/95 via-emerald-950/90 to-fuchsia-950/85 border-2 border-lime-400 -rotate-[0.75deg]'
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
                                            title={
                                                isAllSecondary
                                                    ? 'Will play literally anything, just not happily'
                                                    : `Assigned: ${role.name}`
                                            }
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
                                        className={`break-all ${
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

                                {allRoles && preferredRoles.length > 0 && (
                                    <div
                                        className="flex items-center gap-1 shrink-0"
                                        title={
                                            isAllSecondary
                                                ? 'Will play literally anything, just not happily'
                                                : `Priority: ${selectedRoleNames.join(', ') || 'None'} | Secondary: ${secondaryRoleNames.join(', ') || 'None'}`
                                        }
                                        aria-label={`Selected roles for ${player}`}
                                    >
                                        {preferredRoles.map((prefRole) => {
                                            const isSecondary = secondaryRoleNames.includes(prefRole.name);
                                            const isAssignedMatch = role?.name === prefRole.name;
                                            return (
                                                <img
                                                    key={prefRole.name}
                                                    src={prefRole.imgSrc}
                                                    alt={prefRole.name}
                                                    title={
                                                        isAllSecondary
                                                            ? 'Will play literally anything, just not happily'
                                                            : isSecondary
                                                                ? `${prefRole.name} (Secondary)`
                                                                : `${prefRole.name} (Priority)`
                                                    }
                                                    className={`object-contain transition-opacity ${
                                                        isSecondary
                                                            ? 'w-4 h-4 rounded ring-1 ring-orange-500 opacity-100'
                                                            : isAssignedMatch
                                                                ? 'w-4 h-4 opacity-100'
                                                                : 'w-4 h-4 opacity-65'
                                                    }`}
                                                />
                                            );
                                        })}
                                    </div>
                                )}

                                {showRolledChampions && (teamId === 'teamA' || teamId === 'teamB') && (() => {
                                    const rolledSlot = rolledChampions[`${teamId}-${index}`];
                                    if (!rolledSlot) return null;
                                    return (
                                        <RolledChampionBadge
                                            slot={rolledSlot}
                                            ddVersion={ddVersion}
                                            isHellMode={isHellMode}
                                            isScreenshotting={isScreenshotting}
                                            onReroll={() => onRerollChampion?.(teamId, index)}
                                        />
                                    );
                                })()}

                                {showMirrorMode && (teamId === 'teamA' || teamId === 'teamB') && (() => {
                                    // Team 1 picks even indices (0: Top, 2: Mid, 4: Support)
                                    // Team 2 picks odd indices (1: Jungle, 3: Bottom)
                                    const pickingTeam: 'teamA' | 'teamB' = index % 2 === 0 ? 'teamA' : 'teamB';
                                    const isPicker = pickingTeam === teamId;
                                    const mirrorValue = mirrorChampions[index] ?? '';
                                    const matchedChamp = findChampionByText(mirrorValue);
                                    const iconKey = matchedChamp ? `${matchedChamp.id}-${ddVersion}` : '';
                                    const showIcon = Boolean(matchedChamp && !failedMirrorIcons[iconKey]);
                                    const isYasuo = matchedChamp?.name.toLowerCase() === 'yasuo';
                                    const mirrorCompletionText = isYasuo ? 'Yasuo (0/10 Power Spike)' : (matchedChamp?.name ?? '');
                                    const isExactMatch =
                                        Boolean(matchedChamp &&
                                        (mirrorValue.trim().toLowerCase() === matchedChamp.name.toLowerCase() ||
                                         mirrorValue.trim().toLowerCase() === mirrorCompletionText.toLowerCase()));

                                    return (
                                        <div className="flex items-center gap-2 shrink-0">
                                            {showIcon && matchedChamp && (
                                                <img
                                                    src={getChampionIconUrl(matchedChamp.id, ddVersion)}
                                                    alt={`${matchedChamp.name} icon`}
                                                    crossOrigin="anonymous"
                                                    onError={() =>
                                                        setFailedMirrorIcons((prev) => ({ ...prev, [iconKey]: true }))
                                                    }
                                                    className={`w-7 h-7 rounded-md object-cover border shrink-0 ${
                                                        isHellMode ? 'border-orange-500/50' : 'border-[#c89b3c]/60'
                                                    }`}
                                                />
                                            )}

                                            {isPicker ? (
                                                isScreenshotting ? (
                                                    mirrorValue.trim() ? (
                                                        <span className={`text-sm font-semibold shrink-0 ${isHellMode ? 'text-orange-300' : 'text-[#fcc96b]'}`}>
                                                            {mirrorValue.trim()}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs italic text-slate-400 shrink-0">
                                                            Picks #{index + 1}
                                                        </span>
                                                    )
                                                ) : (
                                                    <div className="flex items-center gap-1.5 shrink-0 relative">
                                                        <span
                                                            className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                                                                isHellMode ? 'text-orange-400' : 'text-emerald-300'
                                                            }`}
                                                            title={`Pick #${index + 1} for ${role?.name ?? 'role'}`}
                                                        >
                                                            Pick #{index + 1}
                                                        </span>
                                                        <input
                                                            type="text"
                                                            value={mirrorValue}
                                                            onChange={(e) => onMirrorChampionChange?.(index, e.target.value)}
                                                            onKeyDown={(e) => {
                                                                if (
                                                                    (e.key === 'Tab' || e.key === 'Enter') &&
                                                                    matchedChamp &&
                                                                    !isExactMatch
                                                                ) {
                                                                    e.preventDefault();
                                                                    onMirrorChampionChange?.(index, mirrorCompletionText);
                                                                }
                                                            }}
                                                            onFocus={() => setFocusedIndex(index)}
                                                            onBlur={() => setFocusedIndex((prev) => (prev === index ? null : prev))}
                                                            onMouseDown={(e) => e.stopPropagation()}
                                                            placeholder="Champion..."
                                                            maxLength={36}
                                                            aria-label={`Mirror champion pick for ${role?.name ?? player}`}
                                                            className="w-28 sm:w-36 shrink-0 px-2.5 py-1.5 text-xs sm:text-sm rounded-md bg-blue-950/70 border border-blue-700/80 text-slate-100 placeholder-blue-400/80 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                                                        />
                                                        {matchedChamp && mirrorValue.trim().length > 0 && !isExactMatch && (
                                                            <button
                                                                type="button"
                                                                onClick={() => onMirrorChampionChange?.(index, mirrorCompletionText)}
                                                                className="absolute -top-6 right-0 bg-blue-900/90 text-yellow-300 text-[10px] px-1.5 py-0.5 rounded border border-yellow-500/50 shadow hover:bg-blue-800 transition-colors whitespace-nowrap z-10"
                                                                title={`Did you mean ${mirrorCompletionText}? Click to complete`}
                                                            >
                                                                {matchedChamp.name}? (Tab)
                                                            </button>
                                                        )}
                                                    </div>
                                                )
                                            ) : (
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <span
                                                        className={`text-[10px] font-semibold uppercase tracking-wider shrink-0 ${
                                                            isHellMode ? 'text-red-300/75' : 'text-blue-300/80'
                                                        }`}
                                                    >
                                                        Mirrors:
                                                    </span>
                                                    {mirrorValue.trim() ? (
                                                        <span
                                                            className={`text-xs sm:text-sm font-semibold max-w-[110px] truncate ${
                                                                isHellMode ? 'text-orange-300' : 'text-[#fcc96b]'
                                                            }`}
                                                            title={mirrorValue.trim()}
                                                        >
                                                            {mirrorValue.trim()}
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs italic text-slate-400 shrink-0">
                                                            {pickingTeam === 'teamA' ? 'Team 1' : 'Team 2'}
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}

                                {showChampionInputs && (
                                    isScreenshotting ? (
                                        championValue.trim() ? (
                                            <span className="text-sm font-semibold text-[#fcc96b] shrink-0">
                                                {championValue.trim()}
                                            </span>
                                        ) : null
                                    ) : (() => {
                                        const matchedChamp = findChampionByText(championValue);
                                        const iconKey = matchedChamp ? `${matchedChamp.id}-${ddVersion}` : '';
                                        const showIcon = Boolean(matchedChamp && !failedChampionIcons[iconKey]);
                                        const isYasuo = matchedChamp?.name.toLowerCase() === 'yasuo';
                                        const nemesisCompletionText = isYasuo ? 'Yasuo (0/10 Power Spike)' : (matchedChamp?.name ?? '');
                                        const isExactMatch =
                                            Boolean(matchedChamp &&
                                            (championValue.trim().toLowerCase() === matchedChamp.name.toLowerCase() ||
                                             championValue.trim().toLowerCase() === nemesisCompletionText.toLowerCase()));

                                        return (
                                            <div className="flex items-center gap-2 shrink-0 relative">
                                                {showIcon && matchedChamp && (
                                                    <img
                                                        src={getChampionIconUrl(matchedChamp.id, ddVersion)}
                                                        alt={`${matchedChamp.name} icon`}
                                                        crossOrigin="anonymous"
                                                        onError={() =>
                                                            setFailedChampionIcons((prev) => ({ ...prev, [iconKey]: true }))
                                                        }
                                                        className={`w-7 h-7 rounded-md object-cover border shrink-0 ${
                                                            isHellMode ? 'border-orange-500/50' : 'border-[#c89b3c]/60'
                                                        }`}
                                                    />
                                                )}
                                                <input
                                                    type="text"
                                                    value={championValue}
                                                    onChange={(e) => onChampionChange?.(player, e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (
                                                            (e.key === 'Tab' || e.key === 'Enter') &&
                                                            matchedChamp &&
                                                            !isExactMatch
                                                        ) {
                                                            e.preventDefault();
                                                            onChampionChange?.(player, nemesisCompletionText);
                                                        }
                                                    }}
                                                    onFocus={() => setFocusedIndex(index)}
                                                    onBlur={() => setFocusedIndex((prev) => (prev === index ? null : prev))}
                                                    onMouseDown={(e) => e.stopPropagation()}
                                                    placeholder="Champion..."
                                                    maxLength={36}
                                                    aria-label={`Champion for ${player}`}
                                                    className="w-32 sm:w-40 shrink-0 px-2.5 py-1.5 text-xs sm:text-sm rounded-md bg-blue-950/70 border border-blue-700/80 text-slate-100 placeholder-blue-400/80 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                                                />
                                                {matchedChamp && championValue.trim().length > 0 && !isExactMatch && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onChampionChange?.(player, nemesisCompletionText)}
                                                        className="absolute -top-6 right-0 bg-blue-900/90 text-yellow-300 text-[10px] px-1.5 py-0.5 rounded border border-yellow-500/50 shadow hover:bg-blue-800 transition-colors whitespace-nowrap z-10"
                                                        title={`Did you mean ${nemesisCompletionText}? Click to complete`}
                                                    >
                                                        {matchedChamp.name}? (Tab)
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    })()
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
