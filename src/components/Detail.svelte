<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { getAlbum, getPlaylist, coverUrl, starAlbum, unstarAlbum, type Song } from '../lib/api';
  import { playQueue } from '../lib/player';
  import { focusMain } from '../lib/nav';
  import { navigate } from '../lib/router';
  import { t } from '../lib/i18n';
  import Icon from './Icon.svelte';
  import SongList from './SongList.svelte';

  export let kind: 'album' | 'playlist';
  export let id: string;

  let title = '';
  let subtitle = '';
  let artistId: string | undefined;
  let cover: string | undefined;
  let songs: Song[] = [];
  let loading = true;
  let error = '';
  let albumFav = false;

  async function toggleAlbumFav() {
    const was = albumFav;
    albumFav = !was;
    try {
      await (was ? unstarAlbum(id) : starAlbum(id));
    } catch {
      albumFav = was;
    }
  }

  onMount(async () => {
    try {
      if (kind === 'album') {
        const r = await getAlbum(id);
        title = r.album.name;
        subtitle = [r.album.artist, r.album.year].filter(Boolean).join(' · ');
        artistId = r.album.artistId;
        cover = r.album.coverArt;
        albumFav = !!r.album.starred;
        songs = r.songs;
      } else {
        const r = await getPlaylist(id);
        title = r.playlist.name;
        subtitle = `${r.songs.length} ${$t('tracks')}`;
        cover = r.playlist.coverArt;
        songs = r.songs;
      }
    } catch (e) {
      error = (e as Error).message;
    }
    loading = false;
    await tick();
    focusMain('main .btns .primary');
  });
</script>

{#if error}
  <p class="msg">{error}</p>
{:else if loading}
  <p class="msg">{$t('loading')}</p>
{:else}
  <div class="detail">
    <aside>
      {#if cover}<img src={coverUrl(cover, 600)} alt="" />{:else}<div class="ph">♪</div>{/if}
      <h1>{title}</h1>
      {#if artistId}
        <button class="link" data-focus on:click={() => navigate('artist', artistId)}>{subtitle}</button>
      {:else}
        <p class="sub">{subtitle}</p>
      {/if}
      <div class="btns">
        <button data-focus class="primary" on:click={() => { playQueue(songs, 0); navigate('nowplaying'); }}>{$t('play')}</button>
        {#if kind === 'album'}
          <button data-focus class:fav={albumFav} on:click={toggleAlbumFav}>
            <Icon name={albumFav ? 'heart' : 'heartOutline'} size={1.8} />{$t('favorite')}
          </button>
        {/if}
      </div>
    </aside>
    <section>
      <SongList {songs} showAlbum={kind === 'playlist'} on:play={(e) => { playQueue(songs, e.detail); navigate('nowplaying'); }} />
    </section>
  </div>
{/if}

<style>
  .msg {
    font-size: 1.5rem;
    opacity: 0.8;
  }
  .detail {
    display: flex;
    gap: 3.5rem;
    align-items: flex-start;
  }
  aside {
    flex: 0 0 26rem;
    position: sticky;
    top: 9.5rem;
  }
  img,
  .ph {
    width: 26rem;
    height: 26rem;
    border-radius: 1rem;
    object-fit: cover;
    box-shadow: 0 1.2rem 3rem rgba(0, 0, 0, 0.5);
    background: rgba(255, 255, 255, 0.08);
  }
  .ph {
    display: grid;
    place-items: center;
    font-size: 6rem;
    opacity: 0.4;
  }
  h1 {
    margin: 1.4rem 0 0.2rem;
    font-size: 2.4rem;
  }
  .sub,
  .link {
    margin: 0;
    font-size: 1.2rem;
    opacity: 0.75;
  }
  .link {
    background: none;
    border: 0;
    color: inherit;
    font: inherit;
    font-size: 1.2rem;
    padding: 0.2rem 0.4rem;
    margin-left: -0.4rem;
    border-radius: 0.4rem;
    cursor: pointer;
    text-align: left;
  }
  .btns {
    display: flex;
    flex-wrap: wrap;
    gap: 0.8rem;
    margin-top: 1.4rem;
  }
  .btns button {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    font: inherit;
    font-size: 1.45rem;
    font-weight: 700;
    padding: 1rem 1.8rem;
    border-radius: 0.8rem;
    border: 0;
    background: rgba(255, 255, 255, 0.18);
    color: #fff;
    cursor: pointer;
  }
  .btns .primary {
    background: #fff;
    color: #111;
  }
  .btns .fav {
    color: #ff5c8a;
  }
  .btns button:focus {
    transform: scale(1.07);
  }
  section {
    flex: 1;
    min-width: 0;
  }
</style>
