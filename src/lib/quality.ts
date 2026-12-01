import type { Song } from './api';

export interface Quality {
  label: string;
  color: string;
}

const LOSSLESS = new Set(['flac', 'alac', 'wav', 'aiff', 'aif', 'ape', 'wv', 'dsf', 'dff', 'tta', 'shn']);

const COLORS = {
  hires: '#ffd25e',
  lossless: '#5ef0b6',
  high: '#6cb8ff',
  medium: '#ffb347',
  low: '#ff7a7a',
  unknown: '#9aa0b4',
};

const khz = (hz: number) => String(Number((hz / 1000).toFixed(1)));

function lossy(label: string, kbps: number): Quality {
  const color = kbps >= 256 ? COLORS.high : kbps >= 160 ? COLORS.medium : COLORS.low;
  return { label: `${label} ${kbps}`, color };
}

// Kvaliteten som faktisk strømmes, også når serveren transkoder til MP3.
export function qualityOf(s: Song, maxBitrate: number): Quality | null {
  const ext = (s.suffix ?? '').toLowerCase();
  if (!ext && !s.bitRate) return null;
  const isLossless = LOSSLESS.has(ext);

  if (maxBitrate > 0) {
    const kbps = !isLossless && s.bitRate ? Math.min(maxBitrate, s.bitRate) : maxBitrate;
    return lossy('MP3', kbps);
  }

  const name = ext.toUpperCase();
  if (isLossless) {
    const depth = s.bitDepth || 16;
    const rate = s.samplingRate ? `/${khz(s.samplingRate)}` : '';
    const hires = depth > 16 || (s.samplingRate ?? 0) > 48000;
    return { label: s.bitDepth || rate ? `${name} ${depth}${rate}` : name, color: hires ? COLORS.hires : COLORS.lossless };
  }
  if (s.bitRate) return lossy(name || 'AUDIO', s.bitRate);
  return { label: name, color: COLORS.unknown };
}
