import { io } from 'socket.io-client';
import { SOCKET_URL } from './api.js';

export function createGameSocket() {
  const token = localStorage.getItem('chess-token');

  return io(SOCKET_URL, {
    auth: {
      token
    },
    transports: ['websocket']
  });
}