<script lang="ts">
  import { current, playing, currentTime, duration } from '../lib/player';
  import { coverUrl } from '../lib/api';
  import { navigate } from '../lib/router';
  import { t } from '../lib/i18n';
  import { fmt } from '../lib/util';
  import Bars from './Bars.svelte';
  import Quality from './Quality.svelte';

  $: pct = $duration > 0 ? Math.min(100, ($currentTime / $duration) * 100) : 0;
</script>

{#if $current}
  <div class="dock">
    <button class="open" data-focus on:click={() => navigate('nowplaying')}>
      {#if $current.coverArt}<img src={coverUrl($current.coverArt, 120)} alt="" />{:else}<span class="ph"></span>{/if}
      <span class="txt">
        <span class="eyebrow"><Bars active={$playing} size={1.3} />{$t('nowPlaying')}<Quality song={$current} sep /></span>
        <span class="t">{$current.title}<span class="a"> · {$current.artist ?? ''}</span></span>
      </span>
      <span class="time">{fmt($currentTime)} / {fmt($duration)}</span>
    </button>
    <div class="line"><div class="fill" style="width:{pct}%"></div></div>
  </div>
{/if}

<style>
  .dock {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 50;
    height: 9.4rem;
    padding: 0 2.4rem 0.8rem;
    display: flex;
    align-items: flex-end;
    pointer-events: none;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.88), rgba(0, 0, 0, 0));
  }
  .open {
    pointer-events: auto;
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 1.6rem;
    padding: 0.7rem 1.1rem;
    border: 0;
    border-radius: 1rem;
    background: transparent;
    color: #fff;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .open:focus {
    background: rgba(255, 255, 255, 0.22);
    box-shadow: 0 0 0 0.22rem #fff;
  }
  img,
  .ph {
    flex: 0 0 auto;
    width: 5rem;
    height: 5rem;
    border-radius: 0.6rem;
    object-fit: cover;
    background: rgba(255, 255, 255, 0.12);
    box-shadow: 0 0.4rem 1.2rem rgba(0, 0, 0, 0.5);
  }
  .txt {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
  }
  .eyebrow {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #7dffc4;
  }
  .t {
    font-size: 1.5rem;
    font-weight: 700;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .a {
    font-weight: 400;
    opacity: 0.7;
  }
  .time {
    font-size: 1.2rem;
    opacity: 0.8;
    font-variant-numeric: tabular-nums;
  }
  .line {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 0.3rem;
    background: rgba(255, 255, 255, 0.18);
  }
  .fill {
    height: 100%;
    background: #7dffc4;
  }
</style>
