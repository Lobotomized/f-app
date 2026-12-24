import { io } from "socket.io-client";
import { serverUrl } from "./config";

// App.svelte connects it once there is a logged in user
const socket = io(serverUrl, {
    autoConnect: false,
    auth: (cb) => cb({ token: localStorage.getItem("fappToken") })
});

export default socket;
