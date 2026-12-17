import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import html2canvas from 'html2canvas-pro';
import { Dices, Flame, X } from 'lucide-react';
import { TeamDisplayCard } from './components/TeamDisplayCard';
import { ModeWheelModal, getModeDescription, type WheelModeOption } from './components/ModeWheelModal';
import { HellFlames } from './components/HellFlames';
import { ConfettiEffect } from './components/ConfettiEffect';
import { DEFAULT_DDRAGON_VERSION } from './data/lolRegions';
import { LANE_ROLES, ROLE_CHAMPIONS, type RolledChampionSlot } from './data/lolRoleChampions';
import { ShuffleIcon, UsersIcon, UserGroupIcon, ExclamationTriangleIcon, CameraIcon } from './components/Icons';

interface PlayerInput {
    name: string;
    options: string[];
    secondaryOptions: string[];
}

export interface PlayerDragInfo {
    name: string;
    teamId: 'teamA' | 'teamB' | 'alternates';
    indexInTeam: number;
}

type UiPhase = 'input' | 'submitting' | 'results';

const ROLES = [
    { name: 'Top', imgSrc: `${import.meta.env.BASE_URL}images/top.png`, alt: 'Top Lane Icon' },
    { name: 'Jungle', imgSrc: `${import.meta.env.BASE_URL}images/jungle.png`, alt: 'Jungle Role Icon' },
    { name: 'Mid', imgSrc: `${import.meta.env.BASE_URL}images/mid.png`, alt: 'Mid Lane Icon' },
    { name: 'Bottom', imgSrc: `${import.meta.env.BASE_URL}images/bottom.png`, alt: 'Bottom Lane Icon' },
    { name: 'Support', imgSrc: `${import.meta.env.BASE_URL}images/support.png`, alt: 'Support Role Icon' },
];
const ROLE_KEYS = ROLES.map(r => r.name);

const WHEEL_STORAGE_KEY = 'ravellys_wheel_modes_v7';
const LEGACY_STORAGE_KEYS = ['ravellys_wheel_modes_v6', 'ravellys_wheel_modes_v5', 'ravellys_wheel_modes_v4', 'ravellys_wheel_modes_v3', 'ravellys_wheel_modes_v2', 'ravellys_wheel_modes_v1'];

const DEFAULT_WHEEL_MODES: WheelModeOption[] = [
    { id: 'default-hardcore-ravellys', label: 'HARDCORE RÄVELLYS', enabled: true, votes: 1 },
    { id: 'default-nemesis-draft', label: 'Nemesis draft', enabled: true, votes: 1 },
    { id: 'default-impostor', label: 'Impostor', enabled: true, votes: 1 },
    { id: 'default-region-draft', label: 'Region draft', enabled: true, votes: 1 },
    { id: 'default-random-champs', label: 'Random Champions', enabled: true, votes: 1 },
    { id: 'default-mirror-mode', label: 'Mirror mode', enabled: true, votes: 1 },
];

function sanitizeLoadedMode(item: WheelModeOption): WheelModeOption {
    const votes =
        typeof item.votes === 'number' && Number.isFinite(item.votes)
            ? Math.max(1, Math.min(99, Math.round(item.votes)))
            : 1;
    return { ...item, votes };
}

function loadSavedWheelModes(): WheelModeOption[] {
    try {
        const raw = localStorage.getItem(WHEEL_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.every(item => item && typeof item.id === 'string' && typeof item.label === 'string' && typeof item.enabled === 'boolean')) {
                return parsed.map(sanitizeLoadedMode);
            }
        }
        for (const legacyKey of LEGACY_STORAGE_KEYS) {
            const legacyRaw = localStorage.getItem(legacyKey);
            if (legacyRaw) {
                const legacyParsed = JSON.parse(legacyRaw);
                if (Array.isArray(legacyParsed)) {
                    const defaultLabels = new Set(DEFAULT_WHEEL_MODES.map(m => m.label.trim().toLowerCase()));
                    const customModes = legacyParsed.filter(
                        (item): item is WheelModeOption =>
                            Boolean(item) &&
                            typeof item.id === 'string' &&
                            typeof item.label === 'string' &&
                            typeof item.enabled === 'boolean' &&
                            Boolean(item.isCustom) &&
                            !defaultLabels.has(item.label.trim().toLowerCase())
                    );
                    return [...DEFAULT_WHEEL_MODES, ...customModes];
                }
            }
        }
    } catch {
        // Fallback to defaults if storage unavailable or malformed
    }
    return DEFAULT_WHEEL_MODES;
}


