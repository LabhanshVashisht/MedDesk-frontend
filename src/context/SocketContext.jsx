import { createContext, useContext, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

// Event → user-friendly toast message map
const TOAST_EVENTS = {
  'ticket:created':      (t) => `🎫 New ticket ${t.ticketNumber || ''} submitted`,
  'ticket:assigned':     (t) => `👤 Ticket ${t.ticketNumber || ''} has been assigned`,
  'ticket:statusChanged':(t) => `🔄 ${t.ticketNumber || 'Ticket'} → ${t.status}`,
  'ticket:proofUploaded':(t) => `📎 Proof uploaded for ${t.ticketNumber || 'ticket'}`,
  'ticket:rated':        (t) => `⭐ ${t.ticketNumber || 'Ticket'} received a rating`,
};

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  // listeners registry: eventName → Set of callbacks
  const listenersRef = useRef({});

  const emit = useCallback((event, data) => {
    socketRef.current?.emit(event, data);
  }, []);

  /** Subscribe to a socket event. Returns unsubscribe fn. */
  const on = useCallback((event, cb) => {
    if (!listenersRef.current[event]) {
      listenersRef.current[event] = new Set();
    }
    listenersRef.current[event].add(cb);
    // also attach to actual socket if already connected
    socketRef.current?.on(event, cb);
    return () => {
      listenersRef.current[event]?.delete(cb);
      socketRef.current?.off(event, cb);
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    const socket = io(
      import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000',
      { transports: ['websocket'], reconnectionAttempts: 5 }
    );
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('⚡ Socket connected');
      socket.emit('join', user._id);
      socket.emit('joinRole', user.role);

      // Re-attach any registered listeners
      Object.entries(listenersRef.current).forEach(([event, cbs]) => {
        cbs.forEach((cb) => socket.on(event, cb));
      });
    });

    socket.on('disconnect', () => console.log('🔌 Socket disconnected'));

    // Show toast on relevant events for ALL roles
    Object.entries(TOAST_EVENTS).forEach(([event, getMessage]) => {
      socket.on(event, (ticket) => {
        toast(getMessage(ticket), {
          icon: event === 'ticket:created' ? '🎫'
              : event === 'ticket:statusChanged' ? '🔄'
              : event === 'ticket:rated' ? '⭐'
              : '📬',
          duration: 4000,
          style: {
            background: '#1e1e35',
            color: '#e2e8f0',
            border: '1px solid rgba(99,102,241,0.3)',
            borderRadius: '0.75rem',
            fontSize: '0.875rem',
          },
        });

        // Notify all manual listeners for this event
        listenersRef.current[event]?.forEach((cb) => cb(ticket));
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user]);

  return (
    <SocketContext.Provider value={{ socketRef, on, emit }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
