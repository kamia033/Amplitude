<script lang="ts">
  import { onDestroy } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut, cubicInOut } from 'svelte/easing';
  import { current, playing, currentTime, duration } from '../lib/player';
  import { coverUrl, type Song } from '../lib/api';
  import { lyricsData, activeLine, type LyricsData } from '../lib/lyrics';
  import { settings } from '../lib/settings';
  import { accentColor } from '../lib/theme';
  import { t } from '../lib/i18n';
  import Lyrics from './Lyrics.svelte';
  import Bars from './Bars.svelte';
  import Icon from './Icon.svelte';
  import Quality from './Quality.svelte';

  const SHOW_MS = 8500;
  const OUT_MS = 1300;
  const FADE_MS = 1200;

  $: lines = $lyricsData.lines;
  // Siste gyldige tekst for gjeldende sang. Holdes fast når sangen byttes, så
  // teksten som tones ut ikke skifter innhold underveis.
  let snap: { data: LyricsData; active: number } = { data: $lyricsData, active: -1 };
  $: if ($lyricsData.lines !== null && $lyricsData.id === $current?.id) {
    snap = { data: $lyricsData, active: $activeLine };
  }
  // Beholder forrige avgjørelse mens tekster for en ny sang lastes.
  let ready = false;
  $: if (lines !== null) ready = $settings.saverLyrics && $lyricsData.synced && lines.length > 0;
  // Pauset: ingen tekst, men den vandrende visningen med pause-markering.
  $: lyricMode = ready && $playing;

  $: pct = $duration > 0 ? Math.min(1, $currentTime / $duration) : 0;

  let announce: Song | null = null;
  // Holder resten av skjermen tom til sangbytte-kortet er helt borte.
  let blocking = false;
  let count = 0;
  let lastId = $current?.id;
  let timer: ReturnType<typeof setTimeout>;
  let blockTimer: ReturnType<typeof setTimeout>;
  $: if ($current && $current.id !== lastId) {
    lastId = $current.id;
    if ($settings.saverAnnounce) {
      announce = $current;
      blocking = true;
      count++;
      clearTimeout(timer);
      clearTimeout(blockTimer);
      timer = setTimeout(() => (announce = null), SHOW_MS);
      blockTimer = setTimeout(() => (blocking = false), SHOW_MS + OUT_MS + 300);
    }
  }
  onDestroy(() => {
    clearTimeout(timer);
    clearTimeout(blockTimer);
  });

  $: view = blocking ? 'none' : lyricMode ? 'lyrics' : 'box';
</script>

