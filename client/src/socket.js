import { io } from 'socket.io-client';

// Use environment variable or fallback to localhost
const URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export const socket = io(URL, {
    autoConnect: false,
    withCredentials: true
});
