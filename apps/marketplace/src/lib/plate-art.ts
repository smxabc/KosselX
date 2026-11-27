export const plateIds = [
  "bayline",
  "fieldnote",
  "handoff-desk",
  "ledgerleaf",
  "signal-shelf",
  "minutesheet",
] as const;

export type PlateId = (typeof plateIds)[number];
export type PlateVariant = "hero" | "card";

export function plateAsset(id: string, variant: PlateVariant): string {
  const plate = plateIds.find((candidate) => candidate === id) ?? plateIds[0];
  return `/plates/${plate}-${variant}.svg`;
}
