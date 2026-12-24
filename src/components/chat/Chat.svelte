<script>
  import Message from "./message/Message.svelte";
  import ChatRoom from "./chatRoom/ChatRoom.svelte";
  import socket from "../../socket";
  import { onDestroy, onMount, tick } from "svelte";
  import { push } from "svelte-spa-router";
  import api from "../../apiCalls";
  import { UserObserver, SelectedChatObserver } from "../../stores";

  const firstPage = 20;

  let photoMenuOpen = false;
  let messageText = "";
  let chatRooms = [];
  let chatMessages = [];
  let messageLimit = firstPage;
  let hasMore = false;
  let loaded = false;
  let photos = [];
  let otherGuy = {};
  let error = null;

  $: chatId = $SelectedChatObserver;
  $: currentRoom = chatRooms.find(room => room._id === chatId) || {};
  $: sharedByMe =
    currentRoom.role === "author"
      ? currentRoom.profileShareByAuthor
      : currentRoom.profileShareByResponder;

  const run = async function(action) {
    error = null;
    try {
      await action();
    } catch (err) {
      error = err;
    }
  };

  const scrollToEnd = async function() {
    await tick();
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  };

  const loadRooms = async function() {
    chatRooms = await api.getRooms();
    loaded = true;
  };

  const loadOtherGuy = async function(roomId) {
    const room = chatRooms.find(item => item._id === roomId) || {};
    const shared =
      room.role === "author"
        ? room.profileShareByResponder
        : room.profileShareByAuthor;
    const info = shared ? await api.getRoomSecretInfo(roomId) : {};
    if (roomId === chatId) {
      otherGuy = info;
    }
  };

  const loadMessages = async function(roomId) {
    const messages = await api.getMessages(roomId, messageLimit);
    // The user may have opened another room meanwhile
    if (roomId !== chatId) {
      return;
    }
    hasMore = messages.length === messageLimit;
    const notSavedYet = chatMessages.filter(message => !message._id);
    chatMessages = [...messages.reverse(), ...notSavedYet];
    chatRooms = chatRooms.map(room =>
      room._id === roomId ? { ...room, newMessages: false } : room
    );
    api.refreshNewMessagesCount();
  };

  const openRoom = roomId =>
    run(async () => {
      SelectedChatObserver.set(roomId);
      chatId = roomId;
      otherGuy = {};
      chatMessages = [];
      hasMore = false;
      messageLimit = firstPage;
      await Promise.all([loadMessages(roomId), loadOtherGuy(roomId)]);
      scrollToEnd();
    });

  const loadMoreMessages = () =>
    run(() => {
      messageLimit += 50;
      return loadMessages(chatId);
    });

  const shareProfile = () =>
    run(async () => {
      await api.setProfileShareToTrue(chatId);
      await loadRooms();
    });

  const send = function(content, photo) {
    const sent = {
      content,
      author: $UserObserver._id,
      photo: photo && photo._id,
      photoUrl: photo && photo.imageUrl
    };
    chatMessages = [...chatMessages, sent];
    scrollToEnd();
    socket.emit(
      "message",
      { message: content, roomId: chatId, photo: sent.photo },
      saved => {
        const alreadyLoaded =
          saved && chatMessages.some(message => message._id === saved._id);
        chatMessages = alreadyLoaded
          ? chatMessages.filter(message => message !== sent)
          : chatMessages.map(message =>
              message === sent ? saved || { ...sent, failed: true } : message
            );
      }
    );
  };

  const selectPhoto = function(photo) {
    send("photo", photo);
    photoMenuOpen = false;
  };

  const msg = function() {
    if (messageText.trim() !== "") {
      send(messageText);
    }
    messageText = "";
  };

  const keydown = function(e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      msg();
    }
  };

  const onMessage = function(receivable) {
    if (receivable.roomId !== chatId) {
      run(loadRooms);
      return;
    }
    if (
      receivable.message &&
      !chatMessages.some(message => message._id === receivable._id)
    ) {
      chatMessages = [
        ...chatMessages,
        {
          _id: receivable._id,
          content: receivable.message,
          author: receivable.user,
          photo: receivable.photo,
          photoUrl: receivable.imageUrl,
          postedOn: receivable.postedOn
        }
      ];
      scrollToEnd();
    }
    socket.emit("seen", { roomId: chatId });
  };

  // The other person shared their profile, or this user did it in another tab
  const onRoomUpdated = ({ roomId }) =>
    run(async () => {
      await loadRooms();
      if (roomId === chatId) {
        await loadOtherGuy(roomId);
      }
    });

  // After a lost connection, get what was missed
  const onReconnect = () =>
    run(async () => {
      await loadRooms();
      if (chatId) {
        await loadMessages(chatId);
      }
    });

  const leaveRoom = () =>
    run(async () => {
      await api.leaveRoom(chatId);
      push("/fantasies");
    });

  const openPhotoSearch = () =>
    run(async () => {
      photos = (await api.getUserPhotos(0)).photos;
      photoMenuOpen = true;
    });

  onMount(async () => {
    socket.on("message", onMessage);
    socket.on("roomUpdated", onRoomUpdated);
    socket.io.on("reconnect", onReconnect);
    await run(loadRooms);
    if (chatId) {
      openRoom(chatId);
    }
  });

  onDestroy(() => {
    socket.off("message", onMessage);
    socket.off("roomUpdated", onRoomUpdated);
    socket.io.off("reconnect", onReconnect);
    SelectedChatObserver.set("");
  });
