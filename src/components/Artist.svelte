<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { getArtist, type Album, type Artist } from '../lib/api';
  import { navigate } from '../lib/router';
  import { focusMain } from '../lib/nav';
  import { t } from '../lib/i18n';
  import Card from './Card.svelte';

  export let id: string;

  let artist: Artist | null = null;
  let albums: Album[] = [];
  let error = '';
  let loading = true;

  onMount(async () => {
    try {
      const r = await getArtist(id);
      artist = r.artist;
      albums = r.albums;
    } catch (e) {
      error = (e as Error).message;
    }
    loading = false;
    await tick();
    focusMain();
  });
</script>

{#if error}
  <p class="msg">{error}</p>
{:else if loading}
  <p class="msg">{$t('loading')}</p>
{:else}
  <h1>{artist?.name}</h1>
  <div class="grid">
    {#each albums as a (a.id)}
      <Card title={a.name} subtitle={a.year ? String(a.year) : ''} cover={a.coverArt} on:click={() => navigate('album', a.id)} />
    {/each}
  </div>
{/if}

<style>
  .msg {
    font-size: 1.5rem;
    opacity: 0.8;
  }
  h1 {
    margin: 0 0 1rem;
    font-size: 2.6rem;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, 15rem);
    gap: 2.2rem 1.8rem;
    justify-content: space-between;
    padding: 1rem 0;
  }
</style>
