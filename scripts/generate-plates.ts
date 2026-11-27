import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  type PlateId,
  plateAsset,
  plateIds,
  type PlateVariant,
} from "../apps/marketplace/src/lib/plate-art.js";

type Point = readonly [number, number];
type Surface = (u: number, v: number) => Point;
type Plate = {
  surfaces: readonly Surface[];
  paper: string;
  ink: readonly [string, string, string];
  light: readonly [string, string, string];
  strands: number;
  rings: number;
};

const { sin, cos, exp, sqrt, PI } = Math;
const turn = 2 * PI;

function bell(value: number, center: number, width: number): number {
  return exp(-(((value - center) / width) ** 2));
}

const bayline: Surface = (u, v) => {
  const s = 2 * u - 1;
  const phase = turn * v + 2.53 * s + 0.61 * sin(PI * s) + 0.54 * sin(turn * s);
  const ridge = bell(s, -0.14, 0.65);
  const arch = 104 - 182 * ridge + 17 * s;
  const slope = ((364 * (s + 0.14) * ridge) / 0.65 ** 2 + 17) / 237;
  const normal = 1 / sqrt(1 + slope * slope);
  const width = 25 + 56 * bell(s, -0.11, 0.68) - 48 * bell(s, 0.34, 0.23) + 37 * bell(s, 0.85, 0.27);
  const section = width * cos(phase);
  const depth = sin(phase) * (0.48 + 0.52 * u);
  return [
    237 * s - section * slope * normal + 57 * depth + 17 * s * cos(phase),
    arch + section * normal + depth * (16 - 30 * bell(s, 0.33, 0.27)),
  ];
};

const fieldnote: Surface = (u, v) => {
  const angle = turn * u;
  const section = turn * v + 0.42 * sin(3 * angle);
  const radius = 119 + (42 + 10 * cos(3 * angle)) * cos(section);
  const x = radius * cos(angle);
  const y = 0.52 * radius * sin(angle) + 34 * sin(section);
  return [x + 0.25 * y, y - 0.12 * x];
};

function fold(side: number): Surface {
  return (u, v) => {
    const section = turn * v + 1.6 * u;
    const spread = 9 + 47 * sin(PI * u * 0.86);
    const x = 12 + 162 * u + spread * cos(section) + 9 * sin(turn * u);
    const y = 71 - 142 * u + 27 * sin(PI * u) + spread * sin(section) - 13 * cos(section);
    return [side * x + 0.17 * y, y + 6 * side * u];
  };
}

const ledgerleaf: Surface = (u, v) => {
  const angle = -2.92 + 2.5 * v + 0.22 * sin(PI * u) * cos(2 * turn * v);
  const edge = 166 + 38 * sin(PI * v) + 18 * cos(turn * v * 2);
  const radius = 12 + edge * u;
  return [
    1.12 * radius * cos(angle) + 31 * u * u,
    0.71 * radius * sin(angle) + 21 * sin(turn * v * 2) * u * sin(PI * u),
  ];
};

const signalShelf: Surface = (u, v) => {
  const wave = turn * (u * 1.1 - 0.02) + 1.54 * (v - 0.5);
  const width = 12 + 54 * sin(PI * u) ** 2;
  return [
    422 * (u - 0.5) + 33 * (2 * v - 1) + 14 * sin(wave),
    61 * sin(wave) - 18 * cos(2 * wave) + width * (2 * v - 1) - 17 * (2 * u - 1),
  ];
};

const minutesheet: Surface = (u, v) => {
  const angle = turn * u + 0.58 * v;
  const lobe = 0.48 + 0.52 * cos(7 * angle - 2.5 * v);
  const radius = 6 + (58 + 75 * lobe ** 2) * (0.2 + 0.8 * v);
  return [1.24 * radius * cos(angle), 0.78 * radius * sin(angle) + 8 * sin(7 * angle) * v];
};

const plates: Record<PlateId, Plate> = {
  bayline: {
    surfaces: [bayline],
    paper: "#e8edff",
    ink: ["#203eb4", "#4259ba", "#243998"],
    light: ["#5278ff", "#e7ebff", "#7951ff"],
    strands: 65,
    rings: 15,
  },
  fieldnote: {
    surfaces: [fieldnote],
    paper: "#f0eaff",
    ink: ["#493771", "#6850aa", "#5240a9"],
    light: ["#9765ff", "#f0dfff", "#597cff"],
    strands: 36,
    rings: 29,
  },
  "handoff-desk": {
    surfaces: [fold(-1), fold(1)],
    paper: "#fcecd9",
    ink: ["#834c26", "#a45c28", "#783d28"],
    light: ["#dd73f6", "#ffe1fd", "#9d67ff"],
    strands: 27,
    rings: 6,
  },
  ledgerleaf: {
    surfaces: [ledgerleaf],
    paper: "#e5f3ed",
    ink: ["#26634f", "#31695e", "#234f45"],
    light: ["#3fb6d6", "#d0fffa", "#6988f8"],
    strands: 42,
    rings: 10,
  },
  "signal-shelf": {
    surfaces: [signalShelf],
    paper: "#f9e8f1",
    ink: ["#8b3b71", "#994479", "#7b3a76"],
    light: ["#aa63ff", "#fbe0fc", "#677aff"],
    strands: 40,
    rings: 11,
  },
  minutesheet: {
    surfaces: [minutesheet],
    paper: "#e7edf7",
    ink: ["#325482", "#3c5e98", "#374684"],
    light: ["#668bfa", "#e6eafe", "#8467ff"],
    strands: 31,
    rings: 0,
  },
};

