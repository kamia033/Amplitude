<script lang="ts">
  import { onMount } from 'svelte';
  import { settings } from '../lib/settings';
  import { ping } from '../lib/api';
  import { t } from '../lib/i18n';
  import { focusMain } from '../lib/nav';

  let server = $settings.server;
  let username = $settings.username;
  let password = $settings.password;
  let busy = false;
  let error = '';

  onMount(focusMain);

  async function submit() {
    if (!server || !username) return;
    let s = server.trim();
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    const prev = $settings;
    settings.update((x) => ({ ...x, server: s, username: username.trim(), password, cors: 'unknown' }));
    busy = true;
    error = '';
    try {
      await ping();
    } catch (e) {
      settings.set(prev);
      error = `${$t('loginFailed')}: ${(e as Error).message}`;
    }
    busy = false;
  }
</script>

<form class="login" on:submit|preventDefault={submit}>
  <h1>Amplitude</h1>
  <label>
    <span>{$t('server')}</span>
    <input data-focus bind:value={server} placeholder={$t('serverHint')} autocapitalize="off" autocomplete="off" />
  </label>
  <label>
    <span>{$t('username')}</span>
    <input data-focus bind:value={username} autocapitalize="off" autocomplete="off" />
  </label>
  <label>
    <span>{$t('password')}</span>
    <input data-focus type="password" bind:value={password} />
  </label>
  {#if error}<p class="err">{error}</p>{/if}
  <button data-focus type="submit" disabled={busy}>{busy ? $t('connecting') : $t('login')}</button>
</form>

<style>
  .login {
    position: fixed;
    inset: 0;
    margin: auto;
    width: 48rem;
    height: fit-content;
    padding: 3rem;
    border-radius: 1.6rem;
    background: rgba(0, 0, 0, 0.55);
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
    z-index: 10;
  }
  h1 {
    margin: 0 0 1rem;
    font-size: 3rem;
    text-align: center;
    letter-spacing: 0.05em;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    font-size: 1.1rem;
    opacity: 0.9;
  }
  input {
    font: inherit;
    font-size: 1.6rem;
    padding: 1rem 1.2rem;
    border-radius: 0.7rem;
    border: 0;
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
  }
  input:focus {
    background: rgba(255, 255, 255, 0.22);
  }
  button {
    margin-top: 0.8rem;
    font: inherit;
    font-size: 1.4rem;
    font-weight: 700;
    padding: 1rem;
    border-radius: 0.8rem;
    border: 0;
    background: #fff;
    color: #111;
    cursor: pointer;
  }
  button:focus {
    transform: scale(1.04);
  }
  .err {
    margin: 0;
    color: #ff8f8f;
    font-size: 1.1rem;
  }
</style>
