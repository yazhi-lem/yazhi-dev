"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/** Lenis inertial scrolling synced to GSAP ScrollTrigger.
    Disabled entirely under prefers-reduced-motion. */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({ lerp: 0.085 });
    (window as unknown as { __yazhiLenis?: Lenis }).__yazhiLenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      delete (window as unknown as { __yazhiLenis?: Lenis }).__yazhiLenis;
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
