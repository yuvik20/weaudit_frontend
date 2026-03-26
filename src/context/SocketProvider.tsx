import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAuth } from './authContext';

type SocketContextValue = {
  socket: Socket | null;
  connected: boolean;
};

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  connected: false,
});

const DEFAULT_SOCKET_PATH = '/socket.io';

function deriveSocketUrl(): string {
  const explicitUrl = import.meta.env.VITE_SOCKET_URL as string | undefined;
  if (explicitUrl) {
    return explicitUrl;
  }

  const apiUrl =
    (import.meta.env.VITE_API_BASE_URL as string | undefined)
    || (import.meta.env.VITE_API_URL as string | undefined);
  if (apiUrl) {
    try {
      const parsed = new URL(apiUrl);
      return `${parsed.protocol}//${parsed.host}`;
    } catch {
      return apiUrl.replace(/\/api\/?$/, '');
    }
  }

  return window.location.origin;
}

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuth();
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const socketUrl = useMemo(() => deriveSocketUrl(), []);

  useEffect(() => {
    if (!token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setConnected(false);
      return;
    }

    const socket = io(socketUrl, {
      path: DEFAULT_SOCKET_PATH,
      transports: ['websocket'],
      autoConnect: true,
      auth: { token },
    });

    socketRef.current = socket;

    const handleConnect = () => {
      setConnected(true);
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
      setConnected(false);
    };
  }, [socketUrl, token]);

  const value = useMemo(
    () => ({
      socket: socketRef.current,
      connected,
    }),
    [connected]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export function useSharedSocket() {
  return useContext(SocketContext);
}
