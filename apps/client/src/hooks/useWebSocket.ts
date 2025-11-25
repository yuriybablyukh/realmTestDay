import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function useWebSocket() {
  useEffect(() => {
    // Initialize socket connection
    socket = io('http://localhost:3000', {
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log('Connected to WebSocket server');
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from WebSocket server');
    });

    socket.on('fileChanged', (data: { filePath: string; eventType: string }) => {
      console.log('File changed:', data);
      
      // Reload the page if the current page's file changed
      const currentPath = window.location.pathname;
      const filePath = data.filePath.replace(/\\/g, '/');
      
      if (
        currentPath === `/page/${filePath}` ||
        (currentPath === '/' && filePath.endsWith('index.md'))
      ) {
        // Reload the page to show changes
        window.location.reload();
      }
    });

    return () => {
      if (socket) {
        socket.disconnect();
        socket = null;
      }
    };
  }, []);
}

