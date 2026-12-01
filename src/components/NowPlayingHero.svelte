<script lang="ts">
  import { current, playing, currentTime, duration, toggle, playQueue } from '../lib/player';
  import { coverUrl, randomSongs } from '../lib/api';
  import { navigate } from '../lib/router';
  import { t } from '../lib/i18n';
  import { fmt } from '../lib/util';
  import Icon from './Icon.svelte';
  import Bars from './Bars.svelte';
  import Quality from './Quality.svelte';

  let busy = false;
  $: pct = $duration > 0 ? Math.min(100, ($currentTime / $duration) * 100) : 0;

  async function random() {
    busy = true;
    try {
      playQueue(await randomSongs(60));
    } catch {
      /* feil vises ikke her */
    }
    busy = false;
  }
</script>

{#if $current}
  <div class="hero">
    <button class="open" data-focus on:click={() => navigate('nowplaying')}>
      {#if $current.coverArt}<img src={coverUrl($current.coverArt, 500)} alt="" />{:else}<span class="ph">♪</span>{/if}
      <span class="info">
        <span class="eyebrow"><Bars active={$playing} size={1.7} />{$t('nowPlaying')}<Quality song={$current} sep /></span>
        <span class="title">{$current.title}</span>
        <span class="artist">{$current.artist ?? ''}{$current.album ? ' \u00b7 ' + $current.album : ''}</span>
        <span class="prog">
          <span class="time">{fmt($currentTime)}</span>
          <span class="track"><span class="fill" style="width:{pct}%"></span></span>
          <span class="time">{fmt($duration)}</span>
        </span>
      </span>
    </button>
    <button class="pp" data-focus on:click={toggle} aria-label="play/pause">
      <Icon name={$playing ? 'pause' : 'play'} size={4.2} />
    </button>
  </div>
{:else}
  <div class="hero">
    <div class="open idle">
      <span class="ph big"><Bars active={false} size={5} /></span>
      <span class="info">
        <span class="title">{$t('readyTitle')}</span>
        <span class="artist">{$t('readySub')}</span>
      </span>
    </div>
    <button class="pp wide" data-focus disabled={busy} on:click={random}>
      <Icon name="shuffle" size={2.6} /><span>{$t('playRandom')}</span>
    </button>
  </div>
{/if}

<style>
  .hero {
    display: flex;
    gap: 1.6rem;
    align-items: stretch;
    margin-bottom: 2.6rem;
    padding: 0.6rem 0.8rem 0.8rem 0.4rem;
  }
  .open {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 2.4rem;
    padding: 1.6rem 2.4rem 1.6rem 1.6rem;
    border: 0;
    border-radius: 1.6rem;
    color: #fff;
    font: inherit;
    text-align: left;
    cursor: pointer;
    background: linear-gradient(100deg, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.07));
    box-shadow: inset 0 0 0 0.08rem rgba(255, 255, 255, 0.14), 0 1.4rem 3.5rem rgba(0, 0, 0, 0.3);
  }
  .open.idle {
    cursor: default;
  }
  .open:focus {
    transform: scale(1.015);
    box-shadow: 0 0 0 0.25rem #fff, 0 1.6rem 4rem rgba(0, 0, 0, 0.45);
  }
  img,
  .ph {
    flex: 0 0 auto;
    width: 15rem;
    height: 15rem;
    border-radius: 1rem;
    object-fit: cover;
    background: rgba(255, 255, 255, 0.1);
    box-shadow: 0 1rem 2.4rem rgba(0, 0, 0, 0.45);
  }
  .ph {
    display: grid;
    place-items: center;
    font-size: 5rem;
    opacity: 0.8;
  }
  .ph.big {
    color: #7dffc4;
  }
  .info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .eyebrow {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    font-size: 1.3rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #7dffc4;
  }
  .title {
    font-size: 3.2rem;
    font-weight: 800;
    line-height: 1.15;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .artist {
    font-size: 1.7rem;
    opacity: 0.8;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .prog {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-top: 0.8rem;
    font-size: 1.15rem;
    opacity: 0.85;
    font-variant-numeric: tabular-nums;
  }
  .track {
    flex: 1;
    height: 0.5rem;
    border-radius: 1rem;
    background: rgba(255, 255, 255, 0.25);
    overflow: hidden;
  }
  .fill {
    display: block;
    height: 100%;
    background: #fff;
    border-radius: 1rem;
  }
  .pp {
    flex: 0 0 auto;
    width: 12rem;
    border: 0;
    border-radius: 1.6rem;
    background: #fff;
    color: #111;
    cursor: pointer;
    display: grid;
    place-items: center;
    box-shadow: 0 1rem 2.6rem rgba(0, 0, 0, 0.35);
  }
  .pp.wide {
    width: auto;
    padding: 0 3rem;
    grid-auto-flow: column;
    gap: 1rem;
    font: inherit;
    font-size: 1.7rem;
    font-weight: 800;
  }
  .pp:focus {
    transform: scale(1.06);
    box-shadow: 0 0 0 0.3rem #7dffc4, 0 1.2rem 3rem rgba(0, 0, 0, 0.4);
  }
</style>
