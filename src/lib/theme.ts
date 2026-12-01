import { writable, derived } from 'svelte/store';
import { current } from './player';
import { coverUrl } from './api';

export const DEFAULT_BG = 'hsl(240, 25%, 12%)';
const cache = new Map<string, string>();

function hashHue(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % 360;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}

function toCss(h: number, s: number, l: number): string {
  // Mørkner litt slik at hvit tekst alltid har god kontrast.
  return `hsl(${Math.round(h)}, ${Math.round(Math.max(s, 0.3) * 100)}%, ${Math.round(Math.min(Math.max(l, 0.2), 0.4) * 100)}%)`;
}

function dominant(img: HTMLImageElement): string | null {
  const N = 32;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  if (!g) return null;
  g.drawImage(img, 0, 0, N, N);
  let data: Uint8ClampedArray;
  try {
    data = g.getImageData(0, 0, N, N).data;
  } catch {
    return null; // tainted canvas (ingen CORS)
  }
  const bins = new Map<number, { w: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], gr = data[i + 1], b = data[i + 2];
    const [, s, l] = rgbToHsl(r, gr, b);
    // Nesten svart/hvitt og grått teller mindre, så fargen blir tydelig.
    const w = 0.15 + s * 2 * (1 - Math.abs(2 * l - 1));
    const key = ((r >> 5) << 6) | ((gr >> 5) << 3) | (b >> 5);
    const e = bins.get(key) ?? { w: 0, r: 0, g: 0, b: 0 };
    e.w += w; e.r += r * w; e.g += gr * w; e.b += b * w;
    bins.set(key, e);
  }
  let best: { w: number; r: number; g: number; b: number } | null = null;
  for (const e of bins.values()) if (!best || e.w > best.w) best = e;
  if (!best || best.w === 0) return null;
  const [h, s, l] = rgbToHsl(best.r / best.w, best.g / best.w, best.b / best.w);
  return toCss(h, s, l);
}

export function dominantColor(url: string, key: string): Promise<string> {
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    const fallback = () => {
      const c = toCss(hashHue(key), 0.45, 0.28);
      cache.set(key, c);
      resolve(c);
    };
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = dominant(img);
      if (c) {
        cache.set(key, c);
        resolve(c);
      } else fallback();
    };
    img.onerror = fallback;
    img.src = url;
  });
}

export const bgColor = writable(DEFAULT_BG);

// Lys variant av albumfargen for aksenter (orb m.m.).
export const accentColor = derived(bgColor, (c) => {
  const m = /hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/.exec(c);
  return m ? `hsl(${m[1]}, ${Math.max(+m[2], 60)}%, 68%)` : '#7dffc4';
});

let token = 0;
current.subscribe((s) => {
  const my = ++token;
  if (!s) {
    bgColor.set(DEFAULT_BG);
    return;
  }
  const key = s.albumId || s.coverArt || s.id;
  if (!s.coverArt) {
    bgColor.set(toCss(hashHue(key), 0.45, 0.28));
    return;
  }
  dominantColor(coverUrl(s.coverArt, 64), key).then((c) => {
    if (my === token) bgColor.set(c);
  });
});
