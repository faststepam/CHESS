import { io } from 'socket.io-client';
import { SOCKET_URL } from './api.js';
import { getToken } from '../utils/storage.js';

export async function createGameSocket() {
  const token = await getToken();

  return io(SOCKET_URL, {
    auth: {
      token
    },
    transports: ['websocket']
  });
}