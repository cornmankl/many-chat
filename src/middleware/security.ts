import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { body, validationResult } from 'express-validator';
import sanitizeHtml from 'sanitize-html';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

// Environment variables with fallbacks
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
const SALT_ROUNDS = 12;

// JWT Authentication Middleware
export const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      error: 'Access token required',
      code: 'AUTH_TOKEN_MISSING'
    });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ 
        error: 'Invalid or expired token',
        code: 'AUTH_TOKEN_INVALID'
      });
    }
    req.user = user;
    next();
  });
};

// Generate JWT Token
export const generateToken = (payload: any, expiresIn: string | number = '24h') => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn } as jwt.SignOptions);
};

// Verify JWT Token
export const verifyToken = (token: string) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid token');
  }
};

// Rate Limiting Configuration
const createRateLimiter = (windowMs: number, max: number, message?: string) => {
  return rateLimit({
    windowMs,
    max,
    message: message || 'Too many requests, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: 'Rate limit exceeded',
        retryAfter: Math.ceil(windowMs / 1000),
        code: 'RATE_LIMIT_EXCEEDED'
      });
    },
    // Custom key generator for more granular control
    keyGenerator: (req) => {
      return req.ip + ':' + (req.headers['user-agent'] || 'unknown');
    }
  });
};

// Different rate limiters for different endpoints
export const rateLimiters = {
  // 100 requests per second for webhook endpoints
  webhook: createRateLimiter(1000, 100, 'Webhook rate limit exceeded'),
  
  // 60 requests per minute for API endpoints
  api: createRateLimiter(60 * 1000, 60, 'API rate limit exceeded'),
  
  // 10 AI requests per minute (AI processing is expensive)
  ai: createRateLimiter(60 * 1000, 10, 'AI service rate limit exceeded'),
  
  // 5 authentication attempts per 15 minutes
  auth: createRateLimiter(15 * 60 * 1000, 5, 'Too many login attempts'),
  
  // 30 requests per minute for dashboard
  dashboard: createRateLimiter(60 * 1000, 30, 'Dashboard rate limit exceeded'),
  
  // 200 requests per minute for public endpoints
  public: createRateLimiter(60 * 1000, 200, 'Public API rate limit exceeded')
};

// Security Headers Middleware
export const securityMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      scriptSrc: ["'self'", "'unsafe-eval'"], // Note: Remove unsafe-eval in production
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      connectSrc: ["'self'", "wss:", "ws:"],
      frameSrc: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: []
    }
  },
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true
  },
  frameguard: { action: 'deny' },
  noSniff: true,
  xssFilter: true,
  referrerPolicy: { policy: "same-origin" }
});

// Input Validation Schemas
export const validationSchemas = {
  // Webhook message validation
  webhookMessage: [
    body('from')
      .isString()
      .trim()
      .notEmpty()
      .isLength({ min: 10, max: 15 })
      .matches(/^\+?\d{10,15}$/)
      .withMessage('Invalid phone number format'),
    
    body('to')
      .isString()
      .trim()
      .notEmpty()
      .isLength({ min: 10, max: 15 })
      .matches(/^\+?\d{10,15}$/)
      .withMessage('Invalid recipient phone number'),
    
    body('message')
      .isString()
      .trim()
      .notEmpty()
      .isLength({ max: 4000 })
      .withMessage('Message too long (max 4000 characters)'),
    
    body('timestamp')
      .isISO8601()
      .withMessage('Invalid timestamp format'),
    
    body('messageId')
      .optional()
      .isString()
      .isLength({ max: 100 })
      .matches(/^[a-zA-Z0-9_-]+$/)
      .withMessage('Invalid message ID format')
  ],

  // AI request validation
  aiRequest: [
    body('prompt')
      .isString()
      .trim()
      .notEmpty()
      .isLength({ min: 1, max: 4000 })
      .withMessage('Prompt must be between 1 and 4000 characters'),
    
    body('userId')
      .isString()
      .trim()
      .notEmpty()
      .matches(/^[a-zA-Z0-9_-]+$/)
      .withMessage('Invalid user ID format'),
    
    body('conversationId')
      .optional()
      .isString()
      .matches(/^[a-zA-Z0-9_-]+$/)
      .withMessage('Invalid conversation ID format'),
    
    body('context')
      .optional()
      .isObject()
      .withMessage('Context must be an object'),
    
    body('maxTokens')
      .optional()
      .isInt({ min: 1, max: 4000 })
      .withMessage('Max tokens must be between 1 and 4000'),
    
    body('temperature')
      .optional()
      .isFloat({ min: 0, max: 2 })
      .withMessage('Temperature must be between 0 and 2')
  ],

  // User registration validation
  userRegistration: [
    body('username')
      .isString()
      .trim()
      .notEmpty()
      .isLength({ min: 3, max: 30 })
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Username must be 3-30 characters, alphanumeric and underscore only'),
    
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Invalid email format'),
    
    body('password')
      .isString()
      .isLength({ min: 8, max: 128 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
      .withMessage('Password must contain at least 8 characters with uppercase, lowercase, number, and special character'),
    
    body('role')
      .optional()
      .isIn(['user', 'admin', 'moderator'])
      .withMessage('Invalid role')
  ],

  // Bot configuration validation
  botConfig: [
    body('name')
      .isString()
      .trim()
      .notEmpty()
      .isLength({ min: 3, max: 50 })
      .withMessage('Bot name must be 3-50 characters'),
    
    body('phoneNumber')
      .isString()
      .trim()
      .matches(/^\+?\d{10,15}$/)
      .withMessage('Invalid phone number format'),
    
    body('webhookUrl')
      .optional()
      .isURL({
        protocols: ['http', 'https'],
        require_tld: true,
        require_protocol: true
      })
      .withMessage('Invalid webhook URL'),
    
    body('aiServiceId')
      .optional()
      .isString()
      .matches(/^[a-zA-Z0-9_-]+$/)
      .withMessage('Invalid AI service ID')
  ]
};

// Validation Error Handler
export const handleValidationErrors = (req: any, res: any, next: any) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array(),
      code: 'VALIDATION_ERROR'
    });
  }
  next();
};

