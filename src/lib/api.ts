import { get } from 'svelte/store';
import { settings } from './settings';
import { md5 } from './md5';

export interface Song {
  id: string;
  title: string;
  artist?: string;
  artistId?: string;
  album?: string;
  albumId?: string;
  coverArt?: string;
  duration?: number;
  track?: number;
  starred?: string;
  suffix?: string;
  bitRate?: number;
  samplingRate?: number;
  bitDepth?: number;
}
export interface Album {
  id: string;
  name: string;
  artist?: string;
  artistId?: string;
  coverArt?: string;
  year?: number;
  songCount?: number;
  starred?: string;
}
export interface Artist {
  id: string;
  name: string;
  coverArt?: string;
  albumCount?: number;
}
export interface Playlist {
  id: string;
  name: string;
  coverArt?: string;
  songCount?: number;
}
export interface LyricLine {
  start: number;
  value: string;
}

const arr = <T>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);

// Samme salt/token gjennom hele økten gir stabile URL-er som nettleseren kan cache.
const salt = Math.random().toString(36).slice(2, 10);
let tokenKey = '';
let token = '';

function auth(): Record<string, string> {
  const s = get(settings);
  const key = s.username + '\n' + s.password;
  if (key !== tokenKey) {
    tokenKey = key;
    token = md5(s.password + salt);
  }
  return { u: s.username, t: token, s: salt, v: '1.16.1', c: 'Amplitude', f: 'json' };
}

function url(endpoint: string, params: Record<string, string | number | boolean> = {}): string {
  const q = new URLSearchParams(auth());
  for (const [k, v] of Object.entries(params)) q.set(k, String(v));
  return `${get(settings).server.replace(/\/+$/, '')}/rest/${endpoint}?${q}`;
}

async function call(endpoint: string, params: Record<string, string | number | boolean> = {}): Promise<any> {
  const res = await fetch(url(endpoint, params));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = (await res.json())['subsonic-response'];
  if (!body || body.status !== 'ok') throw new Error(body?.error?.message ?? 'Subsonic error');
  return body;
}

export const coverUrl = (id: string, size = 400) => url('getCoverArt', { id, size });

export function streamUrl(id: string): string {
  const br = get(settings).bitrate;
  return url('stream', br > 0 ? { id, maxBitRate: br, format: 'mp3' } : { id });
}

export const ping = () => call('ping');

export async function albumList(type: string, size = 20, offset = 0): Promise<Album[]> {
  const r = await call('getAlbumList2', { type, size, offset });
  return arr(r.albumList2?.album);
}

export async function getArtists(): Promise<Artist[]> {
  const r = await call('getArtists');
  return arr<any>(r.artists?.index).flatMap((i) => arr<Artist>(i.artist));
}

export async function getArtist(id: string): Promise<{ artist: Artist; albums: Album[] }> {
  const r = await call('getArtist', { id });
  return { artist: r.artist, albums: arr(r.artist?.album) };
}

export async function getAlbum(id: string): Promise<{ album: Album; songs: Song[] }> {
  const r = await call('getAlbum', { id });
  return { album: r.album, songs: arr(r.album?.song) };
}

export async function getPlaylists(): Promise<Playlist[]> {
  const r = await call('getPlaylists');
  return arr(r.playlists?.playlist);
}

export async function getPlaylist(id: string): Promise<{ playlist: Playlist; songs: Song[] }> {
  const r = await call('getPlaylist', { id });
  return { playlist: r.playlist, songs: arr(r.playlist?.entry) };
}

export async function search(query: string) {
  const r = await call('search3', {
    query, artistCount: 10, albumCount: 20, songCount: 30,
  });
  const x = r.searchResult3 ?? {};
  return { artists: arr<Artist>(x.artist), albums: arr<Album>(x.album), songs: arr<Song>(x.song) };
}

// Tomt søk i Navidrome returnerer alle sanger, med paginering.
export async function songsPage(offset: number, count: number): Promise<Song[]> {
  const r = await call('search3', {
    query: '', artistCount: 0, albumCount: 0, songCount: count, songOffset: offset,
  });
  return arr(r.searchResult3?.song);
}

export async function randomSongs(size = 60): Promise<Song[]> {
  const r = await call('getRandomSongs', { size });
  return arr(r.randomSongs?.song);
}

export async function starredSongs(): Promise<Song[]> {
  const r = await call('getStarred2');
  return arr(r.starred2?.song);
}

export const star = (id: string) => call('star', { id });
export const starAlbum = (id: string) => call('star', { albumId: id });
export const unstarAlbum = (id: string) => call('unstar', { albumId: id });
export const createPlaylist = (name: string, songId: string) => call('createPlaylist', { name, songId });
export const addToPlaylist = (playlistId: string, songId: string) =>
  call('updatePlaylist', { playlistId, songIdToAdd: songId });
export const unstar = (id: string) => call('unstar', { id });
export const scrobble = (id: string, submission: boolean) => call('scrobble', { id, submission });

export async function lyrics(id: string): Promise<{ lines: LyricLine[]; synced: boolean }> {
  try {
    const r = await call('getLyricsBySongId', { id });
    const list = arr<any>(r.lyricsList?.structuredLyrics);
    const best = list.find((l) => l.synced) ?? list[0];
    if (best) {
      const lines = arr<any>(best.line).map((l) => ({ start: (l.start ?? 0) / 1000, value: String(l.value ?? '') }));
      return { lines, synced: !!best.synced };
    }
  } catch {
    /* serveren støtter kanskje ikke OpenSubsonic-tekster */
  }
  return { lines: [], synced: false };
}
