const { body, query, param, validationResult } = require('express-validator');
const sanitizeHtml = require('sanitize-html');
const validator = require('validator');
const logger = require('../config/logger');

class ValidationMiddleware {
  constructor() {
    // Custom validation rules
    this.customValidators = {
      isValidWhatsAppNumber: (value) => {
        const phoneRegex = /^(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}$/;
        return phoneRegex.test(value);
      },
      
      isValidEmail: (value) => {
        return validator.isEmail(value);
      },
      
      isValidUUID: (value) => {
        return validator.isUUID(value);
      },
      
      isValidJSON: (value) => {
        try {
          JSON.parse(value);
          return true;
        } catch {
          return false;
        }
      },
      
      isSafeString: (value) => {
        // Check for potentially dangerous content
        const dangerousPatterns = [
          /<script/i,
          /javascript:/i,
          /on\w+\s*=/i,
          /<iframe/i,
          /<object/i,
          /<embed/i
        ];
        
        return !dangerousPatterns.some(pattern => pattern.test(value));
      },
      
      isValidApiKey: (value) => {
        // API key should be alphanumeric with possible dashes/underscores
        return /^[a-zA-Z0-9_-]{20,64}$/.test(value);
      },
      
      isValidMessageType: (value) => {
        const validTypes = ['TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT', 'STICKER', 'LOCATION'];
        return validTypes.includes(value.toUpperCase());
      },
      
      isValidBotStatus: (value) => {
        const validStatuses = ['CREATED', 'INITIALIZING', 'CONNECTING', 'CONNECTED', 'DISCONNECTED', 'ERROR', 'STOPPED'];
        return validStatuses.includes(value.toUpperCase());
      }
    };

    // Sanitization options
    this.sanitizeOptions = {
      text: {
        allowedTags: [],
        allowedAttributes: {},
        textFilter: (text) => {
          // Remove control characters
          return text.replace(/[\x00-\x1F\x7F]/g, '');
        }
      },
      
      html: {
        allowedTags: ['b', 'i', 'u', 'strong', 'em', 'br', 'p'],
        allowedAttributes: {},
        textFilter: (text) => {
          return text.replace(/[\x00-\x1F\x7F]/g, '');
        }
      },
      
      markdown: {
        allowedTags: [],
        allowedAttributes: {},
        textFilter: (text) => {
          return text.replace(/[\x00-\x1F\x7F]/g, '');
        }
      }
    };
  }

