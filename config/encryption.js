const crypto = require('crypto');
const logger = require('./logger');

class EncryptionService {
  constructor() {
    this.algorithm = 'aes-256-gcm';
    this.keyLength = 32; // 256 bits
    this.ivLength = 16; // 96 bits for GCM
    this.tagLength = 16; // 128 bits for GCM
    this.saltLength = 16; // For key derivation
    
    // Initialize encryption key
    this.initializeKey();
  }

  initializeKey() {
    // Get encryption key from environment or generate one
    let key = process.env.ENCRYPTION_KEY;
    
    if (!key) {
      // Generate a random key for development
      logger.warn('No ENCRYPTION_KEY provided, generating random key for development');
      key = crypto.randomBytes(this.keyLength).toString('hex');
    }
    
    // Ensure key is proper length
    if (key.length !== this.keyLength * 2) { // hex string is 2x byte length
      throw new Error(`Encryption key must be ${this.keyLength * 2} characters long (hex encoded)`);
    }
    
    this.key = Buffer.from(key, 'hex');
    logger.info('Encryption service initialized');
  }

  // Encrypt data with AES-256-GCM
  encrypt(text, additionalData = null) {
    try {
      if (typeof text !== 'string') {
        throw new Error('Data to encrypt must be a string');
      }

      // Generate random IV
      const iv = crypto.randomBytes(this.ivLength);
      
      // Create cipher
      const cipher = crypto.createCipherGCM(this.algorithm, this.key, iv);
      
      // Set additional authenticated data if provided
      if (additionalData) {
        cipher.setAAD(Buffer.from(additionalData));
      }
      
      // Encrypt the data
      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      // Get authentication tag
      const tag = cipher.getAuthTag();
      
      // Return encrypted data with IV and tag
      return {
        encrypted,
        iv: iv.toString('hex'),
        tag: tag.toString('hex'),
        algorithm: this.algorithm
      };
    } catch (error) {
      logger.error('Encryption failed:', error);
      throw new Error(`Encryption failed: ${error.message}`);
    }
  }

  // Decrypt data with AES-256-GCM
  decrypt(encryptedData, additionalData = null) {
    try {
      const { encrypted, iv, tag, algorithm } = encryptedData;
      
      if (!encrypted || !iv || !tag) {
        throw new Error('Invalid encrypted data format');
      }
      
      if (algorithm !== this.algorithm) {
        throw new Error(`Unsupported algorithm: ${algorithm}`);
      }
      
      // Create decipher
      const decipher = crypto.createDecipherGCM(
        this.algorithm, 
        this.key, 
        Buffer.from(iv, 'hex')
      );
      
      // Set authentication tag
      decipher.setAuthTag(Buffer.from(tag, 'hex'));
      
      // Set additional authenticated data if provided
      if (additionalData) {
        decipher.setAAD(Buffer.from(additionalData));
      }
      
      // Decrypt the data
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      logger.error('Decryption failed:', error);
      throw new Error(`Decryption failed: ${error.message}`);
    }
  }

  // Hash password using PBKDF2
  hashPassword(password, salt = null) {
    try {
      if (!password) {
        throw new Error('Password is required');
      }
      
      // Generate salt if not provided
      if (!salt) {
        salt = crypto.randomBytes(this.saltLength).toString('hex');
      }
      
      // Hash password
      const hash = crypto.pbkdf2Sync(
        password,
        salt,
        100000, // iterations
        64, // key length
        'sha512' // digest
      ).toString('hex');
      
      return {
        hash,
        salt,
        algorithm: 'pbkdf2',
        iterations: 100000,
        keyLength: 64,
        digest: 'sha512'
      };
    } catch (error) {
      logger.error('Password hashing failed:', error);
      throw new Error(`Password hashing failed: ${error.message}`);
    }
  }

  // Verify password against hash
  verifyPassword(password, hash, salt) {
    try {
      const hashedPassword = this.hashPassword(password, salt);
      return hashedPassword.hash === hash;
    } catch (error) {
      logger.error('Password verification failed:', error);
      return false;
    }
  }

  // Generate secure random token
  generateToken(length = 32) {
    try {
      return crypto.randomBytes(length).toString('hex');
    } catch (error) {
      logger.error('Token generation failed:', error);
      throw new Error(`Token generation failed: ${error.message}`);
    }
  }

