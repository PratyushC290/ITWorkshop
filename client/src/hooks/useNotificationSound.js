import { useEffect, useCallback, useRef } from 'react';
import { useSocket } from '../contexts/SocketContext';

/**
 * Custom hook for playing notification sounds on Socket.IO events.
 * Sounds are stored in /public/sounds/ directory.
 */
export const useNotificationSound = () => {
  const { socket } = useSocket();
  const audioRef = useRef({});

  // Pre-load audio files
  useEffect(() => {
    audioRef.current = {
      'order-received': new Audio('/sounds/order-received.mp3'),
      'delivery-accepted': new Audio('/sounds/delivery-accepted.mp3'),
    };

    // Pre-load
    Object.values(audioRef.current).forEach((audio) => {
      audio.load();
      audio.volume = 0.7;
    });
  }, []);

  const playSound = useCallback((type) => {
    const audio = audioRef.current[type];
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {
        // Browsers block autoplay — user must interact first
        console.warn('Sound playback blocked — user interaction required');
      });
    }
  }, []);

  // Listen for sound alert events from the server
  useEffect(() => {
    if (!socket) return;

    const handleSoundAlert = ({ type }) => {
      playSound(type);
    };

    socket.on('sound:alert', handleSoundAlert);

    return () => {
      socket.off('sound:alert', handleSoundAlert);
    };
  }, [socket, playSound]);

  return { playSound };
};
