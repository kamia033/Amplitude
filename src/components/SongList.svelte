<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { Song } from '../lib/api';
  import { coverUrl } from '../lib/api';
  import { current, favorites, isFav, toggleFav } from '../lib/player';
  import { picker } from '../lib/ui';
  import { settings } from '../lib/settings';
  import { fmt } from '../lib/util';
  import Icon from './Icon.svelte';

  export let songs: Song[];
  export let showAlbum = true;
  export let showCover = false;
  export let actions = true;

  const dispatch = createEventDispatcher<{ play: number }>();
</script>

<div class="list">
  {#each songs as s, i (s.id + ':' + i)}
    <div class="item">
      <button class="row" class:cur={$current?.id === s.id} data-focus on:click={() => dispatch('play', i)}>
        <span class="n">{$current?.id === s.id ? '▶' : s.track ?? i + 1}</span>
        {#if showCover}
          {#if s.coverArt}<img src={coverUrl(s.coverArt, 100)} loading="lazy" alt="" />{:else}<span class="th"></span>{/if}
        {/if}
        <span class="main">
          <span class="title">{s.title}</span>
          <span class="sub">{s.artist ?? ''}</span>
        </span>
        {#if showAlbum}<span class="album">{s.album ?? ''}</span>{/if}
        <span class="d">{fmt(s.duration ?? 0)}</span>
      </button>
      {#if actions && $settings.songActions}
        {@const fav = isFav(s, $favorites)}
        <button class="act" class:fav data-focus on:click={() => toggleFav(s)} aria-label="favorite">
          <Icon name={fav ? 'heart' : 'heartOutline'} size={2.2} />
        </button>
        <button class="act" data-focus on:click={() => ($picker = s)} aria-label="add to playlist">
          <Icon name="playlistAdd" size={2.2} />
        </button>
      {/if}
    </div>
  {/each}
</div>

<style>
  .list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .item {
    display: flex;
    gap: 0.5rem;
    align-items: stretch;
  }
  .row {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 1.6rem;
    padding: 0.9rem 1.6rem;
    border: 0;
    border-radius: 0.9rem;
    background: rgba(255, 255, 255, 0.06);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .row:focus {
    background: rgba(255, 255, 255, 0.24);
    transform: scale(1.015);
  }
  .act {
    flex: 0 0 5.6rem;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 0.9rem;
    background: rgba(255, 255, 255, 0.06);
    color: #fff;
    cursor: pointer;
    opacity: 0.8;
  }
  .act.fav {
    color: #ff5c8a;
    opacity: 1;
  }
  .act:focus {
    background: #fff;
    color: #111;
    opacity: 1;
    transform: scale(1.08);
  }
  .act.fav:focus {
    color: #ff5c8a;
  }
  img,
  .th {
    width: 4.6rem;
    height: 4.6rem;
    border-radius: 0.5rem;
    object-fit: cover;
    background: rgba(255, 255, 255, 0.1);
    flex: 0 0 auto;
  }
  .cur .title {
    color: #7dffc4;
  }
  .n {
    width: 2.6rem;
    text-align: right;
    opacity: 0.6;
    font-size: 1.1rem;
  }
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .title {
    font-size: 1.5rem;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sub {
    font-size: 1.15rem;
    opacity: 0.6;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .album {
    flex: 0 0 22%;
    opacity: 0.6;
    font-size: 1.25rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .d {
    opacity: 0.6;
    font-size: 1.25rem;
    width: 4rem;
    text-align: right;
  }
</style>
