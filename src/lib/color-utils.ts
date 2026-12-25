import type { PageSettings } from "@/types/builder";

export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface HSVA {
  h: number;
  s: number;
  v: number;
  a: number;
}

export interface HSLA {
  h: number;
  s: number;
  l: number;
  a: number;
}

// Convert HSL to RGB
export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  h /= 360;
  s /= 100;
  l /= 100;
  let r = 0, g = 0, b = 0;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

// Convert RGB to HSL
export function rgbToHsl(r: number, g: number, b: number): HSLA {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return {
    h: h * 360,
    s: s * 100,
    l: l * 100,
    a: 1,
  };
}

// Convert RGB to HSV
export function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const v = max;
  const d = max - min;
  s = max === 0 ? 0 : d / max;
  if (max !== min) {
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return {
    h: h * 360,
    s: s * 100,
    v: v * 100,
  };
}

// Convert HSV to RGB
export function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  h = (h % 360 + 360) % 360;
  s /= 100;
  v /= 100;
  let r = 0, g = 0, b = 0;
  const i = Math.floor((h / 60) % 6);
  const f = h / 60 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    case 5: r = v; g = p; b = q; break;
  }
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

const hexColorPattern = /^#([a-f0-9]{3}|[a-f0-9]{4}|[a-f0-9]{6}|[a-f0-9]{8})$/;
const decimalPattern = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;

function readChannel(value: string, max: number, suffix = ""): number | null {
  if (suffix && !value.endsWith(suffix)) return null;
  const numberText = suffix ? value.slice(0, -suffix.length) : value;
  if (!decimalPattern.test(numberText)) return null;
  const number = Number(numberText);
  return number >= 0 && number <= max ? number : null;
}

/** Read the CSS color formats used by the picker without guessing invalid values. */
function readCssColor(value: string): RGBA | null {
  const color = value.trim().toLowerCase();
  if (color === "transparent") return { r: 0, g: 0, b: 0, a: 0 };

  const hex = hexColorPattern.exec(color)?.[1];
  if (hex) {
    const digits = hex.length <= 4 ? hex.replace(/./g, digit => digit.repeat(2)) : hex;
    const [r, g, b, alpha = 255] = (digits.match(/../g) ?? []).map(pair => parseInt(pair, 16));
    return { r, g, b, a: alpha / 255 };
  }

  const match = /^(rgb|rgba|hsl|hsla)\(([^()]*)\)$/.exec(color);
  if (!match) return null;
  const [, format, argument] = match;
  const commaSeparated = argument.includes(",");
  const parts = commaSeparated ? argument.split(",").map(part => part.trim()) : argument.split("/").map(part => part.trim());
  if (parts.length > (commaSeparated ? 4 : 2)) return null;
  const channels = commaSeparated ? parts.slice(0, 3) : parts[0].split(/\s+/);
  if (channels.length !== 3) return null;
  const alphaText = commaSeparated ? parts[3] : parts[1];
  const alpha = alphaText === undefined ? 1
    : alphaText.endsWith("%") ? readChannel(alphaText, 100, "%")
    : readChannel(alphaText, 1);
  if (alpha === null) return null;
  const a = alphaText?.endsWith("%") ? alpha / 100 : alpha;

  const [first, second, third] = channels;
  if (format.startsWith("hsl")) {
    const hueText = first.endsWith("deg") ? first.slice(0, -3) : first;
    const hue = Number(hueText);
    const saturation = readChannel(second, 100, "%");
    const lightness = readChannel(third, 100, "%");
    if (!decimalPattern.test(hueText) || !Number.isFinite(hue) || saturation === null || lightness === null) return null;
    return { ...hslToRgb((hue % 360 + 360) % 360, saturation, lightness), a };
  }

  if (commaSeparated && channels.some(channel => channel.endsWith("%") !== first.endsWith("%"))) return null;
  const rgb = channels.map(channel => {
    if (!channel.endsWith("%")) return readChannel(channel, 255);
    const percent = readChannel(channel, 100, "%");
    return percent === null ? null : percent * 255 / 100;
  });
  const [r, g, b] = rgb;
  return r === null || g === null || b === null ? null : { r, g, b, a };
}

export function isValidColor(color: string): boolean {
  return readCssColor(color) !== null;
}

function normalizeColorInput(value: string): string {
  const color = value.trim().toLowerCase();
  return hexColorPattern.test(`#${color}`) ? `#${color}` : color;
}

