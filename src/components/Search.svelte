<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { get } from 'svelte/store';
  import { search, type Album, type Artist, type Song } from '../lib/api';
  import { navigate, route, saveScreen, screenCache } from '../lib/router';
  import { focusMain } from '../lib/nav';
  import { playQueue } from '../lib/player';
  import { t } from '../lib/i18n';
  import Card from './Card.svelte';
  import Row from './Row.svelte';
  import SongList from './SongList.svelte';

  interface State { q: string; artists: Artist[]; albums: Album[]; songs: Song[]; searched: boolean }
  const key = get(route).key;
  const cached = screenCache.get(key) as State | undefined;
  let q = cached?.q ?? '';
  let artists: Artist[] = cached?.artists ?? [];
  let albums: Album[] = cached?.albums ?? [];
  let songs: Song[] = cached?.songs ?? [];
  let searched = cached?.searched ?? false;
  let error = '';
  let timer: ReturnType<typeof setTimeout>;
  let seq = 0;

  onMount(() => focusMain());
  onDestroy(() => saveScreen(key, { q, artists, albums, songs, searched }));

  function onInput() {
    clearTimeout(timer);
    timer = setTimeout(run, 400);
  }

  async function run() {
    const my = ++seq;
    if (!q.trim()) {
      artists = albums = [];
      songs = [];
      searched = false;
      return;
    }
    try {
      const r = await search(q.trim());
      if (my !== seq) return;
      ({ artists, albums, songs } = r);
      error = '';
    } catch (e) {
      error = (e as Error).message;
    }
    searched = true;
  }
</script>

<input data-focus bind:value={q} on:input={onInput} placeholder={$t('placeholder')} autocomplete="off" />
{#if error}<p class="msg">{error}</p>{/if}
{#if searched && !artists.length && !albums.length && !songs.length}
  <p class="msg">{$t('noResults')}</p>
{/if}
{#if artists.length}
  <Row title={$t('artists')}>
    {#each artists as a (a.id)}
      <Card round title={a.name} cover={a.coverArt} on:click={() => navigate('artist', a.id)} />
    {/each}
  </Row>
{/if}
{#if albums.length}
  <Row title={$t('albums')}>
    {#each albums as a (a.id)}
      <Card title={a.name} subtitle={a.artist ?? ''} cover={a.coverArt} on:click={() => navigate('album', a.id)} />
    {/each}
  </Row>
{/if}
{#if songs.length}
  <h2>{$t('songs')}</h2>
  <SongList {songs} showCover on:play={(e) => { playQueue(songs, e.detail); navigate('nowplaying'); }} />
{/if}

<style>
  input {
    width: 100%;
    box-sizing: border-box;
    font: inherit;
    font-size: 2rem;
    padding: 1.3rem 1.8rem;
    border: 0;
    border-radius: 1rem;
    background: rgba(255, 255, 255, 0.14);
    color: #fff;
    margin-bottom: 2rem;
  }
  input:focus {
    background: rgba(255, 255, 255, 0.24);
  }
  h2 {
    font-size: 1.7rem;
    margin: 0 0 1rem;
  }
  .msg {
    font-size: 1.4rem;
    opacity: 0.8;
  }
</style>