  // Generate secure random string (alphanumeric)
  generateRandomString(length = 16) {
    try {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      let result = '';
      
      for (let i = 0; i < length; i++) {
        const randomIndex = crypto.randomInt(0, chars.length);
        result += chars[randomIndex];
      }
      
      return result;
    } catch (error) {
      logger.error('Random string generation failed:', error);
      throw new Error(`Random string generation failed: ${error.message}`);
    }
  }

  // Encrypt sensitive configuration
  encryptConfig(config) {
    try {
      const encryptedConfig = {};
      
      for (const [key, value] of Object.entries(config)) {
        if (this.isSensitiveField(key)) {
          encryptedConfig[key] = this.encrypt(value.toString());
        } else {
          encryptedConfig[key] = value;
        }
      }
      
      return encryptedConfig;
    } catch (error) {
      logger.error('Config encryption failed:', error);
      throw new Error(`Config encryption failed: ${error.message}`);
    }
  }

  // Decrypt sensitive configuration
  decryptConfig(encryptedConfig) {
    try {
      const config = {};
      
      for (const [key, value] of Object.entries(encryptedConfig)) {
        if (this.isSensitiveField(key) && typeof value === 'object' && value.encrypted) {
          config[key] = this.decrypt(value);
        } else {
          config[key] = value;
        }
      }
      
      return config;
    } catch (error) {
      logger.error('Config decryption failed:', error);
      throw new Error(`Config decryption failed: ${error.message}`);
    }
  }

  // Check if field is sensitive
  isSensitiveField(fieldName) {
    const sensitiveFields = [
      'password',
      'secret',
      'key',
      'token',
      'apiKey',
      'apiSecret',
      'accessToken',
      'refreshToken',
      'privateKey',
      'certificate',
      'credential',
      'auth'
    ];
    
    const lowerFieldName = fieldName.toLowerCase();
    return sensitiveFields.some(field => lowerFieldName.includes(field));
  }

  // Encrypt file data
  encryptFileData(buffer, additionalData = null) {
    try {
      if (!Buffer.isBuffer(buffer)) {
        throw new Error('File data must be a Buffer');
      }
      
      // Generate random IV
      const iv = crypto.randomBytes(this.ivLength);
      
      // Create cipher
      const cipher = crypto.createCipherGCM(this.algorithm, this.key, iv);
      
      // Set additional authenticated data if provided
      if (additionalData) {
        cipher.setAAD(Buffer.from(additionalData));
      }
      
      // Encrypt the data
      const encrypted = Buffer.concat([
        cipher.update(buffer),
        cipher.final()
      ]);
      
      // Get authentication tag
      const tag = cipher.getAuthTag();
      
      // Return encrypted data with IV and tag
      return {
        encrypted: encrypted.toString('base64'),
        iv: iv.toString('hex'),
        tag: tag.toString('hex'),
        algorithm: this.algorithm,
        originalSize: buffer.length
      };
    } catch (error) {
      logger.error('File encryption failed:', error);
      throw new Error(`File encryption failed: ${error.message}`);
    }
  }