<div class="saver" style="--c:{$accentColor}">
  {#if view === 'lyrics'}
    <div class="static" transition:fade={{ duration: FADE_MS, easing: cubicInOut }}>
      <Lyrics data={snap.data} active={snap.active} />
    </div>
  {:else if view === 'box'}
    <div class="wander" transition:fade={{ duration: FADE_MS, easing: cubicInOut }}>
      <div class="px">
        <div class="py">
          <div class="box" class:paused={!$playing}>
            {#if $current}
              {#key $current.id}
                <div class="head" in:fade={{ duration: 1200 }}>
                  {#if $current.coverArt}<img src={coverUrl($current.coverArt, 300)} alt="" />{/if}
                  <div class="txt">
                    {#if !$playing}
                      <div class="pause"><Icon name="pause" size={1.6} />{$t('paused')}</div>
                    {/if}
                    <div class="t">{$current.title}</div>
                    <div class="a">{$current.artist ?? ''}</div>
                  </div>
                </div>
              {/key}
            {:else}
              <div class="txt"><div class="t">Amplitude</div></div>
            {/if}
          </div>
        </div>
      </div>
    </div>
  {/if}

  {#if $settings.saverProgress && $playing && $duration > 0 && view !== 'none'}
    {#key $current?.id}
      <div class="track" in:fade={{ duration: 1200 }} out:fade={{ duration: 500 }}>
        <div class="mark" style="left:{pct * 100}%"></div>
      </div>
    {/key}
  {/if}

  {#if announce}
    {#key announce.id}
      <div class="wrap" style="--shift:{count % 2 ? -8 : 8}rem">
        <div
          class="announce"
          in:fly|global={{ y: 24, duration: 1500, delay: FADE_MS + 100, easing: cubicOut }}
          out:fade|global={{ duration: OUT_MS, easing: cubicInOut }}
        >
          {#if announce.coverArt}<img src={coverUrl(announce.coverArt, 400)} alt="" />{/if}
          <div class="atxt">
            <div class="eyebrow">
              <Bars active size={1.6} />{$t('nowPlaying')}<Quality song={announce} sep />
            </div>
            <div class="at">{announce.title}</div>
            <div class="aa">{announce.artist ?? ''}{announce.album ? ' · ' + announce.album : ''}</div>
          </div>
        </div>
      </div>
    {/key}
  {/if}
</div>

<style>
  .saver {
    position: fixed;
    inset: 0;
    background: #000;
    z-index: 1000;
    overflow: hidden;
  }
  .wander {
    position: absolute;
    inset: 0;
  }
  .px {
    position: absolute;
    top: 4rem;
    bottom: 4rem;
    width: fit-content;
    animation: mx 83s linear infinite alternate;
  }
  .py {
    position: absolute;
    width: max-content;
    animation: my 57s linear infinite alternate;
  }
  .box {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2rem;
    opacity: 0.6;
    max-width: 52rem;
  }
  .box.paused {
    opacity: 0.5;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 1.6rem;
  }
  .static {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 14rem;
    right: 14rem;
    opacity: 0.8;
  }
  img {
    width: 10rem;
    height: 10rem;
    border-radius: 0.8rem;
    object-fit: cover;
  }
  .t {
    font-size: 2rem;
    font-weight: 700;
  }
  .a {
    font-size: 1.5rem;
    opacity: 0.75;
  }
  .pause {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 0.4rem;
    font-size: 1.2rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--c);
  }

  /* Fremdrift: en liten strek som glir fra venstre til høyre over sangens varighet. */
  .track {
    position: absolute;
    left: 8rem;
    right: 8rem;
    bottom: 6rem;
    height: 0;
    pointer-events: none;
  }
  .mark {
    position: absolute;
    top: -0.25rem;
    width: 7rem;
    height: 0.5rem;
    margin-left: -3.5rem;
    border-radius: 1rem;
    background: var(--c);
    opacity: 0.7;
    transition: left 0.6s linear;
  }

  /* Sangbytte: bredt kort midt på skjermen, flyttes litt opp eller ned for hver sang. */
  .wrap {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    padding: 0 10rem;
    pointer-events: none;
  }
  .announce {
    flex: 1;
    min-width: 0;
    margin-top: var(--shift);
    display: flex;
    align-items: center;
    gap: 3rem;
    padding: 2.4rem 3.4rem 2.4rem 2.4rem;
    border-radius: 2rem;
    background: rgba(255, 255, 255, 0.07);
    opacity: 0.88;
  }
  .announce img {
    width: 15rem;
    height: 15rem;
    flex: 0 0 auto;
    border-radius: 1.2rem;
  }
  .atxt {
    flex: 1;
    min-width: 0;
  }
  .eyebrow {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    font-size: 1.5rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--c);
  }
  .at {
    margin-top: 0.8rem;
    font-size: 4.2rem;
    line-height: 1.12;
    font-weight: 800;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .aa {
    margin-top: 0.6rem;
    font-size: 2.2rem;
    opacity: 0.7;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  @keyframes mx {
    from { left: 4rem; transform: translateX(0); }
    to { left: calc(100vw - 4rem); transform: translateX(-100%); }
  }
  @keyframes my {
    from { top: 0; transform: translateY(0); }
    to { top: 100%; transform: translateY(-100%); }
  }
</style>
