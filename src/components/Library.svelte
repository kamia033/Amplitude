<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { get } from 'svelte/store';
  import {
    albumList, getArtists, getPlaylists, songsPage, starredSongs,
    type Album, type Artist, type Playlist, type Song,
  } from '../lib/api';
  import { navigate, route, saveScreen, screenCache } from '../lib/router';
  import { focusMain } from '../lib/nav';
  import { playQueue, playShuffled } from '../lib/player';
  import { settings } from '../lib/settings';
  import { t } from '../lib/i18n';
  import Card from './Card.svelte';
  import SongList from './SongList.svelte';
  import SortBar from './SortBar.svelte';
  import Icon from './Icon.svelte';

  export let kind: 'albums' | 'artists' | 'playlists' | 'songs';

  const OPTIONS = {
    albums: [
      { id: 'alphabeticalByName', label: 's_name' },
      { id: 'alphabeticalByArtist', label: 's_artist' },
      { id: 'newest', label: 'newest' },
      { id: 'frequent', label: 'frequent' },
      { id: 'recent', label: 'recent' },
      { id: 'starred', label: 's_starred' },
    ],
    artists: [
      { id: 'name', label: 's_name' },
      { id: 'nameDesc', label: 's_za' },
      { id: 'albums', label: 's_albumcount' },
    ],
    playlists: [
      { id: 'default', label: 's_default' },
      { id: 'name', label: 's_name' },
      { id: 'size', label: 's_size' },
    ],
    songs: [
      { id: 'all', label: 's_all' },
      { id: 'starred', label: 's_starred' },
    ],
  };
  const FIELD = {
    albums: 'sortAlbums',
    artists: 'sortArtists',
    playlists: 'sortPlaylists',
    songs: 'sortSongs',
  } as const;

  $: sort = $settings[FIELD[kind]];

  const PAGE = kind === 'songs' ? 100 : 60;
  interface State { albums: Album[]; artists: Artist[]; lists: Playlist[]; songs: Song[]; done: boolean }
  const key = get(route).key;
  const cached = screenCache.get(key) as State | undefined;
  let albums: Album[] = cached?.albums ?? [];
  let artists: Artist[] = cached?.artists ?? [];
  let lists: Playlist[] = cached?.lists ?? [];
  let songs: Song[] = cached?.songs ?? [];
  let done = cached?.done ?? false;
  let loading = false;
  let error = '';
  let first = !cached;
  let sentinelVisible = false;
  let gen = 0;
  let shuffling = false;
  let shuffleError = '';

  $: artistsView = sortArtists(artists, sort, $settings.lang);
  $: listsView = sortLists(lists, sort, $settings.lang);

  function sortArtists(a: Artist[], s: string, lang: string): Artist[] {
    const c = [...a];
    if (s === 'albums') return c.sort((x, y) => (y.albumCount ?? 0) - (x.albumCount ?? 0) || x.name.localeCompare(y.name, lang));
    c.sort((x, y) => x.name.localeCompare(y.name, lang));
    return s === 'nameDesc' ? c.reverse() : c;
  }

  function sortLists(l: Playlist[], s: string, lang: string): Playlist[] {
    if (s === 'name') return [...l].sort((x, y) => x.name.localeCompare(y.name, lang));
    if (s === 'size') return [...l].sort((x, y) => (y.songCount ?? 0) - (x.songCount ?? 0));
    return l;
  }

  function onSort(id: string) {
    settings.update((s) => ({ ...s, [FIELD[kind]]: id }));
    if (kind === 'albums' || kind === 'songs') {
      gen++;
      albums = [];
      songs = [];
      done = false;
      loading = false;
      error = '';
      shuffling = false;
      shuffleError = '';
      first = false;
      more(id);
    }
  }

  async function shuffleSongs() {
    const my = gen;
    let all = [...songs];
    let complete = done;
    shuffling = true;
    shuffleError = '';
    try {
      while (!complete) {
        const page = await songsPage(all.length, PAGE);
        if (my !== gen) return;
        all.push(...page);
        complete = page.length < PAGE;
      }
      if (all.length) {
        playShuffled(all);
        navigate('nowplaying');
      }
    } catch (e) {
      if (my === gen) shuffleError = (e as Error).message;
    } finally {
      if (my === gen) shuffling = false;
    }
  }

  async function more(selectedSort = sort) {
    if (loading || done) return;
    loading = true;
    const my = gen;
    try {
      if (kind === 'albums') {
        const r = await albumList(selectedSort, PAGE, albums.length);
        if (my !== gen) return;
        albums = [...albums, ...r];
        done = selectedSort === 'starred' || r.length < PAGE;
      } else if (kind === 'songs') {
        if (selectedSort === 'starred') {
          const r = await starredSongs();
          if (my !== gen) return;
          songs = r;
          done = true;
        } else {
          const r = await songsPage(songs.length, PAGE);
          if (my !== gen) return;
          songs = [...songs, ...r];
          done = r.length < PAGE;
        }
      } else if (kind === 'artists') {
        artists = await getArtists();
        done = true;
      } else {
        lists = await getPlaylists();
        done = true;
      }
    } catch (e) {
      if (my !== gen) return;
      error = (e as Error).message;
      done = true;
    }
    loading = false;
    if (first) {
      first = false;
      await tick();
      focusMain('main .content [data-focus]');
    }
    if (sentinelVisible) more();
  }

  function sentinel(node: HTMLElement) {
    const io = new IntersectionObserver(
      (es) => {
        sentinelVisible = es[0].isIntersecting;
        if (sentinelVisible) more();
      },
      { rootMargin: '800px' },
    );
    io.observe(node);
    return { destroy: () => io.disconnect() };
  }

  onMount(() => {
    if (cached) tick().then(() => focusMain('main .content [data-focus]'));
    else more();
  });
  onDestroy(() => {
    gen++;
    if (!error) saveScreen(key, { albums, artists, lists, songs, done });
  });
