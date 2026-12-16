import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_TYPES = new Set([
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
]);

interface ExtractedPlayer {
    team: 'Team 1' | 'Team 2' | 'Unknown';
    playerName: string;
    champion: string;
    role: 'Top' | 'Jungle' | 'Mid' | 'Bottom' | 'Support';
}

function getGeminiClient(): GoogleGenAI {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        throw new Error(
            'Gemini API key is not configured. Please add GEMINI_API_KEY in the Settings > Secrets panel.'
        );
    }
    return new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
}

function normalizeMimeType(mimeType: string): string {
    const lower = mimeType.trim().toLowerCase();
    if (lower === 'image/jpg') return 'image/jpeg';
    return lower;
}

function extractBase64Payload(raw: string): { base64: string; detectedMime?: string } {
    const trimmed = raw.trim();
    const dataUrlMatch = trimmed.match(/^data:([^;]+);base64,(.+)$/s);
    if (dataUrlMatch) {
        return {
            detectedMime: normalizeMimeType(dataUrlMatch[1]),
            base64: dataUrlMatch[2].replace(/\s+/g, ''),
        };
    }
    return { base64: trimmed.replace(/\s+/g, '') };
}

function cleanJsonString(raw: string): string {
    const trimmed = raw.trim();
    const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    return fenced ? fenced[1].trim() : trimmed;
}

