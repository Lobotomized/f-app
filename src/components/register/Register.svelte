<script>
  import { replace } from "svelte-spa-router";
  import api from "../../apiCalls";

  import Switch from "../general/Switch.svelte";

  let acceptTerms = false;
  let email = "";
  let psevdonim = "";
  let password = "";
  let passwordSecond = "";
  let error = null;
  let loading = false;

  function validateEmail(elementValue) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(elementValue);
  }

  function cleanError() {
    if (error) {
      error = null;
    }
  }

  function findProblem() {
    if (!validateEmail(email)) return "Невалиден имейл";
    if (psevdonim.length < 5) return "Псевдонимът трябва да е поне 5 символа";
    if (password.length < 6) return "Паролата трябва да е поне 6 символа";
    if (password !== passwordSecond) return "Паролите не съвпадат";
    if (!acceptTerms) return "Трябва да имаш навършени 18 години";
    return null;
  }

  const register = async function() {
    if (loading) {
      return;
    }
    const problem = findProblem();
    if (problem) {
      error = new Error(problem);
      return;
    }
    loading = true;
    try {
      await api.register({
        email: email,
        username: psevdonim,
        password: password
      });
      replace("/login");
    } catch (err) {
      error = err;
    }
    loading = false;
  };
</script>

<style>
  /* Small screens */
  @media only screen and (max-width: 600px) {
    .containElement {
      padding-bottom: calc(var(--spacing-huge) * 2) !important;
    }
  }
  .neon-button,
  .neon-button-success {
    font-size: 2em;
    text-align: center;
  }

  .guarantee {
    text-align: center;
    margin-bottom: var(--spacing-huge) !important;
  }
  .flexColumn > * {
    margin-bottom: var(--spacing-medium);
  }
  .flexColumn {
    padding: var(--spacing-large);
  }
</style>

<form on:submit|preventDefault={register} class="containElement flexColumn flexAlignCenter">
  <label
    for="email"
    class={validateEmail(email) && !error ? 'colorSuccess' : 'colorPrimary'}>
    Email
  </label>
  <input
    id="email"
    type="email"
    autocomplete="email"
    bind:value={email}
    on:input={cleanError}
    class={validateEmail(email) && !error ? 'inputSuccess' : 'inputPrimary'} />

  <label
    for="psevdonim"
    class={psevdonim.length > 4 && !error ? 'colorSuccess' : 'colorPrimary'}>
    Псевдоним
  </label>
  <input
    id="psevdonim"
    type="text"
    on:input={cleanError}
    bind:value={psevdonim}
    class={psevdonim.length > 4 && !error ? 'inputSuccess' : 'inputPrimary'} />

  <label
    for="password"
    class={password.length > 5 && password === passwordSecond && !error ? 'colorSuccess' : 'colorPrimary'}>
    Парола
  </label>
  <input
    id="password"
    type="password"
    autocomplete="new-password"
    on:input={cleanError}
    bind:value={password}
    class={password.length > 5 && password === passwordSecond && !error ? 'inputSuccess' : 'inputPrimary'} />

  <label
    for="passwordSecond"
    class={passwordSecond.length > 5 && password === passwordSecond && !error ? 'colorSuccess' : 'colorPrimary'}>
    Повтори паролата
  </label>
  <input
    id="passwordSecond"
    type="password"
    autocomplete="new-password"
    on:input={cleanError}
    bind:value={passwordSecond}
    class={password.length > 5 && password === passwordSecond && !error ? 'inputSuccess' : 'inputPrimary'} />
  <p class={acceptTerms ? 'colorSuccess guarantee' : 'colorPrimary guarantee'}>
    <span class="switch">
      <Switch bind:checked={acceptTerms} on:change={cleanError} />

    </span>
    Гарантирам, че имам навършени 18 години
  </p>
  {#if loading}
    <img style="width:50px" src="/loading.svg" alt="" />
  {/if}
  {#if error}
    <span>{error.message}</span>
  {/if}
  <button
    type="submit"
    class={password.length > 5 && acceptTerms && password === passwordSecond && psevdonim.length > 4 && 
    !error && validateEmail(email) ? 'neon-button-success' : 'neon-button'}>
    Регистрирай се
  </button>

</form>
