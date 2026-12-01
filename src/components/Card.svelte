<script lang="ts">
  import { coverUrl } from '../lib/api';

  export let title = '';
  export let subtitle = '';
  export let cover: string | undefined = undefined;
  export let round = false;
</script>

<button class="card" data-focus on:click>
  <div class="img" class:round>
    {#if cover}
      <img loading="lazy" src={coverUrl(cover, 300)} alt="" />
    {:else}
      <div class="ph">♪</div>
    {/if}
  </div>
  <div class="t">{title}</div>
  <div class="s">{subtitle}</div>
</button>

<style>
  .card {
    flex: 0 0 auto;
    width: 15rem;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
    font: inherit;
    border-radius: 0.9rem;
  }
  .card:focus {
    transform: scale(1.08);
    box-shadow: none;
  }
  .card:focus .img {
    box-shadow: 0 0 0 0.25rem #fff, 0 1rem 2.5rem rgba(0, 0, 0, 0.55);
  }
  .img {
    width: 15rem;
    height: 15rem;
    border-radius: 0.9rem;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.08);
    transition: box-shadow 0.2s;
  }
  .img.round {
    border-radius: 50%;
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .ph {
    height: 100%;
    display: grid;
    place-items: center;
    font-size: 4rem;
    opacity: 0.4;
  }
  .t {
    margin-top: 0.8rem;
    font-size: 1.35rem;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .s {
    font-size: 1.15rem;
    opacity: 0.65;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-height: 1.5rem;
  }
</style>
