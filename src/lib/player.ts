import { writable, derived, get } from 'svelte/store';
import { streamUrl, scrobble, star, unstar, type Song } from './api';
import { settings } from './settings';
import { shuffled } from './util';

export type Repeat = 'off' | 'all' | 'one';

export const queue = writable<Song[]>([]);
export const index = writable(-1);
export const playing = writable(false);
export const currentTime = writable(0);
export const duration = writable(0);
export const shuffle = writable(false);
export const repeat = writable<Repeat>('off');
export const playerError = writable('');
export const favorites = writable<Record<string, boolean>>({});
export const current = derived([queue, index], ([q, i]) => q[i] ?? null);

const audio = new Audio();
audio.preload = 'auto';

let ctx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let original: Song[] | null = null;
let scrobbled = false;
let errorCount = 0;

export const getAnalyser = () => analyser;

function applyCors() {
  if (get(settings).cors === 'no') audio.removeAttribute('crossorigin');
  else audio.crossOrigin = 'anonymous';
}

function load(i: number) {
  const s = get(queue)[i];
  if (!s) return;
  index.set(i);
  scrobbled = false;
  currentTime.set(0);
  duration.set(s.duration || 0);
  applyCors();
  audio.src = streamUrl(s.id);
  audio.play().catch(() => {});
  if (get(settings).scrobble) scrobble(s.id, false).catch(() => {});
}

function showError(msg: string) {
  playerError.set(msg);
  setTimeout(() => playerError.set(''), 4000);
}

function buildGraph() {
  if (ctx || !audio.crossOrigin || get(settings).cors === 'no') return;
  try {
    ctx = new AudioContext();
    const src = ctx.createMediaElementSource(audio);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.8;
    src.connect(analyser);
    analyser.connect(ctx.destination);
    if (get(settings).cors !== 'yes') settings.update((s) => ({ ...s, cors: 'yes' }));
  } catch {
    ctx = null;
    analyser = null;
  }
}

audio.addEventListener('playing', () => {
  errorCount = 0;
  buildGraph();
  ctx?.resume().catch(() => {});
});
audio.addEventListener('play', () => playing.set(true));
audio.addEventListener('pause', () => playing.set(false));
audio.addEventListener('durationchange', () => {
  if (isFinite(audio.duration)) duration.set(audio.duration);
});
audio.addEventListener('timeupdate', () => {
  currentTime.set(audio.currentTime);
  const s = get(current);
  if (s && !scrobbled && get(settings).scrobble) {
    const d = audio.duration || s.duration || 0;
    if (d > 0 && audio.currentTime >= Math.min(d / 2, 240)) {
      scrobbled = true;
      scrobble(s.id, true).catch(() => {});
    }
  }
});
audio.addEventListener('ended', () => {
  if (get(repeat) === 'one') {
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } else {
    next(true);
  }
});
audio.addEventListener('error', () => {
  const s = get(current);
  // Uten CORS kan ikke lyden analyseres; spill uten analyse i stedet.
  if (s && audio.crossOrigin && !ctx && get(settings).cors !== 'no') {
    settings.update((x) => ({ ...x, cors: 'no' }));
    audio.removeAttribute('crossorigin');
    audio.src = streamUrl(s.id);
    audio.play().catch(() => {});
    return;
  }
  showError(`${get(current)?.title ?? ''}: ${audio.error?.message || 'playback error'}`);
  if (++errorCount < 3) next(true);
});

export function playQueue(songs: Song[], start = 0) {
  if (!songs.length) return;
  if (get(shuffle)) {
    original = songs;
    const rest = shuffled(songs.filter((_, i) => i !== start));
    queue.set([songs[start], ...rest]);
    load(0);
  } else {
    original = null;
    queue.set(songs);
    load(start);
  }
}

export function playShuffled(songs: Song[]) {
  shuffle.set(true);
  playQueue(songs, Math.floor(Math.random() * songs.length));
}

export function toggleShuffle() {
  const on = !get(shuffle);
  shuffle.set(on);
  const q = get(queue);
  const cur = q[get(index)];
  if (!cur) return;
  if (on) {
    original = q;
    queue.set([cur, ...shuffled(q.filter((s) => s !== cur))]);
    index.set(0);
  } else if (original) {
    queue.set(original);
    index.set(Math.max(0, original.findIndex((s) => s.id === cur.id)));
    original = null;
  }
}

export function cycleRepeat() {
  repeat.update((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'));
}

export function toggle() {
  if (audio.paused) {
    if (!audio.src && get(queue).length) load(Math.max(0, get(index)));
    else audio.play().catch(() => {});
  } else {
    audio.pause();
  }
}

export const pause = () => audio.pause();
export const resume = () => {
  if (audio.paused) toggle();
};

export function next(auto = false) {
  const q = get(queue);
  const i = get(index);
  if (i + 1 < q.length) load(i + 1);
  else if (get(repeat) === 'all' && q.length) load(0);
  else if (!auto && q.length) load(0);
  else audio.pause();
}

export function prev() {
  const i = get(index);
  if (audio.currentTime > 3 || i <= 0) audio.currentTime = 0;
  else load(i - 1);
}

export const jump = (i: number) => load(i);

export function seek(t: number) {
  const d = audio.duration || get(duration);
  audio.currentTime = Math.max(0, Math.min(isFinite(d) ? d : t, t));
}
export const seekBy = (d: number) => seek(audio.currentTime + d);

export function stopAll() {
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  queue.set([]);
  index.set(-1);
  original = null;
}

export function isFav(s: Song, map: Record<string, boolean>): boolean {
  return map[s.id] ?? !!s.starred;
}

export async function toggleFav(s: Song) {
  const was = isFav(s, get(favorites));
  favorites.update((m) => ({ ...m, [s.id]: !was }));
  try {
    await (was ? unstar(s.id) : star(s.id));
  } catch {
    favorites.update((m) => ({ ...m, [s.id]: was }));
  }
}
