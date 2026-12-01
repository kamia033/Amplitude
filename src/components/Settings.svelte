<script lang="ts">
  import { onMount } from 'svelte';
  import { settings, type Settings as S, type Vis } from '../lib/settings';
  import { stopAll } from '../lib/player';
  import { focusMain } from '../lib/nav';
  import { t } from '../lib/i18n';

  type BoolKey = {
    [K in keyof S]: S[K] extends boolean ? K : never;
  }[keyof S];

  const savers = [0, 1, 2, 5, 10, 15, 30];
  const bitrates = [0, 96, 128, 192, 320];
  const langs = ['no', 'en'] as const;
  const visuals: Vis[] = ['cover', 'retro', 'eq'];

  const cycle = <T,>(list: readonly T[], v: T): T => list[(list.indexOf(v) + 1) % list.length];
  const flip = (key: BoolKey) => settings.update((s) => ({ ...s, [key]: !s[key] }));

  const groups: { title: string; items: { key: BoolKey; label: string }[] }[] = [
    {
      title: 'secGeneral',
      items: [
        { key: 'longPress', label: 'longPress' },
        { key: 'animations', label: 'anim' },
        { key: 'dynamicBg', label: 'dynBg' },
        { key: 'showClock', label: 'clock' },
        { key: 'scrobble', label: 'scrobble' },
      ],
    },
    {
      title: 'home',
      items: [
        { key: 'homeHero', label: 'hHero' },
        { key: 'homeNewest', label: 'hNewest' },
        { key: 'homeFrequent', label: 'hFrequent' },
        { key: 'homeRecent', label: 'hRecent' },
        { key: 'homeRandom', label: 'hRandom' },
        { key: 'showDock', label: 'dock' },
        { key: 'songActions', label: 'songActions' },
      ],
    },
  ];

  const saverItems: { key: BoolKey; label: string }[] = [
    { key: 'saverLyrics', label: 'saverLyrics' },
    { key: 'saverProgress', label: 'sProgress' },
    { key: 'saverAnnounce', label: 'sAnnounce' },
  ];

  onMount(focusMain);

  function logout() {
    stopAll();
    settings.update((s) => ({ ...s, password: '', cors: 'unknown' }));
  }
</script>

<div class="list">
  <h3>{$t('secGeneral')}</h3>
  <button data-focus on:click={() => settings.update((s) => ({ ...s, lang: cycle(langs, s.lang) }))}>
    <span>{$t('language')}</span><b>{$settings.lang === 'no' ? 'Norsk' : 'English'}</b>
  </button>
  <button data-focus on:click={() => settings.update((s) => ({ ...s, bitrate: cycle(bitrates, s.bitrate) }))}>
    <span>{$t('bitrate')}</span>
    <b>{$settings.bitrate === 0 ? $t('original') : `MP3 ${$settings.bitrate} kbps`}</b>
  </button>
  {#each groups[0].items as it (it.key)}
    <button data-focus on:click={() => flip(it.key)}>
      <span>{$t(it.label)}</span><b>{$settings[it.key] ? $t('on') : $t('off')}</b>
    </button>
  {/each}

  <h3>{$t(groups[1].title)}</h3>
  {#each groups[1].items as it (it.key)}
    <button data-focus on:click={() => flip(it.key)}>
      <span>{$t(it.label)}</span><b>{$settings[it.key] ? $t('on') : $t('off')}</b>
    </button>
  {/each}

  <h3>{$t('nowPlaying')}</h3>
  <button data-focus on:click={() => flip('buttonHints')}>
    <span>{$t('hints')}</span><b>{$settings.buttonHints ? $t('on') : $t('off')}</b>
  </button>
  <button data-focus on:click={() => settings.update((s) => ({ ...s, experimentalViz: !s.experimentalViz, vis: 'cover' }))}>
    <span>{$t('experimental')}</span><b>{$settings.experimentalViz ? $t('on') : $t('off')}</b>
  </button>
  {#if $settings.experimentalViz}
    <button data-focus on:click={() => settings.update((s) => ({ ...s, vis: cycle(visuals, s.vis) }))}>
      <span>{$t('visual')}</span><b>{$t('v_' + $settings.vis)}</b>
    </button>
  {/if}

  <h3>{$t('screensaver')}</h3>
  <button data-focus on:click={() => settings.update((s) => ({ ...s, screensaverMin: cycle(savers, s.screensaverMin) }))}>
    <span>{$t('screensaver')}</span>
    <b>{$settings.screensaverMin === 0 ? $t('off') : `${$settings.screensaverMin} ${$t('min')}`}</b>
  </button>
  {#each saverItems as it (it.key)}
    <button data-focus on:click={() => flip(it.key)}>
      <span>{$t(it.label)}</span><b>{$settings[it.key] ? $t('on') : $t('off')}</b>
    </button>
  {/each}

  <h3>{$t('secAccount')}</h3>
  <div class="info"><span>{$t('server')}</span><b>{$settings.server}</b></div>
  <div class="info"><span>{$t('username')}</span><b>{$settings.username}</b></div>
  <button data-focus class="out" on:click={logout}>{$t('logout')}</button>
</div>

<style>
  .list {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    max-width: 66rem;
    margin: 0 auto;
  }
  h3 {
    margin: 1.8rem 0 0.2rem 0.4rem;
    font-size: 1.2rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    opacity: 0.6;
  }
  h3:first-child {
    margin-top: 0;
  }
  button,
  .info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font: inherit;
    font-size: 1.7rem;
    padding: 1.4rem 2rem;
    border: 0;
    border-radius: 0.9rem;
    background: rgba(255, 255, 255, 0.08);
    color: #fff;
    text-align: left;
  }
  button {
    cursor: pointer;
  }
  button:focus {
    background: rgba(255, 255, 255, 0.24);
    transform: scale(1.02);
  }
  b {
    font-weight: 600;
    opacity: 0.85;
  }
  .info {
    opacity: 0.7;
  }
  .out {
    margin-top: 1.2rem;
    justify-content: center;
    background: rgba(255, 90, 90, 0.3);
  }
</style>
