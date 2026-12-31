/** Yazhi brand mark — the three floating bubbles, per the Brand Identity
    System (v1.1): radius ratio L:M:S = 1.00:0.74:0.56, every pairwise
    edge-to-edge gap equal (~6 units in this 100x100 viewBox), never
    touching. Solid fill, no gradient — the site is dark-ground
    throughout, so per the brand's color-pairing rule the mark uses its
    reversed (cream) form via --ivory rather than Cobalt.

    `tone="currentColor"` fills from the surrounding text colour instead,
    for light surfaces the brand pairs with Cobalt or ink — the console's
    white cards among them, where cream would vanish. */
/** The mark's three bubbles in its 100x100 viewBox, small to large. The
    home canvas draws the same three, so they live here once. */
export const MARK_BUBBLES = [
  { cx: 30.8, cy: 30.6, r: 12.3 },
  { cx: 65.2, cy: 26.9, r: 16.3 },
  { cx: 47.2, cy: 67.4, r: 22 },
] as const;

export function YazhiMark({
  size = 36,
  className = "",
  tone = "ivory",
}: {
  size?: number;
  className?: string;
  tone?: "ivory" | "currentColor";
}) {
  const fill = tone === "currentColor" ? "currentColor" : "var(--ivory)";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="Yazhi"
      className={className}
    >
      {MARK_BUBBLES.map((b) => (
        <circle key={b.r} cx={b.cx} cy={b.cy} r={b.r} fill={fill} />
      ))}
    </svg>
  );
}
