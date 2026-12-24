<script>
  import Chat from "./components/chat/Chat.svelte";
  import Register from "./components/register/Register.svelte";
  import Fantasies from "./components/fantasies/Fantasies.svelte";
  import Landing from "./components/landing/Landing.svelte";
  import Navbar from "./components/Navbar/Navbar.svelte";
  import NavbarUnlogged from "./components/navbarunlogged/NavbarUnlogged.svelte";
  import Profile from "./components/profile/Profile.svelte";
  import Write from "./components/write/Write.svelte";
  import { onDestroy } from "svelte";
  import Router from "svelte-spa-router";
  import Login from "./components/login/Login.svelte";
  import { SelectedChatObserver, UserObserver } from "./stores";
  import socket from "./socket";
  import api from "./apiCalls";

  $: user = $UserObserver;
  $: userId = user?._id;
  $: startSession(userId);

  // Runs on load, login and logout
  const startSession = function(id) {
    socket.disconnect();
    if (id) {
      socket.connect();
    }
  };

  // Also covers messages that arrived while the connection was down
  const onConnect = () => api.refreshNewMessagesCount();

  const onMessage = receivable => {
    if (receivable.roomId !== $SelectedChatObserver) {
      api.refreshNewMessagesCount();
    }
  };

  socket.on("connect", onConnect);
  socket.on("message", onMessage);

  onDestroy(() => {
    socket.off("connect", onConnect);
    socket.off("message", onMessage);
    socket.disconnect();
  });
</script>

<style>
  /* width */
  ::-webkit-scrollbar {
    width: 10px;
  }

  /* Track */
  ::-webkit-scrollbar-track {
    background: #f1f1f1;
  }

  /* Handle */
  ::-webkit-scrollbar-thumb {
    background: red;
  }

  /* Handle on hover */
  ::-webkit-scrollbar-thumb:hover {
    background: #555;
  }

  .container {
    margin-left: auto;
    margin-right: auto;
  }

  @media only screen and (max-width: 600px) {
    .container {
      margin-left: auto;
      margin-right: auto;
      /* padding: var(--spacing-huge); */
    }
  }
</style>

<main>
  {#if user?.email}
    <Navbar />
  {:else}
    <NavbarUnlogged />
  {/if}
  <div class="container">
    {#if user?.email}
    <Router
      routes={{ '/write': Write, '/profile': Profile, '/': Fantasies,  '/chat': Chat, '/chats': Chat, '/fantasies': Fantasies, '*': Fantasies }} />
    {:else}
        <Router
       routes={{  '/': Landing,  '/register': Register,  '/login': Login, '*': Landing }} />
    {/if}
    

  </div>


</main>
