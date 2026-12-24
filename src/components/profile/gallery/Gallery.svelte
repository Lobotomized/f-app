<script>
  import { onMount } from "svelte";
  import { UserObserver } from "../../../stores";

  import api from "../../../apiCalls";

  const pageSize = 20;

  let photos = [];
  let hasMore = false;
  let loading = false;
  let error = null;

  const run = async function(action) {
    error = null;
    try {
      await action();
    } catch (err) {
      error = err;
    }
  };

  const loadMore = () =>
    run(async () => {
      const page = (await api.getUserPhotos(photos.length)).photos;
      const known = new Set(photos.map(photo => photo._id));
      photos = [...photos, ...page.filter(photo => !known.has(photo._id))];
      hasMore = page.length === pageSize;
    });

  const onFileSelected = async e => {
    const input = e.target;
    const image = input.files[0];
    if (!image || loading) {
      return;
    }
    const data = new FormData();
    data.append("upload", image);
    loading = true;
    await run(async () => {
      const result = await api.postFile("/upload", data);
      photos = [result.photo, ...photos];
    });
    loading = false;
    // Lets the same file be chosen again
    input.value = "";
  };

  const deletePhoto = photo =>
    run(async () => {
      await api.deletePhoto(photo._id);
      photos = photos.filter(pho => pho._id !== photo._id);
      await api.getMe();
    });

  const setAvatar = photo =>
    run(async () => {
      await api.setAvatar(photo._id);
      await api.getMe();
    });

  onMount(() => {
    loadMore();
    run(() => api.getMe());
  });
</script>

<style>
  .displayBlock {
    display: block;
    margin-left: auto;
    margin-right: auto;
    margin-top: var(--spacing-medium);
  }

  .uploadUi {
    padding: var(--spacing-medium);
    border-radius: var(--spacing-small);
    font-size: 1rem;
    font-weight: bolder;
    cursor: pointer;
    border: solid;
    border-width: var(--spacing-tiny);
    outline: none;

    display: block;

    max-width: 40vw;
    margin: 30px auto 20px;
  }

  .neon-button {
    font-size: 2rem;
    text-align: center;
    margin-top: var(--spacing-medium);
  }
  .invis {
    display: none;
  }

  .span4e {
    margin-top: 10px;
    font-size: 2em;
    cursor: pointer;
  }
  .loadingImage {
    width: 50px;
    color: var(--clr-primary);
  }
  .photoGallery {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
    padding: 30px;
  }

  .photo {
    margin: var(--spacing-medium);
    padding: var(--spacing-medium);
  }

  .photo img {
    border-radius: var(--spacing-small);
    max-width: 100%;
  }

  @media screen and (min-width: 600px) {
    .photoGallery {
      padding: 30px 6rem;
    }
    .photo {
      flex-basis: 100%;
      min-width: 100%;
    }
  }

  .flexRow {
    justify-content: space-around;
  }
  @media screen and (min-width: 992px) {
    .photo {
      flex-basis: 50%;
      min-width: 50%;
    }
  }
  @media screen and (min-width: 1200px) {
    .photo {
      flex-basis: 33%;
      min-width: 33%;
    }
  }
</style>

<div>

  <label class="uploadUi buttonPrimary">
    <input
      type="file"
      accept=".jpg, .jpeg, .png, .gif"
      class="invis"
      on:change={e => onFileSelected(e)} />

    {#if loading}
      <img class="loadingImage" src="/loading.svg" alt="" />
    {:else}
      <span>Натисни ТУК, за да качиш снимка</span>
    {/if}

  </label>

  {#if error}
    <span>{error.message}</span>
  {/if}

  <div class="photoGallery">
    {#each photos as photo}
      <div class="photo {photo._id === $UserObserver.avatar ? 'borderSuccess' : ''}" >
        <img src={photo.imageUrl} class="displayBlock" alt={photo.imageUrl} />
        <div class="flexRow">
          <div
            on:click={() => deletePhoto(photo)}
            class="span4e buttonPrimary">
            ИЗТРИЙ
          </div>

          <div
            on:click={() => setAvatar(photo)}
            class="span4e buttonSuccess">
            СЛОЖИ АВАТАР
          </div>
        </div>

      </div>
    {/each}
  </div>

  {#if hasMore}
    <span on:click={loadMore} class="neon-button">Зареди още</span>
  {/if}

</div>