</script>

<style>
  .write {
    background: var(--clr-primary-background);
    box-shadow: 0px 0px 20px 7px var(--clr-primary-background);
    max-height: 15vh;
  }

  .chatWithText {
    position: sticky;
    top: var(--spacing-medium);
    background: var(--clr-primary-background);
    box-shadow: 0px 0px 20px 7px var(--clr-primary-background);
    z-index: -1;
    font-size: 2rem;
  }
  .writingPlace {
    min-width: 30vw;
  }

  .writingPlace:focus {
    box-shadow: inset 0 0 0.5em 0 var(--clr-secondary),
      0 0 0.5em 0 var(--clr-secondary);
    position: relative;
  }
  .messages {
    margin-bottom: calc(var(--spacing-huge) * 5);
  }
  .fixed {
    position: fixed;
    bottom: 15vh;
    left: calc(50%);
    transform: translateX(-50%);
    z-index: 1;
  }
  textarea {
    margin-right: var(--spacing-huge);
    min-height: 100px;
  }

  .firstColumn {
    /* max-width:calc(100% - var(--spacing-huge)*5); */
    /* max-width:100%; */
    flex-grow: 2;
    margin-right: calc(var(--spacing-huge) * 5);
  }

  .loadMore {
    flex-grow: 5;
  }
  .chatsColumnScreen {
    position: fixed;
    width: calc(var(--spacing-huge) * 5);
    right: 0;
    top: 0;
    height: calc(100vh - 5rem);
    overflow: scroll;
    overflow-x: hidden;
    z-index: 0;
    padding: var(--spacing-small);
  }

  .chatsColumnScreen::-webkit-scrollbar-thumb {
    background-color: var(--clr-white);
    outline: none;
  }

  .rowColumn {
    flex-direction: row;
    display: flex;
  }

  .chat {
    padding-left: calc(var(--spacing-huge) * 2);
  }

  .leaveRoom {
    margin-right: var(--spacing-small);
    width: fit-content;
  }
  .buttonSuccess {
    margin-left: var(--spacing-small);
    margin-right: var(--spacing-small);
  }

  .photoSearch {
    height: 60%;
    width: 60%;
    left: 20%;
    top: 20%;
    background: #0c030399;
    z-index: 999999999;
    position: fixed;
    overflow: scroll;
  }

  .photoInList {
    max-height: 80%;
    margin: var(--spacing-medium);
    max-width: 20%;
    cursor: pointer;
  }
  .noPhotos {
    text-align: center;
    margin-left: auto;
    margin-right: auto;
  }

  .buttonRow {
    justify-content: space-around !important;
  }

  .fantasiesLink {
    color: var(--clr-primary);
  }

  h3 {
    margin-left: auto;
    margin-right: auto;
    text-align: center;
  }

  .buttonSecondary {
    font-size: 0.8rem;
  }
  @media only screen and (max-width: 600px) {
    .photoSearch {
      height: 100vh;
      width: 100vw;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
    }

    .buttonSuccess {
      font-size: 0.6rem;
      padding: var(--spacing-small) !important;
    }
    .chat {
      padding-left: 0;
      padding: var(--spacing-huge);
    }
    .chatsColumnScreen {
      left: 0;
      top: 0;
      max-width: fit-content;
    }
    .chatsColumnScreen::-webkit-scrollbar-thumb {
      background-color: var(--clr-primary-background);
      outline: none;
    }
    .fixed {
      left: 0;
      right: 0;
      transform: none;
      padding: 0 var(--spacing-small);
    }
    .writingPlace {
      flex: 1;
      min-width: 0;
    }
    .buttonRow {
      flex-shrink: 0;
    }
    .firstColumn {
      margin-right: 0;
    }
    /* .rowColumn {
      flex-direction: column;
      align-content: center;
    } */
    textarea {
      margin-right: var(--spacing-huge);
      margin-right: 0px;
      margin-bottom: var(--spacing-small);
      padding: var(--spacing-small) !important;
    }
    .messages {
      margin-bottom: calc(var(--spacing-huge) * 4);
      line-height: 1.5rem;
      margin-left: 2rem;
      background: var(--clr-primary-background);
    }
    .chatWithText {
      text-align: center;
    }

    .write {
      margin-bottom: 100px;
    }

    /* .chatsColumnScreen {
      display: none;
    } */
  }
