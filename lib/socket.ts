import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';

export function setupSocket(httpServer: HTTPServer): SocketIOServer {
    const io = new SocketIOServer(httpServer, {
        cors: {
            origin: process.env.NODE_ENV === 'production'
                ? process.env.ALLOWED_ORIGINS?.split(',') || ['https://yourdomain.com']
                : ['http://localhost:3000', 'http://localhost:3003'],
            methods: ['GET', 'POST']
        }
    });

    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.id}`);

        // Join room for bot updates
        socket.on('join-bot-room', (botId: string) => {
            socket.join(`bot-${botId}`);
            console.log(`User ${socket.id} joined bot room: ${botId}`);
        });

        // Leave room for bot updates
        socket.on('leave-bot-room', (botId: string) => {
            socket.leave(`bot-${botId}`);
            console.log(`User ${socket.id} left bot room: ${botId}`);
        });

        // Handle real-time message updates
        socket.on('message-update', (data) => {
            socket.to(`bot-${data.botId}`).emit('message-update', data);
        });

        // Handle bot status updates
        socket.on('bot-status-update', (data) => {
            socket.to(`bot-${data.botId}`).emit('bot-status-update', data);
        });

        // Handle conversation updates
        socket.on('conversation-update', (data) => {
            socket.to(`conversation-${data.conversationId}`).emit('conversation-update', data);
        });

        // Handle disconnection
        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.id}`);
        });
    });

    return io;
}

export function broadcastToBotRoom(io: SocketIOServer, botId: string, event: string, data: any) {
    io.to(`bot-${botId}`).emit(event, data);
}

export function broadcastToConversationRoom(io: SocketIOServer, conversationId: string, event: string, data: any) {
    io.to(`conversation-${conversationId}`).emit(event, data);
}
