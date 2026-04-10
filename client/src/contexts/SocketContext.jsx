import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const { token, isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setConnected(false);
      }
      return;
    }

    const SOCKET_URL =
      import.meta.env.VITE_SOCKET_URL ||
      (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5001');

    const newSocket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    newSocket.on('connect', () => {
      console.log('Socket connected:', newSocket.id);
      setConnected(true);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setConnected(false);
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      setConnected(false);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      setConnected(false);
    };
  }, [isAuthenticated, token]);

  // Helper to join an order room
  const joinOrderRoom = useCallback(
    (orderId) => {
      if (socket?.connected) socket.emit('order:join', orderId);
    },
    [socket]
  );

  const leaveOrderRoom = useCallback(
    (orderId) => {
      if (socket?.connected) socket.emit('order:leave', orderId);
    },
    [socket]
  );

  const joinRestaurantRoom = useCallback(
    (restaurantId) => {
      if (socket?.connected) socket.emit('restaurant:join', restaurantId);
    },
    [socket]
  );

  const updateRiderLocation = useCallback(
    (orderId, lat, lng) => {
      if (socket?.connected) socket.emit('rider:update-location', { orderId, lat, lng });
    },
    [socket]
  );

  const joinRiderRoom = useCallback(
    (userId) => {
      if (socket?.connected) socket.emit('rider:join', userId);
    },
    [socket]
  );

  const value = {
    socket,
    connected,
    joinOrderRoom,
    leaveOrderRoom,
    joinRestaurantRoom,
    joinRiderRoom,
    updateRiderLocation,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};
