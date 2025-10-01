const Redis = require('ioredis');

class RedisConfig {
  constructor() {
    this.client = null;
    this.subscriber = null;
    this.publisher = null;
    this.isConnected = false;
  }

  async initialize() {
    try {
      const config = {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || null,
        db: process.env.REDIS_DB || 0,
        retryDelayOnFailover: 100,
        maxRetriesPerRequest: 3,
        lazyConnect: true,
        enableReadyCheck: false,
        connectTimeout: 10000,
        commandTimeout: 5000,
        keepAlive: true,
        family: process.env.REDIS_FAMILY || 4,
        keyPrefix: process.env.REDIS_PREFIX || 'whatsapp-bot:',
        showFriendlyErrorStack: process.env.NODE_ENV === 'development'
      };

      // Main client
      this.client = new Redis(config);
      
      // Subscriber client
      this.subscriber = new Redis(config);
      
      // Publisher client
      this.publisher = new Redis(config);

      // Set up event listeners
      this.setupEventListeners();

      // Connect to Redis
      await this.client.connect();
      await this.subscriber.connect();
      await this.publisher.connect();

      this.isConnected = true;
      console.log('Redis connected successfully');

    } catch (error) {
      console.error('Failed to connect to Redis:', error);
      throw error;
    }
  }

  setupEventListeners() {
    // Main client events
    this.client.on('connect', () => {
      console.log('Redis client connected');
    });

    this.client.on('ready', () => {
      console.log('Redis client ready');
    });

    this.client.on('error', (error) => {
      console.error('Redis client error:', error);
    });

    this.client.on('close', () => {
      console.log('Redis client connection closed');
    });

    this.client.on('reconnecting', (delay) => {
      console.log(`Redis client reconnecting in ${delay}ms`);
    });

    // Subscriber events
    this.subscriber.on('connect', () => {
      console.log('Redis subscriber connected');
    });

    this.subscriber.on('message', (channel, message) => {
      console.log(`Received message from channel ${channel}:`, message);
    });

    // Publisher events
    this.publisher.on('connect', () => {
      console.log('Redis publisher connected');
    });
  }

  // Basic Redis operations
  async set(key, value, options = {}) {
    try {
      const serializedValue = typeof value === 'object' ? JSON.stringify(value) : value;
      
      if (options.ex || options.expire) {
        return await this.client.setex(key, options.ex || options.expire, serializedValue);
      }
      
      return await this.client.set(key, serializedValue);
    } catch (error) {
      console.error('Redis set error:', error);
      throw error;
    }
  }

  async get(key, parseJson = true) {
    try {
      const value = await this.client.get(key);
      
      if (value === null) return null;
      
      return parseJson ? JSON.parse(value) : value;
    } catch (error) {
      console.error('Redis get error:', error);
      throw error;
    }
  }

  async del(key) {
    try {
      return await this.client.del(key);
    } catch (error) {
      console.error('Redis del error:', error);
      throw error;
    }
  }

  async exists(key) {
    try {
      return await this.client.exists(key);
    } catch (error) {
      console.error('Redis exists error:', error);
      throw error;
    }
  }

  async expire(key, seconds) {
    try {
      return await this.client.expire(key, seconds);
    } catch (error) {
      console.error('Redis expire error:', error);
      throw error;
    }
  }

  async ttl(key) {
    try {
      return await this.client.ttl(key);
    } catch (error) {
      console.error('Redis ttl error:', error);
      throw error;
    }
  }

  // Hash operations
  async hset(key, field, value) {
    try {
      const serializedValue = typeof value === 'object' ? JSON.stringify(value) : value;
      return await this.client.hset(key, field, serializedValue);
    } catch (error) {
      console.error('Redis hset error:', error);
      throw error;
    }
  }

  async hget(key, field, parseJson = true) {
    try {
      const value = await this.client.hget(key, field);
      
      if (value === null) return null;
      
      return parseJson ? JSON.parse(value) : value;
    } catch (error) {
      console.error('Redis hget error:', error);
      throw error;
    }
  }

  async hgetall(key, parseJson = true) {
    try {
      const result = await this.client.hgetall(key);
      
      if (!result) return {};
      
      if (parseJson) {
        Object.keys(result).forEach(field => {
          try {
            result[field] = JSON.parse(result[field]);
          } catch (e) {
            // Keep as string if not JSON
          }
        });
      }
      
      return result;
    } catch (error) {
      console.error('Redis hgetall error:', error);
      throw error;
    }
  }

