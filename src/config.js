// The production bundle is also served by the backend, so this is decided in the browser
const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);

export const serverUrl = isLocal
    ? "http://localhost:8080"
    : "https://f-app-be-nsp7m.ondigitalocean.app";
