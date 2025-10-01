const Redis = require('ioredis');
const crypto = require('crypto');
const logger = require('./logger');

class CacheManager {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.stats = {
      hits: 0,
      misses: 0,
      errors: 0
    };
    
    this.initialize();
  }

  async initialize() {
    try {
      this.client = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD,
        retryDelayOnFailover: 100,
        maxRetriesPerRequest: 3,
        lazyConnect: true,
        connectTimeout: 10000,
        commandTimeout: 5000,
        enableReadyCheck: true,
        retryStrategy: (times) => {
          const delay = Math.min(times * 50, 2000);
          logger.debug(`Redis retry attempt ${times}, delay: ${delay}ms`);
          return delay;
        }
      });

      // Set up event listeners
      this.client.on('connect', () => {
        logger.info('Redis client connected');
        this.isConnected = true;
      });

      this.client.on('ready', () => {
        logger.info('Redis client ready');
      });

      this.client.on('error', (error) => {
        logger.error('Redis client error:', error);
        this.isConnected = false;
        this.stats.errors++;
      });

      this.client.on('reconnecting', () => {
        logger.warn('Redis client reconnecting...');
      });

      this.client.on('end', () => {
        logger.warn('Redis client disconnected');
        this.isConnected = false;
      });

      // Test connection
      await this.client.ping();
      logger.info('Cache manager initialized successfully');
      
    } catch (error) {
      logger.error('Failed to initialize cache manager:', error);
      this.isConnected = false;
    }
  }

  async ensureConnection() {
    if (!this.isConnected || !this.client) {
      await this.initialize();
    }
    return this.isConnected;
  }

  // Generate cache key with namespace
  generateKey(namespace, key) {
    const hash = crypto.createHash('md5').update(key).digest('hex');
    return `${namespace}:${hash}`;
  }

  // Basic cache operations
  async set(key, value, ttl = 3600) {
    try {
      await this.ensureConnection();
      
      const serializedValue = JSON.stringify(value);
      await this.client.setex(key, ttl, serializedValue);
      
      logger.debug(`Cache set: ${key}`, { ttl });
      return true;
    } catch (error) {
      logger.error(`Cache set failed: ${key}`, error);
      this.stats.errors++;
      return false;
    }
  }

  async get(key) {
    try {
      await this.ensureConnection();
      
      const value = await this.client.get(key);
      if (value === null) {
        this.stats.misses++;
        return null;
      }

      this.stats.hits++;
      const parsedValue = JSON.parse(value);
      
      logger.debug(`Cache hit: ${key}`);
      return parsedValue;
    } catch (error) {
      logger.error(`Cache get failed: ${key}`, error);
      this.stats.errors++;
      return null;
    }
  }

  async del(key) {
    try {
      await this.ensureConnection();
      await this.client.del(key);
      
      logger.debug(`Cache deleted: ${key}`);
      return true;
    } catch (error) {
      logger.error(`Cache delete failed: ${key}`, error);
      this.stats.errors++;
      return false;
    }
  }

  async exists(key) {
    try {
      await this.ensureConnection();
      return await this.client.exists(key);
    } catch (error) {
      logger.error(`Cache exists check failed: ${key}`, error);
      this.stats.errors++;
      return false;
    }
  }

  // Get or set pattern with automatic TTL
  async getOrSet(key, fetchFunction, ttl = 3600) {
    try {
      // Try to get from cache first
      const cached = await this.get(key);
      if (cached !== null) {
        return cached;
      }

      // Fetch fresh data
      const data = await fetchFunction();
      
      // Set in cache
      await this.set(key, data, ttl);
      
      return data;
    } catch (error) {
      logger.error(`Cache getOrSet failed: ${key}`, error);
      throw error;
    }
  }

  // Cache user sessions with automatic refresh
  async cacheSession(userId, sessionData, ttl = 3600) {
    const key = this.generateKey('session', userId);
    return await this.set(key, {
      ...sessionData,
      cachedAt: new Date().toISOString()
    }, ttl);
  }

  async getSession(userId) {
    const key = this.generateKey('session', userId);
    const session = await this.get(key);
    
    if (session && session.cachedAt) {
      const cacheAge = Date.now() - new Date(session.cachedAt).getTime();
      if (cacheAge > 1800000) { // 30 minutes
        // Session is stale, refresh in background
        this.refreshSession(userId).catch(error => {
          logger.error('Failed to refresh session:', error);
        });
      }
    }
    
    return session;
  }

  async refreshSession(userId) {
    // This would typically call your session refresh logic
    logger.debug(`Refreshing session for user: ${userId}`);
    // Implementation depends on your session management system
  }

  // Cache AI responses for similar queries
  async cacheAIResponse(messageHash, response, ttl = 86400) {
    const key = this.generateKey('ai', messageHash);
    return await this.set(key, {
      response,
      timestamp: new Date().toISOString(),
      ttl
    }, ttl);
  }

  async getAIResponse(messageHash) {
    const key = this.generateKey('ai', messageHash);
    return await this.get(key);
  }

  // Cache WhatsApp bot sessions
  async cacheBotSession(botId, sessionData, ttl = 7200) {
    const key = this.generateKey('bot_session', botId);
    return await this.set(key, sessionData, ttl);
  }

  async getBotSession(botId) {
    const key = this.generateKey('bot_session', botId);
    return await this.get(key);
  }

  // Cache conversation history
  async cacheConversation(conversationId, messages, ttl = 1800) {
    const key = this.generateKey('conversation', conversationId);
    return await this.set(key, {
      messages,
      lastUpdated: new Date().toISOString()
    }, ttl);
  }

  async getConversation(conversationId) {
    const key = this.generateKey('conversation', conversationId);
    return await this.get(key);
  }

  // Cache user preferences
  async cacheUserPreferences(userId, preferences, ttl = 3600) {
    const key = this.generateKey('user_prefs', userId);
    return await this.set(key, preferences, ttl);
  }

  async getUserPreferences(userId) {
    const key = this.generateKey('user_prefs', userId);
    return await this.get(key);
  }

  // Cache rate limiting data
  async cacheRateLimit(identifier, count, windowSize) {
    const key = this.generateKey('rate_limit', identifier);
    return await this.set(key, {
      count,
      windowStart: Date.now()
    }, windowSize / 1000);
  }

  async getRateLimit(identifier) {
    const key = this.generateKey('rate_limit', identifier);
    return await this.get(key);
  }

  // Cache analytics data
  async cacheAnalytics(key, data, ttl = 300) {
    const cacheKey = this.generateKey('analytics', key);
    return await this.set(cacheKey, data, ttl);
  }

  async getAnalytics(key) {
    const cacheKey = this.generateKey('analytics', key);
    return await this.get(cacheKey);
  }

  // Bulk operations
  async mset(keyValuePairs, ttl = 3600) {
    try {
      await this.ensureConnection();
      
      const pipeline = this.client.pipeline();
      
      for (const [key, value] of keyValuePairs) {
        const serializedValue = JSON.stringify(value);
        pipeline.setex(key, ttl, serializedValue);
      }
      
      await pipeline.exec();
      
      logger.debug(`Cache mset: ${keyValuePairs.length} keys`);
      return true;
    } catch (error) {
      logger.error('Cache mset failed:', error);
      this.stats.errors++;
      return false;
    }
  }

  async mget(keys) {
    try {
      await this.ensureConnection();
      
      const values = await this.client.mget(keys);
      const result = {};
      
      for (let i = 0; i < keys.length; i++) {
        if (values[i] !== null) {
          try {
            result[keys[i]] = JSON.parse(values[i]);
            this.stats.hits++;
          } catch (parseError) {
            logger.error(`Failed to parse cached value for key: ${keys[i]}`, parseError);
            result[keys[i]] = null;
          }
        } else {
          result[keys[i]] = null;
          this.stats.misses++;
        }
      }
      
      return result;
    } catch (error) {
      logger.error('Cache mget failed:', error);
      this.stats.errors++;
      return {};
    }
  }

  // Cache invalidation patterns
  async invalidatePattern(pattern) {
    try {
      await this.ensureConnection();
      
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(...keys);
        logger.info(`Cache invalidation: ${keys.length} keys matching pattern "${pattern}"`);
      }
      
      return keys.length;
    } catch (error) {
      logger.error(`Cache invalidation failed for pattern: ${pattern}`, error);
      this.stats.errors++;
      return 0;
    }
  }

  async invalidateUserCache(userId) {
    const patterns = [
      `session:*${userId}*`,
      `user_prefs:*${userId}*`,
      `rate_limit:*${userId}*`
    ];
    
    let totalInvalidated = 0;
    for (const pattern of patterns) {
      totalInvalidated += await this.invalidatePattern(pattern);
    }
    
    logger.info(`Invalidated user cache for ${userId}: ${totalInvalidated} keys`);
    return totalInvalidated;
  }

  async invalidateBotCache(botId) {
    const patterns = [
      `bot_session:*${botId}*`,
      `conversation:*${botId}*`
    ];
    
    let totalInvalidated = 0;
    for (const pattern of patterns) {
      totalInvalidated += await this.invalidatePattern(pattern);
    }
    
    logger.info(`Invalidated bot cache for ${botId}: ${totalInvalidated} keys`);
    return totalInvalidated;
  }

  // Cache statistics
  getStats() {
    const hitRate = this.stats.hits + this.stats.misses > 0 
      ? (this.stats.hits / (this.stats.hits + this.stats.misses)) * 100 
      : 0;
    
    return {
      ...this.stats,
      hitRate: parseFloat(hitRate.toFixed(2)),
      isConnected: this.isConnected
    };
  }

  async resetStats() {
    this.stats = {
      hits: 0,
      misses: 0,
      errors: 0
    };
    
    logger.info('Cache statistics reset');
  }

  // Cache API keys
  async cacheAPIKey(apiKey, keyData, ttl = 3600) {
    const cacheKey = this.generateKey('api_key', apiKey);
    return await this.set(cacheKey, keyData, ttl);
  }

  async getAPIKey(apiKey) {
    const cacheKey = this.generateKey('api_key', apiKey);
    return await this.get(cacheKey);
  }

  // Health check
  async healthCheck() {
    try {
      await this.ensureConnection();
      
      const testKey = `health_check_${Date.now()}`;
      const testValue = { test: true, timestamp: Date.now() };
      
      // Test set
      await this.set(testKey, testValue, 10);
      
      // Test get
      const retrieved = await this.get(testKey);
      
      // Test delete
      await this.del(testKey);
      
      const isHealthy = retrieved && retrieved.test === true;
      
      return {
        healthy: isHealthy,
        latency: Date.now() - testValue.timestamp,
        stats: this.getStats()
      };
    } catch (error) {
      logger.error('Cache health check failed:', error);
      return {
        healthy: false,
        error: error.message,
        stats: this.getStats()
      };
    }
  }

  // Cleanup expired keys (Redis handles this automatically, but this is for manual cleanup)
  async cleanup() {
    try {
      await this.ensureConnection();
      
      // This is mostly for monitoring, Redis handles TTL automatically
      const info = await this.client.info('keyspace');
      logger.debug('Cache keyspace info:', info);
      
      return true;
    } catch (error) {
      logger.error('Cache cleanup failed:', error);
      return false;
    }
  }

  // Graceful shutdown
  async shutdown() {
    try {
      if (this.client) {
        await this.client.quit();
        logger.info('Cache manager shutdown complete');
      }
    } catch (error) {
      logger.error('Cache manager shutdown failed:', error);
    }
  }
}

// Export singleton instance
module.exports = new CacheManager();