  // Validation error handler
  handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
      const formattedErrors = errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }));

      logger.warn('Validation failed', {
        errors: formattedErrors,
        path: req.path,
        method: req.method,
        ip: req.ip
      });

      return res.status(400).json({
        error: 'Validation failed',
        code: 'VALIDATION_ERROR',
        errors: formattedErrors
      });
    }
    
    next();
  };

  // Webhook validation
  validateWebhook = [
    body('from')
      .notEmpty().withMessage('From field is required')
      .custom(this.customValidators.isValidWhatsAppNumber).withMessage('Invalid WhatsApp number format'),
    
    body('message')
      .notEmpty().withMessage('Message is required')
      .isLength({ min: 1, max: 4000 }).withMessage('Message must be between 1 and 4000 characters')
      .custom(this.customValidators.isSafeString).withMessage('Message contains potentially unsafe content'),
    
    body('timestamp')
      .notEmpty().withMessage('Timestamp is required')
      .isISO8601().withMessage('Invalid timestamp format'),
    
    body('messageType')
      .optional()
      .custom(this.customValidators.isValidMessageType).withMessage('Invalid message type'),
    
    body('botId')
      .optional()
      .custom(this.customValidators.isValidUUID).withMessage('Invalid bot ID format'),
    
    // Sanitize message content
    (req, res, next) => {
      if (req.body.message) {
        req.body.message = this.sanitizeText(req.body.message);
      }
      next();
    },
    
    this.handleValidationErrors
  ];

  // AI request validation
  validateAIRequest = [
    body('prompt')
      .notEmpty().withMessage('Prompt is required')
      .isLength({ min: 1, max: 4000 }).withMessage('Prompt must be between 1 and 4000 characters')
      .custom(this.customValidators.isSafeString).withMessage('Prompt contains potentially unsafe content'),
    
    body('userId')
      .notEmpty().withMessage('User ID is required')
      .custom(this.customValidators.isValidUUID).withMessage('Invalid user ID format'),
    
    body('botId')
      .optional()
      .custom(this.customValidators.isValidUUID).withMessage('Invalid bot ID format'),
    
    body('maxTokens')
      .optional()
      .isInt({ min: 1, max: 8192 }).withMessage('Max tokens must be between 1 and 8192'),
    
    body('temperature')
      .optional()
      .isFloat({ min: 0.0, max: 2.0 }).withMessage('Temperature must be between 0.0 and 2.0'),
    
    // Sanitize prompt
    (req, res, next) => {
      if (req.body.prompt) {
        req.body.prompt = this.sanitizeText(req.body.prompt);
      }
      next();
    },
    
    this.handleValidationErrors
  ];

  // Bot creation validation
  validateBotCreation = [
    body('name')
      .notEmpty().withMessage('Bot name is required')
      .isLength({ min: 2, max: 50 }).withMessage('Bot name must be between 2 and 50 characters')
      .matches(/^[a-zA-Z0-9\s_-]+$/).withMessage('Bot name can only contain letters, numbers, spaces, hyphens, and underscores'),
    
    body('phoneNumber')
      .notEmpty().withMessage('Phone number is required')
      .custom(this.customValidators.isValidWhatsAppNumber).withMessage('Invalid phone number format'),
    
    body('webhookUrl')
      .optional()
      .isURL().withMessage('Invalid webhook URL format')
      .custom(value => {
        return value.startsWith('https://').withMessage('Webhook URL must use HTTPS');
      }),
    
    body('aiEnabled')
      .optional()
      .isBoolean().withMessage('AI enabled must be a boolean'),
    
    // Sanitize name
    (req, res, next) => {
      if (req.body.name) {
        req.body.name = this.sanitizeText(req.body.name);
      }
      next();
    },
    
    this.handleValidationErrors
  ];

  // User registration validation
  validateUserRegistration = [
    body('username')
      .notEmpty().withMessage('Username is required')
      .isLength({ min: 3, max: 30 }).withMessage('Username must be between 3 and 30 characters')
      .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscores'),
    
    body('email')
      .notEmpty().withMessage('Email is required')
      .custom(this.customValidators.isValidEmail).withMessage('Invalid email format'),
    
    body('password')
      .notEmpty().withMessage('Password is required')
      .isLength({ min: 8, max: 128 }).withMessage('Password must be between 8 and 128 characters')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/).withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
    
    body('role')
      .optional()
      .isIn(['user', 'admin', 'moderator']).withMessage('Invalid role'),
    
    // Sanitize inputs
    (req, res, next) => {
      if (req.body.username) {
        req.body.username = this.sanitizeText(req.body.username);
      }
      if (req.body.email) {
        req.body.email = validator.normalizeEmail(req.body.email);
      }
      next();
    },
    
    this.handleValidationErrors
  ];

  // User login validation
  validateUserLogin = [
    body('email')
      .notEmpty().withMessage('Email is required')
      .custom(this.customValidators.isValidEmail).withMessage('Invalid email format'),
    
    body('password')
      .notEmpty().withMessage('Password is required')
      .isLength({ min: 1 }).withMessage('Password is required'),
    
    // Sanitize email
    (req, res, next) => {
      if (req.body.email) {
        req.body.email = validator.normalizeEmail(req.body.email);
      }
      next();
    },
    
    this.handleValidationErrors
  ];

  // API key validation
  validateAPIKey = [
    query('api_key')
      .optional()
      .custom(this.customValidators.isValidApiKey).withMessage('Invalid API key format'),
    
    header('x-api-key')
      .optional()
      .custom(this.customValidators.isValidApiKey).withMessage('Invalid API key format'),
    
    this.handleValidationErrors
  ];

  // ID parameter validation
  validateIdParam = [
    param('id')
      .notEmpty().withMessage('ID is required')
      .custom(this.customValidators.isValidUUID).withMessage('Invalid ID format'),
    
    this.handleValidationErrors
  ];

  // Pagination validation
  validatePagination = [
    query('page')
      .optional()
      .isInt({ min: 1 }).withMessage('Page must be a positive integer')
      .toInt(),
    
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
      .toInt(),
    
    query('sortBy')
      .optional()
      .isIn(['createdAt', 'updatedAt', 'name', 'status']).withMessage('Invalid sort field'),
    
    query('sortOrder')
      .optional()
      .isIn(['asc', 'desc']).withMessage('Sort order must be asc or desc'),
    
    query('search')
      .optional()
      .isLength({ max: 100 }).withMessage('Search term must be less than 100 characters')
      .custom(this.customValidators.isSafeString).withMessage('Search term contains potentially unsafe content'),
    
    // Sanitize search term
    (req, res, next) => {
      if (req.query.search) {
        req.query.search = this.sanitizeText(req.query.search);
      }
      next();
    },
    
    this.handleValidationErrors
  ];

  // File upload validation
  validateFileUpload = [
    body('fileName')
      .notEmpty().withMessage('File name is required')
      .isLength({ max: 255 }).withMessage('File name must be less than 255 characters')
      .matches(/^[a-zA-Z0-9._-]+$/).withMessage('File name contains invalid characters'),
    
    body('fileType')
      .notEmpty().withMessage('File type is required')
      .isIn(['image', 'video', 'audio', 'document']).withMessage('Invalid file type'),
    
    body('fileSize')
      .notEmpty().withMessage('File size is required')
      .isInt({ min: 1, max: 104857600 }).withMessage('File size must be between 1 byte and 100MB'),
    
    // Sanitize file name
    (req, res, next) => {
      if (req.body.fileName) {
        req.body.fileName = this.sanitizeText(req.body.fileName);
      }
      next();
    },
    
    this.handleValidationErrors
  ];

  // Template validation
  validateTemplate = [
    body('name')
      .notEmpty().withMessage('Template name is required')
      .isLength({ min: 2, max: 100 }).withMessage('Template name must be between 2 and 100 characters')
      .matches(/^[a-zA-Z0-9\s_-]+$/).withMessage('Template name contains invalid characters'),
    
    body('content')
      .notEmpty().withMessage('Template content is required')
      .isLength({ min: 1, max: 5000 }).withMessage('Template content must be between 1 and 5000 characters'),
    
    body('category')
      .optional()
      .isLength({ max: 50 }).withMessage('Category must be less than 50 characters')
      .matches(/^[a-zA-Z0-9\s_-]+$/).withMessage('Category contains invalid characters'),
    
    body('language')
      .optional()
      .isIn(['en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'ja', 'zh', 'ar']).withMessage('Invalid language code'),
    
    // Sanitize inputs
    (req, res, next) => {
      if (req.body.name) {
        req.body.name = this.sanitizeText(req.body.name);
      }
      if (req.body.content) {
        req.body.content = this.sanitizeHtml(req.body.content);
      }
      if (req.body.category) {
        req.body.category = this.sanitizeText(req.body.category);
      }
      next();
    },
    
    this.handleValidationErrors
  ];

  // Sanitization methods
  sanitizeText(text) {
    if (typeof text !== 'string') return text;
    
    // Remove control characters
    let sanitized = text.replace(/[\x00-\x1F\x7F]/g, '');
    
    // Remove potential XSS vectors
    sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    sanitized = sanitized.replace(/javascript:/gi, '');
    sanitized = sanitized.replace(/on\w+\s*=/gi, '');
    
    // Trim whitespace
    sanitized = sanitized.trim();
    
    return sanitized;
  }

  sanitizeHtml(html) {
    return sanitizeHtml(html, this.sanitizeOptions.html);
  }

  sanitizeMarkdown(markdown) {
    return sanitizeHtml(markdown, this.sanitizeOptions.markdown);
  }

  // Custom validation methods
  validateWhatsAppNumber(number) {
    // Remove all non-digit characters except +
    const cleaned = number.replace(/[^\d+]/g, '');
    
    // Check if it starts with country code
    if (cleaned.startsWith('+')) {
      return cleaned.length >= 10 && cleaned.length <= 15;
    }
    
    // Assume it's a local number
    return cleaned.length >= 10 && cleaned.length <= 15;
  }

  validateEmail(email) {
    return validator.isEmail(email);
  }

  validateUUID(uuid) {
    return validator.isUUID(uuid);
  }

  validateJSON(jsonString) {
    try {
      JSON.parse(jsonString);
      return true;
    } catch {
      return false;
    }
  }

  // Rate limiting validation
  validateRateLimitRequest(req, limit, windowMs) {
    const clientId = req.ip || req.connection.remoteAddress;
    const key = `rate_limit:${clientId}`;
    
    // This would typically use Redis for distributed rate limiting
    // For now, it's a placeholder implementation
    return true;
  }

  // Content security validation
  validateContentSecurity(content) {
    const suspiciousPatterns = [
      /<script/i,
      /javascript:/i,
      /data:text\/html/i,
      /vbscript:/i,
      /onload=/i,
      /onerror=/i,
      /onclick=/i,
      /onmouseover=/i,
      /<iframe/i,
      /<object/i,
      /<embed/i,
      /<link/i,
      /<meta/i,
      /<base/i
    ];
    
    return !suspiciousPatterns.some(pattern => pattern.test(content));
  }

  // SQL injection prevention
  preventSQLInjection(input) {
    if (typeof input !== 'string') return input;
    
    const sqlPattern = /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|CREATE|ALTER|EXEC|EXECUTE|TRUNCATE)\b)|(''|''|;|--|\/\*|\*\/|xp_|sp_)/i;
    
    if (sqlPattern.test(input)) {
      throw new Error('Potential SQL injection detected');
    }
    
    return input;
  }

  // NoSQL injection prevention
  preventNoSQLInjection(input) {
    if (typeof input !== 'string') return input;
    
    const nosqlPattern = /(\$where|\$ne|\$gt|\$lt|\$gte|\$lte|\$in|\$nin|\$or|\$and|\$not|\$nor|\$exists|\$elemMatch|\$size|\$all|\$regex)/i;
    
    if (nosqlPattern.test(input)) {
      throw new Error('Potential NoSQL injection detected');
    }
    
    return input;
  }

  // Get all validation middleware
  getMiddleware() {
    return {
      validateWebhook: this.validateWebhook,
      validateAIRequest: this.validateAIRequest,
      validateBotCreation: this.validateBotCreation,
      validateUserRegistration: this.validateUserRegistration,
      validateUserLogin: this.validateUserLogin,
      validateAPIKey: this.validateAPIKey,
      validateIdParam: this.validateIdParam,
      validatePagination: this.validatePagination,
      validateFileUpload: this.validateFileUpload,
      validateTemplate: this.validateTemplate,
      handleValidationErrors: this.handleValidationErrors
    };
  }

  // Health check
  healthCheck() {
    return {
      customValidators: Object.keys(this.customValidators).length,
      sanitizeOptions: Object.keys(this.sanitizeOptions).length,
      status: 'healthy'
    };
  }
}

// Export singleton instance
module.exports = new ValidationMiddleware();