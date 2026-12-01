<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { get } from 'svelte/store';
  import { albumList, type Album } from '../lib/api';
  import { navigate, route, saveScreen, screenCache } from '../lib/router';
  import { focusMain } from '../lib/nav';
  import { settings } from '../lib/settings';
  import { t } from '../lib/i18n';
  import Card from './Card.svelte';
  import Row from './Row.svelte';
  import NowPlayingHero from './NowPlayingHero.svelte';

  const kinds = ['newest', 'frequent', 'recent', 'random'] as const;
  const enabledKey = {
    newest: 'homeNewest',
    frequent: 'homeFrequent',
    recent: 'homeRecent',
    random: 'homeRandom',
  } as const;
  const key = get(route).key;
  const cached = screenCache.get(key) as Record<string, Album[]> | undefined;
  let rows: Record<string, Album[]> = cached ?? {};
  let loading = !cached;
  let error = '';

  async function load() {
    loading = true;
    error = '';
    const ks = kinds.filter((k) => get(settings)[enabledKey[k]]);
    const res = await Promise.allSettled(ks.map((k) => albumList(k, 20)));
    const fail = res.find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
    if (fail && res.every((r) => r.status === 'rejected')) error = (fail.reason as Error).message;
    ks.forEach((k, i) => {
      const r = res[i];
      rows[k] = r.status === 'fulfilled' ? r.value : [];
    });
    rows = rows;
    loading = false;
    await tick();
    focusMain('main .hero [data-focus]');
  }

  onMount(() => {
    if (cached) tick().then(() => focusMain('main .hero [data-focus]'));
    else load();
  });
  onDestroy(() => {
    if (!loading && !error) saveScreen(key, rows);
  });
</script>

{#if $settings.homeHero}<NowPlayingHero />{/if}

{#if loading}
  <p class="msg">{$t('loading')}</p>
{:else if error}
  <p class="msg">{error}</p>
  <button data-focus class="retry" on:click={load}>{$t('retry')}</button>
{:else}
  {#each kinds as k}
    {#if $settings[enabledKey[k]] && rows[k]?.length}
      <Row title={$t(k)}>
        {#each rows[k] as a (a.id)}
          <Card title={a.name} subtitle={a.artist ?? ''} cover={a.coverArt} on:click={() => navigate('album', a.id)} />
        {/each}
      </Row>
    {/if}
  {/each}
{/if}

<style>
  .msg {
    font-size: 1.5rem;
    opacity: 0.8;
  }
  .retry {
    font: inherit;
    font-size: 1.3rem;
    padding: 0.8rem 1.6rem;
    border-radius: 0.8rem;
    border: 0;
    cursor: pointer;
  }
</style>