const FRIEND_FACTS: Record<string, string[]> = {
    "toni": [
        "Toni once tried to microwave a burrito in its aluminum foil wrapper just to see if time travel was possible.",
        "Toni flashes in place under his own tower at full health just to assert dominance over the minion wave."
    ],
    "emilia": [
        "Emilia has a black belt in arguing with GPS voice navigation when it takes a scenic route.",
        "Emilia plays Yuumi with one hand while eating cereal with the other and still outdamages her entire team."
    ],
    "ida": [
        "Ida once spent 45 minutes looking for her phone while holding it in her hand talking to her mom.",
        "Ida locks in Lux support, misses every single skillshot, and types 'support diff' with absolute confidence."
    ],
    "anju": [
        "Anju’s spirit animal is a raccoon that discovered an espresso machine.",
        "Anju tries to steal Baron Nashor with a healing ward because style points matter more than objectives."
    ],
    "mulju": [
        "Mulju calculates all math problems by multiplying everything by five and hoping for the best.",
        "Mulju buys five boots in every ranked game because he believes speed is the ultimate form of defense."
    ],
    "muljun mutsi": [
        "Muljun mutsi once grounded the Wi-Fi router for talking back during dinner.",
        "Muljun mutsi threatens to unplug the PC if her son doesn't honor his support player after a win."
    ],
    "bardneverfails": [
        "Bardneverfails has failed 400 skillshots in a row and claims it was psychological warfare.",
        "Bardneverfails portals his entire team straight into the enemy team's waiting pentakill."
    ],
    "janne": [
        "Janne organizes his sock drawer by aerodynamic efficiency.",
        "Janne calculates exact minion wave equilibrium curves while everyone else is brawling in the river bush."
    ],
    "matti": [
        "Matti once stared at a closed automatic sliding door for a full minute waiting for an apology.",
        "Matti tries to solo Dragon at level 2 with zero items and acts surprised when executed by the drake."
    ],
    "julkki": [
        "Julkki treats every minor inconvenience as the plot twist of an epic anime arc.",
        "Julkki types 'top gap' in all chat before the minions have even spawned in lane."
    ],
    "evernight": [
        "Evernight goes to sleep at 8 AM and wakes up just in time to miss breakfast.",
        "Evernight queues up for ranked at 4 AM believing that's when the hidden challenger tier players sleep."
    ],
    "maria": [
        "Maria once successfully folded a fitted bed sheet and refused to tell anyone her dark secret.",
        "Maria plays Soraka and heals minions by accident while typing recipes in chat."
    ],
    "devil": [
        "Devil brings a spreadsheet to casual board game nights and still manages to lose to random luck.",
        "Devil picks Teemo top, goes 0/10, and spends 40 minutes placing mushrooms in the enemy jungle."
    ],
    "roni": [
        "Roni’s keyboard has sustained emotional damage from excessive gaming keyboard-smashing.",
        "Roni spam pings his jungler's smite cooldown after walking into a 1v5 blind river bush."
    ],
    "niko": [
        "Niko once tried to push a pull door and immediately pretended he was inspecting the architecture.",
        "Niko tries to smite-steal cannons from his own ADC and calls it 'tax season'."
    ],
    "hanski": [
        "Hanski drinks 8 cups of coffee a day and can hear colors.",
        "Hanski plays hyper-aggressive Draven and catches axes while dodging skillshots like a caffeinated ninja."
    ],
    "joosua": [
        "Joosua once tried to unlock his front door with a car key fob and wondered why the house didn't beep.",
        "Joosua forgets to buy items until 15 minutes into the game and still carries the team."
    ],
    "peetu": [
        "Peetu believes every conspiracy theory except the ones involving house cats.",
        "Peetu insists that Riot Games has personally rigged his matchmaking algorithm out of spite."
    ],
    "ville": [
        "ville types with two index fingers at 120 words per minute through pure sheer adrenaline.",
        "ville plays Master Yi, presses R, mutes all chat, and pentakills the enemy team while eating cereal."
    ],
    "mirzzi": [
        "Mirzzi once baked a cake so dense it could be used as a medieval shield.",
        "Mirzzi plays Malphite, builds full AP, and yells 'ROCK SOLID' as he misses his R entirely."
    ],
    "bender": [
        "Bender’s refrigerator contains three energy drinks, half a lime, and pure determination.",
        "Bender plays Singed, proxies behind enemy turrets, and dances while three enemies chase him in circles."
    ],
    "gk": [
        "GK treats every minor trivia game like the World Cup finals.",
        "GK tries to coach the entire lobby in champion select and bans his teammate's hovered pick by 'accident'."
    ],
    "ryne": [
        "Ryne’s keyboard strings together 40 letters of gibberish faster than humanly possible.",
        "Ryne types incomprehensible keyboard mashes in all chat and somehow manages to confuse the enemy team into surrendering."
    ],
    "pekka": [
        "Pekka speaks fluent Finnish, English, and absolute spit splashing jibberish whenever his team wants to surrender a totally winnable game.",
        "Pekka locks in Yasuo, goes 0/10 power spike, and types 'trust the math' in chat."
    ],
    "xpeka": [
        "Pekka speaks fluent Finnish, English, and absolute spit splashing jibberish whenever his team wants to surrender a totally winnable game.",
        "Pekka locks in Yasuo, goes 0/10 power spike, and types 'trust the math' in chat."
    ]
};

