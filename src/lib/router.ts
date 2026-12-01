import { writable, derived, get } from 'svelte/store';

export type RouteName =
  | 'home' | 'albums' | 'artists' | 'songs' | 'playlists'
  | 'album' | 'artist' | 'playlist' | 'search' | 'settings' | 'nowplaying';

export interface Route {
  name: RouteName;
  id?: string;
  key: number;
}

export const TABS: RouteName[] = ['home', 'albums', 'artists', 'songs', 'playlists', 'search', 'settings'];

let counter = 0;
export const stack = writable<Route[]>([{ name: 'home', key: counter }]);
export const route = derived(stack, (s) => s[s.length - 1]);

// Lagrer fokus slik at Tilbake havner på samme element.
export const focusMemory = new Map<number, { idx: number; y: number }>();

// Skjermtilstand (lister, søkeresultater) slik at en skjerm kan gjenopprettes ved Tilbake.
export const screenCache = new Map<number, unknown>();

export function saveScreen(key: number, data: unknown) {
  if (get(stack).some((r) => r.key === key)) screenCache.set(key, data);
}

export const ui = { lastContent: null as HTMLElement | null };

function remember() {
  const list = Array.from(document.querySelectorAll('main [data-focus]'));
  // Fra toppmeny eller Spilles nå-stripe huskes elementet man hoppet fra.
  let idx = list.indexOf(document.activeElement as Element);
  if (idx < 0 && ui.lastContent) idx = list.indexOf(ui.lastContent);
  if (idx >= 0) focusMemory.set(get(route).key, { idx, y: window.scrollY });
  ui.lastContent = null;
}

export function navigate(name: RouteName, id?: string) {
  remember();
  stack.update((s) => [...s, { name, id, key: ++counter }]);
}

export function goTab(name: RouteName) {
  focusMemory.clear();
  screenCache.clear();
  ui.lastContent = null;
  stack.set([{ name, key: ++counter }]);
}

export function back(): boolean {
  const s = get(stack);
  if (s.length <= 1) return false;
  const top = s[s.length - 1];
  focusMemory.delete(top.key);
  screenCache.delete(top.key);
  ui.lastContent = null;
  stack.set(s.slice(0, -1));
  return true;
}
