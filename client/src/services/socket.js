import { io } from 'socket.io-client'

// Connects via Vite proxy in dev (supports localhost AND phone LAN URLs seamlessly).
// Set VITE_SOCKET_URL in production (e.g. https://your-api.onrender.com).
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined

export const socket = io(SOCKET_URL, {
  withCredentials: true,
  autoConnect: false,
})

export function ensureSocketConnected() {
  if (!socket.connected) {
    socket.connect()
  }
  return socket
}
