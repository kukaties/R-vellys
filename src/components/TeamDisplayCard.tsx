import React, { useState } from 'react';
import { UserIcon } from './Icons';
import type { PlayerDragInfo } from '../App';

export interface RoleIconInfo {
    name: string;
    imgSrc: string;
    alt: string;
}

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
}) => {
    const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

    const handleDragStart = (event: React.DragEvent<HTMLLIElement>, playerName: string, playerIndex: number) => {
        if (!isDraggable) return;
        if ((event.target as HTMLElement).closest('input')) {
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
            <div className="flex items-center mb-5">
                {icon}
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-100">{title}</h2>
            </div>
            {players.length > 0 ? (
                <ul className="space-y-3 flex-grow">
                    {players.map((player, index) => {
                        const championValue = playerChampions[player] ?? '';
                        const rowDraggable = isDraggable && focusedIndex !== index;
                        const role = roleIcons?.[index];
                        const selectedRoleNames = playerPreferences[player] ?? [];
                        const preferredRoles = (allRoles ?? []).filter((r) => selectedRoleNames.includes(r.name));
                        return (
                            <li
                                key={`${player}-${index}-${teamId}`}
                                className={`flex flex-wrap sm:flex-nowrap items-center gap-2.5 text-slate-100 p-3 rounded-md transition-all duration-150 ${
                                    isHellMode ? 'bg-red-950/45 border border-red-900/40' : 'bg-slate-800/70'
                                } ${rowDraggable ? 'cursor-grab' : ''}`}
                                draggable={rowDraggable}
                                onDragStart={(e) => handleDragStart(e, player, index)}
                                onDragOver={handleDragOver}
                                onDragEnter={handleDragEnter}
                                onDragLeave={handleDragLeave}
                                onDrop={(e) => handleDrop(e, player, index)}
                                onDragEnd={handleDragEnd}
                            >
                                <div className="flex items-center min-w-[90px] flex-1">
                                    {role ? (
                                        <img
                                            src={role.imgSrc}
                                            alt={role.alt}
                                            title={`Assigned: ${role.name}`}
                                            className="w-6 h-6 mr-3 flex-shrink-0 object-contain"
                                        />
                                    ) : (
                                        <UserIcon className={`w-5 h-5 mr-3 ${playerIconColor} flex-shrink-0`} />
                                    )}
                                    <span className="truncate">{player}</span>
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
        </div>
    );
};
