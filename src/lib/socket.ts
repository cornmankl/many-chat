import { Server } from 'socket.io';

export const setupSocket = (io: Server) => {
  // Performance optimizations
  io.engine.on("connection_error", (err) => {
    console.log(err.req);             // the request object
    console.log(err.code);             // the error code, for example 1
    console.log(err.message);          // the error message, for example "Session ID unknown"
    console.log(err.context);          // some additional error context
  });

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Handle messages with performance optimizations
    socket.on('message', (msg: { text: string; senderId: string }) => {
      // Echo: broadcast message only the client who send the message
      socket.emit('message', {
        text: `Echo: ${msg.text}`,
        senderId: 'system',
        timestamp: new Date().toISOString(),
      });
    });

    // Handle disconnect with cleanup
    socket.on('disconnect', (reason) => {
      console.log(`Client disconnected: ${socket.id}, reason: ${reason}`);
    });

    // Handle connection errors
    socket.on('error', (err) => {
      console.error(`Socket error for ${socket.id}:`, err);
    });

    // Send welcome message
    socket.emit('message', {
      text: 'Welcome to WebSocket Echo Server!',
      senderId: 'system',
      timestamp: new Date().toISOString(),
    });
  });

  // Set up ping timeout for better connection management
  io.sockets.sockets.forEach((socket) => {
    // @ts-ignore - pingTimeout exists but not in types
    socket.conn.pingTimeout = 60000;
  });
};