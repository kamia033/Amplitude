<script lang="ts">
  export let title: string;
</script>

<section data-scroll-ref>
  <h2>{title}</h2>
  <div class="row" data-hscroll><slot /></div>
</section>

<style>
  section {
    margin-bottom: 2.4rem;
  }
  h2 {
    margin: 0 0 0.6rem 0.2rem;
    font-size: 2.1rem;
    font-weight: 700;
    letter-spacing: -0.01em;
  }
  .row {
    display: flex;
    gap: 1.6rem;
    overflow-x: auto;
    padding: 1.4rem 3.5rem 2rem;
    margin: 0 -3.5rem;
    scroll-padding: 0 4rem;
  }
</style>