  // Decrypt file data
  decryptFileData(encryptedData, additionalData = null) {
    try {
      const { encrypted, iv, tag, algorithm, originalSize } = encryptedData;
      
      if (!encrypted || !iv || !tag) {
        throw new Error('Invalid encrypted file data format');
      }
      
      // Create decipher
      const decipher = crypto.createDecipherGCM(
        this.algorithm, 
        this.key, 
        Buffer.from(iv, 'hex')
      );
      
      // Set authentication tag
      decipher.setAuthTag(Buffer.from(tag, 'hex'));
      
      // Set additional authenticated data if provided
      if (additionalData) {
        decipher.setAAD(Buffer.from(additionalData));
      }
      
      // Decrypt the data
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encrypted, 'base64')),
        decipher.final()
      ]);
      
      return decrypted;
    } catch (error) {
      logger.error('File decryption failed:', error);
      throw new Error(`File decryption failed: ${error.message}`);
    }
  }

  // Generate HMAC for data integrity
  generateHMAC(data, key = null) {
    try {
      const hmacKey = key || this.key;
      const hmac = crypto.createHmac('sha256', hmacKey);
      hmac.update(data);
      return hmac.digest('hex');
    } catch (error) {
      logger.error('HMAC generation failed:', error);
      throw new Error(`HMAC generation failed: ${error.message}`);
    }
  }

  // Verify HMAC
  verifyHMAC(data, hmac, key = null) {
    try {
      const computedHMAC = this.generateHMAC(data, key);
      return computedHMAC === hmac;
    } catch (error) {
      logger.error('HMAC verification failed:', error);
      return false;
    }
  }

  // Encrypt JWT payload
  encryptJWTPayload(payload) {
    try {
      const payloadString = JSON.stringify(payload);
      return this.encrypt(payloadString);
    } catch (error) {
      logger.error('JWT payload encryption failed:', error);
      throw new Error(`JWT payload encryption failed: ${error.message}`);
    }
  }

  // Decrypt JWT payload
  decryptJWTPayload(encryptedPayload) {
    try {
      const payloadString = this.decrypt(encryptedPayload);
      return JSON.parse(payloadString);
    } catch (error) {
      logger.error('JWT payload decryption failed:', error);
      throw new Error(`JWT payload decryption failed: ${error.message}`);
    }
  }

  // Secure random number generation
  secureRandom(min = 0, max = Number.MAX_SAFE_INTEGER) {
    try {
      const range = max - min + 1;
      const randomBytes = crypto.randomBytes(4);
      const randomValue = randomBytes.readUInt32BE(0);
      return min + (randomValue % range);
    } catch (error) {
      logger.error('Secure random generation failed:', error);
      throw new Error(`Secure random generation failed: ${error.message}`);
    }
  }

  // Generate UUID v4
  generateUUID() {
    try {
      return crypto.randomUUID();
    } catch (error) {
      // Fallback for older Node.js versions
      const bytes = crypto.randomBytes(16);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      
      return [
        bytes.toString('hex', 0, 4),
        bytes.toString('hex', 4, 6),
        bytes.toString('hex', 6, 8),
        bytes.toString('hex', 8, 10),
        bytes.toString('hex', 10, 16)
      ].join('-');
    }
  }

  // Key derivation function
  deriveKey(password, salt, iterations = 100000) {
    try {
      return crypto.pbkdf2Sync(
        password,
        salt,
        iterations,
        this.keyLength,
        'sha256'
      );
    } catch (error) {
      logger.error('Key derivation failed:', error);
      throw new Error(`Key derivation failed: ${error.message}`);
    }
  }

  // Health check
  healthCheck() {
    try {
      // Test encryption/decryption
      const testData = 'test data';
      const encrypted = this.encrypt(testData);
      const decrypted = this.decrypt(encrypted);
      
      const encryptionWorks = decrypted === testData;
      
      // Test password hashing
      const password = 'testPassword123';
      const hashed = this.hashPassword(password);
      const verificationWorks = this.verifyPassword(password, hashed.hash, hashed.salt);
      
      // Test token generation
      const token = this.generateToken(16);
      const tokenGenerationWorks = token.length === 32; // 16 bytes = 32 hex chars
      
      return {
        healthy: encryptionWorks && verificationWorks && tokenGenerationWorks,
        algorithm: this.algorithm,
        keyLength: this.keyLength,
        tests: {
          encryption: encryptionWorks,
          passwordHashing: verificationWorks,
          tokenGeneration: tokenGenerationWorks
        }
      };
    } catch (error) {
      logger.error('Encryption service health check failed:', error);
      return {
        healthy: false,
        error: error.message
      };
    }
  }

  // Rotate encryption key
  rotateKey(newKey) {
    try {
      if (!newKey || newKey.length !== this.keyLength * 2) {
        throw new Error(`New key must be ${this.keyLength * 2} characters long (hex encoded)`);
      }
      
      const oldKey = this.key;
      this.key = Buffer.from(newKey, 'hex');
      
      logger.info('Encryption key rotated successfully');
      
      return {
        success: true,
        oldKey: oldKey.toString('hex'),
        newKey: newKey
      };
    } catch (error) {
      logger.error('Key rotation failed:', error);
      throw new Error(`Key rotation failed: ${error.message}`);
    }
  }
}

// Export singleton instance
module.exports = new EncryptionService();