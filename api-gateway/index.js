const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

// Add request logging middleware
const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  
  // Log request
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} - IP: ${req.ip}`);
  
  // Log response
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} ${res.statusCode} - ${duration}ms`);
  });
  
  next();
};

// Add enhanced error handling middleware
const errorHandler = (err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] Error processing ${req.method} ${req.path}:`, {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip
  });
  
  // Send appropriate error response
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ 
      error: 'Request payload too large',
      code: 'PAYLOAD_TOO_LARGE'
    });
  }
  
  res.status(500).json({ 
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' ? { message: err.message } : {})
  });
};

const whatsappRoutes = require('./routes/whatsapp');
const aiRoutes = require('./routes/ai');
const webhookRoutes = require('./routes/webhook');
const authMiddleware = require('./middleware/auth');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Enhanced rate limiting with different limits for different routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
    code: 'RATE_LIMIT_EXCEEDED'
  }
});

const webhookLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 50, // limit each IP to 50 requests per windowMs for webhooks
  message: {
    error: 'Too many webhook requests from this IP, please try again later.',
    code: 'WEBHOOK_RATE_LIMIT_EXCEEDED'
  }
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' })); // Increase payload limit
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger); // Add request logging

// Apply rate limiting
app.use('/api/', apiLimiter);
app.use('/api/webhook', webhookLimiter);

// Health check endpoint with more details
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Enhanced health check endpoint
app.get('/health/details', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    versions: process.versions
  });
});

// API Routes
app.use('/api/whatsapp', authMiddleware, whatsappRoutes);
app.use('/api/ai', authMiddleware, aiRoutes);
app.use('/api/webhook', webhookRoutes);

// Socket.IO for real-time communication
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('join-bot-room', (botId) => {
    socket.join(`bot-${botId}`);
    console.log(`Client ${socket.id} joined bot room ${botId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});

module.exports = { app, io };