const App: React.FC = () => {
    const [playerInputs, setPlayerInputs] = useState<PlayerInput[]>(
        Array(10).fill(null).map(() => ({ name: '', options: [], secondaryOptions: [] }))
    );
    const [teamA, setTeamA] = useState<string[]>([]);
    const [teamB, setTeamB] = useState<string[]>([]);
    const [alternates, setAlternates] = useState<string[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [uiPhase, setUiPhase] = useState<UiPhase>('input');
    const resultsSectionRef = useRef<HTMLDivElement>(null);
    const screenshotAreaRef = useRef<HTMLDivElement>(null);

    const [isScreenshotting, setIsScreenshotting] = useState<boolean>(false);
    const [isWheelOpen, setIsWheelOpen] = useState<boolean>(false);
    const [wheelModes, setWheelModes] = useState<WheelModeOption[]>(loadSavedWheelModes);
    const [selectedWheelMode, setSelectedWheelMode] = useState<string | null>(null);
    const [playerChampions, setPlayerChampions] = useState<Record<string, string>>({});
    const [playerPreferences, setPlayerPreferences] = useState<Record<string, string[]>>({});
    const [playerSecondaryPreferences, setPlayerSecondaryPreferences] = useState<Record<string, string[]>>({});
    const [impostorPlayers, setImpostorPlayers] = useState<Record<string, boolean>>({});
    const [teamRegions, setTeamRegions] = useState<{ teamA: string; teamB: string }>({ teamA: '', teamB: '' });
    const [rolledChampions, setRolledChampions] = useState<Record<string, RolledChampionSlot>>({});
    const [mirrorChampions, setMirrorChampions] = useState<Record<number, string>>({});
    const [ddVersion, setDdVersion] = useState<string>(DEFAULT_DDRAGON_VERSION);
    const isHellMode = selectedWheelMode?.trim().toUpperCase() === 'HARDCORE RÄVELLYS';
    const isNemesisMode = selectedWheelMode?.trim().toLowerCase() === 'nemesis draft';
    const isImpostorMode = selectedWheelMode?.trim().toLowerCase() === 'impostor';
    const isRegionDraftMode = selectedWheelMode?.trim().toLowerCase() === 'region draft';
    const isRandomChampionsMode = selectedWheelMode?.trim().toLowerCase() === 'random champions';
    const isMirrorMode = selectedWheelMode?.trim().toLowerCase() === 'mirror mode';
    const selectedModeDescription = getModeDescription(selectedWheelMode);

    const [isRumbling, setIsRumbling] = useState<boolean>(false);
    const [showConfetti, setShowConfetti] = useState<boolean>(false);
    const titleClicksRef = useRef<number>(0);
    const titleClickTimerRef = useRef<number | null>(null);

    const handleTitleClick = () => {
        if (titleClickTimerRef.current) {
            window.clearTimeout(titleClickTimerRef.current);
        }
        titleClicksRef.current += 1;
        if (titleClicksRef.current >= 5) {
            titleClicksRef.current = 0;
            setIsRumbling(true);
            setShowConfetti(true);
            window.setTimeout(() => {
                setIsRumbling(false);
            }, 800);
        } else {
            titleClickTimerRef.current = window.setTimeout(() => {
                titleClicksRef.current = 0;
            }, 2500);
        }
    };

    useEffect(() => {
        return () => {
            if (titleClickTimerRef.current) {
                window.clearTimeout(titleClickTimerRef.current);
            }
        };
    }, []);

    const handleMirrorChampionChange = (slotIndex: number, champion: string) => {
        let finalChamp = champion;
        if (champion.trim().toLowerCase() === 'yasuo') {
            finalChamp = 'Yasuo (0/10 Power Spike)';
        }
        setMirrorChampions(prev => ({ ...prev, [slotIndex]: finalChamp }));
    };

    const rollAllTeamChampions = useCallback((): Record<string, RolledChampionSlot> => {
        const usedIds = new Set<string>();
        const nextRolled: Record<string, RolledChampionSlot> = {};
        (['teamA', 'teamB'] as const).forEach(teamId => {
            LANE_ROLES.forEach((role, slotIndex) => {
                const pool = ROLE_CHAMPIONS[role];
                const available = pool.filter(c => !usedIds.has(c.id));
                const candidates = available.length > 0 ? available : pool;
                const pick = candidates[Math.floor(Math.random() * candidates.length)];
                usedIds.add(pick.id);
                nextRolled[`${teamId}-${slotIndex}`] = {
                    champion: pick,
                    rerollsLeft: 3,
                    seenIds: [pick.id],
                };
            });
        });
        return nextRolled;
    }, []);

    const handleRerollChampion = (teamId: 'teamA' | 'teamB', slotIndex: number) => {
        const key = `${teamId}-${slotIndex}`;
        setRolledChampions(prev => {
            const current = prev[key];
            if (!current || current.rerollsLeft <= 0) return prev;
            const role = LANE_ROLES[slotIndex];
            if (!role) return prev;
            const pool = ROLE_CHAMPIONS[role];

            const seenSet = new Set(current.seenIds);
            const sameTeamIds = new Set(
                Object.entries(prev)
                    .filter(([slotKey]) => slotKey.startsWith(`${teamId}-`))
                    .map(([, slot]) => slot.champion.id)
            );
            const allActiveIds = new Set(Object.values(prev).map(slot => slot.champion.id));

            // Strictly avoid any champion already rolled by this player or active in the match
            const matchUniqueCandidates = pool.filter(
                c => !seenSet.has(c.id) && !allActiveIds.has(c.id)
            );
            // Fallback still strictly forbids same-team duplicates and previously rolled champions
            const teamUniqueCandidates = pool.filter(
                c => !seenSet.has(c.id) && !sameTeamIds.has(c.id)
            );
            const candidates =
                matchUniqueCandidates.length > 0
                    ? matchUniqueCandidates
                    : teamUniqueCandidates.length > 0
                        ? teamUniqueCandidates
                        : pool.filter(c => !sameTeamIds.has(c.id));

            if (candidates.length === 0) return prev;
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            return {
                ...prev,
                [key]: {
                    champion: pick,
                    rerollsLeft: current.rerollsLeft - 1,
                    seenIds: [...current.seenIds, pick.id],
                },
            };
        });
    };

    const handleChampionChange = (playerName: string, champion: string) => {
        let finalChamp = champion;
        if (champion.trim().toLowerCase() === 'yasuo') {
            finalChamp = 'Yasuo (0/10 Power Spike)';
        }
        setPlayerChampions(prev => ({ ...prev, [playerName]: finalChamp }));
    };

    const handleToggleImpostor = (playerName: string) => {
        setImpostorPlayers(prev => ({ ...prev, [playerName]: !prev[playerName] }));
    };

    const handleSelectTeamRegion = (teamKey: 'teamA' | 'teamB', regionId: string) => {
        setTeamRegions(prev => ({ ...prev, [teamKey]: regionId }));
    };

    useEffect(() => {
        let cancelled = false;
        fetch('https://ddragon.leagueoflegends.com/api/versions.json')
            .then(res => (res.ok ? res.json() : null))
            .then((versions: unknown) => {
                if (!cancelled && Array.isArray(versions) && typeof versions[0] === 'string') {
                    setDdVersion(versions[0]);
                }
            })
            .catch(() => {
                // Keep fallback Data Dragon version if network fails
            });
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem(WHEEL_STORAGE_KEY, JSON.stringify(wheelModes));
        } catch {
            // Ignore storage write failures
        }
    }, [wheelModes]);

    useEffect(() => {
        document.body.classList.toggle('hell-theme', isHellMode);
        return () => {
            document.body.classList.remove('hell-theme');
        };
    }, [isHellMode]);

    const handleToggleWheelMode = (id: string) => {
        setWheelModes(prev => prev.map(m => (m.id === id ? { ...m, enabled: !m.enabled } : m)));
    };

    const handleAddWheelMode = (label: string): boolean => {
        const normalized = label.trim().toLowerCase();
        if (wheelModes.some(m => m.label.trim().toLowerCase() === normalized)) {
            return false;
        }
        const newMode: WheelModeOption = {
            id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            label: label.trim(),
            enabled: true,
            isCustom: true,
            votes: 1,
        };
        setWheelModes(prev => [...prev, newMode]);
        return true;
    };

    const handleRemoveWheelMode = (id: string) => {
        setWheelModes(prev => prev.filter(m => m.id !== id));
    };

    const handleSetAllWheelModesEnabled = (enabled: boolean) => {
        setWheelModes(prev => prev.map(m => ({ ...m, enabled })));
    };

    const handleUpdateWheelModeVotes = (id: string, votes: number) => {
        const clamped = Math.max(1, Math.min(99, Math.round(votes)));
        setWheelModes(prev => prev.map(m => (m.id === id ? { ...m, votes: clamped } : m)));
    };

    const handleResetAllWheelVotes = () => {
        setWheelModes(prev => prev.map(m => ({ ...m, votes: 1 })));
    };


    const shuffleArray = useCallback(<T,>(array: T[]): T[] => {
        const newArray = [...array];
        for (let i = newArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
        }
        return newArray;
    }, []);

    const handlePlayerNameChange = (index: number, name: string) => {
        const newPlayerInputs = [...playerInputs];
        let finalName = name;
        const normalized = name.trim().toLowerCase();
        if (normalized === 'mattipatti') {
            finalName = 'Matti is the best';
        } else if (normalized === 'ryne') {
            finalName = 'rynyybnelelbellelelbelblebeabababtbyllplbde';
        } else if (normalized === 'yasuo') {
            finalName = 'Yasuo (0/10 Power Spike)';
        }
        newPlayerInputs[index] = { ...newPlayerInputs[index], name: finalName };
        setPlayerInputs(newPlayerInputs);
        if (error) setError(null);
    };

    const handlePlayerOptionChange = (index: number, optionValue: string) => {
        const newPlayerInputs = [...playerInputs];
        const currentOptions = newPlayerInputs[index].options;
        const currentSecondary = newPlayerInputs[index].secondaryOptions;
        if (currentOptions.includes(optionValue)) {
            newPlayerInputs[index] = {
                ...newPlayerInputs[index],
                options: currentOptions.filter(opt => opt !== optionValue)
            };
        } else {
            newPlayerInputs[index] = {
                ...newPlayerInputs[index],
                options: [...currentOptions, optionValue],
                secondaryOptions: currentSecondary.filter(opt => opt !== optionValue),
            };
        }
        setPlayerInputs(newPlayerInputs);
    };

    const handlePlayerSecondaryOptionChange = (index: number, optionValue: string) => {
        const newPlayerInputs = [...playerInputs];
        const currentOptions = newPlayerInputs[index].options;
        const currentSecondary = newPlayerInputs[index].secondaryOptions;
        if (currentSecondary.includes(optionValue)) {
            newPlayerInputs[index] = {
                ...newPlayerInputs[index],
                secondaryOptions: currentSecondary.filter(opt => opt !== optionValue),
            };
        } else {
            newPlayerInputs[index] = {
                ...newPlayerInputs[index],
                options: currentOptions.filter(opt => opt !== optionValue),
                secondaryOptions: [...currentSecondary, optionValue],
            };
        }
        setPlayerInputs(newPlayerInputs);
    };

    const fillPlayerOptions = (index: number) => {
        const newPlayerInputs = [...playerInputs];
        const allRolesSelected = ROLE_KEYS.every(
            role => newPlayerInputs[index].options.includes(role) || newPlayerInputs[index].secondaryOptions.includes(role)
        );
        newPlayerInputs[index] = {
            ...newPlayerInputs[index],
            options: allRolesSelected ? [] : [...ROLE_KEYS],
            secondaryOptions: [],
        };
        setPlayerInputs(newPlayerInputs);
    };

    const handlePlayerNameKeyDown = (event: React.KeyboardEvent<HTMLInputElement>, currentIndex: number) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            const nextIndex = currentIndex + 1;
            if (nextIndex < 10) {
                const nextInput = document.getElementById(`player-input-${nextIndex}`);
                nextInput?.focus();
            } else {
                const draftButton = document.getElementById('draft-teams-button');
                draftButton?.focus();
            }
        }
    };

    const handleGenerateTeams = useCallback(() => {
        setIsLoading(true);
        setError(null);
        setTeamA([]);
        setTeamB([]);
        setAlternates([]);
        setPlayerPreferences({});
        setPlayerSecondaryPreferences({});
        setImpostorPlayers({});
        setTeamRegions({ teamA: '', teamB: '' });
        setRolledChampions({});
        setMirrorChampions({});
        setUiPhase('submitting');

        const PEKKA_TRIGGERS = new Set(['xpeka', 'pekka']);

        setPlayerInputs(prev =>
            prev.map(player => {
                const lower = player.name.trim().toLowerCase();
                if (PEKKA_TRIGGERS.has(lower)) {
                    return { ...player, name: 'Ihana Pekka kulta' };
                }
                if (lower === 'ryne') {
                    return { ...player, name: 'rynyybnelelbellelelbelblebeabababtbyllplbde' };
                }
                if (lower === 'yasuo') {
                    return { ...player, name: 'Yasuo (0/10 Power Spike)' };
                }
                return player;
            })
        );

        const processedPlayerDetails: PlayerInput[] = playerInputs.map((player, index) => {
            let trimmedName = player.name.trim();
            const lower = trimmedName.toLowerCase();
            if (PEKKA_TRIGGERS.has(lower)) {
                trimmedName = 'Ihana Pekka kulta';
            } else if (lower === 'ryne') {
                trimmedName = 'rynyybnelelbellelelbelblebeabababtbyllplbde';
            } else if (lower === 'yasuo') {
                trimmedName = 'Yasuo (0/10 Power Spike)';
            }
            return {
                name: trimmedName === '' ? `Summoner ${index + 1}` : trimmedName,
                options: player.options,
                secondaryOptions: player.secondaryOptions,
            };
        });

        const uniquePlayerNames = new Set(processedPlayerDetails.map(p => p.name));
        if (uniquePlayerNames.size < processedPlayerDetails.length) {
            setError('Duplicate names found. Please ensure all names (including auto-filled ones) are unique.');
            setUiPhase('input');
            setIsLoading(false);
            return;
        }

        setTimeout(() => {
            const newTeamA: (string | null)[] = Array(5).fill(null);
            const newTeamB: (string | null)[] = Array(5).fill(null);
            const assignedPlayerNames = new Set<string>();

            // Shuffle players and 10 lane slots (0..4 = Team 1 Top..Support, 5..9 = Team 2 Top..Support)
            // so ties among valid assignments are randomized every draft.
            const shuffledPlayers = shuffleArray(processedPlayerDetails);
            const shuffledSlots = shuffleArray([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);

            // Lexicographic 3-tier weights guarantee:
            // 1. Maximize number of players getting a PRIORITY role (1,000,000+ per player)
            // 2. Subject to (1), maximize players getting a SECONDARY/orange role (10,000+ per player)
            // 3. Otherwise force into remaining slots (100 per player)
            const PRIORITY_BASE = 1_000_000;
            const SECONDARY_BASE = 10_000;
            const AUTOFILL_BASE = 100;
            const MAX_SCORE = 1_001_000;

            const size = Math.max(shuffledPlayers.length, 10);
            const costMatrix: number[][] = Array.from({ length: size }, (_, rowIdx) =>
                Array.from({ length: size }, (__, colIdx) => {
                    if (rowIdx >= shuffledPlayers.length || colIdx >= 10) {
                        return MAX_SCORE;
                    }
                    const player = shuffledPlayers[rowIdx];
                    const slotRole = ROLE_KEYS[shuffledSlots[colIdx] % 5];
                    let score = AUTOFILL_BASE;
                    if (player.options.includes(slotRole)) {
                        score = PRIORITY_BASE + (6 - Math.min(5, player.options.length)) * 100;
                    } else if (player.secondaryOptions.includes(slotRole)) {
                        score = SECONDARY_BASE + (6 - Math.min(5, player.secondaryOptions.length)) * 100;
                    }
                    score += Math.random();
                    return MAX_SCORE - score;
                })
            );

            // Hungarian algorithm (Kuhn-Munkres) for optimal 10x10 assignment
            const u = new Array<number>(size + 1).fill(0);
            const v = new Array<number>(size + 1).fill(0);
            const p = new Array<number>(size + 1).fill(0);
            const way = new Array<number>(size + 1).fill(0);

            for (let i = 1; i <= size; i++) {
                p[0] = i;
                let j0 = 0;
                const minv = new Array<number>(size + 1).fill(Infinity);
                const used = new Array<boolean>(size + 1).fill(false);
                do {
                    used[j0] = true;
                    const i0 = p[j0];
                    let delta = Infinity;
                    let j1 = 0;
                    for (let j = 1; j <= size; j++) {
                        if (!used[j]) {
                            const cur = costMatrix[i0 - 1][j - 1] - u[i0] - v[j];
                            if (cur < minv[j]) {
                                minv[j] = cur;
                                way[j] = j0;
                            }
                            if (minv[j] < delta) {
                                delta = minv[j];
                                j1 = j;
                            }
                        }
                    }
                    for (let j = 0; j <= size; j++) {
                        if (used[j]) {
                            u[p[j]] += delta;
                            v[j] -= delta;
                        } else {
                            minv[j] -= delta;
                        }
                    }
                    j0 = j1;
                } while (p[j0] !== 0);
                do {
                    const j1 = way[j0];
                    p[j0] = p[j1];
                    j0 = j1;
                } while (j0 !== 0);
            }

            for (let j = 1; j <= 10; j++) {
                const rowIdx = p[j] - 1;
                if (rowIdx >= 0 && rowIdx < shuffledPlayers.length) {
                    const assignedPlayer = shuffledPlayers[rowIdx];
                    const targetSlot = shuffledSlots[j - 1];
                    if (targetSlot < 5) {
                        newTeamA[targetSlot] = assignedPlayer.name;
                    } else {
                        newTeamB[targetSlot - 5] = assignedPlayer.name;
                    }
                    assignedPlayerNames.add(assignedPlayer.name);
                }
            }

            const finalTeamA = newTeamA.filter((name): name is string => name !== null);
            const finalTeamB = newTeamB.filter((name): name is string => name !== null);
            const newAlternates = processedPlayerDetails.filter(p => !assignedPlayerNames.has(p.name)).map(p => p.name);

            const prefsMap: Record<string, string[]> = {};
            const secondaryPrefsMap: Record<string, string[]> = {};
            processedPlayerDetails.forEach(p => {
                prefsMap[p.name] = p.options;
                secondaryPrefsMap[p.name] = p.secondaryOptions;
            });

            setTeamA(finalTeamA);
            setTeamB(finalTeamB);
            setAlternates(newAlternates);
            setPlayerPreferences(prefsMap);
            setPlayerSecondaryPreferences(secondaryPrefsMap);
            setRolledChampions(rollAllTeamChampions());
            setUiPhase('results');
        }, 1200);

    }, [playerInputs, shuffleArray, rollAllTeamChampions]);

    useEffect(() => {
        if (isRandomChampionsMode && uiPhase === 'results' && Object.keys(rolledChampions).length === 0) {
            setRolledChampions(rollAllTeamChampions());
        }
    }, [isRandomChampionsMode, uiPhase, rolledChampions, rollAllTeamChampions]);

    useEffect(() => {
        if (uiPhase === 'results') {
            setIsLoading(false);
            const timer = setTimeout(() => {
                if (resultsSectionRef.current) {
                    resultsSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }, 100);
            return () => clearTimeout(timer);
        } else if (uiPhase === 'input') {
            setIsLoading(false);
        }
    }, [uiPhase]);

    const handleReset = () => {
        setUiPhase('input');
        setTeamA([]);
        setTeamB([]);
        setAlternates([]);
        setPlayerChampions({});
        setPlayerPreferences({});
        setPlayerSecondaryPreferences({});
        setImpostorPlayers({});
        setTeamRegions({ teamA: '', teamB: '' });
        setRolledChampions({});
        setMirrorChampions({});
        setError(null);
    };

    const handlePlayerSwap = (sourceInfo: PlayerDragInfo, targetInfo: PlayerDragInfo) => {
        if (sourceInfo.name === targetInfo.name && sourceInfo.teamId === targetInfo.teamId) {
            return;
        }

        const getTeamState = (teamId: PlayerDragInfo['teamId']): string[] => {
            if (teamId === 'teamA') return teamA;
            if (teamId === 'teamB') return teamB;
            return alternates;
        };

        const getTeamSetter = (teamId: PlayerDragInfo['teamId']): React.Dispatch<React.SetStateAction<string[]>> => {
            if (teamId === 'teamA') return setTeamA;
            if (teamId === 'teamB') return setTeamB;
            return setAlternates;
        };

        const sourceList = [...getTeamState(sourceInfo.teamId)];
        const targetList = sourceInfo.teamId === targetInfo.teamId ? sourceList : [...getTeamState(targetInfo.teamId)];

        const draggedPlayerName = sourceInfo.name;
        const targetPlayerName = targetInfo.name;

        sourceList[sourceInfo.indexInTeam] = targetPlayerName;
        targetList[targetInfo.indexInTeam] = draggedPlayerName;

        getTeamSetter(sourceInfo.teamId)(sourceList);
        if (sourceInfo.teamId !== targetInfo.teamId) {
            getTeamSetter(targetInfo.teamId)(targetList);
        }
    };

    const handleScreenshotResults = async () => {
        if (!screenshotAreaRef.current) {
            console.error('Screenshot area ref (screenshotAreaRef.current) is null or undefined.');
            setError('Screenshot area not found. The results might not be fully rendered or an unexpected error occurred.');
            setTimeout(() => setError(null), 7000);
            return;
        }

        setIsScreenshotting(true);

        try {
            await new Promise(resolve => setTimeout(resolve, 50));

            const canvas = await html2canvas(screenshotAreaRef.current, {
                useCORS: true,
                backgroundColor: isHellMode ? '#120406' : '#0a101f',
                scale: 2,
                logging: false,
            });
            const image = canvas.toDataURL('image/png', 1.0);
            const link = document.createElement('a');
            link.href = image;
            link.download = 'ravelllys_teams_screenshot.png';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (err) {
            console.error('Error taking screenshot with html2canvas:', err);
            const errorMessage = (err instanceof Error && err.message) ? err.message : 'An unknown error occurred.';
            setError(`Failed to capture screenshot: ${errorMessage}`);
            setTimeout(() => setError(null), 7000);
        } finally {
            setIsScreenshotting(false);
        }
    };

    const allPlayersHaveOptions = playerInputs.every(
        player => player.options.length > 0 || player.secondaryOptions.length > 0
    );

    const allSummonerNamesTyped = playerInputs.every(p => p.name.trim() !== '');
    const [friendFact, setFriendFact] = useState<string>('');

    useEffect(() => {
        if (!allSummonerNamesTyped) {
            setFriendFact('');
            return;
        }
        setFriendFact(prev => {
            if (prev) return prev;
            const typed = playerInputs.map(p => p.name.trim().toLowerCase());
            const matchedArrays = typed.map(n => FRIEND_FACTS[n]).filter(Boolean);
            const sourceArrays = matchedArrays.length > 0 ? matchedArrays : Object.values(FRIEND_FACTS);
            const chosenArray = sourceArrays[Math.floor(Math.random() * sourceArrays.length)] ?? [
                "Pekka speaks fluent Finnish, English, and absolute spit splashing jibberish whenever his team wants to surrender a totally winnable game."
            ];
            return chosenArray[Math.floor(Math.random() * chosenArray.length)] ?? chosenArray[0];
        });
    }, [allSummonerNamesTyped]);

    const friendFactString = allSummonerNamesTyped ? friendFact : 'Draft Teams';

    return (
        <div
            className={`relative min-h-screen text-slate-100 p-4 sm:p-8 flex flex-col items-center transition-colors duration-500 ${
                isHellMode
                    ? 'bg-gradient-to-b from-[#130305] via-[#26060a] to-[#0a0102] selection:bg-orange-500 selection:text-white'
                    : 'selection:bg-yellow-500 selection:text-blue-900'
            } ${isRumbling ? 'animate-rumble' : ''}`}
        >
            {isHellMode && <HellFlames />}
            {showConfetti && <ConfettiEffect onComplete={() => setShowConfetti(false)} />}

            <div className="relative z-10 w-full flex flex-col items-center flex-1">
                <header className="mt-6 text-center">
                    <h1
                        onClick={handleTitleClick}
                        className={`text-4xl sm:text-5xl font-extrabold py-3 sm:py-5 transition-colors duration-300 cursor-pointer select-none active:scale-[0.98] ${
                            isHellMode
                                ? 'text-orange-400 drop-shadow-[0_0_20px_rgba(239,68,68,0.65)]'
                                : 'text-[#fcc96b]'
                        }`}
                        style={{ fontFamily: '"Berlin Sans FB Demi Bold", "Berlin Sans FB Demi", "Berlin Sans FB Bold", "Berlin Sans FB", "Inter", sans-serif' }}
                        title="RÄVELLYS TEAM BUILDER"
                    >
                        RÄVELLYS TEAM BUILDER
                    </h1>
                    <div className="mt-1 mb-2 flex flex-wrap items-center justify-center gap-3">
                        <button
                            type="button"
                            onClick={() => setIsWheelOpen(true)}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium text-slate-100 transition-colors shadow-sm whitespace-nowrap shrink-0 ${
                                isHellMode
                                    ? 'bg-red-950/75 hover:bg-red-900/80 border-red-700/80 hover:border-orange-400'
                                    : 'bg-slate-800/80 hover:bg-slate-700/80 border-blue-700/70 hover:border-[#c89b3c]'
                            }`}
                        >
                            {isHellMode ? (
                                <Flame className="w-4 h-4 text-orange-400" aria-hidden="true" />
                            ) : (
                                <Dices className="w-4 h-4 text-[#fcc96b]" aria-hidden="true" />
                            )}
                            Mode Wheel
                        </button>
                        {selectedWheelMode && (
                            <div
                                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm ${
                                    isHellMode
                                        ? 'bg-red-950/80 border-orange-500/80 shadow-[0_0_16px_rgba(234,88,12,0.3)]'
                                        : 'bg-blue-950/70 border-[#c89b3c]/60'
                                }`}
                            >
                                {isHellMode && <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" aria-hidden="true" />}
                                <span className={isHellMode ? 'text-red-200' : 'text-blue-300'}>Mode:</span>
                                <span className={`font-semibold max-w-[200px] truncate ${isHellMode ? 'text-orange-300' : 'text-[#fcc96b]'}`}>
                                    {selectedWheelMode}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setSelectedWheelMode(null)}
                                    className="text-blue-300 hover:text-white p-0.5 rounded transition-colors"
                                    aria-label="Clear selected mode"
                                    title="Clear selected mode"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}
                    </div>
                    {uiPhase === 'input' && selectedWheelMode && selectedModeDescription && (
                        <p
                            className={`mt-2 max-w-xl mx-auto px-4 py-2 rounded-lg border text-sm transition-colors duration-300 ${
                                isHellMode
                                    ? 'bg-red-950/60 border-orange-500/60 text-red-100'
                                    : 'bg-slate-800/70 border-blue-800/70 text-blue-100'
                            }`}
                        >
                            {selectedModeDescription}
                        </p>
                    )}
                </header>

                <main className={`w-full max-w-2xl mb-4 transition-all duration-500 ease-in-out ${uiPhase === 'input'
                    ? 'opacity-100 translate-y-0 max-h-[2000px]'
                    : 'opacity-0 -translate-y-5 scale-95 max-h-0 pointer-events-none overflow-hidden'
                    }`}
                >
                    <div className="p-6 sm:p-8">
                        <p className={`text-xs text-center mb-3 ${isHellMode ? 'text-red-200/75' : 'text-blue-300/80'}`}>
                            Left-click role: priority (yellow) · Right-click role: secondary (orange)
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                            {playerInputs.map((player, index) => {
                                const allRolesSelected = ROLE_KEYS.every(
                                    role => player.options.includes(role) || player.secondaryOptions.includes(role)
                                );
                                const isAllSecondary = player.secondaryOptions.length === 5 && player.options.length === 0;
                                return (
                                    <div
                                        key={index}
                                        className={`p-3 sm:p-4 rounded-lg border shadow-md transition-colors duration-300 ${
                                            isHellMode
                                                ? 'bg-stone-950/75 border-red-900/70 shadow-red-950/40'
                                                : 'bg-slate-800/50 border-blue-800/60'
                                        }`}
                                    >
                                        <input
                                            id={`player-input-${index}`}
                                            type="text"
                                            value={player.name}
                                            onChange={(e) => handlePlayerNameChange(index, e.target.value)}
                                            onKeyDown={(e) => handlePlayerNameKeyDown(e, index)}
                                            onBlur={() => {
                                                if (player.name.trim().toLowerCase() === 'yasuo') {
                                                    const updated = [...playerInputs];
                                                    updated[index] = { ...updated[index], name: 'Yasuo (0/10 Power Spike)' };
                                                    setPlayerInputs(updated);
                                                }
                                            }}
                                            placeholder={`Summoner ${index + 1}`}
                                            className={`w-full p-3 border rounded-lg focus:ring-2 focus:border-transparent text-slate-100 text-sm transition-colors duration-150 mb-3 ${
                                                isHellMode
                                                    ? 'bg-red-950/50 border-red-800/80 placeholder-red-300/60 focus:ring-orange-500'
                                                    : 'bg-blue-900/60 border-blue-700 placeholder-blue-400 focus:ring-yellow-500'
                                            }`}
                                            aria-label={`Summoner ${index + 1} name`}
                                        />
                                        <fieldset>
                                            <legend className="sr-only">Role options for Summoner {index + 1}</legend>
                                            <div className="flex justify-between items-center">
                                                <div
                                                    className="flex items-center space-x-2"
                                                    title={isAllSecondary ? 'Will play literally anything, just not happily' : undefined}
                                                >
                                                    {ROLES.map((role) => {
                                                        const isPriority = player.options.includes(role.name);
                                                        const isSecondary = player.secondaryOptions.includes(role.name);
                                                        return (
                                                            <button
                                                                key={role.name}
                                                                type="button"
                                                                onClick={() => handlePlayerOptionChange(index, role.name)}
                                                                onContextMenu={(e) => {
                                                                    e.preventDefault();
                                                                    handlePlayerSecondaryOptionChange(index, role.name);
                                                                }}
                                                                 className={`w-9 h-9 p-1 rounded-md transition-all duration-200 border-2 ${
                                                                    isPriority
                                                                        ? 'bg-slate-900/50 border-yellow-400 scale-110 opacity-100'
                                                                        : isSecondary
                                                                            ? isHellMode
                                                                                ? 'bg-stone-950/80 border-orange-500 scale-105 opacity-100'
                                                                                : 'bg-slate-900/50 border-orange-500 scale-105 opacity-100'
                                                                            : isHellMode
                                                                                ? 'bg-stone-950/80 border-transparent hover:border-red-600 opacity-60 hover:opacity-100'
                                                                                : 'bg-slate-900/50 border-transparent hover:border-blue-600 opacity-60 hover:opacity-100'
                                                                }`}
                                                                aria-pressed={isPriority || isSecondary}
                                                                title={
                                                                    isAllSecondary
                                                                        ? 'Will play literally anything, just not happily'
                                                                        : isPriority
                                                                            ? `${role.name} (Priority - right-click for orange secondary)`
                                                                            : isSecondary
                                                                                ? `${role.name} (Secondary - right-click to remove)`
                                                                                : `${role.name} (Left-click: priority, Right-click: secondary)`
                                                                }
                                                            >
                                                                <img src={role.imgSrc} alt={role.alt} className="w-full h-full object-contain" />
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => fillPlayerOptions(index)}
                                                    className={`py-1 px-3 rounded-md text-xs transition-colors ${allRolesSelected
                                                        ? isHellMode
                                                            ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-400/60 hover:bg-yellow-500/30'
                                                            : 'bg-yellow-500/20 text-yellow-300 border border-yellow-400/50 hover:bg-yellow-500/30'
                                                        : isHellMode
                                                            ? 'bg-red-900/50 text-red-100 hover:bg-red-800/70'
                                                            : 'bg-blue-800/50 text-blue-200 hover:bg-blue-700/60'
                                                    }`}
                                                    aria-pressed={allRolesSelected}
                                                    aria-label={allRolesSelected ? `Clear selected roles for Summoner ${index + 1}` : `Fill all roles for Summoner ${index + 1}`}
                                                    title={allRolesSelected ? "Clear selected roles" : "Select all roles as priority"}
                                                >
                                                    Fill
                                                </button>
                                            </div>
                                        </fieldset>
                                    </div>
                                );
                            })}
                        </div>

                        {error && uiPhase === 'input' && (
                            <div id="error-message" role="alert" className="mt-4 p-3 bg-red-700/30 text-red-300 border border-red-600/50 rounded-md flex items-center">
                                <ExclamationTriangleIcon className="w-5 h-5 mr-2 flex-shrink-0 text-red-400" />
                                <span>{error}</span>
                            </div>
                        )}
                        <button
                            id="draft-teams-button"
                            onClick={handleGenerateTeams}
                            disabled={isLoading}
                            className={`mt-6 w-full font-semibold py-3 px-6 rounded-lg shadow-lg transition-all duration-300 ease-in-out flex items-center justify-center text-lg disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:shadow-none ${
                                isHellMode
                                    ? 'bg-gradient-to-r from-orange-500 via-red-600 to-amber-500 hover:from-orange-400 hover:via-red-500 hover:to-amber-400 text-white shadow-red-600/40'
                                    : 'bg-[#fcc96b] hover:bg-[#eeb85a] text-blue-950 hover:shadow-[#fcc96b]/30'
                            }`}
                            aria-label="Generate Teams Button"
                        >
                            {isLoading && uiPhase === 'submitting' ? (
                                <>
                                    <svg className={`animate-spin -ml-1 mr-3 h-5 w-5 ${isHellMode ? 'text-white' : 'text-blue-950'}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Drafting Teams...
                                </>
                            ) : allPlayersHaveOptions ? (
                                <>
                                    <ShuffleIcon className="w-6 h-6 mr-2" aria-hidden="true" />
                                    im a silly goof
                                </>
                            ) : (
                                <>
                                    <ShuffleIcon className="w-6 h-6 mr-2 shrink-0" aria-hidden="true" />
                                    <span className="text-left text-xs sm:text-sm font-medium leading-snug">{friendFactString}</span>
                                </>
                            )}
                        </button>
                    </div>
                </main>

                {uiPhase === 'submitting' && isLoading && (
                    <div
                        className={`fixed inset-0 backdrop-blur-sm flex flex-col items-center justify-center z-50 transition-opacity duration-300 ease-in-out opacity-100 ${
                            isHellMode ? 'bg-red-950/85' : 'bg-blue-950/80'
                        }`}
                        aria-live="assertive"
                    >
                        <svg className={`animate-spin h-16 w-16 ${isHellMode ? 'text-orange-400' : 'text-yellow-500'}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <p className={`mt-5 text-xl font-semibold tracking-wider ${isHellMode ? 'text-orange-300' : 'text-yellow-400'}`}>
                            Drafting Your Champions...
                        </p>
                    </div>
                )}

                <div
                    ref={resultsSectionRef}
                    className={`w-full max-w-5xl transition-all duration-700 ease-out ${uiPhase === 'results'
                        ? 'opacity-100 translate-y-0 scale-100 delay-200'
                        : 'opacity-0 translate-y-10 scale-95 pointer-events-none'
                        }`}
                    aria-hidden={uiPhase !== 'results'}
                >
                    {uiPhase === 'results' && (teamA.length > 0 || teamB.length > 0 || alternates.length > 0) && (
                        <>
                            <div ref={screenshotAreaRef} className="p-1">
                                {selectedWheelMode && (
                                    <div className="mb-6 text-center">
                                        <p className={`text-xs uppercase tracking-widest ${isHellMode ? 'text-red-300' : 'text-blue-300'}`}>
                                            Rävellys Mode
                                        </p>
                                        <p className={`text-xl sm:text-2xl font-bold mt-0.5 ${isHellMode ? 'text-orange-400' : 'text-[#fcc96b]'}`}>
                                            {selectedWheelMode}
                                        </p>
                                        {selectedModeDescription && (
                                            <p className={`text-sm mt-1 max-w-xl mx-auto ${isHellMode ? 'text-red-200/90' : 'text-blue-200/90'}`}>
                                                {selectedModeDescription}
                                            </p>
                                        )}
                                    </div>
                                )}
                                {isMirrorMode && (
                                    <div
                                        className={`mb-6 p-4 rounded-xl border ${
                                            isHellMode
                                                ? 'bg-stone-950/75 border-red-900/70'
                                                : 'bg-slate-800/65 border-blue-800/60'
                                        }`}
                                    >
                                        <p className={`text-xs font-bold uppercase tracking-wider text-center mb-3 ${isHellMode ? 'text-orange-300' : 'text-[#fcc96b]'}`}>
                                            Mirror Pick Order
                                        </p>
                                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                            {ROLES.map((role, idx) => {
                                                const isTeam1 = idx % 2 === 0;
                                                const pickedChamp = mirrorChampions[idx]?.trim();
                                                return (
                                                    <div
                                                        key={role.name}
                                                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${
                                                            isTeam1
                                                                ? isHellMode
                                                                    ? 'bg-orange-950/40 border-orange-500/40'
                                                                    : 'bg-sky-950/50 border-sky-500/40'
                                                                : isHellMode
                                                                    ? 'bg-red-950/50 border-red-600/40'
                                                                    : 'bg-red-950/40 border-red-500/40'
                                                        }`}
                                                    >
                                                        <img
                                                            src={role.imgSrc}
                                                            alt={role.alt}
                                                            className="w-5 h-5 object-contain shrink-0"
                                                        />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-[11px] font-bold text-slate-200 leading-tight truncate">
                                                                {idx + 1}. {role.name}
                                                            </p>
                                                            <p
                                                                className={`text-[11px] font-semibold leading-tight truncate ${
                                                                    isTeam1
                                                                        ? isHellMode ? 'text-orange-300' : 'text-sky-300'
                                                                        : 'text-red-300'
                                                                }`}
                                                            >
                                                                {isTeam1 ? 'Team 1' : 'Team 2'}
                                                                {pickedChamp ? ` · ${pickedChamp}` : ''}
                                                            </p>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                                <section aria-label="Generated Teams" className="w-full">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-8">
                                        <TeamDisplayCard
                                            title="Team 1"
                                            players={teamA}
                                            icon={<UserGroupIcon className={`w-8 h-8 mr-3 ${isHellMode ? 'text-orange-400' : 'text-sky-400'}`} aria-hidden="true" />}
                                            borderColor={isHellMode ? 'border-orange-500' : 'border-sky-500'}
                                            playerIconColor={isHellMode ? 'text-orange-300' : 'text-sky-300'}
                                            teamId="teamA"
                                            onPlayerSwap={handlePlayerSwap}
                                            isDraggable={true}
                                            isScreenshotting={isScreenshotting}
                                            isHellMode={isHellMode}
                                            showChampionInputs={isNemesisMode}
                                            playerChampions={playerChampions}
                                            onChampionChange={handleChampionChange}
                                            roleIcons={ROLES}
                                            allRoles={ROLES}
                                            playerPreferences={playerPreferences}
                                            playerSecondaryPreferences={playerSecondaryPreferences}
                                            showImpostorCheckboxes={isImpostorMode}
                                            impostorPlayers={impostorPlayers}
                                            onToggleImpostor={handleToggleImpostor}
                                            showRegionSelector={isRegionDraftMode}
                                            selectedRegionId={teamRegions.teamA}
                                            onSelectRegion={(regionId) => handleSelectTeamRegion('teamA', regionId)}
                                            ddVersion={ddVersion}
                                            showRolledChampions={isRandomChampionsMode}
                                            rolledChampions={rolledChampions}
                                            onRerollChampion={handleRerollChampion}
                                            showMirrorMode={isMirrorMode}
                                            mirrorChampions={mirrorChampions}
                                            onMirrorChampionChange={handleMirrorChampionChange}
                                        />
                                        <TeamDisplayCard
                                            title="Team 2"
                                            players={teamB}
                                            icon={<UserGroupIcon className={`w-8 h-8 mr-3 ${isHellMode ? 'text-red-500' : 'text-red-400'}`} aria-hidden="true" />}
                                            borderColor="border-red-500"
                                            playerIconColor="text-red-300"
                                            teamId="teamB"
                                            onPlayerSwap={handlePlayerSwap}
                                            isDraggable={true}
                                            isScreenshotting={isScreenshotting}
                                            isHellMode={isHellMode}
                                            showChampionInputs={isNemesisMode}
                                            playerChampions={playerChampions}
                                            onChampionChange={handleChampionChange}
                                            roleIcons={ROLES}
                                            allRoles={ROLES}
                                            playerPreferences={playerPreferences}
                                            playerSecondaryPreferences={playerSecondaryPreferences}
                                            showImpostorCheckboxes={isImpostorMode}
                                            impostorPlayers={impostorPlayers}
                                            onToggleImpostor={handleToggleImpostor}
                                            showRegionSelector={isRegionDraftMode}
                                            selectedRegionId={teamRegions.teamB}
                                            onSelectRegion={(regionId) => handleSelectTeamRegion('teamB', regionId)}
                                            ddVersion={ddVersion}
                                            showRolledChampions={isRandomChampionsMode}
                                            rolledChampions={rolledChampions}
                                            onRerollChampion={handleRerollChampion}
                                            showMirrorMode={isMirrorMode}
                                            mirrorChampions={mirrorChampions}
                                            onMirrorChampionChange={handleMirrorChampionChange}
                                        />
                                    </div>
                                </section>

                                {alternates.length > 0 && (
                                    <section aria-label="Alternates" className="w-full max-w-5xl md:max-w-xl mx-auto mt-6 sm:mt-8">
                                        <TeamDisplayCard
                                            title="Alternates"
                                            players={alternates}
                                            icon={<UsersIcon className={`w-8 h-8 mr-3 ${isHellMode ? 'text-amber-400' : 'text-yellow-400'}`} aria-hidden="true" />}
                                            borderColor={isHellMode ? 'border-amber-500' : 'border-yellow-600'}
                                            playerIconColor={isHellMode ? 'text-amber-300' : 'text-yellow-300'}
                                            teamId="alternates"
                                            onPlayerSwap={handlePlayerSwap}
                                            isDraggable={true}
                                            isScreenshotting={isScreenshotting}
                                            isHellMode={isHellMode}
                                            showChampionInputs={isNemesisMode}
                                            playerChampions={playerChampions}
                                            onChampionChange={handleChampionChange}
                                            allRoles={ROLES}
                                            playerPreferences={playerPreferences}
                                            playerSecondaryPreferences={playerSecondaryPreferences}
                                            showImpostorCheckboxes={isImpostorMode}
                                            impostorPlayers={impostorPlayers}
                                            onToggleImpostor={handleToggleImpostor}
                                        />
                                    </section>
                                )}
                            </div>

                            {error && uiPhase === 'results' && (
                                <div id="error-message-results" role="alert" className="mt-4 mb-4 p-3 bg-red-700/30 text-red-300 border border-red-600/50 rounded-md flex items-center max-w-xl mx-auto">
                                    <ExclamationTriangleIcon className="w-5 h-5 mr-2 flex-shrink-0 text-red-400" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <div className="mt-10 mb-6 text-center flex flex-col sm:flex-row justify-center items-center gap-4 sm:gap-6">
                                <button
                                    onClick={handleReset}
                                    className={`w-full sm:w-auto font-semibold py-3 px-8 rounded-lg shadow-lg transition-all duration-300 ease-in-out flex items-center justify-center text-lg disabled:opacity-60 disabled:cursor-not-allowed text-white ${
                                        isHellMode
                                            ? 'bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 hover:shadow-orange-500/40'
                                            : 'bg-gradient-to-r from-sky-500 to-cyan-600 hover:from-sky-600 hover:to-cyan-700 hover:shadow-cyan-500/40'
                                    }`}
                                    aria-label="Draft New Teams Button"
                                >
                                    <ShuffleIcon className="w-6 h-6 mr-2" aria-hidden="true" />
                                    Draft New Teams
                                </button>
                                <button
                                    onClick={handleScreenshotResults}
                                    disabled={isLoading || isScreenshotting}
                                    className={`w-full sm:w-auto font-semibold py-3 px-8 rounded-lg shadow-lg transition-all duration-300 ease-in-out flex items-center justify-center text-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none text-white ${
                                        isHellMode
                                            ? 'bg-gradient-to-r from-amber-600 to-red-700 hover:from-amber-500 hover:to-red-600 hover:shadow-red-500/40'
                                            : 'bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 hover:shadow-green-500/40 disabled:hover:from-emerald-500 disabled:hover:to-green-600'
                                    }`}
                                    aria-label="Screenshot Results Button"
                                    title="Capture team results"
                                >
                                    <CameraIcon className="w-6 h-6 mr-2" aria-hidden="true" />
                                    {isScreenshotting ? 'Capturing...' : 'Screenshot Results'}
                                </button>
                            </div>
                        </>
                    )}
                </div>

                <footer className={`mt-auto pt-6 text-center text-sm transition-opacity duration-300 ${isHellMode ? 'text-red-300/80' : 'text-blue-400'} ${uiPhase === 'submitting' && isLoading ? 'opacity-0' : 'opacity-100'}`}>
                    <p>© {new Date().getFullYear()} Made by: Ihana Pekka kulta.</p>
                </footer>
            </div>

            <ModeWheelModal
                isOpen={isWheelOpen}
                onClose={() => setIsWheelOpen(false)}
                modes={wheelModes}
                onToggleMode={handleToggleWheelMode}
                onAddMode={handleAddWheelMode}
                onRemoveMode={handleRemoveWheelMode}
                onSetAllEnabled={handleSetAllWheelModesEnabled}
                onUpdateModeVotes={handleUpdateWheelModeVotes}
                onResetAllVotes={handleResetAllWheelVotes}
                selectedMode={selectedWheelMode}
                onSelectMode={setSelectedWheelMode}
                isHellMode={isHellMode}
            />
        </div>
    );
};

export default App;