export function readColorInput(value: string): string | null {
  const normalized = normalizeColorInput(value);
  return isValidColor(normalized) ? normalized : null;
}

export function parseColor(color: string | undefined | null): RGBA {
  if (typeof color !== "string" || !color.trim()) return { r: 0, g: 0, b: 0, a: 0 };
  return readCssColor(normalizeColorInput(color)) ?? { r: 255, g: 255, b: 255, a: 1 };
}

export function rgbaToHsva({ r, g, b, a }: RGBA): HSVA {
  const { h, s, v } = rgbToHsv(r, g, b);
  return { h, s, v, a };
}

export function hsvaToRgba({ h, s, v, a }: HSVA): RGBA {
  const { r, g, b } = hsvToRgb(h, s, v);
  return { r, g, b, a };
}

export function rgbaToHex({ r, g, b, a }: RGBA): string {
  const toHex = (x: number) => {
    const hex = Math.round(x).toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };
  let hex = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  if (a < 1) {
    hex += toHex(a * 255);
  }
  return hex;
}

export function hsvaToRgbString({ h, s, v, a }: HSVA): string {
  const { r, g, b } = hsvToRgb(h, s, v);
  if (a < 1) {
    return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(4))})`;
  }
  return `rgb(${r}, ${g}, ${b})`;
}

export function hsvaToHslString({ h, s, v, a }: HSVA): string {
  const { r, g, b } = hsvToRgb(h, s, v);
  const hsl = rgbToHsl(r, g, b);
  const coordinates = [hsl.h, hsl.s, hsl.l].map(value => Number(value.toFixed(3)));
  const [hue, saturation, lightness] = coordinates;
  if (a < 1) return `hsla(${hue}, ${saturation}%, ${lightness}%, ${Number(a.toFixed(4))})`;
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

export function formatColor(hsva: HSVA, format: "hex" | "rgb" | "hsl"): string {
  const rgba = hsvaToRgba(hsva);
  if (format === "hex") return rgbaToHex(rgba);
  if (format === "rgb") return hsvaToRgbString(hsva);
  return hsvaToHslString(hsva);
}

export const STANDARD_SWATCHES = [
  "#ffffff",
  "#000000",
  "transparent",
  "#64748b",
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#10b981",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
];

const BRAND_COLORS = {
  "ice-blue": ["iceBlue", "#d4f0fc"],
  "sky-blue": ["skyBlue", "#89d6fb"],
  "cyan-active": ["cyanActive", "#02a9f7"],
  "deep-teal": ["deepTeal", "#02577a"],
  "dark-slate": ["darkSlate", "#01303f"],
} as const;

// Saved theme colors can be stored as either a CSS variable or the original swatch.
const brandEntries = Object.entries(BRAND_COLORS);
export function mapColor(value: string, palette?: PageSettings["themePalette"]) {
  if (typeof value !== "string" || !value) return value;
  const normalized = value.toLowerCase().trim();
  if (normalized.startsWith("var(")) return value;
  const entry = brandEntries.find(([, [key]]) => palette?.[key]?.toLowerCase().trim() === normalized)
    ?? brandEntries.find(([, [, original]]) => original === normalized);
  return entry ? `var(--brand-${entry[0]})` : value;
}

export function resolveBrandColor(value: string, palette?: PageSettings["themePalette"]): string {
  const token = /^var\(--brand-([a-z-]+)\)$/i.exec(value.trim())?.[1].toLowerCase();
  const color = token && BRAND_COLORS[token as keyof typeof BRAND_COLORS];
  return color ? palette?.[color[0]] || color[1] : value;
}

function luminance({ r, g, b }: RGBA): number {
  const linear = (channel: number) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** An opaque layout fill sets readable foreground text; unfilled layouts inherit. */
export function getLayoutTextColor(fill: string, palette?: PageSettings["themePalette"]): string {
  const resolved = resolveBrandColor(fill, palette);
  if (!isValidColor(resolved)) return "inherit";
  const background = parseColor(resolved);
  if (background.a < 1) return "inherit";

  const lightness = luminance(background);
  const darkContrast = (lightness + 0.05) / 0.05;
  const lightContrast = 1.05 / (lightness + 0.05);
  return darkContrast >= lightContrast ? "#000000" : "#ffffff";
}
