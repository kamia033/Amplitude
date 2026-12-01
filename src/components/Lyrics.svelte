<script lang="ts">
  import { tick } from 'svelte';
  import { lyricsData, activeLine, type LyricsData } from '../lib/lyrics';
  import { seek } from '../lib/player';
  import { t } from '../lib/i18n';

  // Valgfri frosset kopi, brukt mens en visning tones ut.
  export let data: LyricsData | null = null;
  export let active: number | null = null;

  let el: HTMLElement;
  const lineEls: HTMLElement[] = [];

  $: src = data ?? $lyricsData;
  $: lines = src.lines;
  $: synced = src.synced;
  $: idx = active ?? $activeLine;
  $: srcId = src.id;

  // Nytt spor: tilbake til toppen.
  $: if (el && srcId) el.scrollTo({ top: 0 });

  $: if (synced && idx >= 0 && el) {
    const i = idx;
    tick().then(() => {
      const target = lineEls[i];
      if (target) el.scrollTo({ top: target.offsetTop - el.clientHeight * 0.36, behavior: 'smooth' });
    });
  }

  function key(e: KeyboardEvent) {
    if (synced) return;
    const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
    if (e.keyCode === 40 && !atEnd) {
      el.scrollBy({ top: el.clientHeight * 0.5, behavior: 'smooth' });
      e.preventDefault();
    } else if (e.keyCode === 38 && el.scrollTop > 4) {
      el.scrollBy({ top: -el.clientHeight * 0.5, behavior: 'smooth' });
      e.preventDefault();
    }
  }
</script>

<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
<div
  class="lyrics"
  role="region"
  class:scroll={!synced}
  bind:this={el}
  tabindex="-1"
  data-focus={synced ? undefined : ''}
  data-own-keys={synced ? undefined : 'ud'}
  on:keydown={key}
>
  {#if lines === null}
    <p class="state">{$t('loading')}</p>
  {:else if lines.length === 0}
    <p class="state">{$t('noLyrics')}</p>
  {:else}
    {#each lines as l, i}
      <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
      <p
        bind:this={lineEls[i]}
        class:on={synced && i === idx}
        class:past={synced && i < idx}
        class:plain={!synced}
        on:click={() => synced && seek(l.start)}
      >{l.value || '♪'}</p>
    {/each}
    <div class="end"></div>
  {/if}
</div>

<style>
  .lyrics {
    position: absolute;
    inset: 0;
    overflow: hidden;
    padding: 6rem 0 0;
    -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 12%, #000 78%, transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0, #000 12%, #000 78%, transparent 100%);
  }
  .lyrics.scroll {
    overflow-y: auto;
  }
  .lyrics:focus {
    box-shadow: none;
  }
  p {
    margin: 0 0 1.8rem;
    max-width: 94%;
    overflow-wrap: anywhere;
    font-size: 3.4rem;
    line-height: 1.25;
    font-weight: 800;
    letter-spacing: -0.01em;
    color: #fff;
    opacity: 0.32;
    transform-origin: left center;
    transition: opacity 0.35s ease, transform 0.35s ease;
    text-shadow: 0 0.2rem 1.2rem rgba(0, 0, 0, 0.25);
  }
  p.past {
    opacity: 0.45;
  }
  p.on {
    opacity: 1;
    transform: scale(1.04);
  }
  p.plain {
    opacity: 0.9;
    font-size: 2.6rem;
    font-weight: 700;
  }
  .state {
    opacity: 0.6;
    font-weight: 600;
    font-size: 2.4rem;
  }
  .end {
    height: 30rem;
  }
</style>
