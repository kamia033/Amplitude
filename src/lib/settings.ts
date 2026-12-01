import { writable } from 'svelte/store';

export type Vis = 'cover' | 'retro' | 'eq';

export interface Settings {
  server: string;
  username: string;
  password: string;
  lang: 'no' | 'en';
  screensaverMin: number;
  bitrate: number;
  vis: Vis;
  scrobble: boolean;
  saverLyrics: boolean;
  experimentalViz: boolean;
  longPress: boolean;
  buttonHints: boolean;
  homeHero: boolean;
  homeNewest: boolean;
  homeFrequent: boolean;
  homeRecent: boolean;
  homeRandom: boolean;
  showClock: boolean;
  showDock: boolean;
  dynamicBg: boolean;
  songActions: boolean;
  animations: boolean;
  saverProgress: boolean;
  saverAnnounce: boolean;
  sortAlbums: string;
  sortArtists: string;
  sortPlaylists: string;
  sortSongs: string;
  // Om serveren tillater CORS for lyd (kreves for lydanalyse).
  cors: 'unknown' | 'yes' | 'no';
}

const KEY = 'amplitude.settings';

const defaults: Settings = {
  server: '',
  username: '',
  password: '',
  lang: 'no',
  screensaverMin: 5,
  bitrate: 0,
  vis: 'cover',
  scrobble: true,
  saverLyrics: true,
  experimentalViz: false,
  longPress: true,
  buttonHints: false,
  homeHero: true,
  homeNewest: true,
  homeFrequent: true,
  homeRecent: true,
  homeRandom: true,
  showClock: true,
  showDock: true,
  dynamicBg: true,
  songActions: true,
  animations: true,
  saverProgress: true,
  saverAnnounce: true,
  sortAlbums: 'alphabeticalByName',
  sortArtists: 'name',
  sortPlaylists: 'default',
  sortSongs: 'all',
  cors: 'unknown',
};

function load(): Settings {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...defaults };
  }
}

export const settings = writable<Settings>(load());
settings.subscribe((s) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* ignorer */
  }
});

const VIS_ORDER: Vis[] = ['cover', 'retro', 'eq'];

export function cycleVis() {
  settings.update((s) => {
    if (!s.experimentalViz) return s.vis === 'cover' ? s : { ...s, vis: 'cover' };
    return { ...s, vis: VIS_ORDER[(VIS_ORDER.indexOf(s.vis) + 1) % VIS_ORDER.length] };
  });
}
