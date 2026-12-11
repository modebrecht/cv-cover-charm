export const PETROL_COVER_FADE_HEIGHT_MM = 297;

/** Stationery colour stops shared by the app preview and Word cover art. */
export const PETROL_COVER_FADE = [
  { slot: "primary", offsetPct: 0 },
  { slot: "primary", offsetPct: 27 / PETROL_COVER_FADE_HEIGHT_MM * 100 },
  { slot: "primary", offsetPct: 46 / PETROL_COVER_FADE_HEIGHT_MM * 100, blend: { slot: "secondary", fraction: 0.6 } },
  { slot: "secondary", offsetPct: 67 / PETROL_COVER_FADE_HEIGHT_MM * 100, blend: { slot: "bg", fraction: 0.31 } },
  { slot: "secondary", offsetPct: 91 / PETROL_COVER_FADE_HEIGHT_MM * 100, blend: { slot: "bg", fraction: 0.91 } },
  { slot: "bg", offsetPct: 111 / PETROL_COVER_FADE_HEIGHT_MM * 100 },
  { slot: "bg", offsetPct: 100 },
] as const;

export function petrolCoverGradient(colors: Record<string, string>) {
  const palette = { primary: "#152d49", secondary: "#225960", bg: "#f5f8f6", ...colors } as Record<string, string>;
  const stops = PETROL_COVER_FADE.map((stop) => {
    const base = palette[stop.slot];
    if (!("blend" in stop)) return `${base} ${stop.offsetPct}%`;
    return `color-mix(in srgb, ${base}, ${palette[stop.blend.slot]} ${stop.blend.fraction * 100}%) ${stop.offsetPct}%`;
  });
  return `linear-gradient(180deg, ${stops.join(", ")})`;
}
