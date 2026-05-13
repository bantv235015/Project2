import { io } from 'socket.io-client';

const LIVESTREAM_SOCKET_URL = 'http://localhost:5000/livestream';

export const createLivestreamSocket = () => {
  const token = localStorage.getItem('token');

  return io(LIVESTREAM_SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
};
