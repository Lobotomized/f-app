import { writable } from 'svelte/store';

const readSavedUser = () => {
    try {
        return (localStorage.getItem("fappToken") && JSON.parse(localStorage.getItem("fappUser"))) || {};
    }
    catch (err) {
        return {};
    }
};

export const UserObserver = writable(readSavedUser());

export const SelectedChatObserver = writable("");

export const NewMessagesCount = writable(0);

export const setUser = (user) => {
    localStorage.setItem("fappUser", JSON.stringify(user));
    UserObserver.set(user);
};

export const logout = () => {
    localStorage.removeItem("fappUser");
    localStorage.removeItem("fappToken");
    SelectedChatObserver.set("");
    NewMessagesCount.set(0);
    UserObserver.set({});
};
