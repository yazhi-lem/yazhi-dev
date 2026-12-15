"use client";

// @ts-nocheck
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { PixelYazhiWordmark } from './PixelYazhiWordmark';
import { useConsole } from './ConsoleContext';

/**
 * Yazhi Console (yazhi.dev) — Sovereign Indian AI Infrastructure
 * Production Login Experience with 60fps 680x270 Interactive Ainthinai Pixel-Art Horizon
 */

// Strictly separated single-language dictionaries (never rendered side-by-side)
const TRANSLATIONS = {
  en: {
    brandWordmark: 'Yazhi',
    consoleBadge: 'CONSOLE',
    langAria: 'Switch language to Tamil',
    themeAria: 'Toggle color theme',
    heading: 'Welcome back.',
    subheading: 'Sign in to continue to your Yazhi workspace.',
    emailLabel: 'Email address',
    emailPlaceholder: 'aarav@yazhi.ai',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    showPasswordAria: 'Show password',
    hidePasswordAria: 'Hide password',
    rememberMe: 'Remember me',
    forgotPassword: 'Forgot password?',
    signIn: 'Sign in',
    signingIn: 'Authenticating...',
    orDivider: 'OR',
    continueGoogle: 'Continue with Google',
    newToYazhi: 'New to Yazhi Console?',
    createAccount: 'Create account',
    footerLeft: 'Sovereign Indian AI Infrastructure',
    footerRight: 'TLS 1.3  ·  DEMO AUTH',
    toastSuccess: 'Authenticated to Yazhi Workspace',
    toastResetBtn: 'Sign out',
    toastGoogle: 'Redirecting to Sovereign OAuth 2.0 Gateway...',
    toastReset: 'Password recovery link dispatched to your inbox.',
    toastSignup: 'Workspace provisioning portal ready.',
    thinais: {
      kurinji: 'Kurinji · Mountain & Waterfall',
      mullai: 'Mullai · Forest & Canopy',
      marutham: 'Marutham · Paddy & Chola Temple',
      palai: 'Palai · Sun-Baked Dune & Bluff',
      neythal: 'Neythal · Coast, Pier & Surf',
    },
  },
  ta: {
    brandWordmark: 'யாழி',
    consoleBadge: 'கன்சோல்',
    langAria: 'மொழியை ஆங்கிலத்திற்கு மாற்றவும்',
    themeAria: 'வண்ணத் தீமை மாற்றவும்',
    heading: 'மீண்டும் வருக.',
    subheading: 'உங்கள் யாழி பணியிடத்தில் தொடர உள்நுழையவும்.',
    emailLabel: 'மின்னஞ்சல் முகவரி',
    emailPlaceholder: 'aarav@yazhi.ai',
    passwordLabel: 'கடவுச்சொல்',
    passwordPlaceholder: 'கடவுச்சொல்லை உள்ளிடவும்',
    showPasswordAria: 'கடவுச்சொல்லைக் காட்டு',
    hidePasswordAria: 'கடவுச்சொல்லை மறை',
    rememberMe: 'நினைவில் வை',
    forgotPassword: 'கடவுச்சொல் மறந்ததா?',
    signIn: 'உள்நுழைக',
    signingIn: 'சரிபார்க்கப்படுகிறது...',
    orDivider: 'அல்லது',
    continueGoogle: 'Google மூலம் தொடரவும்',
    newToYazhi: 'யாழி கன்சோலுக்கு புதியவரா?',
    createAccount: 'கணக்கு உருவாக்கவும்',
    footerLeft: 'இறையாண்மை இந்திய செயற்கை நுண்ணறிவு',
    footerRight: 'TLS 1.3  ·  DEMO AUTH',
    toastSuccess: 'யாழி பணியிடத்தில் இணைக்கப்பட்டது',
    toastResetBtn: 'வெளியேறு',
    toastGoogle: 'இறையாண்மை OAuth நுழைவாயிலுக்கு செல்கிறது...',
    toastReset: 'கடவுச்சொல் மீட்டமைப்பு இணைப்பு அனுப்பப்பட்டது.',
    toastSignup: 'புதிய பணியிட உருவாக்கப் பக்கம் தயாராக உள்ளது.',
    thinais: {
      kurinji: 'குறிஞ்சி · மலையும் அருவியும்',
      mullai: 'முல்லை · காடும் மரச்சோலையும்',
      marutham: 'மருதம் · வயலும் சோழர் கோயிலும்',
      palai: 'பாலை · வெயில் மணலும் குன்றும்',
      neythal: 'நெய்தல் · கடலும் படகுத்துறையும்',
    },
  },
};

// Authentic 3-Bubble Yazhi Brand Mark (exact 1.00 : 0.74 : 0.56 geometric ratio)
const YazhiMark = ({ isDark, size = 24 }: { isDark: boolean; size?: number }) => {
  const fill = isDark ? '#F8F5EF' : '#1840D8';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 transition-colors duration-300"
    >
      {/* Primary Crest Bubble (r = 7.5 -> 1.00) */}
      <circle cx="11.2" cy="11.4" r="7.5" fill={fill} />
      {/* Secondary Companion Bubble (r = 5.55 -> 0.74) */}
      <circle cx="25.6" cy="13.2" r="5.55" fill={fill} />
      {/* Tertiary Grounding Bubble (r = 4.2 -> 0.56) */}
      <circle cx="16.4" cy="25.6" r="4.2" fill={fill} />
    </svg>
  );
};

// Crisp 24x24, 1.75px stroke line icons (Zero emojis anywhere)
const TranslateIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="m5 8 6 6" />
    <path d="m4 14 6-6 2-3" />
    <path d="M2 5h12" />
    <path d="M7 2h1" />
    <path d="m22 22-5-10-5 10" />
    <path d="M14 18h6" />
  </svg>
);

const SunIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2" />
    <path d="M12 20v2" />
    <path d="m4.93 4.93 1.41 1.41" />
    <path d="m17.66 17.66 1.41 1.41" />
    <path d="M2 12h2" />
    <path d="M20 12h2" />
    <path d="m6.34 17.66-1.41 1.41" />
    <path d="m19.07 4.93-1.41 1.41" />
  </svg>
);

const MoonIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
  </svg>
);

const EyeIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
    <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
    <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
    <path d="m2 2 20 20" />
  </svg>
);

const CheckIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const GoogleMark = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const DiamondIcon = () => (
  <svg width="9" height="9" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
    <path d="M6 0.5L7.6 4.4L11.5 6L7.6 7.6L6 11.5L4.4 7.6L0.5 6L4.4 4.4L6 0.5Z" />
  </svg>
);

// Virtual pixel-art buffer dimensions (studio-grade 640x260 panoramic pixel art)
const VW = 640;
const VH = 260;

// 3 delicate 1px vertical circuit stems on far-left Kurinji + Mullai/Marutham/Neythal traces
const CIRCUIT_PATHS = [
  // Far-left Kurinji 3 stems (~2%..6%)
  [
    { x: 14, y: 128 },
    { x: 14, y: 82 },
    { x: 8, y: 76 },
    { x: 8, y: 38 },
  ],
  [
    { x: 22, y: 118 },
    { x: 22, y: 74 },
    { x: 29, y: 67 },
    { x: 29, y: 42 },
  ],
  [
    { x: 34, y: 122 },
    { x: 34, y: 90 },
    { x: 40, y: 84 },
    { x: 40, y: 58 },
  ],
  // Mullai (~30%)
  [
    { x: 192, y: 186 },
    { x: 192, y: 146 },
    { x: 201, y: 137 },
    { x: 201, y: 108 },
  ],
  [
    { x: 198, y: 186 },
    { x: 198, y: 155 },
    { x: 207, y: 146 },
    { x: 207, y: 124 },
  ],
  // Marutham Temple (~69%)
  [
    { x: 440, y: 174 },
    { x: 440, y: 136 },
    { x: 433, y: 129 },
    { x: 433, y: 102 },
  ],
  [
    { x: 446, y: 172 },
    { x: 446, y: 145 },
    { x: 453, y: 138 },
    { x: 453, y: 116 },
  ],
  // Far-right Neythal (~96%)
  [
    { x: 612, y: 168 },
    { x: 612, y: 122 },
    { x: 619, y: 115 },
    { x: 619, y: 82 },
  ],
  [
    { x: 621, y: 166 },
    { x: 621, y: 132 },
    { x: 628, y: 125 },
    { x: 628, y: 100 },
  ],
];

// Deterministic pseudo-random helper & Bayer 2x2 ordered dithering matrix
const hash2D = (x: number, y: number) => {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
};

const bayer2x2 = (x: number, y: number) => {
  const bx = Math.abs(Math.round(x)) & 1;
  const by = Math.abs(Math.round(y)) & 1;
  return (bx === 0 && by === 0 ? 0 : bx === 1 && by === 1 ? 1 : bx === 1 ? 2 : 3) / 4;
};

// Map horizontal virtual coordinate to Sangam Thinai region (Kurinji - Mullai - Marutham - Neythal - Palai)
const getThinaiAtX = (vx: number) => {
  if (vx < 146) return 'kurinji';
  if (vx < 252) return 'mullai';
  if (vx < 380) return 'marutham';
  if (vx < 520) return 'neythal';
  return 'palai';
};

/**
 * Pre-renders the studio-grade static 640x260 multi-tone pixel-art Ainthinai panorama
 * onto an offscreen canvas (re-rendered only when isDark changes).
 */
