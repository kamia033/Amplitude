import { writable, derived } from 'svelte/store';
import { current, currentTime } from './player';
import { lyrics, type LyricLine } from './api';

export interface LyricsData {
  id: string;
  lines: LyricLine[] | null; // null = laster
  synced: boolean;
}

export const lyricsData = writable<LyricsData>({ id: '', lines: [], synced: false });

let token = 0;
current.subscribe((s) => {
  const my = ++token;
  if (!s) {
    lyricsData.set({ id: '', lines: [], synced: false });
    return;
  }
  lyricsData.set({ id: s.id, lines: null, synced: false });
  lyrics(s.id)
    .then((r) => {
      if (my !== token) return;
      const empty = r.lines.every((l) => !l.value.trim());
      lyricsData.set({ id: s.id, lines: empty ? [] : r.lines, synced: r.synced && !empty });
    })
    .catch(() => {
      if (my === token) lyricsData.set({ id: s.id, lines: [], synced: false });
    });
});

export const activeLine = derived([lyricsData, currentTime], ([d, t]) => {
  if (!d.synced || !d.lines) return -1;
  for (let i = d.lines.length - 1; i >= 0; i--) if (d.lines[i].start <= t + 0.2) return i;
  return -1;
});
