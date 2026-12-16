import React from 'react';

export const ShuffleIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
);

export const UsersIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
);

export const UserGroupIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-3.741-5.582M18 18.72V9.77a3.75 3.75 0 00-3.75-3.75H9.75A3.75 3.75 0 006 9.77v8.95a3.75 3.75 0 003.75 3.75h4.5A3.75 3.75 0 0018 18.72zm-9 .78a3.723 3.723 0 01-3.723-3.723c0-1.995.078-3.032 1.146-4.067C7.451 10.645 8.513 10 9.75 10c1.237 0 2.299.645 3.354 1.703a4.83 4.83 0 011.146 4.067 3.723 3.723 0 01-3.723 3.723H9z" />
    </svg>
);

export const UserIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
    </svg>
);

export const ExclamationTriangleIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
);

export const CameraIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.174C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.174 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
    </svg>
);

export const TrollFaceIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" {...props}>
        {/* Pointy troll ears */}
        <path d="M5 14L1 9.5L7.5 11.5Z" fill="#84cc16" stroke="#1a2e05" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M27 14L31 9.5L24.5 11.5Z" fill="#84cc16" stroke="#1a2e05" strokeWidth="1.4" strokeLinejoin="round" />
        {/* Head */}
        <path
            d="M7 13C7 7.8 11 5 16 5C21 5 25 7.8 25 13C25 20.5 21.8 27 16 27C10.2 27 7 20.5 7 13Z"
            fill="#a3e635"
            stroke="#1a2e05"
            strokeWidth="1.6"
        />
        {/* Mischievous slanted eyebrows */}
        <path d="M9.5 11.2L14 13" stroke="#1a2e05" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M22.5 11.2L18 13" stroke="#1a2e05" strokeWidth="1.7" strokeLinecap="round" />
        {/* Glowing mischievous eyes */}
        <ellipse cx="12" cy="14.5" rx="1.8" ry="1.4" fill="#fef08a" stroke="#1a2e05" strokeWidth="1" />
        <circle cx="12.3" cy="14.5" r="0.7" fill="#dc2626" />
        <ellipse cx="20" cy="14.5" rx="1.8" ry="1.4" fill="#fef08a" stroke="#1a2e05" strokeWidth="1" />
        <circle cx="19.7" cy="14.5" r="0.7" fill="#dc2626" />
        {/* Pointy nose */}
        <path d="M16 14.5L14.8 18H17.2Z" fill="#65a30d" stroke="#1a2e05" strokeWidth="1" strokeLinejoin="round" />
        {/* Big cheeky toothy troll smirk */}
        <path
            d="M10.5 20.2C12.5 23.2 19.5 23.2 21.5 20.2C18.5 21.1 13.5 21.1 10.5 20.2Z"
            fill="#fef9c3"
            stroke="#1a2e05"
            strokeWidth="1.2"
            strokeLinejoin="round"
        />
        <path d="M13.5 20.8V22.3M16 21V22.6M18.5 20.8V22.3" stroke="#1a2e05" strokeWidth="0.9" />
    </svg>
);
