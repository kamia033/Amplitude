<script lang="ts">
  import { onMount, tick } from 'svelte';
  import {
    current, playing, currentTime, duration, shuffle, repeat, queue, index, favorites,
    toggle, next, prev, seek, seekBy, toggleShuffle, cycleRepeat, toggleFav, jump, isFav,
  } from '../lib/player';
  import { coverUrl } from '../lib/api';
  import { settings, cycleVis } from '../lib/settings';
  import { saverOn } from '../lib/ui';
  import { t } from '../lib/i18n';
  import { fmt } from '../lib/util';
  import Icon from './Icon.svelte';
  import Bars from './Bars.svelte';
  import Quality from './Quality.svelte';
  import Lyrics from './Lyrics.svelte';
  import Visualizer from './Visuals.svelte';

  let panel: 'info' | 'queue' | 'lyrics' = 'info';
  // Navn på kontrollen som er valgt, vises under knappene.
  let hint = '';
  function onFocusIn(e: FocusEvent) {
    hint = (e.target as HTMLElement).closest('[data-label]')?.getAttribute('data-label') ?? '';
  }
  let playBtn: HTMLButtonElement;
  let queueEl: HTMLElement | undefined;

  $: mode = $settings.experimentalViz ? $settings.vis : 'cover';
  $: viz = mode !== 'cover' && panel !== 'lyrics';
  $: progress = $duration > 0 ? Math.min(100, ($currentTime / $duration) * 100) : 0;

  onMount(() => playBtn?.focus({ preventScroll: true }));

  function setPanel(p: 'queue' | 'lyrics') {
    panel = panel === p ? 'info' : p;
    if (panel === 'queue') {
      tick().then(() => {
        const cur = queueEl?.querySelector<HTMLElement>('.cur');
        if (!queueEl || !cur) return;
        queueEl.scrollTop = cur.offsetTop - queueEl.clientHeight * 0.3;
        cur.focus({ preventScroll: true });
      });
    }
  }

  // Kø: hele køen (f.eks. albumet) med gjeldende spor markert.
  $: qStart = Math.max(0, $index - 150);
  $: qItems = $queue.slice(qStart, qStart + 400);
  $: sameAlbum = $queue.length > 0 && $queue.every((s) => s.albumId && s.albumId === $queue[0].albumId);
  $: queueTitle = sameAlbum ? $queue[0].album || $t('queue') : $t('queue');

  function barKey(e: KeyboardEvent) {
    if (e.keyCode === 37) { seekBy(-10); e.preventDefault(); }
    else if (e.keyCode === 39) { seekBy(10); e.preventDefault(); }
  }
  function barClick(e: MouseEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    seek(((e.clientX - r.left) / r.width) * $duration);
  }
</script>

