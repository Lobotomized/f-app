<script>
  import { replace } from "svelte-spa-router";
  import api from "../../apiCalls";
  let email = "";
  let password = "";
  let broken = false;
  let errorMessage = "";
  let loading = false;
  function validateEmail(elementValue) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(elementValue);
  }

  async function login() {
    if (loading) {
      return;
    }
    loading = true;
    try {
      await api.login({
        email: email,
        password: password
      });
      replace("/");
    } catch (err) {
      errorMessage =
        err.message === "Wrong Username or Password"
          ? "Грешен имейл или парола"
          : err.message;
      broken = true;
    }
    loading = false;
  }
</script>

<style>
  .neon-button,
  .neon-button-success {
    font-size: 2em;
    text-align: center;
    margin-top: var(--spacing-huge);
  }

  .flexColumn > * {
    margin-bottom: var(--spacing-medium);
  }
  .flexColumn {
    padding: var(--spacing-large);
  }
</style>

<form on:submit|preventDefault={login} class="flexColumn flexAlignCenter">
  <label
    for="email"
    class={validateEmail(email) && !broken ? 'colorSuccess' : 'colorPrimary'}>
    Email
  </label>
  <input
    id="email"
    type="email"
    autocomplete="email"
    bind:value={email}
    on:input={() => {
      broken = false;
    }}
    class={validateEmail(email) && !broken ? 'inputSuccess' : 'inputPrimary'} />

  <label
    for="password"
    class={password.length > 5 && !broken ? 'colorSuccess' : 'colorPrimary'}>
    Парола
  </label>
  <input
    id="password"
    type="password"
    autocomplete="current-password"
    on:input={() => {
      broken = false;
    }}
    bind:value={password}
    class={password.length > 5 && !broken ? 'inputSuccess' : 'inputPrimary'} />

  {#if broken}
    <span>{errorMessage}</span>
  {/if}

  <div />
  {#if loading}
    <img style="width:50px" src="/loading.svg" alt="" />
  {/if}
  <button
    type="submit"
    class={password.length > 5 && validateEmail(email) && !broken ? 'neon-button-success' : 'neon-button'}>
    Заповядай
  </button>
</form>
