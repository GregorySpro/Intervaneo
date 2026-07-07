'use client';

import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { Intervention } from '@/types';

const WS_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api/v1', '') ?? 'http://localhost:3000';

type StatusChangedHandler = (intervention: Intervention) => void;

export function useSocket(onStatusChanged: StatusChangedHandler) {
  const socketRef = useRef<Socket | null>(null);
  const handlerRef = useRef(onStatusChanged);
  handlerRef.current = onStatusChanged;

  const connect = useCallback(() => {
    const token = localStorage.getItem('access_token');
    if (!token || socketRef.current?.connected) return;

    const socket = io(`${WS_URL}/ws`, {
      auth: { token },
      transports: ['websocket'],
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socket.on('intervention:status_changed', (data: Intervention) => {
      handlerRef.current(data);
    });

    socketRef.current = socket;
  }, []);

  useEffect(() => {
    connect();
    return () => {
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [connect]);
}
