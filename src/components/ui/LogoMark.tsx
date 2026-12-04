import Image from "next/image";

/** The official Yazhi mark — the exact blue three-circle asset from the
    Brand Identity System (v1.1), copied byte-for-byte to
    `public/brand/yazhi-mark.svg` and drawn here as an image.

    This is the original file, not a redrawing: the cobalt #1840d8, the
    1.00 : 0.74 : 0.56 circles and their equal gaps are all untouched. No
    filter, opacity, crop, gradient, shadow, glow or animation is applied;
    the host may only size it and style the container around it. */
export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <Image
      src="/brand/yazhi-mark.svg"
      alt="Yazhi"
      width={size}
      height={size}
      className={className}
      unoptimized
      priority={size >= 32}
      style={{ display: "block", width: size, height: size, objectFit: "contain" }}
    />
  );
}