function buildStaticPanorama(isDark: boolean) {
  const off = document.createElement('canvas');
  off.width = VW;
  off.height = VH;
  const ctx = off.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  // Multi-tone palettes for Light (Ref Image Daylight) & Dark (Moonlit Sovereign Twilight)
  const p = isDark
    ? {
        farMtn1: '#333A5C',
        farMtn2: '#252A47',
        farMtn3: '#1A1E36',
        cliff1: '#14172B',
        cliff2: '#242847',
        cliff3: '#3C4369',
        cliff4: '#5E6894',
        cliff5: '#7A84B0',
        moss1: '#0A1F15',
        moss2: '#133624',
        moss3: '#245938',
        mossHi: '#4D7C0F',
        kurinjiHi: '#DDD6FE',
        kurinjiFlower: '#A78BFA',
        kurinjiDeep: '#6D28D9',
        pine1: '#0A1F15',
        pine2: '#133624',
        pine3: '#245938',
        pine4: '#4D7C0F',
        forestGround1: '#0D2B22',
        forestGround2: '#153F31',
        trail: '#4A3F35',
        tree1: '#092B20',
        tree2: '#124533',
        tree3: '#1C6147',
        tree4: '#2C7F5D',
        tree5: '#4AA177',
        trunk1: '#2B1F19',
        trunk2: '#423026',
        paddy1: '#594218',
        paddy2: '#7A5B20',
        paddy3: '#9C752A',
        paddy4: '#BA8F38',
        paddyGreen: '#294F2A',
        bund: '#3B2F21',
        canal: '#1D4E78',
        stone1: '#2B221B',
        stone2: '#42352A',
        stone3: '#5E4C3D',
        stone4: '#7D6652',
        stone5: '#9E846B',
        gold: '#E5C068',
        sand1: '#4D3F30',
        sand2: '#665440',
        sand3: '#806A52',
        wetSand: '#3B3229',
        bluff1: '#3D2B23',
        bluff2: '#543B2F',
        bluff3: '#70503F',
        bluff4: '#8C6752',
        sea1: '#0D2C47',
        sea2: '#144166',
        sea3: '#1D5782',
        sea4: '#28719E',
        wood1: '#2E1E16',
        wood2: '#4A3225',
        hutWall: '#7D8296',
        hutRoof: '#6B3424',
        hutWindow: '#FBBF24',
        circuit: 'rgba(129, 140, 248, 0.25)',
      }
    : {
        farMtn1: '#C8D0E4',
        farMtn2: '#9BA7C4',
        farMtn3: '#7C88A8',
        cliff1: '#292D4A',
        cliff2: '#464C70',
        cliff3: '#6B7399',
        cliff4: '#9BA3C2',
        cliff5: '#B8C0DC',
        moss1: '#113825',
        moss2: '#1F5E3B',
        moss3: '#3F8E4E',
        mossHi: '#84CC16',
        kurinjiHi: '#C4B5FD',
        kurinjiFlower: '#8B5CF6',
        kurinjiDeep: '#5B21B6',
        pine1: '#113825',
        pine2: '#1F5E3B',
        pine3: '#3F8E4E',
        pine4: '#84CC16',
        forestGround1: '#2B663E',
        forestGround2: '#4F9B4E',
        trail: '#BEA26E',
        tree1: '#173C2C',
        tree2: '#2B663E',
        tree3: '#4F9B4E',
        tree4: '#72B854',
        tree5: '#97CE5A',
        trunk1: '#482F1E',
        trunk2: '#6F4C33',
        paddy1: '#B08325',
        paddy2: '#CCA136',
        paddy3: '#E3BF53',
        paddy4: '#F4DC7F',
        paddyGreen: '#8E9E52',
        bund: '#BEA26E',
        canal: '#55AAB6',
        stone1: '#4A3321',
        stone2: '#745438',
        stone3: '#9E7650',
        stone4: '#C9A076',
        stone5: '#E5C7A1',
        gold: '#F2C94C',
        sand1: '#C6AA72',
        sand2: '#DEC792',
        sand3: '#F2E4BE',
        wetSand: '#B59B74',
        bluff1: '#6E4A3A',
        bluff2: '#8F624C',
        bluff3: '#B07E62',
        bluff4: '#CCA082',
        sea1: '#3C8C9E',
        sea2: '#55AAB6',
        sea3: '#7CC6CD',
        sea4: '#A7DCDF',
        wood1: '#5E3F2C',
        wood2: '#825B41',
        hutWall: '#F4F1EA',
        hutRoof: '#B55B40',
        hutWindow: '#4A3321',
        circuit: 'rgba(129, 140, 248, 0.30)',
      };

  // 1. DELICATE RISING PCB CIRCUIT TRACES
  CIRCUIT_PATHS.forEach((path) => {
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i];
      const b = path[i + 1];
      const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      for (let s = 0; s <= steps; s++) {
        const cx = a.x + ((b.x - a.x) * s) / steps;
        const cy = a.y + ((b.y - a.y) * s) / steps;
        px(cx, cy, 1, 1, p.circuit);
      }
    }
    const tip = path[path.length - 1];
    px(tip.x - 1, tip.y - 2, 3, 1, p.circuit);
    px(tip.x - 1, tip.y, 3, 1, p.circuit);
    px(tip.x - 1, tip.y - 1, 1, 1, p.circuit);
    px(tip.x + 1, tip.y - 1, 1, 1, p.circuit);
  });

  // 2. PLANE 2: DISTANT MIST PEAKS
  for (let x = 0; x < 240; x++) {
    const r1 =
      Math.max(0, 66 - Math.abs(x - 122) * 0.88) +
      Math.max(0, 46 - Math.abs(x - 168) * 0.78) +
      Math.sin(x * 0.05) * 3;
    const y1 = Math.floor(204 - r1);
    if (y1 < VH) {
      for (let y = y1; y < VH; y++) {
        const b = bayer2x2(x, y);
        const d = y - y1;
        const col = d < 14 ? (b < 0.5 ? p.farMtn1 : p.farMtn2) : b < 0.5 ? p.farMtn2 : p.farMtn3;
        px(x, y, 1, 1, col);
      }
    }
  }

  // 3. KURINJI WESTERN GHATS & TAMIL HILL COUNTRY
  for (let x = 0; x < 166; x++) {
    const mainPeak = Math.max(0, 174 - Math.abs(x - 52) * 1.9);
    const leftShoulder = Math.max(0, 132 - Math.abs(x - 16) * 1.3);
    const rightRidge = Math.max(0, 102 - Math.abs(x - 108) * 1.35);
    const crag = Math.sin(x * 0.23) * 3 + Math.cos(x * 0.48) * 2;
    const h = Math.floor(Math.max(mainPeak, leftShoulder, rightRidge) + crag);
    if (h <= 0) continue;

    const topY = Math.max(52, VH - h - 36);
    for (let y = topY; y < VH; y++) {
      const depth = y - topY;
      const bayer = bayer2x2(x, y);
      let col = p.cliff2;
      if (x < 52 && depth < 22) {
        col = bayer < 0.5 ? p.cliff4 : p.cliff5;
      } else if (x < 52 && depth < 54) {
        col = bayer < 0.5 ? p.cliff3 : p.cliff4;
      } else if (x >= 52 && depth < 32) {
        col = bayer < 0.5 ? p.cliff2 : p.cliff3;
      } else if (depth > 70) {
        col = bayer < 0.5 ? p.cliff1 : p.cliff2;
      }
      px(x, y, 1, 1, col);
    }

    if (x > 8 && x < 138 && (Math.abs(x - 42) < 28 || Math.abs(x - 94) < 22)) {
      const shelfY = Math.floor(topY + 30 + Math.sin(x * 0.18) * 4);
      if (shelfY < VH - 36) {
        px(x, shelfY, 1, 2, p.mossHi);
        px(x, shelfY + 2, 1, 3, p.moss3);
        px(x, shelfY + 5, 1, 2, p.moss2);
        if (hash2D(x, shelfY) > 0.72) {
          px(x, shelfY + 7, 1, 3, p.moss1);
        }
      }
    }
  }

  px(105, 148, 7, 3, p.cliff2);
  px(106, 145, 5, 3, p.cliff3);
  px(107, 143, 3, 2, p.cliff4);
  px(108, 140, 1, 3, p.cliff5);

  px(0, 224, 150, 36, p.cliff1);
  for (let y = 226; y < VH; y++) {
    const spread = Math.floor((y - 226) * 1.45);
    px(14, y, 118 + spread, 1, y % 3 === 0 ? p.sea3 : p.sea2);
  }

  const drawRiverStone = (sx: number, sy: number, sw: number, sh: number) => {
    px(sx, sy, sw, sh, p.cliff2);
    px(sx + 1, sy - 1, sw - 2, 2, p.cliff4);
    px(sx + 2, sy - 1, Math.max(2, sw - 5), 1, p.moss3);
    px(sx - 1, sy + sh - 1, sw + 2, 1, '#E0F2FE');
  };
  drawRiverStone(22, 236, 13, 5);
  drawRiverStone(104, 239, 15, 6);
  drawRiverStone(136, 246, 11, 5);

  px(109, 235, 3, 2, '#0284C7');
  px(112, 234, 2, 2, '#0EA5E9');
  px(107, 236, 2, 2, '#10B981');

  // Rich Neelakurinji (நீலக்குறிஞ்சி) violet-periwinkle blossom clusters along cliffs, waterfall banks & foreground rocks
  const kurinjiClusters = [
    [10, 198, 6, 4],
    [22, 186, 5, 4],
    [34, 174, 5, 3],
    [16, 208, 7, 5],
    [30, 214, 6, 4],
    [42, 220, 6, 4],
    [54, 218, 5, 4],
    [86, 192, 5, 4],
    [94, 206, 6, 4],
    [104, 218, 7, 5],
    [116, 212, 5, 4],
    [126, 222, 6, 4],
    [136, 216, 5, 4],
    [142, 226, 6, 4],
  ];
  kurinjiClusters.forEach(([kx, ky, kw, kh]) => {
    px(kx - 1, ky + 1, kw + 2, kh, p.moss2);
    px(kx, ky, kw, kh - 1, p.kurinjiDeep);
    px(kx + 1, ky, kw - 2, kh - 2, p.kurinjiFlower);
    px(kx + 1, ky - 1, 2, 1, p.kurinjiHi);
    px(kx + kw - 2, ky, 1, 1, p.kurinjiHi);
  });

  const drawPine = (cx: number, baseY: number, height: number) => {
    px(cx, baseY - 4, 2, 5, p.trunk1);
    for (let row = 0; row < height; row++) {
      const w = Math.floor((row / height) * 11) + (row % 3 === 0 ? 2 : 0);
      const col = row % 4 === 0 ? p.pine4 : row % 2 === 0 ? p.pine3 : p.pine1;
      px(cx - Math.floor(w / 2), baseY - height + row, w, 1, col);
    }
  };
  [
    [7, 244, 26],
    [16, 250, 30],
    [26, 242, 22],
    [3, 228, 20],
    [128, 238, 24],
    [140, 246, 22],
  ].forEach(([cx, by, h]) => drawPine(cx, by, h));
  [31, 34, 37].forEach((bx, idx) => {
    px(bx, 222 + idx * 2, 1, 24, p.moss3);
    px(bx + 1, 224 + idx * 2, 1, 2, p.mossHi);
  });

  // 4. ZONE 2 (20%..42% X) — MULLAI LAYERED LUSH EMERALD FOREST CANOPY (blended from Kurinji bank)
  for (let x = 124; x < 268; x++) {
    const hill = Math.floor(Math.sin((x - 128) * 0.024) * 16 + Math.cos(x * 0.06) * 3);
    const topY = 214 - hill;
    for (let y = topY; y < VH; y++) {
      // Soft Bayer blend on left edge (124..144) so Kurinji mossy stream merges smoothly into Mullai
      if (x < 144 && bayer2x2(x, y) > (x - 124) / 20) continue;
      const col = hash2D(x, y) > 0.78 ? p.forestGround2 : p.forestGround1;
      px(x, y, 1, 1, col);
    }
  }
  // Winding Mullai forest path
  for (let y = 228; y < VH; y++) {
    const tx = Math.floor(194 + Math.sin(y * 0.14) * 12);
    px(tx, y, 8, 1, p.trail);
  }

  const drawCanopyTree = (cx: number, baseY: number, radius: number, trunkH: number, isUmbrella = false) => {
    px(cx - 2, baseY - trunkH, 4, trunkH + 2, p.trunk1);
    px(cx - 1, baseY - trunkH, 2, trunkH, p.trunk2);
    const clusters = isUmbrella
      ? [
          { dx: 0, dy: -trunkH - radius * 0.4, r: radius * 1.15 },
          { dx: -radius * 0.9, dy: -trunkH - radius * 0.15, r: radius * 0.65 },
          { dx: radius * 0.9, dy: -trunkH - radius * 0.15, r: radius * 0.65 },
        ]
      : [
          { dx: 0, dy: -trunkH - radius * 0.55, r: radius },
          { dx: -radius * 0.65, dy: -trunkH - radius * 0.2, r: radius * 0.72 },
          { dx: radius * 0.65, dy: -trunkH - radius * 0.2, r: radius * 0.72 },
          { dx: -radius * 0.25, dy: -trunkH - radius * 0.95, r: radius * 0.62 },
        ];
    clusters.forEach((c) => {
      const r2 = c.r * c.r;
      for (let dy = -Math.ceil(c.r); dy <= Math.ceil(c.r); dy++) {
        for (let dx = -Math.ceil(c.r); dx <= Math.ceil(c.r); dx++) {
          if (dx * dx + dy * dy <= r2) {
            const tx = Math.round(cx + c.dx + dx);
            const ty = Math.round(baseY + c.dy + dy);
            const normY = dy / c.r;
            const normX = dx / c.r;
            const b = bayer2x2(tx, ty);
            let col = p.tree2;
            if (normY < -0.42 && normX < 0.25) col = b < 0.5 ? p.tree5 : p.tree4;
            else if (normY < -0.08) col = b < 0.5 ? p.tree4 : p.tree3;
            else if (normY < 0.35) col = b < 0.5 ? p.tree3 : p.tree2;
            else col = b < 0.5 ? p.tree2 : p.tree1;
            px(tx, ty, 1, 1, col);
          }
        }
      }
    });
  };

  // Back row Mullai trees + hero tall umbrella-canopy tree at x ~ 33% (x = 211)
  [
    [146, 218, 11, 10, false],
    [168, 214, 13, 12, false],
    [190, 210, 14, 14, false],
    [211, 206, 15, 22, true], // Hero tall umbrella tree (~33%)
    [234, 214, 13, 12, false],
    [254, 220, 11, 10, false],
  ].forEach(([x, y, r, th, u]) => drawCanopyTree(Number(x), Number(y), Number(r), Number(th), Boolean(u)));

  // Foreground Mullai trees
  [
    [136, 240, 12, 11, false],
    [158, 244, 14, 13, false],
    [182, 238, 13, 12, false],
    [206, 246, 14, 14, false],
    [228, 240, 12, 11, false],
    [248, 248, 11, 9, false],
    [266, 242, 10, 8, false],
  ].forEach(([x, y, r, th, u]) => drawCanopyTree(Number(x), Number(y), Number(r), Number(th), Boolean(u)));

  // 5. ZONE 3 (38%..59% X) — COMPACT MARUTHAM GOLDEN PADDY VALLEY (organic dithered joins)
  for (let y = 208; y < VH; y++) {
    const jitterL = Math.round(Math.sin(y * 0.22) * 4);
    const jitterR = Math.round(Math.cos(y * 0.19) * 4);
    const leftEdge = Math.floor(244 + (y - 208) * 0.25) + jitterL;
    const rightEdge = Math.floor(380 + (y - 208) * 0.25) + jitterR;
    for (let x = leftEdge; x < rightEdge; x++) {
      // Soft Bayer blend on left (Mullai -> Marutham) & right (Marutham -> Neythal)
      if (x - leftEdge < 10 && bayer2x2(x, y) > (x - leftEdge) / 10) {
        px(x, y, 1, 1, p.forestGround2);
        continue;
      }
      if (rightEdge - x < 10 && bayer2x2(x, y) > (rightEdge - x) / 10) {
        px(x, y, 1, 1, p.sand2);
        continue;
      }
      const isoU = Math.floor((x * 0.7 + y * 1.15) / 21);
      const isoV = Math.floor((x * 0.55 - y * 0.95) / 17);
      const isBundU = (x * 0.7 + y * 1.15) % 21 < 1.8;
      const isBundV = Math.abs((x * 0.55 - y * 0.95) % 17) < 1.5;

      if (isBundU || isBundV) {
        px(x, y, 1, 1, p.bund);
      } else {
        const plotType = Math.abs(isoU + isoV) % 4;
        const grain = (x + y * 2) % 3 === 0;
        let col = p.paddy3;
        if (plotType === 0) col = grain ? p.paddy4 : p.paddy3;
        else if (plotType === 1) col = grain ? p.paddy3 : p.paddy2;
        else if (plotType === 2) col = grain ? p.paddy2 : p.paddy1;
        else col = grain ? p.paddyGreen : p.paddy2;
        px(x, y, 1, 1, col);
      }
    }
  }

  // Shimmering Marutham Irrigation Canal
  for (let y = 216; y < VH; y++) {
    const cx = Math.floor(284 + (y - 216) * 0.5 + Math.sin(y * 0.12) * 3);
    px(cx, y, 5, 1, p.canal);
    px(cx - 1, y, 1, 1, p.bund);
    px(cx + 5, y, 1, 1, p.bund);
  }

  // 6. GRAND DRAVIDIAN / CHOLA STONE TEMPLE COMPLEX (compact center x = 338)
  const tx = 338;
  const ty = 216;

  // Walled Prakaram Courtyard with Crenellations
  px(tx - 52, ty - 6, 104, 12, p.stone2);
  px(tx - 52, ty - 6, 104, 2, p.stone4);
  px(tx - 52, ty + 4, 104, 2, p.stone1);
  for (let wx = tx - 50; wx < tx + 50; wx += 4) {
    px(wx, ty - 8, 2, 2, p.stone4);
  }
  // Left Pillared Entrance Mandapam
  px(tx - 44, ty - 16, 25, 10, p.stone3);
  px(tx - 45, ty - 18, 27, 2, p.stone5);
  for (let pxCol = tx - 42; pxCol <= tx - 22; pxCol += 5) {
    px(pxCol, ty - 14, 2, 8, p.stone1);
  }

  // Secondary Left Entrance Gopuram (3-tier)
  const sGX = tx - 36;
  const sGY = ty - 18;
  [
    { w: 18, h: 6, dy: -6 },
    { w: 14, h: 5, dy: -11 },
    { w: 10, h: 4, dy: -15 },
  ].forEach((tier) => {
    const hw = Math.floor(tier.w / 2);
    px(sGX - hw, sGY + tier.dy, tier.w, tier.h, p.stone3);
    px(sGX - hw, sGY + tier.dy, 3, tier.h, p.stone5);
    px(sGX + hw - 3, sGY + tier.dy, 3, tier.h, p.stone1);
    px(sGX - hw - 1, sGY + tier.dy, tier.w + 2, 1, p.stone5);
  });
  px(sGX - 2, sGY - 17, 1, 2, p.gold);
  px(sGX, sGY - 18, 1, 3, p.gold);
  px(sGX + 2, sGY - 17, 1, 2, p.gold);

  // Main 7-Tier Stepped Pyramidal Rajagopuram / Vimana
  const gopuramTiers = [
    { w: 38, h: 8, dy: -8 },
    { w: 33, h: 7, dy: -15 },
    { w: 28, h: 7, dy: -22 },
    { w: 23, h: 6, dy: -28 },
    { w: 19, h: 6, dy: -34 },
    { w: 15, h: 5, dy: -39 },
    { w: 11, h: 5, dy: -44 },
  ];
  gopuramTiers.forEach((tier, idx) => {
    const hw = Math.floor(tier.w / 2);
    const top = ty - 6 + tier.dy;
    px(tx - hw, top, tier.w, tier.h, p.stone3);
    px(tx - hw, top, 4, tier.h, p.stone5);
    px(tx - hw + 4, top, 3, tier.h, p.stone4);
    px(tx + hw - 4, top, 4, tier.h, p.stone1);
    px(tx + hw - 7, top, 3, tier.h, p.stone2);
    px(tx - hw - 1, top, tier.w + 2, 1, p.stone5);
    px(tx - hw - 1, top + 1, tier.w + 2, 1, p.stone2);
    for (let nx = tx - hw + 5; nx <= tx + hw - 6; nx += 5) {
      px(nx, top + 3, 2, Math.max(2, tier.h - 4), p.stone1);
    }
    if (idx === 0) {
      px(tx - 4, top + 1, 8, tier.h - 1, p.stone1);
    }
  });
  // Crowning Barrel-Dome & 5 Golden Kalasam Finials
  px(tx - 6, ty - 54, 12, 4, p.stone4);
  px(tx - 5, ty - 55, 10, 1, p.stone5);
  [-4, -2, 0, 2, 4].forEach((kx) => {
    px(tx + kx, ty - 58, 1, 3, p.gold);
  });

  // Foreground Corner Stone Shrine at x ~ 68% (x = 435)
  px(tx + 28, ty + 14, 18, 10, p.stone3);
  px(tx + 26, ty + 12, 22, 2, p.stone5);
  px(tx + 30, ty + 8, 14, 4, p.stone4);
  px(tx + 34, ty + 17, 6, 7, p.stone1);

  // 7. ZONE 4 (59%..82% X) — NEYTHAL CURVED GOLDEN BEACH, OCEAN & WOODEN PIER (blended into Palai)
  for (let y = 208; y < VH; y++) {
    const beachStart = Math.floor(376 + (y - 208) * 0.28);
    const shoreCurve = Math.floor(
      396 + Math.sin((y - 208) * 0.044) * 18 + (y - 208) * 0.95
    );
    for (let x = beachStart; x < shoreCurve; x++) {
      if (x - beachStart < 8 && bayer2x2(x, y) > (x - beachStart) / 8) continue;
      px(x, y, 1, 1, y % 2 === 0 ? p.sand2 : p.sand3);
    }
    px(shoreCurve - 4, y, 5, 1, p.wetSand);
    const seaX = Math.max(shoreCurve, 388);
    // Curved right shoreline where Neythal ocean laps organically against Palai's desert headland
    const rightShore = Math.floor(524 + Math.sin((y - 208) * 0.09) * 6 - (y - 208) * 0.14);
    if (seaX < rightShore) {
      const seaCol =
        y < 220 ? p.sea1 : y < 234 ? p.sea2 : y < 248 ? p.sea3 : p.sea4;
      px(seaX, y, rightShore - seaX, 1, seaCol);
      px(rightShore - 3, y, 3, 1, p.wetSand);
    }
  }

  // Neythal Wooden Pier / Jetty on Pilings (x: 478..512)
  px(478, 238, 34, 3, p.wood2);
  px(478, 238, 34, 1, p.sand1);
  for (let sx = 481; sx <= 509; sx += 7) {
    px(sx, 241, 2, 9, p.wood1);
  }

  // 8. ZONE 5 (81%..100% X) — DEFINED PALAI ARID DESERT, SANDSTONE MESAS, DUNES & KALLI CACTI
  // Stratified terracotta sandstone mesas / buttes rising on the right horizon (x: 526..638)
  for (let x = 526; x < VW; x++) {
    const mesa1 = x >= 528 && x <= 576 ? 32 - Math.max(0, Math.abs(x - 552) - 12) * 1.4 : 0;
    const mesa2 = x >= 578 && x <= 638 ? 42 - Math.max(0, Math.abs(x - 610) - 16) * 1.3 : 0;
    const mh = Math.floor(Math.max(mesa1, mesa2));
    if (mh <= 0) continue;
    const mTop = 214 - mh;
    for (let y = mTop; y < 224; y++) {
      const strata = (y - mTop) % 5;
      const col = strata === 0 ? p.bluff4 : strata < 3 ? p.bluff3 : strata === 3 ? p.bluff2 : p.bluff1;
      px(x, y, 1, 1, col);
    }
  }

  // Wind-sculpted golden ochre Palai sand dunes blending organically along curved Neythal shore
  for (let y = 208; y < VH; y++) {
    const rightShore = Math.floor(524 + Math.sin((y - 208) * 0.09) * 6 - (y - 208) * 0.14);
    for (let x = Math.max(510, rightShore - 2); x < VW; x++) {
      const d1 = Math.sin((x - 516) * 0.085) * 9 + Math.cos((x - 516) * 0.04) * 5;
      const duneTop = Math.floor(215 - Math.max(0, d1));
      if (y < duneTop) continue;
      const depth = y - duneTop;
      const crest = Math.sin((x - 516) * 0.085 + (y - 210) * 0.08) > 0.15;
      let col = isDark ? p.sand2 : '#E6A954';
      if (x - rightShore < 6 && bayer2x2(x, y) > (x - rightShore) / 6) {
        col = p.sand2;
      } else if (depth < 3) col = isDark ? p.sand3 : '#F6C978';
      else if (crest) col = isDark ? p.sand3 : '#EAB866';
      else if (depth > 22) col = isDark ? p.sand1 : '#C8853A';
      px(x, y, 1, 1, col);
    }
  }

  // Iconic Palai Kalli (Euphorbia / Cactus) silhouettes + sun-bleached boulders
  const drawKalli = (cx: number, by: number, h: number) => {
    const colMain = isDark ? '#2D4F2E' : '#4D7C0F';
    const colHi = isDark ? '#4B7A47' : '#84CC16';
    px(cx, by - h, 2, h, colMain);
    px(cx, by - h, 1, h - 2, colHi);
    px(cx - 4, by - Math.floor(h * 0.68), 4, 2, colMain);
    px(cx - 4, by - Math.floor(h * 0.68) - 4, 2, 4, colHi);
    px(cx + 2, by - Math.floor(h * 0.52), 4, 2, colMain);
    px(cx + 4, by - Math.floor(h * 0.52) - 5, 2, 5, colHi);
  };
  drawKalli(540, 232, 13);
  drawKalli(576, 224, 12);
  drawKalli(612, 236, 14);
  px(556, 242, 9, 4, p.bluff2);
  px(557, 241, 6, 1, p.bluff4);
  px(594, 246, 11, 4, p.bluff2);
  px(596, 245, 7, 1, p.bluff4);

  return off;
}

