import React from 'react';

const EMBERS = [
    { left: '4%', size: 4, duration: '4.6s', delay: '0s', drift: '18px' },
    { left: '10%', size: 3, duration: '5.4s', delay: '1.1s', drift: '-14px' },
    { left: '16%', size: 5, duration: '4.2s', delay: '2.3s', drift: '22px' },
    { left: '23%', size: 3, duration: '6.1s', delay: '0.7s', drift: '-18px' },
    { left: '29%', size: 4, duration: '4.9s', delay: '3.1s', drift: '14px' },
    { left: '36%', size: 6, duration: '5.2s', delay: '1.8s', drift: '-22px' },
    { left: '43%', size: 3, duration: '4.4s', delay: '0.4s', drift: '12px' },
    { left: '50%', size: 5, duration: '5.7s', delay: '2.6s', drift: '-16px' },
    { left: '57%', size: 4, duration: '4.3s', delay: '1.4s', drift: '20px' },
    { left: '64%', size: 3, duration: '5.9s', delay: '3.5s', drift: '-12px' },
    { left: '71%', size: 5, duration: '4.8s', delay: '0.9s', drift: '18px' },
    { left: '78%', size: 4, duration: '5.3s', delay: '2.1s', drift: '-20px' },
    { left: '84%', size: 6, duration: '4.5s', delay: '1.6s', drift: '15px' },
    { left: '91%', size: 3, duration: '5.8s', delay: '2.9s', drift: '-14px' },
    { left: '96%', size: 4, duration: '4.7s', delay: '0.2s', drift: '-18px' },
];

export const HellFlames: React.FC = () => {
    return (
        <div
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
            aria-hidden="true"
        >
            {/* Ambient volcanic heat glow */}
            <div className="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-red-700/35 via-orange-600/15 to-transparent" />
            <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-red-950/60 to-transparent" />

            {/* Rising glowing embers */}
            {EMBERS.map((ember, idx) => (
                <span
                    key={idx}
                    className="animate-ember absolute bottom-4 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,146,60,0.9)]"
                    style={
                        {
                            left: ember.left,
                            width: `${ember.size}px`,
                            height: `${ember.size}px`,
                            '--ember-duration': ember.duration,
                            '--ember-delay': ember.delay,
                            '--ember-drift': ember.drift,
                        } as React.CSSProperties
                    }
                />
            ))}

            {/* Back flame layer (deep crimson) */}
            <svg
                viewBox="0 0 1440 220"
                preserveAspectRatio="none"
                className="animate-flame-slow absolute bottom-0 left-[-3%] w-[106%] h-36 sm:h-48"
            >
                <defs>
                    <linearGradient id="hell-flame-back" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ef4444" stopOpacity="0.85" />
                        <stop offset="60%" stopColor="#991b1b" stopOpacity="0.92" />
                        <stop offset="100%" stopColor="#450a0a" stopOpacity="1" />
                    </linearGradient>
                </defs>
                <path
                    fill="url(#hell-flame-back)"
                    d="M0,220 L0,150 Q45,55 90,145 Q130,30 185,135 Q235,60 280,145 Q330,20 385,130 Q435,65 485,140 Q535,15 590,125 Q645,55 695,145 Q745,25 805,135 Q855,60 905,140 Q955,20 1015,130 Q1065,55 1120,145 Q1170,25 1230,130 Q1285,55 1335,145 Q1385,45 1440,140 L1440,220 Z"
                />
            </svg>

            {/* Mid flame layer (molten orange-red) */}
            <svg
                viewBox="0 0 1440 190"
                preserveAspectRatio="none"
                className="animate-flame-fast absolute bottom-0 left-[-2%] w-[104%] h-28 sm:h-36"
            >
                <defs>
                    <linearGradient id="hell-flame-mid" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fb923c" stopOpacity="0.85" />
                        <stop offset="55%" stopColor="#ea580c" stopOpacity="0.9" />
                        <stop offset="100%" stopColor="#7c2d12" stopOpacity="0.98" />
                    </linearGradient>
                </defs>
                <path
                    fill="url(#hell-flame-mid)"
                    d="M0,190 L0,140 Q55,70 105,135 Q160,35 215,135 Q265,75 315,140 Q370,40 425,135 Q480,75 535,140 Q595,30 650,130 Q705,70 760,140 Q815,35 875,130 Q930,70 985,140 Q1040,35 1100,130 Q1155,70 1215,140 Q1270,40 1325,135 Q1385,65 1440,130 L1440,190 Z"
                />
            </svg>

            {/* Front flame tips (bright amber core) */}
            <svg
                viewBox="0 0 1440 130"
                preserveAspectRatio="none"
                className="animate-flame-slow absolute bottom-0 left-0 w-full h-16 sm:h-24 opacity-85"
            >
                <defs>
                    <linearGradient id="hell-flame-front" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fde047" stopOpacity="0.85" />
                        <stop offset="55%" stopColor="#f97316" stopOpacity="0.9" />
                        <stop offset="100%" stopColor="#b91c1c" stopOpacity="0.98" />
                    </linearGradient>
                </defs>
                <path
                    fill="url(#hell-flame-front)"
                    d="M0,130 L0,95 Q60,35 120,95 Q180,45 240,100 Q300,25 360,95 Q420,45 480,100 Q540,25 600,95 Q660,50 720,100 Q780,30 840,95 Q900,50 960,100 Q1020,25 1080,95 Q1140,45 1200,100 Q1260,30 1320,95 Q1380,45 1440,95 L1440,130 Z"
                />
            </svg>
        </div>
    );
};
