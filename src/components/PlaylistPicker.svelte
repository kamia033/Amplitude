<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { getPlaylists, createPlaylist, addToPlaylist, type Playlist, type Song } from '../lib/api';
  import { picker, notify } from '../lib/ui';
  import { t } from '../lib/i18n';
  import { focusEl } from '../lib/nav';

  export let song: Song;

  const prev = document.activeElement as HTMLElement | null;
  let box: HTMLElement;
  let lists: Playlist[] = [];
  let error = '';
  let creating = false;
  let name = '';
  let busy = false;

  onMount(async () => {
    try {
      lists = await getPlaylists();
    } catch (e) {
      error = (e as Error).message;
    }
    await tick();
    focusEl(box.querySelector<HTMLElement>('[data-focus]'), false);
  });

  onDestroy(() => {
    if (prev?.isConnected) prev.focus({ preventScroll: true });
  });

  async function finish(msg: string, work: Promise<unknown>) {
    busy = true;
    try {
      await work;
      notify(msg);
      picker.set(null);
    } catch (e) {
      error = (e as Error).message;
      busy = false;
    }
  }

  const add = (p: Playlist) => finish(`${$t('addedTo')} ${p.name}`, addToPlaylist(p.id, song.id));

  function create() {
    const n = name.trim();
    if (n && !busy) finish(`${$t('created')}: ${n}`, createPlaylist(n, song.id));
  }

  async function startCreate() {
    creating = true;
    await tick();
    focusEl(box.querySelector<HTMLElement>('input'), false);
  }
</script>

<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
<div class="overlay" data-modal on:mousedown|self={() => picker.set(null)}>
  <div class="box" bind:this={box}>
    <h2>{$t('addToPlaylist')}</h2>
    <p class="song">{song.title}{song.artist ? ' \u00b7 ' + song.artist : ''}</p>

    {#if creating}
      <form on:submit|preventDefault={create}>
        <input data-focus bind:value={name} placeholder={$t('playlistName')} autocomplete="off" />
        <div class="acts">
          <button type="submit" data-focus class="primary" disabled={busy}>{$t('create')}</button>
          <button type="button" data-focus on:click={() => (creating = false)}>{$t('cancel')}</button>
        </div>
      </form>
    {:else}
      <div class="list" data-vscroll>
        <button data-focus class="new" on:click={startCreate}>+ {$t('newPlaylist')}</button>
        {#each lists as p (p.id)}
          <button data-focus disabled={busy} on:click={() => add(p)}>
            <span>{p.name}</span><small>{p.songCount ?? 0} {$t('tracks')}</small>
          </button>
        {/each}
      </div>
    {/if}
    {#if error}<p class="err">{error}</p>{/if}
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 800;
    display: grid;
    place-items: center;
    background: rgba(0, 0, 0, 0.72);
  }
  .box {
    width: 56rem;
    max-height: 80vh;
    display: flex;
    flex-direction: column;
    padding: 2.6rem;
    border-radius: 1.6rem;
    background: #181822;
    box-shadow: 0 2rem 6rem rgba(0, 0, 0, 0.6), inset 0 0 0 0.08rem rgba(255, 255, 255, 0.08);
  }
  h2 {
    margin: 0;
    font-size: 2.4rem;
  }
  .song {
    margin: 0.4rem 0 1.6rem;
    font-size: 1.3rem;
    opacity: 0.65;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    overflow-y: auto;
    padding: 0.3rem;
    margin: -0.3rem;
  }
  button,
  input {
    font: inherit;
    font-size: 1.5rem;
    color: #fff;
    border: 0;
    border-radius: 0.9rem;
    background: rgba(255, 255, 255, 0.08);
    padding: 1.1rem 1.6rem;
    text-align: left;
    cursor: pointer;
  }
  .list button {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 1rem;
  }
  small {
    font-size: 1.1rem;
    opacity: 0.6;
  }
  .new {
    background: rgba(125, 255, 196, 0.16);
    color: #7dffc4;
    font-weight: 700;
  }
  input {
    width: 100%;
    cursor: text;
    font-size: 1.7rem;
    background: rgba(255, 255, 255, 0.14);
  }
  .acts {
    display: flex;
    gap: 0.8rem;
    margin-top: 1.2rem;
  }
  .acts button {
    flex: 1;
    text-align: center;
    font-weight: 700;
  }
  .primary {
    background: #fff;
    color: #111;
  }
  button:focus,
  input:focus {
    background: #fff;
    color: #111;
    transform: scale(1.02);
  }
  input:focus {
    transform: none;
  }
  .err {
    margin: 1rem 0 0;
    color: #ff8f8f;
    font-size: 1.2rem;
  }
</style>
