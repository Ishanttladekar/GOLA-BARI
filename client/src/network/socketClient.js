import { io } from 'socket.io-client';

function resolveServerUrl() {
  // Always prioritize explicit production URL (Vercel / Netlify / Render)
  const envUrl = import.meta.env.VITE_SERVER_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  // Local LAN Wi-Fi auto-detection for mobile testing (dev only)
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:3001`;
    }
  }
  return 'http://localhost:3001';
}

export const SERVER_URL = resolveServerUrl();

let sessionId = sessionStorage.getItem('gola_session_id');
if (!sessionId) {
  sessionId = `sess_${Math.random().toString(36).slice(2)}_${Date.now()}`;
  sessionStorage.setItem('gola_session_id', sessionId);
}

export const getSessionId = () => sessionId;

export const socket = io(SERVER_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
});
