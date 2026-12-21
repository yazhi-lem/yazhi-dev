"use client";

import React, { useState } from 'react';
import { useConsole } from './ConsoleContext';

interface Ripple {
  id: number;
  x: number;
  y: number;
}

/**
 * Full-width panoramic Ainthinai (ஐந்திணை) cel-shaded landscape anchored to the bottom
 * of the auth viewport: Kurinji waterfall -> Mullai forest -> Marutham paddy & temple ->
 * Neythal waves, boats & coastal cliffs, with interactive hover & rising Tamil/circuit traces.
 */
export function AinthinaiPanorama() {
  const { theme } = useConsole();
  const isDark = theme === 'dark';
  const [pointer, setPointer] = useState({ x: 720, y: 210, active: false });
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const shiftX = pointer.active ? ((pointer.x - 720) / 720) * 8 : 0;
  const ink = isDark ? '#141322' : '#1E1B2E';

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * 1440;
    const sy = ((e.clientY - rect.top) / rect.height) * 340;
    const id = Date.now();
    setRipples((prev) => [...prev.slice(-4), { id, x: sx, y: sy }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 800);
  };

  return (
    <div
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: '44px',
        height: 'clamp(240px, 35vh, 360px)',
        zIndex: 5,
        overflow: 'hidden',
        userSelect: 'none',
      }}
      aria-hidden="true"
    >
      {/* Top mist fade blending seamlessly into the canvas background */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-24"
        style={{
          background:
            'linear-gradient(180deg, var(--ground) 0%, color-mix(in srgb, var(--ground) 55%, transparent) 55%, transparent 100%)',
        }}
      />

      <svg
        viewBox="0 0 1440 340"
        preserveAspectRatio="xMidYMax slice"
        className="h-full w-full cursor-pointer"
        onClick={handleClick}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setPointer({
            x: ((e.clientX - rect.left) / rect.width) * 1440,
            y: ((e.clientY - rect.top) / rect.height) * 340,
            active: true,
          });
        }}
        onMouseLeave={() => {
          setPointer((p) => ({ ...p, active: false }));
          setHoveredZone(null);
        }}
      >
        <defs>
          <linearGradient id="pan-sea" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="55%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id="pan-paddy" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EAB308" />
            <stop offset="100%" stopColor="#CA8A04" />
          </linearGradient>
        </defs>

        {/* Subtle Rising Circuit Traces & Floating Tamil Glyphs (அ, ஆ, ழ) */}
        <g
          stroke={isDark ? 'rgba(129, 140, 248, 0.34)' : 'rgba(99, 102, 241, 0.25)'}
          strokeWidth="1.2"
          fill="none"
          transform={`translate(${shiftX * 0.4}, 0)`}
        >
          {[
            'M65,165 V95 L82,78 V48',
            'M285,180 V120 L300,104 V68',
            'M530,195 V142 L515,126 V88',
            'M945,185 V125 L962,108 V62',
            'M1185,175 V118 L1200,102 V55',
            'M1335,165 V96 L1318,78 V44',
          ].map((d, i) => (
            <g key={i}>
              <path d={d} />
              <circle
                cx={i === 0 ? 82 : i === 1 ? 300 : i === 2 ? 515 : i === 3 ? 962 : i === 4 ? 1200 : 1318}
                cy={i === 0 ? 48 : i === 1 ? 68 : i === 2 ? 88 : i === 3 ? 62 : i === 4 ? 55 : 44}
                r="2.4"
                fill="#818CF8"
              >
                <animate attributeName="opacity" values="0.3;1;0.3" dur={`${2.4 + i * 0.4}s`} repeatCount="indefinite" />
              </circle>
            </g>
          ))}
        </g>

        {/* Floating Tamil Unicode Glyphs */}
        <g
          fontFamily='"Noto Sans Tamil", sans-serif'
          fontWeight="700"
          fontSize="24"
          fill={isDark ? 'rgba(165, 180, 252, 0.42)' : 'rgba(79, 70, 229, 0.28)'}
          transform={`translate(${shiftX * 0.7}, 0)`}
        >
          <text x="208" y="132">
            அ
            <animateTransform attributeName="transform" type="translate" values="0,0; 0,-7; 0,0" dur="4.2s" repeatCount="indefinite" />
          </text>
          <text x="546" y="182">
            ஆ
            <animateTransform attributeName="transform" type="translate" values="0,0; 0,-8; 0,0" dur="4.8s" repeatCount="indefinite" />
          </text>
          <text x="1220" y="168">
            ழ
            <animateTransform attributeName="transform" type="translate" values="0,0; 0,-7; 0,0" dur="3.9s" repeatCount="indefinite" />
          </text>
        </g>

        {/* Distant Misty Mountain Silhouettes */}
        <g stroke={ink} strokeWidth="1.6" strokeLinejoin="round" opacity="0.88" transform={`translate(${shiftX * 0.5}, 0)`}>
          <polygon points="150,235 235,165 320,215 395,180 495,245" fill="#7E77B8" />
          <polygon points="1160,230 1275,168 1380,192 1450,150 1450,255 1140,255" fill="#7D88A8" />
        </g>

        {/* 1. KURINJI (Far Left Mountains + Animated Waterfall + Violet Flowers) */}
        <g
          onMouseEnter={() => setHoveredZone('kurinji')}
          style={{
            transition: 'transform 260ms ease',
            transform: hoveredZone === 'kurinji' ? 'translateY(-3px)' : 'none',
          }}
        >
          <g stroke={ink} strokeWidth="2" strokeLinejoin="round">
            <polygon points="-10,195 45,104 108,142 152,92 218,162 280,235 -10,275" fill="#6D5CAE" />
            <polygon points="45,104 108,142 78,205 15,188" fill="#4B3E87" />
            <polygon points="152,92 218,162 175,218 135,175" fill="#4B3E87" />
            {/* Rocky cliff ledges */}
            <polygon points="-10,210 132,188 228,248 258,340 -10,340" fill="#7C6D5E" />
            <polygon points="132,188 215,245 162,315 112,265" fill="#594C40" />
          </g>

          {/* Animated Cascading Waterfall */}
          <path
            d="M110,162 Q124,172 126,204 L132,272 L114,272 L110,198 Z"
            fill="#E0F2FE"
            stroke={ink}
            strokeWidth="1.8"
          />
          <path
            d="M158,214 Q174,225 178,262 L186,320 L160,320 L156,250 Z"
            fill="#FFFFFF"
            stroke={ink}
            strokeWidth="1.8"
          />
          <line x1="168" y1="226" x2="174" y2="310" stroke="#7DD3FC" strokeWidth="3" strokeDasharray="8 10">
            <animate attributeName="stroke-dashoffset" from="18" to="0" dur="0.75s" repeatCount="indefinite" />
          </line>

          {/* River & Foam */}
          <path d="M135,285 Q195,295 255,342 L115,342 Q125,305 135,285 Z" fill="#60A5FA" stroke={ink} strokeWidth="1.8" />
          <ellipse cx="174" cy="322" rx="22" ry="6" fill="#FFFFFF" opacity="0.85">
            <animate attributeName="rx" values="18;24;18" dur="1.5s" repeatCount="indefinite" />
          </ellipse>

          {/* Pine trees + Kurinji Violet Blossoms */}
          <g stroke={ink} strokeWidth="1.6">
            {[28, 52, 74, 212, 232].map((tx, i) => (
              <g key={i} transform={`translate(${tx}, ${245 + (i % 2) * 14})`}>
                <polygon points="0,-32 -12,-8 12,-8" fill="#3F6B28" />
                <polygon points="0,-18 -14,6 14,6" fill="#2E521C" />
              </g>
            ))}
            {[18, 44, 72, 98, 224, 248].map((fx, i) => (
              <circle key={i} cx={fx} cy={314 + (i % 2) * 10} r="6.5" fill="#A855F7">
                <animate attributeName="r" values="6;7.4;6" dur={`${2.2 + i * 0.25}s`} repeatCount="indefinite" />
              </circle>
            ))}
          </g>
        </g>

        {/* 2. MULLAI (Left-Center Lush Forest Canopy) */}
        <g
          onMouseEnter={() => setHoveredZone('mullai')}
          style={{
            transition: 'transform 260ms ease',
            transform: hoveredZone === 'mullai' ? 'translateY(-3px)' : 'none',
          }}
        >
          <path d="M240,295 Q365,245 535,278 L585,342 L235,342 Z" fill="#5D8C3E" stroke={ink} strokeWidth="2" />
          {/* Rounded swaying forest trees */}
          {[
            { x: 305, y: 268, r: 22, c: '#4D7C32' },
            { x: 348, y: 256, r: 26, c: '#3F6B28' },
            { x: 392, y: 264, r: 24, c: '#5D8A38' },
            { x: 438, y: 248, r: 28, c: '#4D7C32' },
            { x: 482, y: 262, r: 22, c: '#3F6B28' },
            { x: 520, y: 274, r: 20, c: '#659B3E' },
          ].map((tree, i) => (
            <g key={i} transform={`translate(${tree.x}, ${tree.y})`}>
              <rect x="-3" y="8" width="6" height="24" fill="#6B4F3B" stroke={ink} strokeWidth="1.4" />
              <circle cx="0" cy="0" r={tree.r} fill={tree.c} stroke={ink} strokeWidth="1.8">
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  values="-2;2;-2"
                  dur={`${3 + i * 0.3}s`}
                  repeatCount="indefinite"
                />
              </circle>
            </g>
          ))}
        </g>

        {/* 3. MARUTHAM (Center Golden Paddy Fields + Chola Temple Gopuram) */}
        <g
          onMouseEnter={() => setHoveredZone('marutham')}
          style={{
            transition: 'transform 260ms ease',
            transform: hoveredZone === 'marutham' ? 'translateY(-3px)' : 'none',
          }}
        >
          {/* Green meadow + golden paddy patches */}
          <path d="M510,275 Q745,252 990,285 L1020,342 L490,342 Z" fill="#84A942" stroke={ink} strokeWidth="2" />
          {[
            { pts: '580,295 695,292 715,326 560,328' },
            { pts: '645,274 755,272 770,294 635,295' },
            { pts: '745,302 865,298 885,332 732,334' },
          ].map((patch, i) => (
            <polygon key={i} points={patch.pts} fill="url(#pan-paddy)" stroke={ink} strokeWidth="1.5" />
          ))}

          {/* Temple Gopuram (Center-Right) */}
          <g transform="translate(882, 232)" stroke={ink} strokeWidth="1.8" strokeLinejoin="round">
            {/* Base wall & gate */}
            <rect x="-68" y="34" width="136" height="36" fill="#C4A67C" />
            <rect x="-12" y="46" width="24" height="24" fill="#4A3728" />
            {/* Stepped Gopuram Tiers */}
            <polygon points="-38,34 38,34 32,16 -32,16" fill="#D2B48C" />
            <polygon points="-30,16 30,16 25,-2 -25,-2" fill="#C4A67C" />
            <polygon points="-22,-2 22,-2 17,-20 -17,-20" fill="#D2B48C" />
            <polygon points="-15,-20 15,-20 10,-36 -10,-36" fill="#C4A67C" />
            <ellipse cx="0" cy="-42" rx="11" ry="6" fill="#B89566" />
            <line x1="0" y1="-48" x2="0" y2="-56" strokeWidth="2" />
          </g>

          {/* Palm trees near temple & coast */}
          {[985, 1018, 1048].map((px, i) => (
            <g key={i} transform={`translate(${px}, ${276 + i * 4})`} stroke={ink} strokeWidth="1.5">
              <path d="M0,30 Q3,14 0,0" fill="none" stroke="#785A40" strokeWidth="3.5" />
              <path d="M0,0 Q-14,-6 -20,4 M0,0 Q14,-6 20,4 M0,0 Q-8,-14 0,-18 M0,0 Q8,-14 14,-8" fill="none" stroke="#4D7C32" strokeWidth="3" />
            </g>
          ))}
        </g>

        {/* 4. NEYTHAL & PALAI (Right Sandy Shore, Animated Sea Waves, Pier, Boats & Cliffs) */}
        <g
          onMouseEnter={() => setHoveredZone('neythal')}
          style={{
            transition: 'transform 260ms ease',
            transform: hoveredZone === 'neythal' ? 'translateY(-3px)' : 'none',
          }}
        >
          {/* Warm sandy beach curving into sea */}
          <path d="M980,278 Q1065,295 1135,342 L970,342 Z" fill="#FDE68A" stroke={ink} strokeWidth="2" />
          {/* Sea */}
          <path d="M1035,252 L1450,245 L1450,342 L1115,342 Q1075,286 1035,252 Z" fill="url(#pan-sea)" stroke={ink} strokeWidth="2" />

          {/* Animated White Wave Foam Lines */}
          {[0, 1, 2].map((w) => (
            <path
              key={w}
              d={`M${1060 + w * 45},${268 + w * 22} Q${1135 + w * 40},${278 + w * 20} ${1215 + w * 35},${266 + w * 22}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.88"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0,0; -10,2; 0,0"
                dur={`${2.6 + w * 0.5}s`}
                repeatCount="indefinite"
              />
            </path>
          ))}

          {/* Coastal Cliff & Village Huts (Far Right) */}
          <g stroke={ink} strokeWidth="1.8" strokeLinejoin="round">
            <polygon points="1285,255 1335,214 1405,218 1450,248 1450,275 1295,275" fill="#8C735B" />
            <path d="M1325,216 L1405,218 L1435,236 L1335,232 Z" fill="#6D9E43" />
            {/* Wooden Pier */}
            <path d="M1280,308 L1385,292 L1392,300 L1285,318 Z" fill="#926239" />
            {/* Sail & Fishing Boats */}
            <g transform="translate(1155, 258)">
              <path d="M-12,6 L14,6 L9,12 L-8,12 Z" fill="#784B2A" />
              <polygon points="0,6 0,-12 11,3" fill="#FFFFFF" />
            </g>
            <g transform="translate(1258, 294)">
              <animateTransform attributeName="transform" type="translate" values="1258,294; 1258,291; 1258,294" dur="3.2s" repeatCount="indefinite" />
              <path d="M-16,6 L18,6 L12,13 L-11,13 Z" fill="#926239" />
              <polygon points="0,6 0,-14 13,2" fill="#FEF3C7" />
            </g>
          </g>
        </g>

        {/* Interactive Click Ripples */}
        {ripples.map((r) => (
          <circle
            key={r.id}
            cx={r.x}
            cy={r.y}
            r="8"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            opacity="0.9"
          >
            <animate attributeName="r" from="6" to="48" dur="0.75s" fill="freeze" />
            <animate attributeName="opacity" from="0.9" to="0" dur="0.75s" fill="freeze" />
          </circle>
        ))}
      </svg>
    </div>
  );
}