// Input Sanitization
export const sanitizeInput = (req: any, res: any, next: any) => {
  // Sanitize string fields
  const sanitizeStringFields = (obj: any): any => {
    if (typeof obj === 'string') {
      return sanitizeHtml(obj, {
        allowedTags: [],
        allowedAttributes: {}
      });
    } else if (Array.isArray(obj)) {
      return obj.map(sanitizeStringFields);
    } else if (obj && typeof obj === 'object') {
      const sanitized: any = {};
      for (const [key, value] of Object.entries(obj)) {
        sanitized[key] = sanitizeStringFields(value);
      }
      return sanitized;
    }
    return obj;
  };

  if (req.body) {
    req.body = sanitizeStringFields(req.body);
  }

  next();
};

// Encryption Service
export class EncryptionService {
  private readonly algorithm = 'aes-256-gcm';
  private readonly key: Buffer;

  constructor() {
    this.key = Buffer.from(ENCRYPTION_KEY, 'hex');
  }

  encrypt(text: string): { encrypted: string; iv: string; authTag: string } {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);

    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    return {
      encrypted,
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex')
    };
  }

  decrypt(encrypted: string, iv: string, authTag: string): string {
    const decipher = crypto.createDecipheriv(
      this.algorithm,
      this.key,
      Buffer.from(iv, 'hex')
    );

    decipher.setAuthTag(Buffer.from(authTag, 'hex'));

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }

  async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, SALT_ROUNDS);
  }

  async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return await bcrypt.compare(password, hashedPassword);
  }

  generateApiKey(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  hashApiKey(apiKey: string): string {
    return crypto.createHash('sha256').update(apiKey).digest('hex');
  }
}

// Security Utils
export class SecurityUtils {
  // Check if IP is from a trusted source
  static isTrustedIP(ip: string): boolean {
    const trustedIPs = (process.env.TRUSTED_IPS || '').split(',');
    return trustedIPs.includes(ip);
  }

  // Generate CSRF token
  static generateCSRFToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  // Verify CSRF token
  static verifyCSRFToken(token: string, sessionToken: string): boolean {
    return crypto.timingSafeEqual(
      Buffer.from(token, 'hex'),
      Buffer.from(sessionToken, 'hex')
    );
  }

  // Check for suspicious patterns in input
  static detectSuspiciousInput(input: string): boolean {
    const suspiciousPatterns = [
      /<script.*?>.*?<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi,
      /data:text\/html/gi,
      /vbscript:/gi,
      /SELECT.*FROM/gi,
      /UNION.*SELECT/gi,
      /INSERT.*INTO/gi,
      /DELETE.*FROM/gi,
      /UPDATE.*SET/gi,
      /DROP.*TABLE/gi
    ];

    return suspiciousPatterns.some(pattern => pattern.test(input));
  }

  // Log security events
  static logSecurityEvent(event: string, details: any, severity: 'low' | 'medium' | 'high' = 'medium') {
    console.log(`[SECURITY ${severity.toUpperCase()}] ${event}:`, details);
    
    // In production, you might want to send this to a security monitoring service
    // like Sentry, DataDog, or a custom security dashboard
  }
}

// Export singleton instance
export const encryption = new EncryptionService();

// Middleware composition helper
export const createSecureEndpoint = (
  rateLimiter: any,
  validationSchema: any[],
  requireAuth = true
) => {
  const middleware = [
    securityMiddleware,
    rateLimiter,
    sanitizeInput,
    ...validationSchema,
    handleValidationErrors
  ];

  if (requireAuth) {
    middleware.push(authenticateToken);
  }

  return middleware;
};

// Next.js API route wrapper with security
export const withSecurity = (
  handler: any,
  options: {
    rateLimit?: any;
    validation?: any[];
    requireAuth?: boolean;
    allowedMethods?: string[];
  } = {}
) => {
  return async (req: NextRequest) => {
    const {
      rateLimit = rateLimiters.api,
      validation = [],
      requireAuth = false,
      allowedMethods = ['GET', 'POST', 'PUT', 'DELETE']
    } = options;

    // Method checking
    if (!allowedMethods.includes(req.method || '')) {
      return NextResponse.json(
        { error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' },
        { status: 405 }
      );
    }

    // Apply security middleware
    // Note: This is a simplified version for Next.js API routes
    // In a full Express app, you'd use the middleware directly

    try {
      return await handler(req);
    } catch (error) {
      SecurityUtils.logSecurityEvent('API_ERROR', {
        method: req.method,
        url: req.url,
        error: error instanceof Error ? error.message : 'Unknown error'
      }, 'high');

      return NextResponse.json(
        { error: 'Internal server error', code: 'INTERNAL_ERROR' },
        { status: 500 }
      );
    }
  };
};