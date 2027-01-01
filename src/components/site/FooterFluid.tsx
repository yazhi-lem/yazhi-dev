"use client";
import { useEffect, useRef } from "react";
import { runOcean } from "@/components/home/ocean";

/** Full-footer Blood fluid field: reuses the Blood-compiled ocean wasm
    (public/ocean/ocean.wasm) with an ink / cobalt / gold footer palette. */
export function FooterFluid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvasRef.current) return;
    return runOcean(
      canvasRef.current,
      {
        deep: { r: 3, g: 6, b: 12 },
        mid: { r: 7, g: 18, b: 38 },
        shallow: { r: 24, g: 64, b: 216 },
        accent: { r: 211, g: 179, b: 106 },
      },
      { reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches },
    );
  }, []);
  return <canvas ref={canvasRef} className="site-footer__fluid" aria-hidden="true" />;
}
