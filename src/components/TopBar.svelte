<script lang="ts">
  import { onMount } from 'svelte';
  import { route, goTab, navigate, TABS } from '../lib/router';
  import { t } from '../lib/i18n';
  import { settings } from '../lib/settings';
  import { current, playing } from '../lib/player';
  import Bars from './Bars.svelte';

  let clock = '';
  const tick = () => (clock = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  onMount(() => {
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  });
</script>

<nav>
  <div class="logo">
    <svg viewBox="0 0 24 24" width="36" height="36" fill="#7dffc4"><rect x="2" y="9" width="3.5" height="6" rx="1.7" /><rect x="7.5" y="4" width="3.5" height="16" rx="1.7" /><rect x="13" y="7" width="3.5" height="10" rx="1.7" /><rect x="18.5" y="10" width="3.5" height="4" rx="1.7" /></svg>
    <span>Amplitude</span>
  </div>
  {#if $settings.showClock}<div class="clock">{clock}</div>{/if}
  {#if $current}
    <button class="np" class:live={$playing} data-focus on:click={() => navigate('nowplaying')} aria-label={$t('nowPlaying')}>
      <Bars active={$playing} size={2.2} />
    </button>
  {/if}
  <div class="pill">
    {#each TABS as name}
      <button
        data-focus
        class:on={$route.name === name || (name === 'albums' && ($route.name === 'album' || $route.name === 'artist')) || (name === 'playlists' && $route.name === 'playlist')}
        on:click={() => goTab(name)}>{$t(name)}</button
      >
    {/each}
  </div>
</nav>

<style>
  nav {
    position: fixed;
    top: 2rem;
    left: 0;
    right: 0;
    z-index: 50;
    display: flex;
    justify-content: center;
    pointer-events: none;
  }
  .logo,
  .clock {
    position: absolute;
    top: 0.5rem;
    display: flex;
    align-items: center;
    gap: 0.8rem;
    font-size: 1.7rem;
    font-weight: 700;
    letter-spacing: 0.02em;
  }
  .logo {
    left: 3.5rem;
  }
  .clock {
    right: 3.5rem;
    font-weight: 500;
    opacity: 0.85;
    font-variant-numeric: tabular-nums;
  }
  .np {
    position: absolute;
    top: 0;
    right: 11rem;
    width: 4.8rem;
    height: 4.8rem;
    padding: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    pointer-events: auto;
    background: rgba(0, 0, 0, 0.55);
    color: #7dffc4;
    opacity: 1;
  }
  .np.live {
    background: rgba(125, 255, 196, 0.22);
  }
  .np:focus {
    background: #7dffc4;
    color: #111;
  }
  .pill {
    pointer-events: auto;
    display: flex;
    gap: 0.3rem;
    padding: 0.4rem;
    border-radius: 3rem;
    background: rgba(0, 0, 0, 0.55);
  }
  button {
    border: 0;
    background: transparent;
    color: #fff;
    font: inherit;
    font-size: 1.45rem;
    font-weight: 600;
    padding: 0.75rem 1.6rem;
    border-radius: 3rem;
    cursor: pointer;
    opacity: 0.75;
  }
  button.on {
    background: rgba(255, 255, 255, 0.2);
    opacity: 1;
  }
  button:focus {
    background: #fff;
    color: #111;
    opacity: 1;
    transform: scale(1.06);
    box-shadow: none;
  }
</style>
