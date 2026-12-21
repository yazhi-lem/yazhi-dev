"use client";

import React from 'react';

interface InteractivePixelIconProps {
  glyph: string;
  bgColor: string;
  pixelColor?: string;
  accentColor?: string;
  active?: boolean;
  size?: number;
}

const SPARKS = [
  { left: '16%', top: '26%', tx: '-2px', ty: '-2px', delay: '0ms' },
  { left: '74%', top: '22%', tx: '2px', ty: '-2px', delay: '140ms' },
  { left: '20%', top: '72%', tx: '-2px', ty: '2px', delay: '260ms' },
  { left: '76%', top: '70%', tx: '2px', ty: '2px', delay: '90ms' },
];

/**
 * 3D glossy spherical bubble badge with a razor-sharp centered Tamil glyph,
 * a crisp glass sheen sweep, and stepped pixel-sparkle animation on hover.
 */
export function InteractivePixelIcon({
  glyph,
  bgColor,
  pixelColor = '#FFFFFF',
  accentColor = '#E0E7FF',
  active = false,
  size = 40,
}: InteractivePixelIconProps) {
  return (
    <span
      className="relative inline-flex items-center justify-center rounded-full shrink-0 transition-all duration-200 ease-out overflow-hidden select-none"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 30% 26%, color-mix(in srgb, ${bgColor} 72%, #ffffff 28%) 0%, ${bgColor} 56%, color-mix(in srgb, ${bgColor} 64%, #000000 36%) 100%)`,
        boxShadow: active
          ? `inset 0 2px 3px rgba(255,255,255,0.55), inset 0 -4px 6px rgba(0,0,0,0.28), 0 8px 18px -3px color-mix(in srgb, ${bgColor} 58%, transparent)`
          : `inset 0 2px 3px rgba(255,255,255,0.45), inset 0 -4px 6px rgba(0,0,0,0.28), 0 5px 12px -3px color-mix(in srgb, ${bgColor} 42%, transparent)`,
        transform: active ? 'scale(1.08) translateY(-1px)' : 'scale(1)',
      }}
    >
      {/* Top-left 3D glass specular highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[18%] top-[10%] h-[18%] w-[38%] -rotate-25 rounded-full bg-white/30 transition-transform duration-200"
        style={{ transform: active ? 'translate(1px, 1px)' : 'none' }}
      />

      {/* Animated glass sheen sweep on hover */}
      {active && (
        <span
          aria-hidden="true"
          className="yc-bubble-sheen-run pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent"
        />
      )}

      {/* Stepped pixel sparks orbiting around the glyph on hover */}
      {active &&
        SPARKS.map((sp, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="yc-bubble-pixel-spark pointer-events-none absolute h-[2.5px] w-[2.5px]"
            style={{
              left: sp.left,
              top: sp.top,
              backgroundColor: accentColor,
              animationDelay: sp.delay,
              ['--px-tx' as string]: sp.tx,
              ['--px-ty' as string]: sp.ty,
            }}
          />
        ))}

      {/* Razor-sharp centered Tamil glyph */}
      <span
        lang="ta"
        className="relative z-10 font-tamil font-extrabold leading-none transition-transform duration-200"
        style={{
          color: pixelColor,
          fontSize: Math.round(size * 0.45),
          transform: active ? 'scale(1.08)' : 'scale(1)',
          textShadow: '0 1px 2px rgba(0, 0, 0, 0.20)',
        }}
      >
        {glyph}
      </span>
    </span>
  );
}
