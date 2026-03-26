import { useEffect } from 'react';
import type { Socket } from 'socket.io-client';
import { useSharedSocket } from '../context/SocketProvider';

type UseSocketOptions = {
  /**
   * Socket.IO server URL (no `/api`).
   * If omitted, derives from `VITE_API_BASE_URL` by stripping trailing `/api`.
   */
  url?: string;
  /**
   * Rooms to subscribe to after connect.
   * APIService backend supports: general, transcription, classification, anomaly.
   */
  rooms?: string[];
  /**
   * Enable/disable the connection.
   */
  enabled?: boolean;
};

const DEFAULT_ROOMS = ['general', 'transcription', 'classification', 'anomaly'];

export function useSocket(options: UseSocketOptions = {}) {
  const { rooms = DEFAULT_ROOMS, enabled = true } = options;
  const { socket, connected } = useSharedSocket();

  useEffect(() => {
    if (!enabled || !socket || !connected) {
      return;
    }

    rooms.forEach((room) => {
      socket.emit('subscribe', { channel: room });
    });

    return () => {
      rooms.forEach((room) => {
        socket.emit('unsubscribe', { channel: room });
      });
    };
  }, [connected, enabled, rooms, socket]);

  return {
    socket: enabled ? (socket as Socket | null) : null,
    connected: enabled ? connected : false,
  };
}

