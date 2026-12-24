import { NewMessagesCount, setUser, logout } from "./stores"
import { serverUrl } from "./config";
import socket from "./socket";

const serverAddress = serverUrl + '/api';

const genericError = 'Нещо не е наред';

const request = async function (method, endpoint, options = {}) {
    const token = localStorage.getItem("fappToken");
    const headers = { ...options.headers };
    if (token) {
        headers.Authorization = "Bearer " + token;
    }

    let res;
    try {
        res = await fetch(serverAddress + endpoint, { method, headers, body: options.body });
    }
    catch (err) {
        throw new Error('Няма връзка със сървъра');
    }

    let json = null;
    try {
        json = await res.json();
    }
    catch (err) {
        // Not a JSON answer, such as an error page of a proxy
    }

    if (!res.ok) {
        // The saved login is no longer valid. Skipped if another login replaced it meanwhile.
        if (res.status === 401 && token && token === localStorage.getItem("fappToken")) {
            logout();
        }
        throw new Error(json?.message || genericError);
    }
    return json;
};

const jsonHeaders = { "Content-Type": "application/json" };

const api = {
    postFile: function (endpoint, data) {
        return request("POST", endpoint, { body: data });
    },

    post: function (endpoint, body) {
        return request("POST", endpoint, { headers: jsonHeaders, body: JSON.stringify(body) });
    },

    get: function (endpoint) {
        return request("GET", endpoint);
    },

    delete: function (endpoint) {
        return request("DELETE", endpoint);
    },

    login: async function (body) {
        const res = await this.post('/login', body);
        localStorage.setItem("fappToken", res.token)
        setUser(res.user);
    },

    getMe: async function () {
        const res = await this.get('/getMe');
        if (res.me[0]) {
            setUser(res.me[0]);
        }
        else {
            logout();
        }
    },

    register: function (body) {
        return this.post('/register', body);
    },

    getFantasies: function (skip) {
        return this.get('/fantasies?skip=' + (skip || 0));
    },

    write: function (content) {
        return this.post('/write', { content: content });
    },

    getRoomSecretInfo: function (roomId) {
        return this.get('/roomSecretInfo/' + roomId)
    },

    getRooms: function () {
        return this.get('/loadRooms');
    },

    getMessages: function (roomId, limit) {
        return this.get('/loadMessages/' + roomId + '?limit=' + limit);
    },

    refreshNewMessagesCount: async function () {
        try {
            const res = await this.get('/newMessagesCount');
            NewMessagesCount.set(res.count);
        }
        catch (err) {
            // The badge keeps its last value
        }
    },

    getUserPhotos: function (skip) {
        return this.get('/photosForUser?skip=' + skip);
    },

    createRoomFromPostId: async function (postId) {
        const chatRoom = await this.post('/createRoomFromPostId', { postId: postId });
        socket.emit('joinFromPost', { postId: postId, chatId: chatRoom._id })
        return chatRoom;
    },

    deletePhoto: function (photoId) {
        return this.delete('/photo/' + photoId);
    },

    leaveRoom: function (roomId) {
        return this.post('/leaveRoom', { roomId: roomId })
    },

    setAvatar: function (photoId) {
        return this.post('/setAvatar', { photoId: photoId })
    },

    setProfileShareToTrue: function (roomId) {
        return this.post('/setProfileShareToTrue', { roomId: roomId })
    }
}

export default api;
