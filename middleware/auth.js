const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const crypto = require('crypto');
const logger = require('../config/logger');
const cache = require('../config/cache');

class AuthMiddleware {
  constructor() {
    this.jwtSecret = process.env.JWT_SECRET || crypto.randomBytes(64).toString('hex');
    this.jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || crypto.randomBytes(64).toString('hex');
    this.tokenBlacklist = new Set();
    
    // Initialize rate limiters
    this.rateLimiters = this.createRateLimiters();
    
    // Initialize security middleware
    this.securityMiddleware = this.createSecurityMiddleware();
  }

  // JWT Authentication
  authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ 
        error: 'Access token required',
        code: 'NO_TOKEN'
      });
    }

    // Check if token is blacklisted
    if (this.tokenBlacklist.has(token)) {
      return res.status(401).json({ 
        error: 'Token has been revoked',
        code: 'TOKEN_REVOKED'
      });
    }

    jwt.verify(token, this.jwtSecret, (err, user) => {
      if (err) {
        if (err.name === 'TokenExpiredError') {
          return res.status(401).json({ 
            error: 'Token expired',
            code: 'TOKEN_EXPIRED'
          });
        }
        return res.status(403).json({ 
          error: 'Invalid token',
          code: 'INVALID_TOKEN'
        });
      }
      
      req.user = user;
      next();
    });
  };

  // Refresh token authentication
  authenticateRefreshToken = (req, res, next) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({ 
        error: 'Refresh token required',
        code: 'NO_REFRESH_TOKEN'
      });
    }

    jwt.verify(refreshToken, this.jwtRefreshSecret, (err, user) => {
      if (err) {
        return res.status(403).json({ 
          error: 'Invalid refresh token',
          code: 'INVALID_REFRESH_TOKEN'
        });
      }
      
      req.user = user;
      next();
    });
  };

  // Role-based authorization
  authorizeRoles = (...roles) => {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ 
          error: 'Authentication required',
          code: 'AUTH_REQUIRED'
        });
      }

      if (!roles.includes(req.user.role)) {
        return res.status(403).json({ 
          error: 'Insufficient permissions',
          code: 'INSUFFICIENT_PERMISSIONS',
          required: roles,
          current: req.user.role
        });
      }

      next();
    };
  };

  // Permission-based authorization
  authorizePermissions = (...permissions) => {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ 
          error: 'Authentication required',
          code: 'AUTH_REQUIRED'
        });
      }

      const userPermissions = req.user.permissions || [];
      const hasAllPermissions = permissions.every(permission => 
        userPermissions.includes(permission)
      );

      if (!hasAllPermissions) {
        return res.status(403).json({ 
          error: 'Insufficient permissions',
          code: 'INSUFFICIENT_PERMISSIONS',
          required: permissions,
          current: userPermissions
        });
      }

      next();
    };
  };

  // Resource ownership check
  authorizeOwnership = (getResourceOwner) => {
    return async (req, res, next) => {
      try {
        if (!req.user) {
          return res.status(401).json({ 
            error: 'Authentication required',
            code: 'AUTH_REQUIRED'
          });
        }

        // Admin users can access any resource
        if (req.user.role === 'admin') {
          return next();
        }

        const resourceOwnerId = await getResourceOwner(req);
        
        if (resourceOwnerId !== req.user.id && resourceOwnerId !== req.user.userId) {
          return res.status(403).json({ 
            error: 'Access denied',
            code: 'ACCESS_DENIED'
          });
        }

        next();
      } catch (error) {
        logger.error('Ownership authorization failed:', error);
        return res.status(500).json({ 
          error: 'Authorization check failed',
          code: 'AUTH_ERROR'
        });
      }
    };
  };

  // Generate JWT tokens
  generateTokens = (user) => {
    const accessToken = jwt.sign(
      { 
        userId: user.id,
        email: user.email,
        role: user.role,
        permissions: user.permissions || []
      },
      this.jwtSecret,
      { expiresIn: '15m' }
    );

    const refreshToken = jwt.sign(
      { userId: user.id },
      this.jwtRefreshSecret,
      { expiresIn: '7d' }
    );

    return { accessToken, refreshToken };
  };

  // Refresh access token
  refreshAccessToken = (refreshToken) => {
    return new Promise((resolve, reject) => {
      jwt.verify(refreshToken, this.jwtRefreshSecret, (err, user) => {
        if (err) {
          return reject(new Error('Invalid refresh token'));
        }

        const accessToken = jwt.sign(
          { 
            userId: user.userId,
            email: user.email,
            role: user.role,
            permissions: user.permissions || []
          },
          this.jwtSecret,
          { expiresIn: '15m' }
        );

        resolve({ accessToken });
      });
    });
  };

  // Revoke token (add to blacklist)
  revokeToken = (token) => {
    try {
      // Decode token to get expiration time
      const decoded = jwt.decode(token);
      if (decoded && decoded.exp) {
        const ttl = decoded.exp - Math.floor(Date.now() / 1000);
        if (ttl > 0) {
          this.tokenBlacklist.add(token);
          
          // Remove from blacklist after token expires
          setTimeout(() => {
            this.tokenBlacklist.delete(token);
          }, ttl * 1000);
        }
      }
      
      return true;
    } catch (error) {
      logger.error('Failed to revoke token:', error);
      return false;
    }
  };

  // Create rate limiters for different endpoints
  createRateLimiters = () => {
    const createLimiter = (windowMs, max, message) => {
      return rateLimit({
        windowMs,
        max,
        message: {
          error: message || 'Too many requests, please try again later',
          code: 'RATE_LIMIT_EXCEEDED',
          retryAfter: Math.ceil(windowMs / 1000)
        },
        standardHeaders: true,
        legacyHeaders: false,
        handler: (req, res) => {
          logger.warn(`Rate limit exceeded for IP: ${req.ip}`, {
            path: req.path,
            userAgent: req.get('User-Agent')
          });
          
          res.status(429).json({
            error: 'Rate limit exceeded',
            code: 'RATE_LIMIT_EXCEEDED',
            retryAfter: Math.ceil(windowMs / 1000)
          });
        },
        skip: (req) => {
          // Skip rate limiting for trusted IPs or internal requests
          return this.isTrustedIP(req.ip);
        }
      });
    };

    return {
      // Webhook rate limiting (100 per second)
      webhook: createLimiter(1000, 100, 'Too many webhook requests'),
      
      // API rate limiting (60 per minute)
      api: createLimiter(60000, 60, 'Too many API requests'),
      
      // AI rate limiting (10 per minute)
      ai: createLimiter(60000, 10, 'Too many AI requests'),
      
      // Authentication rate limiting (5 per 15 minutes)
      auth: createLimiter(900000, 5, 'Too many authentication attempts'),
      
      // File upload rate limiting (10 per minute)
      upload: createLimiter(60000, 10, 'Too many file uploads'),
      
      // Admin endpoints rate limiting (30 per minute)
      admin: createLimiter(60000, 30, 'Too many admin requests')
    };
  };

  // Create security middleware
  createSecurityMiddleware = () => {
    return helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'https:', 'http:'],
          fontSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'", 'https:', 'http:', 'wss:', 'ws:'],
          frameSrc: ["'none'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"]
        },
        reportOnly: false
      },
      hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true
      },
      noSniff: true,
      xssFilter: true,
      referrerPolicy: {
        policy: 'strict-origin-when-cross-origin'
      },
      permittedCrossDomainPolicies: {
        permittedPolicies: 'none'
      }
    });
  };

  // IP whitelist check
  isTrustedIP = (ip) => {
    const trustedIPs = process.env.TRUSTED_IPS ? process.env.TRUSTED_IPS.split(',') : [];
    return trustedIPs.includes(ip) || ip === '127.0.0.1' || ip.startsWith('10.') || ip.startsWith('172.');
  };

  // Session management
  createSession = async (user, req) => {
    const sessionId = crypto.randomBytes(32).toString('hex');
    const sessionData = {
      id: sessionId,
      userId: user.id,
      email: user.email,
      role: user.role,
      permissions: user.permissions || [],
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      createdAt: new Date().toISOString(),
      lastActivity: new Date().toISOString()
    };

    // Cache session with 24h TTL
    await cache.cacheSession(sessionId, sessionData, 86400);
    
    return sessionId;
  };

  validateSession = async (sessionId) => {
    const session = await cache.getSession(sessionId);
    if (!session) {
      return null;
    }

    // Update last activity
    session.lastActivity = new Date().toISOString();
    await cache.cacheSession(sessionId, session, 86400);

    return session;
  };

  destroySession = async (sessionId) => {
    await cache.del(`session:${sessionId}`);
  };

  // Security headers middleware
  securityHeaders = (req, res, next) => {
    // Remove sensitive headers
    res.removeHeader('X-Powered-By');
    
    // Add security headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    
    // Add CORS headers
    res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGINS || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '86400');
    
    next();
  };

  // Request logging middleware
  requestLogger = (req, res, next) => {
    const start = Date.now();
    
    res.on('finish', () => {
      const duration = Date.now() - start;
      const logData = {
        method: req.method,
        url: req.url,
        status: res.statusCode,
        duration,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        userId: req.user?.userId || 'anonymous'
      };

      if (res.statusCode >= 400) {
        logger.error('Request failed', logData);
      } else {
        logger.info('Request completed', logData);
      }
    });

    next();
  };

  // API key authentication
  authenticateAPIKey = async (req, res, next) => {
    const apiKey = req.headers['x-api-key'] || req.query.api_key;

    if (!apiKey) {
      return res.status(401).json({ 
        error: 'API key required',
        code: 'NO_API_KEY'
      });
    }

    try {
      // Check cache first
      const cachedKey = await cache.get(`api_key:${apiKey}`);
      if (cachedKey) {
        req.apiKey = cachedKey;
        return next();
      }

      // Check database (this would be implemented with your actual database)
      // const apiKeyData = await db.apiKey.findUnique({ where: { key: apiKey } });
      // if (!apiKeyData || !apiKeyData.isActive) {
      //   return res.status(401).json({ error: 'Invalid API key' });
      // }

      // For now, simulate API key validation
      const apiKeyData = {
        id: '1',
        key: apiKey,
        permissions: ['read', 'write'],
        userId: 'user1'
      };

      // Cache the API key
      await cache.cacheAPIKey(apiKey, apiKeyData, 3600);
      
      req.apiKey = apiKeyData;
      next();
    } catch (error) {
      logger.error('API key authentication failed:', error);
      return res.status(500).json({ 
        error: 'Authentication failed',
        code: 'AUTH_ERROR'
      });
    }
  };

  // Get middleware stack
  getMiddleware = () => {
    return {
      authenticateToken: this.authenticateToken,
      authenticateRefreshToken: this.authenticateRefreshToken,
      authorizeRoles: this.authorizeRoles,
      authorizePermissions: this.authorizePermissions,
      authorizeOwnership: this.authorizeOwnership,
      securityMiddleware: this.securityMiddleware,
      securityHeaders: this.securityHeaders,
      requestLogger: this.requestLogger,
      authenticateAPIKey: this.authenticateAPIKey,
      rateLimiters: this.rateLimiters
    };
  };

  // Health check
  healthCheck = () => {
    return {
      jwtConfigured: !!this.jwtSecret,
      refreshConfigured: !!this.jwtRefreshSecret,
      blacklistedTokens: this.tokenBlacklist.size,
      rateLimiters: Object.keys(this.rateLimiters).length
    };
  };
}

// Export singleton instance
module.exports = new AuthMiddleware();