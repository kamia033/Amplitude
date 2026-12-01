<script lang="ts">
  export let active = true;
  export let size = 2;
</script>

<span class="bars" class:active style="--s:{size}rem"><i></i><i></i><i></i><i></i></span>

<style>
  .bars {
    display: inline-flex;
    align-items: flex-end;
    gap: 0.14em;
    width: var(--s);
    height: var(--s);
    font-size: var(--s);
  }
  i {
    flex: 1;
    height: 100%;
    background: currentColor;
    border-radius: 0.1em;
    transform: scaleY(0.35);
    transform-origin: bottom;
  }
  .active i {
    animation: eq 0.9s ease-in-out infinite alternate;
  }
  .active i:nth-child(2) { animation-duration: 0.7s; animation-delay: -0.3s; }
  .active i:nth-child(3) { animation-duration: 1.1s; animation-delay: -0.6s; }
  .active i:nth-child(4) { animation-duration: 0.8s; animation-delay: -0.2s; }
  @keyframes eq {
    from { transform: scaleY(0.2); }
    to { transform: scaleY(1); }
  }
</style>
