const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Create console format
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.colorize({ all: true }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let log = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(meta).length > 0) {
      log += ` ${JSON.stringify(meta)}`;
    }
    return log;
  })
);

// Create logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  },
  transports: [
    new winston.transports.Console({
      format: consoleFormat
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5
    })
  ]
});

// Handle uncaught exceptions and unhandled rejections
logger.exceptions.handle(
  new winston.transports.File({ filename: path.join(logsDir, 'exceptions.log') })
);

logger.rejections.handle(
  new winston.transports.File({ filename: path.join(logsDir, 'rejections.log') })
);

// Create child logger
function createLogger(context = {}) {
  return logger.child(context);
}

// Create request logger
function createRequestLogger(req) {
  return logger.child({
    requestId: req.headers['x-request-id'] || generateRequestId(),
    method: req.method,
    url: req.url,
    userAgent: req.headers['user-agent'],
    ip: req.ip || req.connection.remoteAddress
  });
}

// Create security logger
function createSecurityLogger() {
  return logger.child({ category: 'security' });
}

// Create performance logger
function createPerformanceLogger() {
  return logger.child({ category: 'performance' });
}

// Generate request ID
function generateRequestId() {
  return Math.random().toString(36).substr(2, 9);
}

// Log levels
const logLevels = {
  error: logger.error.bind(logger),
  warn: logger.warn.bind(logger),
  info: logger.info.bind(logger),
  http: logger.http.bind(logger),
  verbose: logger.verbose.bind(logger),
  debug: logger.debug.bind(logger),
  silly: logger.silly.bind(logger)
};

// Export logger methods directly
logger.error = logger.error.bind(logger);
logger.warn = logger.warn.bind(logger);
logger.info = logger.info.bind(logger);
logger.http = logger.http.bind(logger);
logger.verbose = logger.verbose.bind(logger);
logger.debug = logger.debug.bind(logger);
logger.silly = logger.silly.bind(logger);

// Structured logging helpers
const structuredLog = {
  userAction: (action, userId, details = {}) => {
    logger.info('User action', { action, userId, ...details });
  },

  botEvent: (event, botId, details = {}) => {
    logger.info('Bot event', { event, botId, ...details });
  },

  apiRequest: (method, url, statusCode, responseTime, details = {}) => {
    logger.info('API request', { method, url, statusCode, responseTime, ...details });
  },

  securityEvent: (event, severity, details = {}) => {
    logger.warn('Security event', { event, severity, ...details });
  },

  performance: (operation, duration, details = {}) => {
    logger.info('Performance', { operation, duration, ...details });
  },

  error: (error, context = {}) => {
    logger.error('Error occurred', { error: error.message, stack: error.stack, ...context });
  }
};

// Request logger middleware
function requestLogger(req, res, next) {
  const requestLogger = createRequestLogger(req);

  // Log request
  requestLogger.info('Request received', {
    method: req.method,
    url: req.originalUrl,
    headers: req.headers
  });

  // Log response
  const originalSend = res.send;
  res.send = function (data) {
    requestLogger.info('Response sent', {
      statusCode: res.statusCode,
      responseTime: Date.now() - req.startTime
    });
    originalSend.call(this, data);
  };

  req.startTime = Date.now();
  next();
}

// Log cleanup function
function logCleanup() {
  const files = fs.readdirSync(logsDir);
  const now = Date.now();
  const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days

  files.forEach(file => {
    const filePath = path.join(logsDir, file);
    const stats = fs.statSync(filePath);

    if (now - stats.mtime.getTime() > maxAge) {
      fs.unlinkSync(filePath);
      logger.info('Deleted old log file', { file });
    }
  });
}

// Schedule log cleanup in production
if (process.env.NODE_ENV === 'production') {
  setInterval(logCleanup, 24 * 60 * 60 * 1000); // Daily
}

// Health check
function healthCheck() {
  return {
    status: 'healthy',
    transports: logger.transports.length,
    level: logger.level,
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  logger,
  createLogger,
  createRequestLogger,
  createSecurityLogger,
  createPerformanceLogger,
  logLevels,
  structuredLog,
  requestLogger,
  logCleanup,
  healthCheck
};