async function startServer() {
    const app = express();
    const port = Number(process.env.PORT) || 3000;

    app.use(express.json({ limit: '15mb' }));

    const allowedOrigins = (process.env.CORS_ORIGIN || '')
        .split(',')
        .map(origin => origin.trim())
        .filter(Boolean);

    app.use('/api', (req: Request, res: Response, next: NextFunction) => {
        const requestOrigin = req.headers.origin;
        if (allowedOrigins.length === 0) {
            res.setHeader('Access-Control-Allow-Origin', '*');
        } else if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
            res.setHeader('Access-Control-Allow-Origin', requestOrigin);
            res.setHeader('Vary', 'Origin');
        }
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        if (req.method === 'OPTIONS') {
            res.status(204).end();
            return;
        }
        next();
    });

    app.get('/api/health', (_req: Request, res: Response) => {
        res.json({ ok: true });
    });

    app.post('/api/analyze-postgame', async (req: Request, res: Response) => {
        try {
            const { imageBase64, mimeType, draftedPlayers } = req.body as {
                imageBase64?: unknown;
                mimeType?: unknown;
                draftedPlayers?: unknown;
            };

            if (typeof imageBase64 !== 'string' || imageBase64.trim().length === 0) {
                res.status(400).json({ error: 'Please provide a valid screenshot image.' });
                return;
            }

            const { base64, detectedMime } = extractBase64Payload(imageBase64);
            const finalMime = normalizeMimeType(
                typeof mimeType === 'string' && mimeType.trim() ? mimeType : detectedMime || 'image/png'
            );

            if (!ALLOWED_MIME_TYPES.has(finalMime)) {
                res.status(400).json({
                    error: 'Unsupported image format. Please upload a PNG, JPEG, or WebP screenshot.',
                });
                return;
            }

            if (!base64 || base64.length < 32) {
                res.status(400).json({ error: 'The uploaded image appears to be empty.' });
                return;
            }

            const lobbyNames = Array.isArray(draftedPlayers)
                ? draftedPlayers
                      .filter((name): name is string => typeof name === 'string' && name.trim().length > 0)
                      .map(name => name.trim())
                : [];

            const promptParts = [
                'Analyze this League of Legends post-game scoreboard screenshot.',
                'Extract EVERY player visible on the scoreboard (typically 5 players on the top/blue team and 5 players on the bottom/red team, up to 10 players total).',
                'For each player return:',
                '1. team: "Team 1" for the top/blue team, "Team 2" for the bottom/red team, or "Unknown" if only one group or unclear.',
                '2. playerName: The exact summoner / Riot ID name shown in the screenshot (keep readable spelling; omit decorative #TAG if cut off, or keep clean name as shown).',
                '3. champion: The exact official League of Legends champion name played (identified from the champion portrait icon and/or text).',
                '4. role: One of "Top", "Jungle", "Mid", "Bottom", "Support". Determine role from the scoreboard row order (standard LoL post-game scoreboard lists Top, Jungle, Mid, Bottom, Support from top to bottom on each team), champion archetype, and summoner spells (e.g. Smite indicates Jungle).',
            ];

            if (lobbyNames.length > 0) {
                promptParts.push(
                    `Reference lobby names (use only to help disambiguate hard-to-read OCR characters; always report the actual players shown in the screenshot): ${lobbyNames.join(', ')}`
                );
            }

            const ai = getGeminiClient();

            const interactionParams = {
                input: [
                    {
                        type: 'image' as const,
                        mime_type: finalMime,
                        data: base64,
                    },
                    {
                        type: 'text' as const,
                        text: promptParts.join('\n'),
                    },
                ],
                system_instruction:
                    'You are a precise League of Legends scoreboard OCR and champion identification assistant. Always return every visible player accurately in the requested JSON schema.',
                generation_config: {
                    thinking_level: 'low' as const,
                },
                response_format: {
                    type: 'text' as const,
                    mime_type: 'application/json',
                    schema: {
                        type: 'object',
                        properties: {
                            players: {
                                type: 'array',
                                description:
                                    'All players visible in the post-game scoreboard screenshot in scoreboard order.',
                                items: {
                                    type: 'object',
                                    properties: {
                                        team: {
                                            type: 'string',
                                            enum: ['Team 1', 'Team 2', 'Unknown'],
                                        },
                                        playerName: {
                                            type: 'string',
                                            description: 'Summoner name / Riot ID visible in the row.',
                                        },
                                        champion: {
                                            type: 'string',
                                            description: 'Official League of Legends champion name.',
                                        },
                                        role: {
                                            type: 'string',
                                            enum: ['Top', 'Jungle', 'Mid', 'Bottom', 'Support'],
                                        },
                                    },
                                    required: ['team', 'playerName', 'champion', 'role'],
                                },
                            },
                        },
                        required: ['players'],
                    },
                },
                store: false,
            };

            let interaction;
            try {
                interaction = await ai.interactions.create(
                    {
                        model: 'gemini-4-hydrogen',
                        ...interactionParams,
                    },
                    { maxRetries: 0, timeout: 6000 }
                );
            } catch (primaryErr: unknown) {
                const errMsg =
                    primaryErr instanceof Error ? primaryErr.message.toLowerCase() : '';
                const errStatus =
                    typeof primaryErr === 'object' && primaryErr !== null && 'status' in primaryErr
                        ? Number((primaryErr as { status?: unknown }).status)
                        : undefined;
                const isKeyOrClientError =
                    errStatus === 400 ||
                    errStatus === 401 ||
                    errStatus === 403 ||
                    errMsg.includes('api_key_invalid') ||
                    errMsg.includes('permission_denied') ||
                    errMsg.includes('api key');

                if (isKeyOrClientError) {
                    throw primaryErr;
                }

                console.warn(
                    'Primary model gemini-4-hydrogen unavailable or timed out, falling back to gemini-3.5-flash-lite:',
                    primaryErr instanceof Error ? primaryErr.message : primaryErr
                );

                interaction = await ai.interactions.create(
                    {
                        model: 'gemini-3.5-flash-lite',
                        ...interactionParams,
                    },
                    { maxRetries: 1, timeout: 20000 }
                );
            }

            const rawText = interaction.output_text;
            if (!rawText) {
                res.status(502).json({
                    error: 'No player data was returned from the screenshot analysis. Please try a clearer scoreboard screenshot.',
                });
                return;
            }

            const parsed = JSON.parse(cleanJsonString(rawText)) as { players?: unknown };
            if (!parsed || !Array.isArray(parsed.players)) {
                res.status(502).json({
                    error: 'Unexpected response format while reading the screenshot.',
                });
                return;
            }

            const validRoles = new Set(['Top', 'Jungle', 'Mid', 'Bottom', 'Support']);
            const validTeams = new Set(['Team 1', 'Team 2', 'Unknown']);

            const players: ExtractedPlayer[] = parsed.players
                .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
                .map((p, index) => {
                    const fallbackRoles: ExtractedPlayer['role'][] = [
                        'Top',
                        'Jungle',
                        'Mid',
                        'Bottom',
                        'Support',
                    ];
                    const rawRole = typeof p.role === 'string' ? p.role.trim() : '';
                    const normalizedRole = validRoles.has(rawRole)
                        ? (rawRole as ExtractedPlayer['role'])
                        : fallbackRoles[index % 5];

                    const rawTeam = typeof p.team === 'string' ? p.team.trim() : '';
                    const normalizedTeam = validTeams.has(rawTeam)
                        ? (rawTeam as ExtractedPlayer['team'])
                        : index < 5
                          ? 'Team 1'
                          : 'Team 2';

                    return {
                        team: normalizedTeam,
                        playerName:
                            typeof p.playerName === 'string' && p.playerName.trim()
                                ? p.playerName.trim()
                                : `Player ${index + 1}`,
                        champion:
                            typeof p.champion === 'string' && p.champion.trim()
                                ? p.champion.trim()
                                : 'Unknown',
                        role: normalizedRole,
                    };
                });

            if (players.length === 0) {
                res.status(422).json({
                    error: 'Could not detect any scoreboard players in this image. Please upload a clearer League of Legends post-game screenshot.',
                });
                return;
            }

            res.json({ players });
        } catch (err: unknown) {
            console.error('Error analyzing post-game screenshot:', err);
            const message = err instanceof Error ? err.message : 'Failed to analyze screenshot.';
            const lower = message.toLowerCase();

            if (
                lower.includes('api_key_invalid') ||
                lower.includes('permission_denied') ||
                lower.includes('403') ||
                lower.includes('api key')
            ) {
                res.status(403).json({
                    error: 'Gemini API key is missing or invalid. Please check your key in the Settings > Secrets panel.',
                });
                return;
            }

            if (lower.includes('resource_exhausted') || lower.includes('429')) {
                res.status(429).json({
                    error: 'Gemini API rate limit reached. Please wait a moment and try again.',
                });
                return;
            }

            res.status(500).json({ error: message });
        }
    });

    if (process.env.NODE_ENV !== 'production') {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: 'spa',
        });
        app.use(vite.middlewares);
    } else {
        const distDir = path.resolve(__dirname, 'dist');
        const indexHtmlPath = path.join(distDir, 'index.html');
        if (fs.existsSync(indexHtmlPath)) {
            app.use(express.static(distDir));
            app.get('/{*splat}', (_req: Request, res: Response) => {
                res.sendFile(indexHtmlPath);
            });
        } else {
            app.get('/', (_req: Request, res: Response) => {
                res.json({ ok: true, service: 'ravellys-team-builder-api' });
            });
        }
    }

    app.listen(port, '0.0.0.0', () => {
        console.log(`Server running on http://0.0.0.0:${port}`);
    });
}

startServer().catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
});