</script>

<SortBar options={OPTIONS[kind]} value={sort} on:change={(e) => onSort(e.detail)} />
<div class="content">
{#if error}
  <p class="msg">{error}</p>
{:else if kind === 'songs'}
  {#if songs.length}
    <button class="shuffle" data-focus disabled={shuffling} on:click={shuffleSongs}>
      <Icon name="shuffle" size={2} />{shuffling ? $t('loading') : $t('playRandom')}
    </button>
    {#if shuffleError}<p class="msg" role="alert">{shuffleError}</p>{/if}
  {/if}
  <SongList {songs} showCover on:play={(e) => { playQueue(songs, e.detail); navigate('nowplaying'); }} />
{:else}
  <div class="grid">
    {#if kind === 'albums'}
      {#each albums as a (a.id)}
        <Card title={a.name} subtitle={a.artist ?? ''} cover={a.coverArt} on:click={() => navigate('album', a.id)} />
      {/each}
    {:else if kind === 'artists'}
      {#each artistsView as a (a.id)}
        <Card round title={a.name} subtitle={a.albumCount ? `${a.albumCount} ${$t('albums').toLowerCase()}` : ''} cover={a.coverArt} on:click={() => navigate('artist', a.id)} />
      {/each}
    {:else}
      {#each listsView as p (p.id)}
        <Card title={p.name} subtitle={`${p.songCount ?? 0} ${$t('tracks')}`} cover={p.coverArt} on:click={() => navigate('playlist', p.id)} />
      {/each}
    {/if}
  </div>
{/if}
{#if done && !loading && !error && ((kind === 'songs' && !songs.length) || (kind === 'albums' && !albums.length))}
  <p class="msg">{sort === 'starred' ? $t('noFavorites') : $t('noResults')}</p>
{/if}
</div>
{#if loading}<p class="msg">{$t('loading')}</p>{/if}
<div use:sentinel class="sentinel"></div>

<style>
  .shuffle {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 1.4rem;
    padding: 1rem 1.8rem;
    border: 0;
    border-radius: 0.8rem;
    background: rgba(255, 255, 255, 0.18);
    color: #fff;
    font: inherit;
    font-size: 1.45rem;
    font-weight: 700;
    cursor: pointer;
  }
  .shuffle:focus {
    background: #fff;
    color: #111;
    transform: scale(1.07);
  }
  .shuffle:disabled {
    opacity: 0.6;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, 15rem);
    gap: 2.2rem 1.8rem;
    justify-content: space-between;
    padding: 1rem 0;
  }
  .msg {
    font-size: 1.5rem;
    opacity: 0.8;
  }
  .sentinel {
    height: 1px;
  }
</style>
