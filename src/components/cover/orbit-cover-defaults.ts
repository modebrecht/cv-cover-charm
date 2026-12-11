import type { StyleOverrides } from "./layouts-base";
import type { Block, BlockStyle } from "./types";

// One off-centre disc frames the name. The portrait is an optional portrait,
// not a duplicate decorative circle. Ordinary authored editor styles win.
const defaults: Record<string, Partial<BlockStyle>> = {
  eyebrow: { x: 20, y: 35, w: 96, size: 10, color: "bg", align: "left", opacity: 1 },
  ortDatum: { x: 20, y: 51, w: 96, size: 9, color: "bg", align: "left", opacity: 1 },
  foto: { x: 149, y: 48, w: 40, ratio: 1.15, radius: 4, borderWidth: 0 },
  name: { x: 20, y: 78, w: 122, size: 40, color: "bg", align: "left", lineHeight: 1.19, maxLines: 2 },
  beruf: { x: 20, y: 171, w: 170, size: 16.5, color: "primary", align: "left", maxLines: 3 },
  lehrbeginn: { x: 20, y: 204, w: 170, size: 11, align: "left", follows: "beruf", gap: 6, bg: null },
};

export function applyOrbitCoverDefaults(block: Block, overrides: StyleOverrides): Block {
  const role = defaults[block.id];
  if (!role) return block;
  const custom = overrides[block.id] ?? {};
  const patch = Object.fromEntries(Object.entries(role).filter(([key]) =>
    custom[key as keyof BlockStyle] === undefined));
  return {
    ...block,
    style: {
      ...block.style,
      follows: null,
      above: null,
      anchorBottom: false,
      ...patch,
      ...custom,
      ...(custom.y !== undefined && custom.follows === undefined ? { follows: null } : {}),
    },
  };
}
