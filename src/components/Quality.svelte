<script lang="ts">
  import type { Song } from '../lib/api';
  import { settings } from '../lib/settings';
  import { qualityOf } from '../lib/quality';

  export let song: Song;
  export let sep = false;

  $: q = qualityOf(song, $settings.bitrate);
</script>

{#if q}
  {#if sep}<span class="sep">·</span>{/if}
  <span class="q">
    <i style="background:{q.color};box-shadow:0 0 0.6em {q.color}"></i>{q.label}
  </span>
{/if}

<style>
  .q {
    display: inline-flex;
    align-items: center;
    gap: 0.55em;
    font-size: 0.82em;
    font-weight: 500;
    letter-spacing: 0.04em;
    color: #fff;
    opacity: 0.55;
    white-space: nowrap;
  }
  i {
    flex: none;
    width: 0.55em;
    height: 0.55em;
    border-radius: 50%;
  }
  .sep {
    opacity: 0.35;
    margin: 0 0.1em;
  }
</style>