  async hdel(key, field) {
    try {
      return await this.client.hdel(key, field);
    } catch (error) {
      console.error('Redis hdel error:', error);
      throw error;
    }
  }

  // List operations
  async lpush(key, value) {
    try {
      const serializedValue = typeof value === 'object' ? JSON.stringify(value) : value;
      return await this.client.lpush(key, serializedValue);
    } catch (error) {
      console.error('Redis lpush error:', error);
      throw error;
    }
  }

  async rpush(key, value) {
    try {
      const serializedValue = typeof value === 'object' ? JSON.stringify(value) : value;
      return await this.client.rpush(key, serializedValue);
    } catch (error) {
      console.error('Redis rpush error:', error);
      throw error;
    }
  }

  async lpop(key, parseJson = true) {
    try {
      const value = await this.client.lpop(key);
      
      if (value === null) return null;
      
      return parseJson ? JSON.parse(value) : value;
    } catch (error) {
      console.error('Redis lpop error:', error);
      throw error;
    }
  }

  async rpop(key, parseJson = true) {
    try {
      const value = await this.client.rpop(key);
      
      if (value === null) return null;
      
      return parseJson ? JSON.parse(value) : value;
    } catch (error) {
      console.error('Redis rpop error:', error);
      throw error;
    }
  }

  async llen(key) {
    try {
      return await this.client.llen(key);
    } catch (error) {
      console.error('Redis llen error:', error);
      throw error;
    }
  }

  // Set operations
  async sadd(key, value) {
    try {
      const serializedValue = typeof value === 'object' ? JSON.stringify(value) : value;
      return await this.client.sadd(key, serializedValue);
    } catch (error) {
      console.error('Redis sadd error:', error);
      throw error;
    }
  }

  async srem(key, value) {
    try {
      const serializedValue = typeof value === 'object' ? JSON.stringify(value) : value;
      return await this.client.srem(key, serializedValue);
    } catch (error) {
      console.error('Redis srem error:', error);
      throw error;
    }
  }

  async smembers(key, parseJson = true) {
    try {
      const members = await this.client.smembers(key);
      
      if (!parseJson) return members;
      
      return members.map(member => {
        try {
          return JSON.parse(member);
        } catch (e) {
          return member;
        }
      });
    } catch (error) {
      console.error('Redis smembers error:', error);
      throw error;
    }
  }

  // Pub/Sub operations
  async subscribe(channel, callback) {
    try {
      await this.subscriber.subscribe(channel);
      this.subscriber.on('message', (ch, message) => {
        if (ch === channel) {
          try {
            const parsedMessage = JSON.parse(message);
            callback(parsedMessage);
          } catch (e) {
            callback(message);
          }
        }
      });
      console.log(`Subscribed to channel: ${channel}`);
    } catch (error) {
      console.error('Redis subscribe error:', error);
      throw error;
    }
  }

  async publish(channel, message) {
    try {
      const serializedMessage = typeof message === 'object' ? JSON.stringify(message) : message;
      return await this.publisher.publish(channel, serializedMessage);
    } catch (error) {
      console.error('Redis publish error:', error);
      throw error;
    }
  }

  // Utility methods
  async clear() {
    try {
      return await this.client.flushdb();
    } catch (error) {
      console.error('Redis clear error:', error);
      throw error;
    }
  }

  async keys(pattern = '*') {
    try {
      return await this.client.keys(pattern);
    } catch (error) {
      console.error('Redis keys error:', error);
      throw error;
    }
  }

  async ping() {
    try {
      return await this.client.ping();
    } catch (error) {
      console.error('Redis ping error:', error);
      throw error;
    }
  }

  // Get connection status
  getStatus() {
    return {
      connected: this.isConnected,
      clientConnected: this.client?.status === 'ready',
      subscriberConnected: this.subscriber?.status === 'ready',
      publisherConnected: this.publisher?.status === 'ready'
    };
  }

  // Graceful shutdown
  async shutdown() {
    try {
      console.log('Shutting down Redis connections...');
      
      if (this.client) {
        await this.client.quit();
      }
      
      if (this.subscriber) {
        await this.subscriber.quit();
      }
      
      if (this.publisher) {
        await this.publisher.quit();
      }
      
      this.isConnected = false;
      console.log('Redis connections closed');
    } catch (error) {
      console.error('Error shutting down Redis:', error);
    }
  }
}

// Create and export singleton instance
const redisConfig = new RedisConfig();

module.exports = redisConfig;