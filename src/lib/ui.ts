import { writable } from 'svelte/store';
import type { Song } from './api';

export const saverOn = writable(false);

// Sangen som skal legges til i en spilleliste (åpner velgeren).
export const picker = writable<Song | null>(null);

export const notice = writable('');
let noticeTimer: ReturnType<typeof setTimeout>;
export function notify(msg: string) {
  notice.set(msg);
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => notice.set(''), 3500);
}
