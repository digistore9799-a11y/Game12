import React from 'react';

export const MainMenuBackdrop: React.FC = () => (
  <svg
    viewBox="0 0 1600 900"
    preserveAspectRatio="xMidYMid slice"
    className="absolute inset-0 w-full h-full pointer-events-none select-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1D8FE1" />
        <stop offset="55%" stopColor="#6CD4FF" />
        <stop offset="100%" stopColor="#C9F2FF" />
      </linearGradient>
      <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0088E8" />
        <stop offset="100%" stopColor="#004C97" />
      </linearGradient>
      <linearGradient id="cliffGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#7C8D96" />
        <stop offset="100%" stopColor="#4F5E66" />
      </linearGradient>
    </defs>

    {/* Sky */}
    <rect width="1600" height="520" fill="url(#skyGrad)" />

    {/* Clouds */}
    <g fill="#FFFFFF" opacity="0.9">
      <ellipse cx="260" cy="130" rx="110" ry="34" />
      <ellipse cx="330" cy="115" rx="75" ry="38" />
      <ellipse cx="1220" cy="120" rx="130" ry="36" />
      <ellipse cx="1300" cy="105" rx="85" ry="38" />
    </g>

    {/* Ocean */}
    <rect y="485" width="1600" height="415" fill="url(#seaGrad)" />
    <path d="M0 520 Q200 508 400 520 T800 520 T1200 520 T1600 520" stroke="#66D9FF" strokeWidth="4" fill="none" opacity="0.45" />
    <path d="M120 610 Q320 598 520 610 T920 610 T1320 610" stroke="#8CE4FF" strokeWidth="3" fill="none" opacity="0.35" />

    {/* Distant Island & Ancient Ruins (Right) */}
    <path d="M880 540 L1030 430 L1180 420 L1320 180 L1460 320 L1600 410 L1600 590 L880 590 Z" fill="url(#cliffGrad)" />
    {/* Lush island top grass */}
    <path d="M880 540 Q1080 470 1320 450 Q1460 440 1600 465 L1600 515 Q1380 520 1120 555 Z" fill="#43A047" />
    {/* Sandy shore */}
    <path d="M980 565 Q1240 530 1600 548 L1600 595 Q1240 580 980 588 Z" fill="#F6D58E" />
    {/* Ancient stone ruins gate */}
    <g transform="translate(1245, 290)">
      <rect x="0" y="30" width="140" height="90" rx="6" fill="#90A4AE" stroke="#37474F" strokeWidth="4" />
      <rect x="44" y="54" width="52" height="66" rx="22" fill="#263238" />
      <rect x="-12" y="16" width="164" height="20" rx="4" fill="#B0BEC5" stroke="#37474F" strokeWidth="3" />
    </g>

    {/* Wooden Rowboat in Bay */}
    <g transform="translate(1260, 700)">
      <ellipse cx="90" cy="70" rx="105" ry="18" fill="#00356B" opacity="0.4" />
      <path d="M10 38 Q90 78 175 34 L152 64 Q90 86 28 62 Z" fill="#A05A2C" stroke="#3E2009" strokeWidth="4" />
      <path d="M10 38 Q90 18 175 34 Q90 52 10 38 Z" fill="#BD7B44" stroke="#3E2009" strokeWidth="3" />
      <line x1="65" y1="34" x2="65" y2="54" stroke="#4C2700" strokeWidth="6" />
      <line x1="115" y1="34" x2="115" y2="54" stroke="#4C2700" strokeWidth="6" />
    </g>

    {/* Foreground Left Cliff & Lush Palms */}
    <path d="M0 540 Q180 560 340 730 L420 900 L0 900 Z" fill="#2E7D32" />
    <path d="M0 640 Q150 660 280 900 L0 900 Z" fill="#1B5E20" />
    {/* Palm Tree Left */}
    <path d="M70 760 Q110 530 75 300" stroke="#6D4C41" strokeWidth="26" strokeLinecap="round" fill="none" />
    <g fill="#43A047" stroke="#1B4D1E" strokeWidth="3">
      <path d="M75 300 Q-10 270 -20 340 Q40 330 75 300 Z" />
      <path d="M75 300 Q30 200 100 180 Q110 240 75 300 Z" />
      <path d="M75 300 Q170 220 210 280 Q140 310 75 300 Z" />
      <path d="M75 300 Q180 320 190 390 Q120 360 75 300 Z" />
    </g>

    {/* Explorer Character Foreground Left (Matching Character_Reference.png) */}
    <g transform="translate(150, 405)">
      {/* Torso / Shirt */}
      <path d="M40 165 Q95 148 150 170 L165 320 L35 320 Z" fill="#F2E4CE" stroke="#241910" strokeWidth="4" />
      {/* Backpack & Bedroll */}
      <rect x="6" y="160" width="76" height="125" rx="22" fill="#8D5122" stroke="#241910" strokeWidth="4" />
      <rect x="2" y="138" width="84" height="40" rx="18" fill="#CFA162" stroke="#241910" strokeWidth="4" />
      {/* Leather Straps */}
      <path d="M84 162 L92 310 M132 165 L125 310" stroke="#6D3C17" strokeWidth="14" strokeLinecap="round" />
      {/* Head & Hair */}
      <circle cx="115" cy="96" r="56" fill="#F9BE96" stroke="#241910" strokeWidth="4" />
      <path d="M54 96 C46 38 102 10 154 32 C185 45 190 88 164 114 C146 86 112 76 76 92 Z" fill="#6E3512" stroke="#241910" strokeWidth="4" />
    </g>
  </svg>
);

export const StoryShoreBackdrop: React.FC = () => (
  <svg
    viewBox="0 0 1600 900"
    preserveAspectRatio="xMidYMid slice"
    className="absolute inset-0 w-full h-full pointer-events-none select-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="storySky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#2685D9" />
        <stop offset="65%" stopColor="#8FE2FF" />
        <stop offset="100%" stopColor="#FFF0C2" />
      </linearGradient>
    </defs>
    <rect width="1600" height="440" fill="url(#storySky)" />
    <circle cx="1260" cy="180" r="64" fill="#FFE082" opacity="0.9" />
    <rect y="390" width="1600" height="220" fill="#0077C8" />
    <path d="M0 540 Q420 490 860 555 T1600 530 L1600 900 L0 900 Z" fill="#F6D58E" />
    <path d="M0 535 Q420 485 860 550 T1600 525" stroke="#FFFFFF" strokeWidth="8" fill="none" opacity="0.85" />
    {/* Lush jungle ridge left */}
    <path d="M0 280 Q240 250 380 460 L0 560 Z" fill="#2E7D32" />
    <path d="M1260 330 Q1440 290 1600 370 L1600 540 L1210 530 Z" fill="#388E3C" />
    {/* Washed-up wooden crate */}
    <g transform="translate(1060, 560) rotate(-8)">
      <rect x="0" y="0" width="76" height="62" rx="6" fill="#A05A2C" stroke="#4C2700" strokeWidth="4" />
      <line x1="6" y1="6" x2="70" y2="56" stroke="#6E3B16" strokeWidth="5" />
      <line x1="70" y1="6" x2="6" y2="56" stroke="#6E3B16" strokeWidth="5" />
    </g>
  </svg>
);
