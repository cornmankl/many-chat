import Queue from 'bull';
import Redis from 'ioredis';

// Redis configuration with fallback
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy: (times: number) => Math.min(times * 50, 2000)
};

// Create Redis connection
const redis = new Redis(redisConfig);

// Queue types with different priorities
export interface MessageJob {
  id: string;
  from: string;
  to: string;
  content: string;
  type: 'text' | 'image' | 'document' | 'audio';
  timestamp: Date;
  retryCount?: number;
}

export interface AIProcessJob {
  messageId: string;
  prompt: string;
  userId: string;
  conversationId: string;
  aiServiceId: string;
  context?: any;
}

export interface WebhookJob {
  url: string;
  payload: any;
  headers?: Record<string, string>;
  retryCount?: number;
}

// Create different queues for different priorities
const queues = {
  critical: new Queue('critical-messages', { redis: redisConfig }),
  high: new Queue('high-priority', { redis: redisConfig }),
  normal: new Queue('normal-messages', { redis: redisConfig }),
  low: new Queue('low-priority', { redis: redisConfig }),
  ai: new Queue('ai-processing', { redis: redisConfig }),
  webhook: new Queue('webhook-delivery', { redis: redisConfig })
};

// Queue processing configuration
export class QueueManager {
  constructor() {
    this.setupQueues();
    this.setupEventHandlers();
  }

  private setupQueues() {
    // Critical messages - immediate processing
    queues.critical.process(10, async (job) => {
      return await this.processCriticalMessage(job.data);
    });

    // High priority - fast processing
    queues.high.process(20, async (job) => {
      return await this.processHighPriorityMessage(job.data);
    });

    // Normal messages - bulk processing
    queues.normal.process(50, async (job) => {
      return await this.processNormalMessage(job.data);
    });

    // Low priority - background processing
    queues.low.process(10, async (job) => {
      return await this.processLowPriorityMessage(job.data);
    });

    // AI processing - resource intensive
    queues.ai.process(5, async (job) => {
      return await this.processAIRequest(job.data);
    });

    // Webhook delivery
    queues.webhook.process(30, async (job) => {
      return await this.processWebhook(job.data);
    });
  }

  private setupEventHandlers() {
    Object.values(queues).forEach(queue => {
      queue.on('completed', (job) => {
        console.log(`Job ${job.id} completed successfully`);
      });

      queue.on('failed', (job, err) => {
        console.error(`Job ${job.id} failed:`, err.message);
        this.handleJobFailure(job, err);
      });

      queue.on('stalled', (job) => {
        console.warn(`Job ${job.id} stalled`);
      });
    });
  }

  // Add jobs to queues
  async addCriticalMessage(data: MessageJob, options?: any) {
    return await queues.critical.add(data, {
      priority: 100,
      attempts: 3,
      backoff: 'exponential',
      delay: 0,
      ...options
    });
  }

  async addHighPriorityMessage(data: MessageJob, options?: any) {
    return await queues.high.add(data, {
      priority: 80,
      attempts: 3,
      backoff: 'exponential',
      delay: 1000,
      ...options
    });
  }

  async addNormalMessage(data: MessageJob, options?: any) {
    return await queues.normal.add(data, {
      priority: 50,
      attempts: 2,
      backoff: 'fixed',
      delay: 5000,
      ...options
    });
  }

  async addLowPriorityMessage(data: MessageJob, options?: any) {
    return await queues.low.add(data, {
      priority: 20,
      attempts: 1,
      delay: 30000,
      ...options
    });
  }

  async addAIRequest(data: AIProcessJob, options?: any) {
    return await queues.ai.add(data, {
      priority: 70,
      attempts: 2,
      backoff: 'exponential',
      timeout: 60000, // 60 seconds timeout for AI requests
      ...options
    });
  }

  async addWebhookDelivery(data: WebhookJob, options?: any) {
    return await queues.webhook.add(data, {
      priority: 60,
      attempts: 5,
      backoff: 'exponential',
      ...options
    });
  }

  // Message processors
  private async processCriticalMessage(data: MessageJob) {
    console.log('Processing critical message:', data.id);
    // Implement critical message processing logic
    // e.g., emergency notifications, system alerts
    return { success: true, processedAt: new Date() };
  }

  private async processHighPriorityMessage(data: MessageJob) {
    console.log('Processing high priority message:', data.id);
    // Implement high priority processing
    // e.g., customer service responses, urgent notifications
    return { success: true, processedAt: new Date() };
  }

  private async processNormalMessage(data: MessageJob) {
    console.log('Processing normal message:', data.id);
    // Implement normal message processing
    // e.g., regular chat messages, notifications
    return { success: true, processedAt: new Date() };
  }

  private async processLowPriorityMessage(data: MessageJob) {
    console.log('Processing low priority message:', data.id);
    // Implement low priority processing
    // e.g., marketing messages, bulk notifications
    return { success: true, processedAt: new Date() };
  }

  private async processAIRequest(data: AIProcessJob) {
    console.log('Processing AI request:', data.messageId);
    // Implement AI processing logic
    // This would integrate with your AI service
    try {
      // Mock AI processing - replace with actual AI service call
      const response = await this.callAIService(data);
      return { success: true, response, processedAt: new Date() };
    } catch (error) {
      console.error('AI processing failed:', error);
      throw error;
    }
  }

  private async processWebhook(data: WebhookJob) {
    console.log('Processing webhook:', data.url);
    // Implement webhook delivery
    try {
      const response = await fetch(data.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...data.headers
        },
        body: JSON.stringify(data.payload)
      });

      if (!response.ok) {
        throw new Error(`Webhook delivery failed: ${response.status}`);
      }

      return { success: true, statusCode: response.status, processedAt: new Date() };
    } catch (error) {
      console.error('Webhook delivery failed:', error);
      throw error;
    }
  }

  private async callAIService(data: AIProcessJob) {
    // Mock AI service call - implement actual AI integration here
    await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate processing time
    return {
      response: `AI processed: ${data.prompt}`,
      tokensUsed: 100,
      responseTime: 1000
    };
  }

  private handleJobFailure(job: any, error: Error) {
    // Implement failure handling logic
    console.error(`Job ${job.id} failed after ${job.attemptsMade} attempts:`, error);
    
    // Log to monitoring system
    // Send alerts for critical failures
    // Implement dead letter queue for permanently failed jobs
  }

  // Queue management methods
  async getQueueStats() {
    const stats: any = {};
    
    for (const [name, queue] of Object.entries(queues)) {
      const [waiting, active, completed, failed, delayed] = await Promise.all([
        queue.getWaiting(),
        queue.getActive(),
        queue.getCompleted(),
        queue.getFailed(),
        queue.getDelayed()
      ]);

      stats[name] = {
        waiting: waiting.length,
        active: active.length,
        completed: completed.length,
        failed: failed.length,
        delayed: delayed.length
      };
    }

    return stats;
  }

  async cleanOldJobs() {
    // Clean completed jobs older than 24 hours
    const oneDayAgo = 24 * 60 * 60 * 1000;
    
    for (const queue of Object.values(queues)) {
      await queue.clean(oneDayAgo, 'completed', 100);
      await queue.clean(oneDayAgo, 'failed', 50);
    }
  }

  async pauseQueue(queueName: keyof typeof queues) {
    if (queues[queueName]) {
      await queues[queueName].pause();
    }
  }

  async resumeQueue(queueName: keyof typeof queues) {
    if (queues[queueName]) {
      await queues[queueName].resume();
    }
  }
}

// Export singleton instance
export const queueManager = new QueueManager();

// Export individual queues for direct access if needed
export { queues, redis };