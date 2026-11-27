export type BadgePresentation = { label: string; description: string; width: number };

export const MANIFEST_VALID_BADGE = {
  label: "Manifest Valid",
  description: "A local manifest passed KosselX protocol validation.",
  width: 110,
} as const;

export function renderBadgeSvg({ label, description, width }: BadgePresentation): string {
  const brandWidth = 69;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${brandWidth + width}" height="24" role="img" aria-labelledby="title detail">
  <title id="title">KosselX ${label}</title>
  <desc id="detail">${description}</desc>
  <rect width="${brandWidth + width}" height="24" rx="4" fill="#294943"/>
  <path d="M4 0h${brandWidth - 4}v24H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4Z" fill="#23282e"/>
  <g fill="#fff" font-family="system-ui, sans-serif" font-size="12" text-anchor="middle">
    <text x="${brandWidth / 2}" y="16" font-weight="600">KosselX</text>
    <text x="${brandWidth + width / 2}" y="16">${label}</text>
  </g>
</svg>
`;
}
