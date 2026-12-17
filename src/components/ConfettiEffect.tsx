import React, { useEffect, useRef } from 'react';

interface ConfettiEffectProps {
    onComplete?: () => void;
    durationMs?: number;
}

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    color: string;
    rotation: number;
    rotationSpeed: number;
    wobble: number;
    wobbleSpeed: number;
    alpha: number;
}

const COLORS = [
    '#fcc96b',
    '#f59e0b',
    '#38bdf8',
    '#34d399',
    '#f43f5e',
    '#a855f7',
    '#fb923c',
    '#e879f9',
];

export const ConfettiEffect: React.FC<ConfettiEffectProps> = ({
    onComplete,
    durationMs = 4000,
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        const handleResize = () => {
            if (!canvas) return;
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        };
        window.addEventListener('resize', handleResize);

        const particles: Particle[] = [];
        const count = 130;

        for (let i = 0; i < count; i++) {
            particles.push({
                x: width * 0.5 + (Math.random() - 0.5) * (width * 0.4),
                y: height * 0.15 + (Math.random() - 0.5) * 80,
                vx: (Math.random() - 0.5) * 16,
                vy: -(Math.random() * 8 + 6),
                size: Math.random() * 8 + 5,
                color: COLORS[Math.floor(Math.random() * COLORS.length)],
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.25,
                wobble: Math.random() * Math.PI * 2,
                wobbleSpeed: Math.random() * 0.12 + 0.05,
                alpha: 1,
            });
        }

        const startTime = Date.now();
        let animationFrameId: number;

        const render = () => {
            const elapsed = Date.now() - startTime;
            const progress = elapsed / durationMs;

            ctx.clearRect(0, 0, width, height);

            particles.forEach((p) => {
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.32; // gravity
                p.vx *= 0.985; // air drag
                p.rotation += p.rotationSpeed;
                p.wobble += p.wobbleSpeed;

                const fade = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;
                p.alpha = fade;

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);
                ctx.globalAlpha = p.alpha;
                ctx.fillStyle = p.color;

                const scaleX = Math.cos(p.wobble);
                ctx.fillRect(-p.size / 2, (-p.size / 2) * scaleX, p.size, p.size * scaleX);
                ctx.restore();
            });

            if (elapsed < durationMs) {
                animationFrameId = requestAnimationFrame(render);
            } else {
                onComplete?.();
            }
        };

        animationFrameId = requestAnimationFrame(render);

        return () => {
            window.removeEventListener('resize', handleResize);
            cancelAnimationFrame(animationFrameId);
        };
    }, [durationMs, onComplete]);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-50 w-full h-full"
            aria-hidden="true"
        />
    );
};