/**
 * Silky-Smooth 60fps Interactive Ainthinai Pixel-Art Horizon Component
 */
export const AinthinaiPanoramaCanvas = ({
  isDark = false,
  pulseTrigger = null,
  onHoverThinai,
  height = 'clamp(280px, 38vh, 380px)',
}: {
  isDark?: boolean;
  pulseTrigger?: { id: number; surge?: boolean } | null;
  onHoverThinai?: (t: string | null) => void;
  height?: string;
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticBufRef = useRef<HTMLCanvasElement | null>(null);
  const prevBufRef = useRef<HTMLCanvasElement | null>(null);
  const themeBlendRef = useRef(1);
  const stateRef = useRef({
    mouseX: -100,
    mouseY: -100,
    isHovering: false,
    ripples: [] as Array<{ x: number; y: number; radius: number; maxRadius: number }>,
    circuitPulses: [] as Array<{ pathIdx: number; progress: number; speed: number; surge: boolean }>,
    glyphSparks: [] as Array<{ x: number; y: number; char: string; life: number }>,
    mist: Array.from({ length: 16 }, (_, i) => ({
      x: 64 + (i % 6) * 4,
      y: 222 - (i % 4) * 3,
      life: (i * 0.07) % 1,
    })),
    fireflies: Array.from({ length: 18 }, (_, i) => ({
      x: 138 + ((i * 23) % 128),
      y: 196 + ((i * 17) % 44),
      phase: i * 0.9,
      speed: 0.03 + (i % 4) * 0.01,
    })),
    birds: [
      { x: 492, y: 120, speed: 0.22, flap: 0 },
      { x: 508, y: 126, speed: 0.2, flap: 1.8 },
      { x: 520, y: 117, speed: 0.24, flap: 3.2 },
    ],
    // 3 softly floating pastel-indigo Tamil glyphs (x ~ 15%, 38%, 86%)
    skyGlyphs: [
      { char: 'அ', x: 96, y: 98, baseY: 98, ox: 0, oy: 0, phase: 0.4, size: 15 },
      { char: 'ஆ', x: 243, y: 158, baseY: 158, ox: 0, oy: 0, phase: 2.1, size: 14 },
      { char: 'ழ', x: 550, y: 156, baseY: 156, ox: 0, oy: 0, phase: 4.0, size: 15 },
    ],
    catamaranX: 432,
    walkerX: 386,
    walkerDir: 1,
  });

  useEffect(() => {
    if (staticBufRef.current) {
      prevBufRef.current = staticBufRef.current;
      themeBlendRef.current = 0;
    }
    staticBufRef.current = buildStaticPanorama(isDark);
  }, [isDark]);

  // Trigger upward energy pulses along circuit traces when typing or submitting
  useEffect(() => {
    if (!pulseTrigger) return;
    const st = stateRef.current;
    const count = pulseTrigger.surge ? 8 : 2;
    for (let i = 0; i < count; i++) {
      const pathIdx = pulseTrigger.surge
        ? i % CIRCUIT_PATHS.length
        : Math.floor(Math.random() * CIRCUIT_PATHS.length);
      st.circuitPulses.push({
        pathIdx,
        progress: 0,
        speed: pulseTrigger.surge ? 0.024 : 0.016 + Math.random() * 0.008,
        surge: Boolean(pulseTrigger.surge),
      });
    }
  }, [pulseTrigger]);

  // Main 60fps animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    canvas.width = VW;
    canvas.height = VH;
    ctx.imageSmoothingEnabled = false;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId: number | null = null;
    let tick = 0;

    // Deterministic dark-mode stars
    const stars = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 47 + 23) % VW,
      y: (i * 29 + 11) % 148,
      phase: i * 0.85,
      size: i % 5 === 0 ? 2 : 1,
    }));

    const px = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    const renderFrame = (t: number) => {
      ctx.clearRect(0, 0, VW, VH);
      const st = stateRef.current;

      // 1. Twinkling Pixel Stars in Dark Mode
      if (isDark) {
        stars.forEach((s) => {
          const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.04 + s.phase));
          ctx.fillStyle = `rgba(224, 231, 255, ${alpha.toFixed(2)})`;
          ctx.fillRect(s.x, s.y, s.size, s.size);
        });
      }

      // 2. Composite pre-rendered 640x260 static Ainthinai pixel buffer (lightweight ~280ms cross-fade)
      if (themeBlendRef.current < 1 && prevBufRef.current && staticBufRef.current) {
        themeBlendRef.current = Math.min(1, themeBlendRef.current + 0.065);
        const tEase = themeBlendRef.current;
        ctx.save();
        ctx.globalAlpha = 1 - tEase;
        ctx.drawImage(prevBufRef.current, 0, 0);
        ctx.globalAlpha = tEase;
        ctx.drawImage(staticBufRef.current, 0, 0);
        ctx.restore();
      } else if (staticBufRef.current) {
        ctx.drawImage(staticBufRef.current, 0, 0);
      }

      // 3. KURINJI TWO-TIER TAPERED WATERFALL
      const wfEdge = isDark ? '#0369A1' : '#0284C7';
      const wfCore = isDark ? '#0EA5E9' : '#38BDF8';
      const wfLight = isDark ? '#7DD3FC' : '#BAE6FD';
      const wfFoam = isDark ? '#E0F2FE' : '#FFFFFF';
      const hoverKurinji = st.isHovering && st.mouseX <= 168;

      if (hoverKurinji && st.mouseY < 165) {
        const beaconAlpha = 0.55 + 0.4 * Math.sin(t * 0.14);
        ctx.fillStyle = isDark
          ? `rgba(129, 140, 248, ${beaconAlpha.toFixed(2)})`
          : `rgba(250, 204, 21, ${beaconAlpha.toFixed(2)})`;
        px(108, 138, 1, 2, ctx.fillStyle);
        px(107, 139, 3, 1, ctx.fillStyle);
      }

      for (let wy = 128; wy < 170; wy++) {
        const prog = (wy - 128) / 42;
        const w = Math.round(4 + prog * 3);
        const lx = Math.round(49 - prog * 1 + Math.sin(wy * 0.25) * 0.6);
        px(lx, wy, 1, 1, wfEdge);
        px(lx + 1, wy, w - 2, 1, wfCore);
        px(lx + w - 1, wy, 1, 1, wfEdge);
        const slowPhase = (wy - Math.floor(t * 0.47)) & 7;
        const fastPhase = (wy - Math.floor(t * 0.77)) & 11;
        if (slowPhase < 3) px(lx + 1, wy, 2, 1, wfLight);
        if (fastPhase < 4) px(lx + Math.floor(w / 2), wy, 1, 1, wfFoam);
      }

      px(44, 169, 20, 4, wfEdge);
      px(45, 170, 18, 3, wfCore);
      const upperRipple = Math.floor(Math.sin(t * 0.08) * 2);
      px(47 + upperRipple, 170, 8, 1, wfFoam);
      px(50 - upperRipple, 172, 6, 1, wfLight);

      for (let wy = 175; wy < 225; wy++) {
        const prog = (wy - 175) / 50;
        const lx = Math.round(64 + prog * 3);
        const w = Math.round(9 + prog * 5);
        px(lx, wy, 1, 1, wfEdge);
        px(lx + 1, wy, w - 2, 1, wfCore);
        px(lx + w - 1, wy, 1, 1, wfEdge);
        if (wy > 184 && wy < 218) {
          px(lx + Math.floor(w * 0.48), wy, 2, 1, isDark ? '#242847' : '#464C70');
        }
        const slowPhase = (wy - Math.floor(t * 0.47)) & 7;
        const fastPhase = (wy - Math.floor(t * 0.77)) & 11;
        if (slowPhase < 3) px(lx + 2, wy, 2, 1, wfLight);
        if (fastPhase < 5) px(lx + 3, wy, 1, 1, wfFoam);
        if ((fastPhase + 5) % 11 < 5) px(lx + w - 3, wy, 1, 1, wfFoam);
      }

      const puffShift = Math.floor(t * 0.3) % 4;
      px(63 + puffShift, 223, 3, 2, wfFoam);
      px(76 - puffShift, 224, 3, 2, wfFoam);
      px(64, 225, 20, 2, wfFoam);
      for (let rx = 24; rx < 138; rx += 14) {
        const shift = Math.floor(Math.sin(t * 0.05 + rx * 0.1) * 3);
        px(rx + shift, 232 + (rx % 12), 6, 1, wfLight);
      }

      const nearWaterfall = hoverKurinji && Math.hypot(st.mouseX - 74, st.mouseY - 205) < 42;
      const mistBoost = nearWaterfall ? 2.0 : hoverKurinji ? 1.4 : 1;
      st.mist.forEach((m) => {
        m.life += 0.012 * mistBoost;
        if (m.life >= 1) {
          m.life = 0;
          m.x = 62 + Math.random() * 22;
          m.y = 224;
        }
        const mx = m.x + Math.sin(t * 0.05 + m.life * 6) * (nearWaterfall ? 6 : 3);
        const my = m.y - m.life * 18 * mistBoost;
        const alpha = (1 - m.life) * (isDark ? 0.6 : 0.76);
        ctx.fillStyle = nearWaterfall
          ? `rgba(125, 211, 252, ${alpha.toFixed(2)})`
          : `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.fillRect(Math.round(mx), Math.round(my), nearWaterfall ? 1 : 2, nearWaterfall ? 1 : 2);
      });

      // Subtle breeze shimmer on Neelakurinji blossoms + detached petals on hover
      const bloomPts = [
        [18, 207],
        [32, 213],
        [96, 205],
        [106, 217],
        [128, 221],
        [144, 225],
      ];
      bloomPts.forEach(([bx, by], idx) => {
        if (Math.sin(t * 0.08 + idx * 1.3) > 0.35) {
          px(bx, by, 2, 1, isDark ? '#EDE9FE' : '#DDD6FE');
        }
      });

      if (hoverKurinji && st.mouseY >= 190 && t % 5 === 0) {
        const petalY = Math.round(st.mouseY - ((t * 0.6) % 18));
        const petalCol = isDark ? '#DDD6FE' : '#8B5CF6';
        px(st.mouseX - 4, petalY, 2, 1, petalCol);
        px(st.mouseX + 5, petalY - 5, 2, 1, '#C4B5FD');
      }

      // 4. MULLAI FIREFLIES & GENTLE CANOPY SHIMMER
      st.fireflies.forEach((f, idx) => {
        const fx = f.x + Math.sin(t * f.speed + f.phase) * 6;
        const fy = f.y + Math.cos(t * f.speed * 1.2 + f.phase) * 4;
        let dx = 0;
        let dy = 0;
        if (st.isHovering) {
          const dist = Math.hypot(st.mouseX - fx, st.mouseY - fy);
          if (dist < 38 && dist > 1) {
            dx = -((st.mouseX - fx) / dist) * (1 - dist / 38) * 10;
            dy = -((st.mouseY - fy) / dist) * (1 - dist / 38) * 10;
          }
        }
        const glow = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 0.07 + idx));
        ctx.fillStyle = isDark
          ? `rgba(253, 224, 71, ${(glow * 0.92).toFixed(2)})`
          : `rgba(250, 204, 21, ${(glow * 0.5).toFixed(2)})`;
        ctx.fillRect(Math.round(fx + dx), Math.round(fy + dy), isDark ? 2 : 1, isDark ? 2 : 1);
      });

      // 5. MARUTHAM PADDY WIND-RIPPLE, TEMPLE OIL LAMPS & PALAI HEAT-WAVE SHIMMER
      const windWaveX = ((t * 0.8) % 136) + 244;
      ctx.fillStyle = isDark
        ? 'rgba(229, 192, 104, 0.20)'
        : 'rgba(255, 248, 196, 0.38)';
      for (let py = 212; py < VH; py += 3) {
        const wx = windWaveX + (py - 212) * 0.4;
        if (wx < 378) {
          ctx.fillRect(Math.round(wx), py, 9, 1);
        }
      }

      // Palai heat-wave shimmer motes above right-side desert dunes (x: 526..632)
      for (let hi = 0; hi < 6; hi++) {
        const hx = 528 + hi * 19 + Math.round(Math.sin(t * 0.04 + hi) * 3);
        const hy = 200 - ((Math.floor(t * 0.25) + hi * 5) % 16);
        ctx.fillStyle = isDark ? 'rgba(251, 191, 36, 0.42)' : 'rgba(217, 119, 6, 0.30)';
        px(hx, hy, 2, 1, ctx.fillStyle);
      }

      // Warm flickering Chola Temple Oil Lamps (Deepam at tx = 338)
      const lampFlicker = 0.65 + 0.35 * Math.sin(t * 0.22);
      const lampColor = isDark
        ? `rgba(251, 191, 36, ${lampFlicker.toFixed(2)})`
        : `rgba(245, 158, 11, ${(lampFlicker * 0.65).toFixed(2)})`;
      px(337, 206, 2, 2, lampColor);
      px(301, 194, 2, 2, lampColor);
      px(374, 233, 2, 2, lampColor);
      if (isDark) {
        ctx.fillStyle = `rgba(251, 191, 36, ${(lampFlicker * 0.22).toFixed(2)})`;
        ctx.fillRect(334, 203, 8, 7);
        ctx.fillRect(371, 230, 8, 7);
      }

      // Swaying Coconut Palms around Temple & Neythal Beach
      const palmLocations = [
        { x: 290, y: 214, h: 16, dir: -1 },
        { x: 382, y: 218, h: 17, dir: 1 },
        { x: 394, y: 226, h: 16, dir: 1 },
        { x: 406, y: 236, h: 15, dir: 1 },
      ];
      const palmTrunk = isDark ? '#3D2B1F' : '#7A563C';
      const palmLeaf = isDark ? '#155440' : '#3B8254';
      const palmLeafHi = isDark ? '#247A5B' : '#63AD6E';
      palmLocations.forEach((pm, i) => {
        const sway = Math.round(Math.sin(t * 0.045 + i * 1.4) * 1.4);
        for (let seg = 0; seg < pm.h; seg++) {
          const bend = Math.round((seg / pm.h) * (seg / pm.h) * 3 * pm.dir);
          px(pm.x + bend, pm.y - seg, 2, 1, palmTrunk);
        }
        const topX = pm.x + 3 * pm.dir + sway;
        const topY = pm.y - pm.h;
        px(topX - 6, topY - 1, 13, 2, palmLeaf);
        px(topX - 8, topY + 1, 5, 2, palmLeafHi);
        px(topX + 4, topY + 1, 5, 2, palmLeafHi);
        px(topX - 4, topY - 3, 9, 2, palmLeafHi);
      });

      // 6. NEYTHAL ROLLING SURF, TINY BEACH WALKER, CATAMARAN, BOBBING BOATS & SEABIRDS
      const foamCol = isDark ? 'rgba(186, 230, 253, 0.72)' : 'rgba(255, 255, 255, 0.88)';
      for (let y = 210; y < VH; y += 2) {
        const shoreCurve = Math.floor(
          394 + Math.sin((y - 208) * 0.044) * 18 + (y - 208) * 0.95
        );
        const waveCycle = Math.sin(t * 0.045 - y * 0.14);
        const crestX = shoreCurve + Math.round(waveCycle * 4);
        px(crestX, y, 4, 1, foamCol);
        if (y > 220) {
          const offX = shoreCurve + 20 + Math.round(Math.sin(t * 0.04 - y * 0.1) * 4);
          if (offX < 518) {
            px(offX, y, 7, 1, isDark ? 'rgba(147,197,253,0.35)' : 'rgba(255,255,255,0.45)');
          }
        }
      }

      // Tiny pixel person strolling along the curved sandy shoreline
      if (!prefersReducedMotion && t % 6 === 0) {
        st.walkerX += st.walkerDir * 0.35;
        if (st.walkerX > 406 || st.walkerX < 380) st.walkerDir *= -1;
      }
      const wx = Math.round(st.walkerX);
      px(wx, 246, 1, 1, isDark ? '#FDE68A' : '#5E3C24');
      px(wx, 247, 1, 2, isDark ? '#818CF8' : '#4F46E5');

      // Distant gliding white-sailed catamaran
      if (!prefersReducedMotion) {
        st.catamaranX += 0.05;
        if (st.catamaranX > 498) st.catamaranX = 422;
      }
      const catX = Math.round(st.catamaranX);
      const catY = 218 + Math.round(Math.sin(t * 0.05) * 0.8);
      px(catX, catY, 8, 2, isDark ? '#64748B' : '#78563C');
      px(catX + 3, catY - 7, 1, 7, '#F8FAFC');
      px(catX + 4, catY - 6, 4, 5, '#FFFFFF');
      px(catX + 5, catY - 7, 2, 1, '#E2E8F0');

      // Foreground bobbing wooden fishing boats near wooden pier
      const drawBoat = (bx: number, by: number, phase: number) => {
        const bob = Math.round(Math.sin(t * 0.055 + phase) * 1.1);
        const y = by + bob;
        px(bx, y, 15, 3, isDark ? '#5C3F2C' : '#8C5E3C');
        px(bx + 2, y + 3, 11, 1, isDark ? '#3B271B' : '#5E3C24');
        px(bx + 1, y - 1, 3, 1, isDark ? '#94A3B8' : '#E2C6A0');
        px(bx + 11, y - 1, 3, 1, isDark ? '#94A3B8' : '#E2C6A0');
        px(bx + 2, y + 5, 10, 1, isDark ? 'rgba(147,197,253,0.28)' : 'rgba(255,255,255,0.4)');
      };
      drawBoat(456, 236, 0);
      drawBoat(494, 248, 2.2);

      // Tiny Pixel Seabirds gliding across Neythal sky
      st.birds.forEach((b) => {
        if (!prefersReducedMotion) {
          b.x -= b.speed;
          if (b.x < 436) b.x = VW + 12;
        }
        const wingUp = Math.sin(t * 0.14 + b.flap) > 0;
        const bc = isDark ? 'rgba(203, 213, 225, 0.55)' : 'rgba(71, 85, 105, 0.55)';
        px(b.x, b.y, 2, 1, bc);
        px(b.x - 2, wingUp ? b.y - 1 : b.y + 1, 2, 1, bc);
        px(b.x + 2, wingUp ? b.y - 1 : b.y + 1, 2, 1, bc);
      });

      // 7. SOVEREIGN AI CIRCUIT PULSES
      st.circuitPulses = st.circuitPulses.filter((p) => p.progress < 1);
      st.circuitPulses.forEach((pulse) => {
        pulse.progress += pulse.speed;
        const path = CIRCUIT_PATHS[pulse.pathIdx];
        if (!path) return;
        const totalSegs = path.length - 1;
        const scaled = pulse.progress * totalSegs;
        const idx = Math.min(totalSegs - 1, Math.floor(scaled));
        const localT = scaled - idx;
        const a = path[idx];
        const b = path[idx + 1];
        const cx = a.x + (b.x - a.x) * localT;
        const cy = a.y + (b.y - a.y) * localT;
        const col = pulse.surge
          ? isDark
            ? '#FBBF24'
            : '#4F46E5'
          : isDark
          ? '#818CF8'
          : '#4F46E5';
        px(cx - 1, cy - 1, 3, 3, col);
      });

      // 8. FLOATING TRANSLUCENT TAMIL GLYPHS IN OPEN SKY
      st.skyGlyphs.forEach((g) => {
        const floatY = g.baseY + Math.sin(t * 0.028 + g.phase) * 3.0;
        let targetOx = 0;
        let targetOy = 0;
        let highlight = 0;

        if (st.isHovering) {
          const dx = st.mouseX - g.x;
          const dy = st.mouseY - floatY;
          const dist = Math.hypot(dx, dy);
          if (dist < 64 && dist > 1) {
            const pull = 1 - dist / 64;
            targetOx = (dx / dist) * pull * 8;
            targetOy = (dy / dist) * pull * 8;
            highlight = pull;
          }
        }
        g.ox += (targetOx - g.ox) * 0.12;
        g.oy += (targetOy - g.oy) * 0.12;

        const gx = Math.round(g.x + g.ox);
        const gy = Math.round(floatY + g.oy);

        ctx.font = `600 ${g.size}px "Baloo Thambi 2", "Noto Sans Tamil", sans-serif`;
        const baseAlpha = isDark ? 0.42 : 0.34;
        const alpha = Math.min(0.95, baseAlpha + highlight * 0.5);
        ctx.fillStyle = isDark
          ? `rgba(165, 180, 252, ${alpha.toFixed(2)})`
          : `rgba(99, 102, 241, ${alpha.toFixed(2)})`;
        ctx.fillText(g.char, gx, gy);

        // Tiny twinkling micro-pixel '+' sparkle beside each glyph
        const sparkAlpha = (0.2 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.06 + g.phase))) * (1 + highlight);
        ctx.fillStyle = isDark
          ? `rgba(165, 180, 252, ${Math.min(1, sparkAlpha).toFixed(2)})`
          : `rgba(99, 102, 241, ${Math.min(1, sparkAlpha).toFixed(2)})`;
        px(gx - 8, gy - 12, 3, 1, ctx.fillStyle);
        px(gx - 7, gy - 13, 1, 3, ctx.fillStyle);
      });

      // 9. CLICK CONCENTRIC PIXEL RIPPLES & RISING TAMIL GLYPH SPARKS
      st.ripples = st.ripples.filter((r) => r.radius < r.maxRadius);
      st.ripples.forEach((r) => {
        r.radius += 0.9;
        const alpha = Math.max(0, 1 - r.radius / r.maxRadius);
        ctx.fillStyle = isDark
          ? `rgba(165, 180, 252, ${(alpha * 0.8).toFixed(2)})`
          : `rgba(79, 70, 229, ${(alpha * 0.65).toFixed(2)})`;
        const dots = 18;
        for (let i = 0; i < dots; i++) {
          const ang = (i / dots) * Math.PI * 2;
          const rx = r.x + Math.cos(ang) * r.radius;
          const ry = r.y + Math.sin(ang) * r.radius * 0.45;
          ctx.fillRect(Math.round(rx), Math.round(ry), 2, 1);
        }
      });

      st.glyphSparks = st.glyphSparks.filter((sp) => sp.life < 1);
      st.glyphSparks.forEach((sp) => {
        sp.life += 0.022;
        const alpha = Math.max(0, 1 - sp.life);
        ctx.font = '600 10px "Baloo Thambi 2", sans-serif';
        ctx.fillStyle = isDark
          ? `rgba(211, 179, 106, ${alpha.toFixed(2)})`
          : `rgba(79, 70, 229, ${alpha.toFixed(2)})`;
        ctx.fillText(sp.char, Math.round(sp.x), Math.round(sp.y - sp.life * 22));
      });
    };

    const loop = () => {
      if (!prefersReducedMotion) tick += 1;
      renderFrame(tick);
      animId = requestAnimationFrame(loop);
    };

    loop();
    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [isDark]);

  const toVirtualCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { vx: -100, vy: -100 };
    const rect = canvas.getBoundingClientRect();
    return {
      vx: ((e.clientX - rect.left) / rect.width) * VW,
      vy: ((e.clientY - rect.top) / rect.height) * VH,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { vx, vy } = toVirtualCoords(e);
    stateRef.current.mouseX = vx;
    stateRef.current.mouseY = vy;
    stateRef.current.isHovering = true;
    // Only report Thinai hover when pointer is over the lower landscape silhouette
    if (vy > 118) {
      onHoverThinai?.(getThinaiAtX(vx));
    } else {
      onHoverThinai?.(null);
    }
  };

  const handleMouseLeave = () => {
    stateRef.current.isHovering = false;
    onHoverThinai?.(null);
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { vx, vy } = toVirtualCoords(e);
    const chars = ['அ', 'ஆ', 'இ', 'உ', 'ழ'];
    stateRef.current.ripples.push({ x: vx, y: vy, radius: 2, maxRadius: 28 });
    stateRef.current.glyphSparks.push({
      x: vx - 3,
      y: vy - 4,
      char: chars[Math.floor(Math.random() * chars.length)],
      life: 0,
    });
  };

  return (
    <canvas
      ref={canvasRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      aria-label="Interactive Ainthinai panoramic Tamil pixel-art horizon"
      className="fixed inset-x-0 bottom-0 w-full z-10 cursor-crosshair select-none"
      style={{
        height,
        imageRendering: 'pixelated',
      }}
    />
  );
};

export default function App({
  onSignInSuccess,
  onGoogleSuccess,
  onForgotPassword,
  onCreateAccount,
}: {
  onSignInSuccess?: () => void;
  onGoogleSuccess?: () => void;
  onForgotPassword?: () => void;
  onCreateAccount?: () => void;
} = {}) {
  const { theme, toggleTheme, uiLang, setUiLang } = useConsole();
  const lang = uiLang;
  const isDark = theme === 'dark';
  const [email, setEmail] = useState('aarav@yazhi.ai');
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [pulseTrigger, setPulseTrigger] = useState<{ id: number; surge: boolean } | null>(null);
  const [hoveredThinai, setHoveredThinai] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const handleToggleTheme = () => {
    toggleTheme();
  };

  const t = TRANSLATIONS[lang];
  const isTamil = lang === 'ta';

  const triggerPulse = useCallback((surge = false) => {
    setPulseTrigger({ id: Date.now() + Math.random(), surge });
  }, []);

  const showNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
  }, []);

  useEffect(() => {
    if (!statusNotice) return;
    const timer = setTimeout(() => setStatusNotice(null), 3200);
    return () => clearTimeout(timer);
  }, [statusNotice]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    triggerPulse(true);
    try {
      const res = await fetch('/api/circle/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (res.status === 401) {
        const data = await res.json().catch(() => ({}));
        setIsSubmitting(false);
        showNotice(data.error || 'Invalid Circle credentials.');
        return;
      }
      // 200 (live Circle session) or 503 (local preview without gRPC backend)
      setIsSubmitting(false);
      setAuthenticated(true);
      onSignInSuccess?.();
    } catch {
      setIsSubmitting(false);
      setAuthenticated(true);
      onSignInSuccess?.();
    }
  };

  return (
    <div
      lang={lang}
      className={`h-screen w-screen overflow-hidden relative flex flex-col justify-between ${
        isDark ? 'text-[#F3F2EE]' : 'text-[#0F172A]'
      }`}
      style={{
        fontFamily: isTamil
          ? '"Baloo Thambi 2", "Noto Sans Tamil", system-ui, sans-serif'
          : '"Plus Jakarta Sans", system-ui, sans-serif',
      }}
    >
      {/* Google Fonts: Playfair Display, Plus Jakarta Sans, Baloo Thambi 2, IBM Plex Mono */}
      <style>{`

        .yazhi-serif {
          font-family: 'Playfair Display', Georgia, serif;
        }
        .yazhi-mono {
          font-family: 'IBM Plex Mono', monospace;
        }
        [lang="ta"], [lang="ta"] * {
          letter-spacing: 0 !important;
        }
        .bubble-card-light {
          background: rgba(255, 255, 255, 0.82);
          backdrop-filter: blur(14px) saturate(145%);
          -webkit-backdrop-filter: blur(14px) saturate(145%);
          border: 1px solid rgba(226, 232, 240, 0.85);
          box-shadow:
            0 20px 48px -14px rgba(79, 70, 229, 0.08),
            0 6px 18px -4px rgba(15, 23, 42, 0.05),
            inset 0 1px 0 rgba(255, 255, 255, 0.92);
        }
        .bubble-card-dark {
          background: rgba(14, 16, 28, 0.82);
          backdrop-filter: blur(14px) saturate(145%);
          -webkit-backdrop-filter: blur(14px) saturate(145%);
          border: 1px solid rgba(255, 255, 255, 0.11);
          box-shadow:
            0 24px 54px -14px rgba(0, 0, 0, 0.6),
            inset 0 1px 0 rgba(255, 255, 255, 0.12);
        }
      `}</style>

      {/* Top Header Bar (fixed top: 0, height: 52px, padding: 0 24px, z-30) */}
      <header className="fixed top-0 inset-x-0 z-30 h-[52px] px-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/console/yazhi-mark.svg" alt="Yazhi mark" className="w-7 h-7 object-contain shrink-0" />
          <PixelYazhiWordmark
            widthPx={60}
            heightPx={30}
            textColorOverride={isDark ? '#F8F5EF' : '#0F172A'}
          />
          <span
            className={`yazhi-mono text-[9.5px] font-medium tracking-[0.1em] uppercase px-1.5 py-[2px] rounded-md border transition-colors ${
              isDark
                ? 'bg-white/5 border-white/15 text-indigo-200/80'
                : 'bg-white/78 border-[#E2E8F0] text-slate-500'
            }`}
          >
            {t.consoleBadge}
          </span>
        </div>

        {/* Right Controls: Language Toggle + Theme Toggle (gap 10px) */}
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            onClick={() => setUiLang(lang === 'en' ? 'ta' : 'en')}
            aria-label={t.langAria}
            title={t.langAria}
            className={`w-[34px] h-[34px] rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer ${
              isDark
                ? 'bg-white/5 hover:bg-white/12 border-white/15 text-slate-200'
                : 'bg-white/80 hover:bg-white border-[#E2E8F0] text-slate-700 shadow-2xs'
            }`}
          >
            <TranslateIcon />
          </button>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={t.themeAria}
            title={t.themeAria}
            className={`w-[34px] h-[34px] rounded-full flex items-center justify-center border transition-all duration-300 active:scale-90 cursor-pointer ${
              isDark
                ? 'bg-white/5 hover:bg-white/12 border-white/15 text-amber-300'
                : 'bg-white/80 hover:bg-white border-[#E2E8F0] text-slate-700 shadow-2xs'
            }`}
          >
            <span
              className="inline-flex transition-transform duration-500"
              style={{ transform: isDark ? 'rotate(180deg)' : 'rotate(0deg)' }}
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
            </span>
          </button>
        </div>
      </header>

      {/* Centered Floating Login Card (Exact Viewport Center) */}
      <main className="fixed inset-0 z-20 flex flex-col items-center justify-center px-4 pointer-events-none">
        <div
          className={`thinai-modal-glide pointer-events-auto rounded-[18px] pt-[22px] px-[22px] pb-[20px] transition-all duration-300 ${
            isDark ? 'bubble-card-dark' : 'bubble-card-light'
          }`}
          style={{ width: 'min(348px, calc(100vw - 32px))' }}
        >
          {/* Heading & Subtitle */}
          <h1
            className={`leading-tight ${
              isTamil
                ? 'text-[20px] font-bold'
                : 'text-[21px] font-extrabold tracking-[-0.025em]'
            } ${isDark ? 'text-white' : 'text-[#0F172A]'}`}
          >
            {t.heading}
          </h1>
          <p
            className={`mt-[3px] text-[12.5px] leading-relaxed ${
              isDark ? 'text-slate-400' : 'text-[#64748B]'
            }`}
          >
            {t.subheading}
          </p>

          {/* Inline Authenticated Welcome State */}
          {authenticated ? (
            <div
              className={`mt-[18px] rounded-[12px] p-4 border text-center space-y-3 ${
                isDark
                  ? 'bg-indigo-500/10 border-indigo-400/25'
                  : 'bg-indigo-50/70 border-indigo-200/80'
              }`}
            >
              <div className="w-9 h-9 mx-auto rounded-full bg-[#4F46E5] text-white flex items-center justify-center shadow-md shadow-indigo-500/25">
                <CheckIcon />
              </div>
              <div>
                <p className="text-[13.5px] font-semibold">{t.toastSuccess}</p>
                <p className="yazhi-mono text-[11.5px] opacity-70 mt-0.5">{email}</p>
              </div>
              <button
                type="button"
                onClick={() => setAuthenticated(false)}
                className={`px-4 py-1.5 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-100'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {t.toastResetBtn}
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={handleSignIn}>
                {/* 4. Email Field */}
                <div className="mt-[13px]">
                  <label
                    htmlFor="yazhi-email"
                    className={`block text-[11.5px] font-semibold mb-1 ${
                      isDark ? 'text-slate-300' : 'text-slate-800'
                    }`}
                  >
                    {t.emailLabel}
                  </label>
                  <input
                    id="yazhi-email"
                    type="email"
                    required
                    value={email}
                    onFocus={() => triggerPulse(false)}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      triggerPulse(false);
                    }}
                    placeholder={t.emailPlaceholder}
                    className={`yazhi-mono w-full h-[34px] px-3 rounded-[8px] text-[12px] border outline-none transition-all ${
                      isDark
                        ? 'bg-white/5 border-white/12 text-slate-100 placeholder-slate-500 focus:border-indigo-400 focus:ring-3 focus:ring-indigo-500/20'
                        : 'bg-[#F4F5F8] border-[#E5E7EB] text-slate-800 placeholder-slate-400 focus:bg-white focus:border-[#4F46E5] focus:ring-3 focus:ring-[#4F46E5]/15'
                    }`}
                  />
                </div>

                {/* 5. Password Field */}
                <div className="mt-[10px]">
                  <label
                    htmlFor="yazhi-password"
                    className={`block text-[11.5px] font-semibold mb-1 ${
                      isDark ? 'text-slate-300' : 'text-slate-800'
                    }`}
                  >
                    {t.passwordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="yazhi-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onFocus={() => triggerPulse(false)}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        triggerPulse(false);
                      }}
                      placeholder={t.passwordPlaceholder}
                      className={`w-full h-[34px] pl-3 pr-10 rounded-[8px] text-[12px] border outline-none transition-all ${
                        isDark
                          ? 'bg-white/5 border-white/12 text-slate-100 placeholder-slate-500 focus:border-indigo-400 focus:ring-3 focus:ring-indigo-500/20'
                          : 'bg-[#F4F5F8] border-[#E5E7EB] text-slate-800 placeholder-slate-400 focus:bg-white focus:border-[#4F46E5] focus:ring-3 focus:ring-[#4F46E5]/15'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? t.hidePasswordAria : t.showPasswordAria}
                      className={`absolute right-1 top-1/2 -translate-y-1/2 w-[30px] h-[30px] rounded-[6px] flex items-center justify-center transition-colors cursor-pointer ${
                        isDark
                          ? 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                          : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                      }`}
                    >
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                </div>

                {/* 6. Remember / Forgot Row (mt 11px) */}
                <div className="mt-[11px] flex items-center justify-between text-[12px]">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={rememberMe}
                      onClick={() => setRememberMe((prev) => !prev)}
                      className={`w-[15px] h-[15px] rounded-[4px] flex items-center justify-center border transition-colors cursor-pointer ${
                        rememberMe
                          ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                          : isDark
                          ? 'bg-white/5 border-white/20 text-transparent'
                          : 'bg-white border-slate-300 text-transparent'
                      }`}
                    >
                      <CheckIcon />
                    </button>
                    <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                      {t.rememberMe}
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() => (onForgotPassword ? onForgotPassword() : showNotice(t.toastReset))}
                    className="font-semibold hover:opacity-80 transition-opacity cursor-pointer"
                    style={{ color: isDark ? '#D3B36A' : '#866419' }}
                  >
                    {t.forgotPassword}
                  </button>
                </div>

                {/* 7. Primary CTA Pill */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-[12px] w-full h-[36px] rounded-full text-white font-semibold text-[12.5px] shadow-md shadow-indigo-500/20 hover:brightness-105 active:scale-[0.99] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                  style={{
                    background: 'linear-gradient(180deg, #544CE8 0%, #4338CA 100%)',
                  }}
                >
                  {isSubmitting && (
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  )}
                  <span>{isSubmitting ? t.signingIn : t.signIn}</span>
                </button>
              </form>

              {/* 8. Divider */}
              <div className="mt-[11px] flex items-center gap-3">
                <div
                  className={`flex-1 h-px ${
                    isDark ? 'bg-white/10' : 'bg-slate-200/85'
                  }`}
                />
                <span
                  className={`text-[10px] font-medium uppercase ${
                    isDark ? 'text-slate-500' : 'text-[#94A3B8]'
                  }`}
                >
                  {t.orDivider}
                </span>
                <div
                  className={`flex-1 h-px ${
                    isDark ? 'bg-white/10' : 'bg-slate-200/85'
                  }`}
                />
              </div>

              {/* 9. Secondary Google Pill */}
              <button
                type="button"
                onClick={() => {
                  triggerPulse(true);
                  if (onGoogleSuccess) {
                    onGoogleSuccess();
                  } else {
                    showNotice(t.toastGoogle);
                  }
                }}
                className={`mt-[11px] w-full h-[36px] rounded-full border flex items-center justify-center gap-2.5 text-[12px] font-semibold transition-all duration-200 cursor-pointer ${
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-100'
                    : 'bg-white hover:bg-slate-50/80 border-[#E2E8F0] text-slate-800 shadow-2xs'
                }`}
              >
                <GoogleMark />
                <span>{t.continueGoogle}</span>
              </button>

              {/* 10. Footer Link */}
              <p
                className={`mt-[12px] text-center text-[11.5px] ${
                  isDark ? 'text-slate-400' : 'text-[#64748B]'
                }`}
              >
                {t.newToYazhi}{' '}
                <button
                  type="button"
                  onClick={() => (onCreateAccount ? onCreateAccount() : showNotice(t.toastSignup))}
                  className="font-semibold hover:underline cursor-pointer"
                  style={{ color: isDark ? '#D3B36A' : '#866419' }}
                >
                  {t.createAccount}
                </button>
              </p>
            </>
          )}
        </div>

        {/* Subtle Non-Blocking Action Notice */}
        {statusNotice && (
          <div
            role="status"
            className={`pointer-events-auto mt-3 px-4 py-1.5 rounded-full text-[11.5px] font-medium border shadow-sm transition-all ${
              isDark
                ? 'bg-[#141728]/95 border-indigo-400/30 text-indigo-200'
                : 'bg-white/95 border-indigo-200/90 text-indigo-900'
            }`}
          >
            {statusNotice}
          </div>
        )}
      </main>
    </div>
  );
}