</style>

<div
  class="chat flexRow flexJustifySpaceBetween"
  on:click={() => {
    if (photoMenuOpen) {
      photoMenuOpen = false;
    }
  }}>

  {#if chatId != ''}
    <div class="flexColumn firstColumn">
      <h1 class="chatWithText">
        Чат с
        {#if otherGuy.username}
          <span class="colorSecondary">{otherGuy.username}</span>
        {:else}
          <span class="colorSecondary">Анонимен</span>
        {/if}
      </h1>

      {#if photoMenuOpen}
        <div class="photoSearch">
          {#if photos.length}
            {#each photos as photo}
              <img
                src={photo.imageUrl}
                on:click={() => {
                  selectPhoto(photo);
                }}
                class="photoInList"
                alt="" />
            {/each}
          {:else}
            <h1 class="noPhotos">
              Нямате качени снимки. Качете от профила си.
            </h1>
          {/if}

        </div>
      {/if}
      <div class="messages">

        <div class="flexRow">

          <button on:click={leaveRoom} class="buttonPrimary leaveRoom">
            Излез от стая
          </button>

          {#if hasMore}
            <button
              on:click={loadMoreMessages}
              class="buttonSecondary loadMore">
              Зареди още
            </button>
          {/if}

        </div>
        {#if error}
          <span>{error.message}</span>
        {/if}
        {#each chatMessages as message}
          {#if message.author === $UserObserver._id}
            <Message {otherGuy} {message} me={true} />
          {:else}
            <Message {otherGuy} {message} me={false} />
          {/if}
        {/each}

      </div>

      <div class="write rowColumn flexJustifyCenter fixed">
        <textarea
          on:keydown={keydown}
          bind:value={messageText}
          class="textAreaSecondary writingPlace"
          aria-label="Съобщение" />
        <div class="flexRow buttonRow">
          {#if currentRoom.profileShareByResponder && currentRoom.profileShareByAuthor}
            <button on:click={openPhotoSearch} class="buttonSuccess">
              Сподели снимка
            </button>
          {:else if !sharedByMe}
            <button on:click={shareProfile} class="buttonSuccess">
              Сподели профил
            </button>
          {:else}
            <button class="buttonSecondary">Събеседникът не е разрешил</button>
          {/if}

          <button on:click={msg} class="buttonSuccess">Изпрати</button>
        </div>

      </div>
    </div>
  {/if}
  {#if loaded && chatRooms.length === 0}
    <h3>
      Нямате активни чатове. Започнете такъв от
      <a class="fantasiesLink" href="#/fantasies">Анонимни фантазии</a>
    </h3>
  {/if}
  <div class="flexColumn chatsColumnScreen">

    {#each chatRooms as room}
      <div
        on:click={() => {
          openRoom(room._id);
        }}>
        <ChatRoom {room} />

      </div>
    {/each}

  </div>
</div>