<div class="np" class:viz class:lyrmode={panel === 'lyrics'}>
  {#if viz && (mode === 'retro' || mode === 'eq')}<Visualizer {mode} />{/if}

  {#if !$current}
    <p class="empty">{$t('nothing')}</p>
  {:else}
    <div class="main">
      <div class="art">
        {#if $current.coverArt}<img src={coverUrl($current.coverArt, 800)} alt="" />{:else}<div class="ph">♪</div>{/if}
      </div>

      <div class="side">
        <div class="meta">
          <h1>{$current.title}</h1>
          <h2>{$current.artist ?? $t('unknownArtist')}</h2>
          <h3>{$current.album ?? ''}</h3>
          <div class="qrow"><Quality song={$current} /></div>
        </div>

        {#if panel === 'queue'}
          <div class="panel qpanel">
            <div class="qhead">
              <h4>{queueTitle}</h4>
              <span>{$queue.length} {$t('tracks')}</span>
            </div>
            <div class="qscroll" bind:this={queueEl} data-vscroll>
              {#each qItems as s, k (s.id + ':' + (qStart + k))}
                {@const i = qStart + k}
                <button class="q" class:cur={i === $index} data-focus on:click={() => jump(i)}>
                  <span class="qn">{#if i === $index}<Bars active={$playing} size={1.8} />{:else}{i + 1}{/if}</span>
                  {#if s.coverArt}<img src={coverUrl(s.coverArt, 120)} loading="lazy" alt="" />{:else}<span class="qimg"></span>{/if}
                  <span class="qt">{s.title}<small>{s.artist ?? ''}</small></span>
                  <span class="qd">{fmt(s.duration ?? 0)}</span>
                </button>
              {/each}
            </div>
          </div>
        {:else if panel === 'lyrics'}
          <div class="lyrwrap"><Lyrics /></div>
        {/if}

        <div class="bottom">
          <div class="time">
            <span>{fmt($currentTime)}</span>
            <div class="bar" data-focus data-own-keys="lr" tabindex="-1" role="slider" aria-valuenow={Math.round(progress)} on:keydown={barKey} on:click={barClick}>
              <div class="fill" style="width:{progress}%"></div>
            </div>
            <span>{fmt($duration)}</span>
          </div>

          <div class="ctl" role="group" on:focusin={onFocusIn} on:focusout={() => (hint = '')}>
            <div class="row transport">
              <button data-focus data-label={$t('previous')} on:click={prev} aria-label={$t('previous')}><Icon name="prev" size={2.8} /></button>
              <button data-focus class="big" data-label={$playing ? $t('pause') : $t('play')} bind:this={playBtn} on:click={toggle} aria-label="play/pause">
                <Icon name={$playing ? 'pause' : 'play'} size={3.6} />
              </button>
              <button data-focus data-label={$t('next')} on:click={() => next()} aria-label={$t('next')}><Icon name="next" size={2.8} /></button>
            </div>
            <div class="row actions">
              <button data-focus data-label={$t('shuffle')} class:on={$shuffle} on:click={toggleShuffle} aria-label={$t('shuffle')}><Icon name="shuffle" /></button>
              <button data-focus data-label={$t('repeat')} class:on={$repeat !== 'off'} on:click={cycleRepeat} aria-label={$t('repeat')}>
                <Icon name="repeat" />{#if $repeat === 'one'}<i>1</i>{/if}
              </button>
              <button data-focus data-label={$t('favorite')} class:fav={isFav($current, $favorites)} on:click={() => $current && toggleFav($current)} aria-label={$t('favorite')}><Icon name="heart" /></button>
              <button data-focus data-label={$t('lyrics')} class:on={panel === 'lyrics'} on:click={() => setPanel('lyrics')} aria-label={$t('lyrics')}><Icon name="lyrics" /></button>
              <button data-focus data-label={$t('queue')} class:on={panel === 'queue'} on:click={() => setPanel('queue')} aria-label={$t('queue')}><Icon name="queue" /></button>
              {#if $settings.experimentalViz}
                <button data-focus data-label={$t('visual')} class:on={mode !== 'cover'} on:click={cycleVis} aria-label={$t('visual')}><Icon name="visual" /></button>
              {/if}
              <button data-focus data-label={$t('screensaver')} on:click={() => ($saverOn = true)} aria-label={$t('screensaver')}><Icon name="saver" /></button>
            </div>
            {#if $settings.buttonHints}<div class="hint">{hint}</div>{/if}
          </div>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .np {
    position: fixed;
    inset: 0;
    z-index: 5;
  }
  .empty {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-size: 2rem;
    opacity: 0.7;
    margin: 0;
  }
  .main {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    gap: 5rem;
    padding: 3.5rem 5rem;
  }
  .art {
    flex: 0 0 auto;
  }
  .art img,
  .ph {
    display: block;
    width: 38rem;
    height: 38rem;
    border-radius: 1.2rem;
    object-fit: cover;
    background: rgba(255, 255, 255, 0.08);
    box-shadow: 0 2rem 6rem rgba(0, 0, 0, 0.55);
    transition: width 0.4s, height 0.4s;
  }
  .ph {
    display: grid;
    place-items: center;
    font-size: 8rem;
    opacity: 0.4;
  }
  .side {
    flex: 1;
    min-width: 0;
    height: 38rem;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 1.6rem;
  }
  .meta {
    margin-bottom: auto;
    padding-top: 1rem;
  }
  h1 {
    margin: 0;
    font-size: 3.8rem;
    line-height: 1.12;
    letter-spacing: -0.01em;
    text-shadow: 0 0.2rem 1rem rgba(0, 0, 0, 0.4);
  }
  h2 {
    margin: 0.5rem 0 0;
    font-size: 2.4rem;
    font-weight: 500;
    opacity: 0.92;
  }
  h3 {
    margin: 0.3rem 0 0;
    font-size: 1.5rem;
    font-weight: 400;
    opacity: 0.65;
  }
  .panel {
    position: absolute;
    top: 3.5rem;
    right: 5rem;
    bottom: 3.5rem;
    left: calc(5rem + 38rem + 5rem);
    padding: 1rem;
    border-radius: 1.2rem;
    background: #13131b;
    box-shadow: 0 1.4rem 4rem rgba(0, 0, 0, 0.5), inset 0 0 0 0.08rem rgba(255, 255, 255, 0.08);
    overflow-y: auto;
    z-index: 1;
  }
  .viz .panel {
    background: #0e0e14;
  }
  .bottom {
    position: relative;
    z-index: 2;
    margin-top: auto;
  }
  .panel ~ .bottom {
    position: absolute;
    left: calc(5rem + 38rem + 5rem);
    right: 5rem;
    bottom: 3.5rem;
  }
  .panel {
    bottom: 26rem;
  }
  .time {
    display: flex;
    align-items: center;
    gap: 1.2rem;
    font-size: 1.4rem;
    font-variant-numeric: tabular-nums;
    opacity: 0.9;
    margin-bottom: 1.2rem;
  }
  .bar {
    flex: 1;
    height: 0.8rem;
    border-radius: 1rem;
    background: rgba(255, 255, 255, 0.25);
    cursor: pointer;
    position: relative;
  }
  .bar:focus {
    box-shadow: 0 0 0 0.3rem rgba(255, 255, 255, 0.6);
  }
  .fill {
    height: 100%;
    border-radius: 1rem;
    background: #fff;
  }
  .ctl {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
  }
  .ctl .row {
    display: flex;
    align-items: center;
  }
  .hint {
    height: 1.8rem;
    text-align: center;
    font-size: 1.4rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    opacity: 0.85;
  }
  .qrow {
    margin-top: 0.9rem;
    font-size: 1.2rem;
  }
  .ctl .transport {
    justify-content: center;
    gap: 3.2rem;
  }
  .ctl .actions {
    justify-content: space-between;
  }
  .ctl button {
    position: relative;
    display: grid;
    place-items: center;
    width: 5.4rem;
    height: 5.4rem;
    padding: 0;
    border: 0;
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
    border-radius: 50%;
    cursor: pointer;
    opacity: 0.9;
  }
  .ctl .transport button {
    width: 6rem;
    height: 6rem;
    background: transparent;
  }
  .ctl button.on {
    color: #7dffc4;
    opacity: 1;
  }
  .ctl button.fav {
    color: #ff5c8a;
    opacity: 1;
  }
  .ctl .transport button.big {
    width: 7.6rem;
    height: 7.6rem;
    background: linear-gradient(135deg, #a6ffdc, #3fd9a0);
    color: #0b1f17;
    opacity: 1;
    box-shadow: 0 0.6rem 2rem rgba(63, 217, 160, 0.35);
  }
  .ctl button:focus {
    background: #fff;
    color: #111;
    opacity: 1;
    transform: scale(1.12);
    box-shadow: none;
  }
  .ctl .transport button.big:focus {
    background: #fff;
    color: #0b1f17;
    transform: scale(1.16);
    box-shadow: 0 0 0 0.45rem #3fd9a0, 0 0 4rem rgba(125, 255, 196, 0.7);
  }
  .ctl i {
    position: absolute;
    right: 1.1rem;
    top: 1rem;
    font-size: 1rem;
    font-style: normal;
    font-weight: 700;
  }
  /* Visualiseringsmodus: liten cover og info nederst. */
  .viz .main {
    align-items: flex-end;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.65), transparent 45%);
  }
  .viz .art img,
  .viz .ph {
    width: 13rem;
    height: 13rem;
  }
  .viz .side {
    height: auto;
    gap: 1rem;
    justify-content: flex-end;
  }
  .viz .meta {
    margin: 0;
    padding: 0;
  }
  .viz h1 {
    font-size: 2.2rem;
  }
  .viz h2 {
    font-size: 1.5rem;
    margin-top: 0.2rem;
  }
  .viz h3 {
    display: none;
  }
  .viz .panel {
    left: auto;
    width: 48rem;
    bottom: 31rem;
  }
  .viz .panel ~ .bottom {
    position: relative;
    left: auto;
    right: auto;
    bottom: auto;
  }
  .viz .time {
    margin-bottom: 0.2rem;
  }
  .viz .ctl button {
    width: 4.4rem;
    height: 4.4rem;
  }
  .viz .ctl .transport button {
    width: 4.8rem;
    height: 4.8rem;
  }
  .viz .ctl .transport button.big {
    width: 5.8rem;
    height: 5.8rem;
  }
  .viz .ctl {
    gap: 0.6rem;
  }
  .q {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 1.4rem;
    padding: 0.7rem 1.4rem 0.7rem 0.8rem;
    border: 0;
    border-radius: 0.9rem;
    background: transparent;
    color: #fff;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }
  .q:focus {
    background: #fff;
    color: #111;
    transform: scale(1.02);
    box-shadow: 0 0.6rem 2rem rgba(0, 0, 0, 0.4);
  }
  .q.cur {
    background: rgba(125, 255, 196, 0.14);
    box-shadow: inset 0.3rem 0 0 #7dffc4;
  }
  .q.cur:focus {
    background: #fff;
    box-shadow: 0 0.6rem 2rem rgba(0, 0, 0, 0.4);
  }
  .q.cur:not(:focus) .qt {
    color: #7dffc4;
  }
  .q img,
  .qimg {
    flex: 0 0 auto;
    width: 5.2rem;
    height: 5.2rem;
    border-radius: 0.5rem;
    object-fit: cover;
    background: rgba(255, 255, 255, 0.12);
  }
  .qn {
    flex: 0 0 2.6rem;
    display: grid;
    place-items: center;
    font-size: 1.3rem;
    font-variant-numeric: tabular-nums;
    opacity: 0.55;
  }
  .q.cur .qn {
    opacity: 1;
    color: #7dffc4;
  }
  .q:focus .qn {
    color: #111;
  }
  .qt {
    flex: 1;
    min-width: 0;
    font-size: 1.6rem;
    font-weight: 600;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .qt small {
    font-weight: 400;
    opacity: 0.65;
    font-size: 1.2rem;
  }
  .qd {
    opacity: 0.6;
    font-size: 1.2rem;
    font-variant-numeric: tabular-nums;
  }
  .qpanel {
    padding: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .qhead {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 1.6rem 2.2rem 0.8rem;
  }
  .qhead h4 {
    margin: 0;
    font-size: 2.2rem;
    font-weight: 800;
  }
  .qhead span {
    font-size: 1.2rem;
    opacity: 0.65;
  }
  .qscroll {
    position: relative;
    flex: 1;
    overflow-y: auto;
    padding: 0 1.2rem 2rem;
    -webkit-mask-image: linear-gradient(to bottom, #000 0, #000 88%, transparent 100%);
    mask-image: linear-gradient(to bottom, #000 0, #000 88%, transparent 100%);
  }
  .lyrmode .main {
    align-items: flex-start;
  }
  .lyrmode .art img,
  .lyrmode .ph {
    width: 26rem;
    height: 26rem;
  }
  .lyrmode .meta {
    position: absolute;
    left: 5rem;
    top: 31.3rem;
    width: 26rem;
    margin: 0;
    padding: 0;
  }
  .lyrmode h1 {
    font-size: 2.3rem;
  }
  .lyrmode h2 {
    font-size: 1.6rem;
  }
  .lyrmode h3 {
    display: none;
  }
  .lyrwrap {
    position: absolute;
    top: 0;
    bottom: 26rem;
    left: 36rem;
    right: 5rem;
  }
  .lyrwrap ~ .bottom {
    position: absolute;
    left: 36rem;
    right: 5rem;
    bottom: 3.5rem;
  }
</style>
