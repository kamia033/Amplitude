<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { t } from '../lib/i18n';

  export let options: { id: string; label: string }[];
  export let value: string;

  const dispatch = createEventDispatcher<{ change: string }>();
</script>

<div class="sort">
  {#each options as o (o.id)}
    <button data-focus class:on={value === o.id} on:click={() => dispatch('change', o.id)}>{$t(o.label)}</button>
  {/each}
</div>

<style>
  .sort {
    display: flex;
    gap: 0.8rem;
    flex-wrap: wrap;
    padding: 0.4rem 0 1.4rem;
  }
  button {
    border: 0;
    font: inherit;
    font-size: 1.4rem;
    font-weight: 600;
    padding: 0.7rem 1.6rem;
    border-radius: 3rem;
    color: #fff;
    background: rgba(255, 255, 255, 0.1);
    cursor: pointer;
  }
  button.on {
    background: rgba(255, 255, 255, 0.28);
  }
  button:focus {
    background: #fff;
    color: #111;
    transform: scale(1.06);
    box-shadow: none;
  }
</style>
