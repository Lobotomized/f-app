<script>
  import { onMount } from "svelte";
  import { push } from "svelte-spa-router";
  import { SelectedChatObserver } from "../../stores";

  import api from "../../apiCalls";

  const pageSize = 5;

  let fantasies = [];
  let hasMore = false;
  let loaded = false;
  let busy = false;
  let error = null;

  // One action at a time, so a double click does not load or start anything twice
  const run = async function(action) {
    if (busy) {
      return;
    }
    busy = true;
    error = null;
    try {
      await action();
    } catch (err) {
      error = err;
    }
    busy = false;
  };

  const loadMore = () =>
    run(async () => {
      const page = await api.getFantasies(fantasies.length);
      // A fantasy posted meanwhile moves the pages, so some may come again
      const known = new Set(fantasies.map(fantasy => fantasy._id));
      fantasies = [...fantasies, ...page.filter(item => !known.has(item._id))];
      hasMore = page.length === pageSize;
      loaded = true;
    });

  const startChat = fantasy =>
    run(async () => {
      const chatRoom = await api.createRoomFromPostId(fantasy._id);
      SelectedChatObserver.set(chatRoom._id);
      push("/chats");
    });

  onMount(loadMore);
</script>

<style>
  .flexColumn {
    padding: 0 var(--spacing-huge);
  }
  .flexColumn > * {
    max-width: 50%;
    margin-left: auto;
    margin-right: auto;
  }
  button {
    margin-top: var(--spacing-huge);
  }
  .neon-button {
    font-size: 2rem;
    text-align: center;
    margin-bottom: 7rem;
  }
  p {
    text-align: center;
    width: 50%;
  }
  .chatWithText {
    top: var(--spacing-medium);
    background: var(--clr-primary-background);
    box-shadow: 0px 0px 20px 7px var(--clr-primary-background);
    font-size: 2rem;
  }

  @media only screen and (max-width: 600px) {
    .flexColumn {
      padding-bottom: 200px;
    }
    .flexColumn > * {
      margin-left: 0;
      margin-right: 0;
      max-width: 100%;
    }

    .singleFantasy {
      width: 100%;
    }
  }
</style>

<div class="flexColumn">
  <h1 class="chatWithText">
    Анонимни
    <span class="colorSecondary">фантазии</span>
  </h1>
  {#each fantasies as fantasy}
    <p class="singleFantasy">
      {fantasy.content}
      <br />
      <button
        on:click={() => {
          startChat(fantasy);
        }}
        class="buttonSecondary">
        Започни чат
      </button>
    </p>
  {/each}
  {#if error}
    <span>{error.message}</span>
  {/if}
  {#if hasMore}
    <span on:click={loadMore} class="neon-button">Зареди още</span>
  {:else if loaded && fantasies.length === 0}
    <h3 style="text-align:left;">
      Започнали сте разговор за всяка анонимна фантазия. Изчакайте или споделете
      своя.
    </h3>
  {/if}
</div>