function sample(count: number, point: (value: number) => Point): Point[] {
  return Array.from({ length: count }, (_, index) => point(index / (count - 1)));
}

function contourLines(plate: Plate, hero: boolean) {
  const lineSamples = plate === plates.minutesheet ? 122 : hero ? 58 : 40;
  const strands = hero ? plate.strands : Math.round(plate.strands * 0.55);
  const rings = hero ? plate.rings : Math.round(plate.rings * 0.7);
  return plate.surfaces.flatMap((surface) => [
    ...Array.from({ length: strands }, (_, index) => ({
      points: sample(lineSamples, (u) => surface(u, index / (strands - 1))),
      transverse: false,
      accent: index % 7 === 2,
    })),
    ...Array.from({ length: rings }, (_, index) => ({
      points: sample(hero ? 31 : 23, (v) => surface((index + 0.5) / rings, v)),
      transverse: true,
      accent: false,
    })),
  ]);
}

function fitToCanvas(points: readonly Point[], width: number, height: number, hero: boolean) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
  const [left, top, right, bottom] = bounds;
  const scale = Math.min((width * (hero ? 0.94 : 0.86)) / (right - left), (height * 0.88) / (bottom - top));
  const centerX = (left + right) / 2;
  const centerY = (top + bottom) / 2;
  return ([x, y]: Point): Point => [width / 2 + (x - centerX) * scale, height / 2 + (y - centerY) * scale];
}

function pathData(points: readonly Point[]): string {
  return `M${points.map(([x, y]) => `${Number(x.toFixed(1))} ${Number(y.toFixed(1))}`).join(" ")}`;
}

function renderSvg(plate: Plate, variant: PlateVariant): string {
  const hero = variant === "hero";
  const [width, height] = hero ? [640, 335] : [368, 160];
  const curves = contourLines(plate, hero);
  const project = fitToCanvas(
    curves.flatMap(({ points }) => points),
    width,
    height,
    hero,
  );
  const palette = hero ? plate.light : plate.ink;
  const texture = hero
    ? ""
    : `
    <rect width="${width}" height="${height}" fill="${plate.paper}"/>
    <rect width="${width}" height="${height}" fill="url(#dots)"/>`;
  const dotPattern = hero
    ? ""
    : `
      <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="0.55" fill="${palette[0]}" opacity="0.24"/>
      </pattern>`;
  const axis = `gradientUnits="userSpaceOnUse" x1="${width * 0.06}" y1="${height * 0.88}" x2="${width * 0.94}" y2="${height * 0.16}"`;
  const illumination = hero
    ? `
      <linearGradient id="highlight" ${axis}>
        <stop stop-color="${palette[0]}"/>
        <stop offset="0.34" stop-color="${palette[0]}"/>
        <stop offset="0.53" stop-color="${palette[1]}"/>
        <stop offset="0.72" stop-color="${palette[2]}"/>
        <stop offset="1" stop-color="${palette[2]}"/>
      </linearGradient>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="2.2"/>
      </filter>`
    : "";
  const glow = hero ? '\n    <use href="#wires" filter="url(#glow)" opacity="0.72"/>' : "";
  const weights = hero ? [0.82, 1.05, 1.29] : [0.69, 0.83, 1.05];
  const opacities = hero ? [0.34, 0.78, 0.97] : [0.38, 0.66, 0.86];
  const wires = curves
    .map(({ points, transverse, accent }) => {
      const style = transverse ? 0 : accent ? 2 : 1;
      const highlight = hero && accent ? ' stroke="url(#highlight)"' : "";
      return `      <path d="${pathData(points.map(project))}" opacity="${opacities[style]}" stroke-width="${weights[style]}"${highlight}/>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="light" ${axis}>
        <stop stop-color="${palette[0]}"/>${hero ? "" : `
        <stop offset="0.54" stop-color="${palette[1]}"/>`}
        <stop offset="1" stop-color="${palette[2]}"/>
      </linearGradient>${illumination}${dotPattern}
    </defs>${texture}${glow}
    <g id="wires" fill="none" stroke="url(#light)" stroke-linejoin="round" stroke-linecap="round">
${wires}
    </g>
  </svg>\n`;
}

const publicDir = new URL("../apps/marketplace/public/", import.meta.url);
await mkdir(new URL("plates/", publicDir), { recursive: true });
await Promise.all(
  plateIds.flatMap((id) =>
    (["hero", "card"] as const).map((variant) => {
      const asset = new URL(plateAsset(id, variant).slice(1), publicDir);
      return writeFile(fileURLToPath(asset), renderSvg(plates[id], variant));
    }),
  ),
);
