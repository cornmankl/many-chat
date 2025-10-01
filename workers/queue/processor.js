const Queue = require('bull');
const Redis = require('ioredis');
const { Worker } = require('worker_threads');
const path = require('path');
const EventEmitter = require('events');

// Add performance monitoring
class QueueProcessor extends EventEmitter {
  constructor(options = {}) {
    super();
    
    this.options = {
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD || null
      },
      defaultJobOptions: {
        removeOnComplete: 10,
        removeOnFail: 5,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000
        }
      },
      ...options
    };

    this.queues = new Map();
    this.workers = new Map();
    this.stats = {
      processed: 0,
      failed: 0,
      active: 0,
      waiting: 0,
      processingTime: [] // Track processing times
    };
    
    // Add health status tracking
    this.health = {
      status: 'initializing',
      lastError: null,
      errorCount: 0,
      lastUpdate: new Date()
    };

    this.initialize();
  }

  async initialize() {
    try {
      // Create Redis connection
      this.redis = new Redis(this.options.redis);
      
      // Test Redis connection
      await this.redis.ping();
      console.log('Connected to Redis');
      
      // Add Redis error handling
      this.redis.on('error', (error) => {
        this.health.status = 'error';
        this.health.lastError = error.message;
        this.health.errorCount++;
        this.health.lastUpdate = new Date();
        console.error('Redis connection error:', error);
      });
      
      this.redis.on('connect', () => {
        this.health.status = 'connected';
        this.health.lastUpdate = new Date();
        console.log('Redis connected');
      });

      // Initialize queues
      this.initializeQueues();
      
      // Start statistics collection
      this.startStatsCollection();
      
      this.health.status = 'ready';
      console.log('Queue processor initialized');
      
    } catch (error) {
      this.health.status = 'error';
      this.health.lastError = error.message;
      this.health.errorCount++;
      this.health.lastUpdate = new Date();
      
      console.error('Failed to initialize queue processor:', error);
      setTimeout(() => this.initialize(), 5000);
    }
  }

  initializeQueues() {
    // WhatsApp message queue
    const whatsappQueue = new Queue('whatsapp-messages', {
      redis: this.options.redis,
      defaultJobOptions: this.options.defaultJobOptions
    });

    // AI processing queue
    const aiQueue = new Queue('ai-processing', {
      redis: this.options.redis,
      defaultJobOptions: this.options.defaultJobOptions
    });

    // Webhook queue
    const webhookQueue = new Queue('webhooks', {
      redis: this.options.redis,
      defaultJobOptions: this.options.defaultJobOptions
    });

    // Database operations queue
    const dbQueue = new Queue('database-operations', {
      redis: this.options.redis,
      defaultJobOptions: this.options.defaultJobOptions
    });

    // Store queues
    this.queues.set('whatsapp', whatsappQueue);
    this.queues.set('ai', aiQueue);
    this.queues.set('webhook', webhookQueue);
    this.queues.set('database', dbQueue);

    // Set up queue processors
    this.setupProcessors();
  }

  setupProcessors() {
    // WhatsApp message processor
    this.queues.get('whatsapp').process(async (job) => {
      return this.processWhatsAppMessage(job);
    });

    // AI processing processor
    this.queues.get('ai').process(async (job) => {
      return this.processAIRequest(job);
    });

    // Webhook processor
    this.queues.get('webhook').process(async (job) => {
      return this.processWebhook(job);
    });

    // Database operations processor
    this.queues.get('database').process(async (job) => {
      return this.processDatabaseOperation(job);
    });

    // Set up event listeners
    this.queues.forEach((queue, name) => {
      queue.on('completed', (job, result) => {
        this.stats.processed++;
        this.emit('job-completed', { queue: name, job, result });
        console.log(`Job completed in ${name} queue: ${job.id}`);
      });

      queue.on('failed', (job, error) => {
        this.stats.failed++;
        this.emit('job-failed', { queue: name, job, error });
        console.error(`Job failed in ${name} queue: ${job.id}`, error);
      });

      queue.on('active', (job) => {
        this.stats.active++;
        this.emit('job-started', { queue: name, job });
        console.log(`Job started in ${name} queue: ${job.id}`);
      });

      queue.on('stalled', (job) => {
        this.emit('job-stalled', { queue: name, job });
        console.warn(`Job stalled in ${name} queue: ${job.id}`);
      });
    });
  }

  async processWhatsAppMessage(job) {
    const { type, botId, phoneNumber, message, mediaUrl } = job.data;
    
    console.log(`Processing WhatsApp message: ${type} for bot ${botId}`);
    
    // Record start time for performance monitoring
    const startTime = Date.now();

    try {
      switch (type) {
        case 'send':
          // Simulate sending message
          await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
          
          if (Math.random() < 0.05) { // 5% failure rate
            throw new Error('Failed to send WhatsApp message');
          }
          
          // Record processing time
          const processingTime = Date.now() - startTime;
          this.stats.processingTime.push(processingTime);
          if (this.stats.processingTime.length > 1000) {
            this.stats.processingTime.shift(); // Keep only last 1000 records
          }

          return {
            success: true,
            messageId: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            recipient: phoneNumber,
            processingTime, // Include processing time in response
            timestamp: new Date().toISOString()
          };

        case 'receive':
          // Process incoming message
          await new Promise(resolve => setTimeout(resolve, 500));
          
          // Record processing time
          const receiveProcessingTime = Date.now() - startTime;
          this.stats.processingTime.push(receiveProcessingTime);
          if (this.stats.processingTime.length > 1000) {
            this.stats.processingTime.shift();
          }
          
          return {
            success: true,
            processed: true,
            messageId: job.data.messageId,
            processingTime: receiveProcessingTime,
            timestamp: new Date().toISOString()
          };

        default:
          throw new Error(`Unknown WhatsApp message type: ${type}`);
      }
    } catch (error) {
      // Record processing time even for failed jobs
      const processingTime = Date.now() - startTime;
      this.stats.processingTime.push(processingTime);
      if (this.stats.processingTime.length > 1000) {
        this.stats.processingTime.shift();
      }
      
      console.error(`WhatsApp message processing failed:`, error);
      throw error;
    }
  }

  async processAIRequest(job) {
    const { type, prompt, context, botId } = job.data;
    
    console.log(`Processing AI request: ${type} for bot ${botId}`);

    try {
      switch (type) {
        case 'generate-response':
          // Simulate AI processing
          await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 1200));
          
          return {
            success: true,
            response: `AI generated response for: ${prompt.substring(0, 50)}...`,
            confidence: 0.8 + Math.random() * 0.2,
            timestamp: new Date().toISOString()
          };

        case 'analyze-sentiment':
          await new Promise(resolve => setTimeout(resolve, 400 + Math.random() * 600));
          
          const sentiments = ['positive', 'negative', 'neutral'];
          const sentiment = sentiments[Math.floor(Math.random() * sentiments.length)];
          
          return {
            success: true,
            sentiment,
            confidence: 0.7 + Math.random() * 0.3,
            timestamp: new Date().toISOString()
          };

        case 'generate-image':
          await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000));
          
          return {
            success: true,
            imageId: `img_${Date.now()}`,
            prompt,
            timestamp: new Date().toISOString()
          };

        default:
          throw new Error(`Unknown AI request type: ${type}`);
      }
    } catch (error) {
      console.error(`AI request processing failed:`, error);
      throw error;
    }
  }

  async processWebhook(job) {
    const { url, event, payload, retries = 0 } = job.data;
    
    console.log(`Processing webhook: ${event} to ${url}`);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Event': event,
          'X-Webhook-Retry-Count': retries.toString()
        },
        body: JSON.stringify({
          event,
          timestamp: new Date().toISOString(),
          ...payload
        })
      });

      if (!response.ok) {
        throw new Error(`Webhook failed with status ${response.status}`);
      }

      return {
        success: true,
        status: response.status,
        url,
        event,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error(`Webhook processing failed:`, error);
      throw error;
    }
  }

  async processDatabaseOperation(job) {
    const { type, table, data, query } = job.data;
    
    console.log(`Processing database operation: ${type} on ${table}`);

    try {
      switch (type) {
        case 'insert':
          await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));
          
          return {
            success: true,
            operation: 'insert',
            table,
            recordId: `rec_${Date.now()}`,
            timestamp: new Date().toISOString()
          };

        case 'update':
          await new Promise(resolve => setTimeout(resolve, 150 + Math.random() * 250));
          
          return {
            success: true,
            operation: 'update',
            table,
            affectedRows: Math.floor(Math.random() * 5) + 1,
            timestamp: new Date().toISOString()
          };

        case 'delete':
          await new Promise(resolve => setTimeout(resolve, 80 + Math.random() * 120));
          
          return {
            success: true,
            operation: 'delete',
            table,
            affectedRows: 1,
            timestamp: new Date().toISOString()
          };

        case 'query':
          await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 300));
          
          return {
            success: true,
            operation: 'query',
            table,
            results: [], // Mock results
            count: Math.floor(Math.random() * 100),
            timestamp: new Date().toISOString()
          };

        default:
          throw new Error(`Unknown database operation type: ${type}`);
      }
    } catch (error) {
      console.error(`Database operation processing failed:`, error);
      throw error;
    }
  }

  // Public methods for adding jobs
  async addWhatsAppJob(type, data) {
    const queue = this.queues.get('whatsapp');
    return queue.add(type, data, {
      priority: type === 'send' ? 1 : 2
    });
  }

  async addAIJob(type, data) {
    const queue = this.queues.get('ai');
    return queue.add(type, data, {
      priority: 1
    });
  }

  async addWebhookJob(data) {
    const queue = this.queues.get('webhook');
    return queue.add('trigger', data, {
      priority: 3,
      attempts: 5,
      backoff: {
        type: 'exponential',
        delay: 5000
      }
    });
  }

  async addDatabaseJob(type, data) {
    const queue = this.queues.get('database');
    return queue.add(type, data, {
      priority: 2
    });
  }

  // Enhanced getQueueStats with performance metrics
  async getQueueStats() {
    const stats = {
      whatsapp: await this.queues.get('whatsapp').getJobCounts(),
      ai: await this.queues.get('ai').getJobCounts(),
      webhook: await this.queues.get('webhook').getJobCounts(),
      database: await this.queues.get('database').getJobCounts(),
      overall: {
        ...this.stats,
        // Add performance metrics
        avgProcessingTime: this.stats.processingTime.length > 0 
          ? this.stats.processingTime.reduce((a, b) => a + b, 0) / this.stats.processingTime.length 
          : 0,
        minProcessingTime: this.stats.processingTime.length > 0 
          ? Math.min(...this.stats.processingTime) 
          : 0,
        maxProcessingTime: this.stats.processingTime.length > 0 
          ? Math.max(...this.stats.processingTime) 
          : 0
      },
      health: this.health
    };

    return stats;
  }

  // Start periodic statistics collection
  startStatsCollection() {
    setInterval(async () => {
      try {
        this.stats.active = 0;
        this.stats.waiting = 0;

        for (const [name, queue] of this.queues) {
          const counts = await queue.getJobCounts();
          this.stats.active += counts.active;
          this.stats.waiting += counts.waiting;
        }

        this.emit('stats-updated', this.stats);
      } catch (error) {
        console.error('Error collecting stats:', error);
      }
    }, 5000);
  }

  // Graceful shutdown
  async shutdown() {
    console.log('Shutting down queue processor...');
    
    for (const [name, queue] of this.queues) {
      await queue.close();
    }
    
    if (this.redis) {
      await this.redis.quit();
    }
    
    console.log('Queue processor shutdown complete');
  }
}

// Export for use in other modules
module.exports = QueueProcessor;

// If run directly, start the processor
if (require.main === module) {
  const processor = new QueueProcessor();
  
  process.on('SIGINT', async () => {
    await processor.shutdown();
    process.exit(0);
  });
  
  process.on('SIGTERM', async () => {
    await processor.shutdown();
    process.exit(0);
  });
}