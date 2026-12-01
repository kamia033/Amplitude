<script lang="ts">
  import { onMount } from 'svelte';
  import { fly } from 'svelte/transition';
  import { settings, cycleVis } from './lib/settings';
  import { route, goTab, navigate, back } from './lib/router';
  import { moveFocus, hoverFocus, focusNav, focusDock } from './lib/nav';
  import { bgColor, DEFAULT_BG } from './lib/theme';
  import { saverOn, picker, notice } from './lib/ui';
  import PlaylistPicker from './components/PlaylistPicker.svelte';
  import { current, playerError, toggle, pause, resume, next, prev, seekBy } from './lib/player';
  import Login from './components/Login.svelte';
  import TopBar from './components/TopBar.svelte';
  import NowPlayingBar from './components/NowPlayingBar.svelte';
  import Home from './components/Home.svelte';
  import Library from './components/Library.svelte';
  import Detail from './components/Detail.svelte';
  import Artist from './components/Artist.svelte';
  import Search from './components/Search.svelte';
  import Settings from './components/Settings.svelte';
  import NowPlaying from './components/NowPlaying.svelte';
  import Screensaver from './components/Screensaver.svelte';

  $: authed = !!($settings.server && $settings.username && $settings.password);
  $: name = $route.name;

  let timer: ReturnType<typeof setTimeout>;
  let upTimer: ReturnType<typeof setTimeout>;
  let downTimer: ReturnType<typeof setTimeout>;

  function wake() {
    clearTimeout(timer);
    const m = $settings.screensaverMin;
    if (m > 0 && authed) timer = setTimeout(() => ($saverOn = true), m * 60_000);
  }
  $: ($settings.screensaverMin, authed, wake());

  // Tilbake: lukk vindu, gå ett steg tilbake, så til Hjem, og først derfra ut av appen.
  function goBack(exit: boolean) {
    if ($picker) {
      $picker = null;
      return;
    }
    if (back()) return;
    if ($route.name !== 'home') goTab('home');
    else if (exit) window.close();
  }

  $: document.documentElement.classList.toggle('no-anim', !$settings.animations);

  let saverStart = 0;
  $: if ($saverOn) saverStart = Date.now();

  function onKey(e: KeyboardEvent) {
    if ($saverOn) {
      // Ignorer repeterte tastetrykk rett etter at skjermspareren startet.
      if (e.repeat || Date.now() - saverStart < 800) {
        e.preventDefault();
        return;
      }
      $saverOn = false;
      wake();
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    wake();
    if (e.defaultPrevented) return;
    const k = e.keyCode;
    const inInput = (e.target as HTMLElement | null)?.tagName === 'INPUT';
    // Elementer som styrer piltastene selv (fremdriftslinje, scrollende tekst).
    const own = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-own-keys]');
    const ownKeys = own?.getAttribute('data-own-keys') ?? '';
    const canScroll = (dir: 38 | 40) =>
      !!own && ownKeys === 'ud' && (dir === 40 ? own.scrollTop + own.clientHeight < own.scrollHeight - 4 : own.scrollTop > 4);
    switch (k) {
      case 37: case 39:
        if (inInput || ownKeys === 'lr') return;
        moveFocus(k === 37 ? 'left' : 'right');
        break;
      case 38:
        if (canScroll(38)) return;
        // Langt trykk opp hopper til toppmenyen; repeterte hendelser ignoreres.
        if ($settings.longPress) {
          if (e.repeat) break;
          clearTimeout(upTimer);
          upTimer = setTimeout(focusNav, 500);
        }
        moveFocus('up');
        break;
      case 40:
        if (canScroll(40)) return;
        // Langt trykk ned hopper til Spilles nå-stripen.
        if ($settings.longPress) {
          if (e.repeat) break;
          clearTimeout(downTimer);
          downTimer = setTimeout(focusDock, 500);
        }
        moveFocus('down');
        break;
      case 461: // webOS Back
        goBack(true);
        break;
      case 27:
        goBack(false);
        break;
      case 8:
        if (inInput) return;
        goBack(false);
        break;
      case 415: resume(); break;
      case 19: pause(); break;
      case 413: pause(); break;
      case 179: toggle(); break;
      case 417: seekBy(10); break;
      case 412: seekBy(-10); break;
      case 176: next(); break;
      case 177: prev(); break;
      case 403: navigate('nowplaying'); break; // rød
      case 404: goTab('home'); break; // grønn
      case 405: cycleVis(); break; // gul
      case 406: goTab('search'); break; // blå
      default: return;
    }
    e.preventDefault();
  }

  onMount(wake);
</script>

<svelte:window
  on:keydown|capture={onKey}
  on:keyup={(e) => {
    if (e.keyCode === 38) clearTimeout(upTimer);
    if (e.keyCode === 40) clearTimeout(downTimer);
  }}
  on:mousemove={(e) => {
    hoverFocus(e);
    if (!$saverOn) wake();
  }}
  on:mousedown={() => {
    if ($saverOn && Date.now() - saverStart > 800) $saverOn = false;
    wake();
  }}
/>

<div class="bg" style="background-color:{$settings.dynamicBg ? $bgColor : DEFAULT_BG}"></div>
<div class="shade" class:deep={name !== 'nowplaying'}></div>

{#if !authed}
  <Login />
{:else}
  {#if name !== 'nowplaying'}
    <TopBar />
    <main>
      {#key $route.key}
        <div class="screen" in:fly={{ y: 24, duration: 350 }}>
          {#if name === 'home'}<Home />
          {:else if name === 'albums'}<Library kind="albums" />
          {:else if name === 'artists'}<Library kind="artists" />
          {:else if name === 'songs'}<Library kind="songs" />
          {:else if name === 'playlists'}<Library kind="playlists" />
          {:else if name === 'album' && $route.id}<Detail kind="album" id={$route.id} />
          {:else if name === 'playlist' && $route.id}<Detail kind="playlist" id={$route.id} />
          {:else if name === 'artist' && $route.id}<Artist id={$route.id} />
          {:else if name === 'search'}<Search />
          {:else if name === 'settings'}<Settings />
          {/if}
        </div>
      {/key}
    </main>
    {#if $current && $settings.showDock}<NowPlayingBar />{/if}
  {:else}
    <NowPlaying />
  {/if}
{/if}

{#if $playerError}<div class="toast">{$playerError}</div>{/if}
{#if $notice}<div class="toast ok">{$notice}</div>{/if}
{#if $picker}<PlaylistPicker song={$picker} />{/if}
{#if $saverOn}<Screensaver />{/if}

<style>
  .bg {
    position: fixed;
    inset: 0;
    transition: background-color 1.2s ease;
    z-index: 0;
  }
  .shade {
    position: fixed;
    inset: 0;
    z-index: 1;
    background: linear-gradient(to bottom, rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.55));
    transition: background 0.6s;
  }
  .shade.deep {
    background: linear-gradient(to bottom, rgba(0, 0, 0, 0.55), rgba(0, 0, 0, 0.8));
  }
  main {
    position: relative;
    z-index: 2;
    padding: 9.5rem 3.5rem 10rem;
  }
  .toast {
    position: fixed;
    top: 1.8rem;
    right: 2rem;
    z-index: 900;
    max-width: 40rem;
    padding: 1rem 1.6rem;
    border-radius: 0.9rem;
    background: rgba(160, 30, 30, 0.92);
    font-size: 1.2rem;
  }
  .toast.ok {
    top: auto;
    bottom: 11rem;
    background: rgba(20, 110, 80, 0.95);
    font-size: 1.4rem;
    z-index: 900;
  }
</style>
