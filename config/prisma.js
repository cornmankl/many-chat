const { PrismaClient } = require('@prisma/client');

class PrismaConfig {
  constructor() {
    this.prisma = null;
    this.isConnected = false;
  }

  async initialize() {
    try {
      // Create Prisma client with logging configuration
      this.prisma = new PrismaClient({
        log: [
          {
            emit: 'event',
            level: 'query',
          },
          {
            emit: 'event',
            level: 'error',
          },
          {
            emit: 'event',
            level: 'info',
          },
          {
            emit: 'event',
            level: 'warn',
          },
        ],
        errorFormat: 'pretty',
      });

      // Set up event listeners for logging
      this.setupEventListeners();

      // Test connection
      await this.prisma.$connect();
      this.isConnected = true;
      
      console.log('Prisma client connected successfully');
      
      // Run health check
      await this.healthCheck();
      
    } catch (error) {
      console.error('Failed to initialize Prisma client:', error);
      throw error;
    }
  }

  setupEventListeners() {
    if (!this.prisma) return;

    // Query logging
    this.prisma.$on('query', (e) => {
      if (process.env.NODE_ENV === 'development') {
        console.log(`Query: ${e.query}`);
        console.log(`Params: ${e.params}`);
        console.log(`Duration: ${e.duration}ms`);
      }
    });

    // Error logging
    this.prisma.$on('error', (e) => {
      console.error('Prisma error:', e);
    });

    // Info logging
    this.prisma.$on('info', (e) => {
      console.log('Prisma info:', e);
    });

    // Warning logging
    this.prisma.$on('warn', (e) => {
      console.warn('Prisma warning:', e);
    });
  }

  async healthCheck() {
    try {
      // Test basic query
      await this.prisma.$executeRaw`SELECT 1`;
      console.log('Prisma health check passed');
      return true;
    } catch (error) {
      console.error('Prisma health check failed:', error);
      return false;
    }
  }

  // Get Prisma client instance
  getClient() {
    if (!this.prisma) {
      throw new Error('Prisma client not initialized');
    }
    return this.prisma;
  }

  // User operations
  async createUser(data) {
    try {
      return await this.prisma.user.create({
        data,
        include: {
          bots: true,
          apiKeys: true
        }
      });
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  async getUserById(id) {
    try {
      return await this.prisma.user.findUnique({
        where: { id },
        include: {
          bots: true,
          apiKeys: true
        }
      });
    } catch (error) {
      console.error('Error getting user:', error);
      throw error;
    }
  }

  async getUserByEmail(email) {
    try {
      return await this.prisma.user.findUnique({
        where: { email },
        include: {
          bots: true,
          apiKeys: true
        }
      });
    } catch (error) {
      console.error('Error getting user by email:', error);
      throw error;
    }
  }

  // Bot operations
  async createBot(data) {
    try {
      return await this.prisma.bot.create({
        data,
        include: {
          user: true,
          messages: true,
          sessions: true,
          webhooks: true,
          conversations: true
        }
      });
    } catch (error) {
      console.error('Error creating bot:', error);
      throw error;
    }
  }

  async getBotById(id) {
    try {
      return await this.prisma.bot.findUnique({
        where: { id },
        include: {
          user: true,
          messages: {
            orderBy: { timestamp: 'desc' },
            take: 50
          },
          sessions: {
            orderBy: { createdAt: 'desc' },
            take: 10
          },
          webhooks: true,
          conversations: {
            orderBy: { updatedAt: 'desc' },
            take: 20
          }
        }
      });
    } catch (error) {
      console.error('Error getting bot:', error);
      throw error;
    }
  }

  async getBotsByUserId(userId) {
    try {
      return await this.prisma.bot.findMany({
        where: { userId },
        include: {
          messages: {
            orderBy: { timestamp: 'desc' },
            take: 10
          },
          sessions: {
            orderBy: { createdAt: 'desc' },
            take: 1
          }
        },
        orderBy: { createdAt: 'desc' }
      });
    } catch (error) {
      console.error('Error getting bots by user:', error);
      throw error;
    }
  }

  async updateBot(id, data) {
    try {
      return await this.prisma.bot.update({
        where: { id },
        data,
        include: {
          user: true,
          messages: true,
          sessions: true,
          webhooks: true,
          conversations: true
        }
      });
    } catch (error) {
      console.error('Error updating bot:', error);
      throw error;
    }
  }

  async deleteBot(id) {
    try {
      return await this.prisma.bot.delete({
        where: { id }
      });
    } catch (error) {
      console.error('Error deleting bot:', error);
      throw error;
    }
  }

  // Message operations
  async createMessage(data) {
    try {
      return await this.prisma.message.create({
        data,
        include: {
          bot: true,
          conversation: true
        }
      });
    } catch (error) {
      console.error('Error creating message:', error);
      throw error;
    }
  }

  async getMessagesByBotId(botId, limit = 50, offset = 0) {
    try {
      return await this.prisma.message.findMany({
        where: { botId },
        include: {
          conversation: true
        },
        orderBy: { timestamp: 'desc' },
        take: limit,
        skip: offset
      });
    } catch (error) {
      console.error('Error getting messages:', error);
      throw error;
    }
  }

  async updateMessageStatus(id, status) {
    try {
      return await this.prisma.message.update({
        where: { id },
        data: { 
          status,
          processedAt: status === 'PROCESSED' ? new Date() : null
        }
      });
    } catch (error) {
      console.error('Error updating message status:', error);
      throw error;
    }
  }

  // Session operations
  async createSession(data) {
    try {
      return await this.prisma.session.create({
        data,
        include: {
          bot: true
        }
      });
    } catch (error) {
      console.error('Error creating session:', error);
      throw error;
    }
  }

  async getActiveSessionByBotId(botId) {
    try {
      return await this.prisma.session.findFirst({
        where: { 
          botId,
          status: { in: ['CONNECTED', 'CONNECTING'] }
        },
        include: {
          bot: true
        }
      });
    } catch (error) {
      console.error('Error getting active session:', error);
      throw error;
    }
  }

  async updateSession(id, data) {
    try {
      return await this.prisma.session.update({
        where: { id },
        data,
        include: {
          bot: true
        }
      });
    } catch (error) {
      console.error('Error updating session:', error);
      throw error;
    }
  }

  // Webhook operations
  async createWebhook(data) {
    try {
      return await this.prisma.webhook.create({
        data,
        include: {
          bot: true
        }
      });
    } catch (error) {
      console.error('Error creating webhook:', error);
      throw error;
    }
  }

  async getWebhooksByBotId(botId) {
    try {
      return await this.prisma.webhook.findMany({
        where: { botId },
        include: {
          bot: true
        },
        orderBy: { createdAt: 'desc' }
      });
    } catch (error) {
      console.error('Error getting webhooks:', error);
      throw error;
    }
  }

  // Analytics operations
  async createAnalytics(data) {
    try {
      return await this.prisma.analytics.create({
        data
      });
    } catch (error) {
      console.error('Error creating analytics:', error);
      throw error;
    }
  }

  async getAnalyticsByBotId(botId, metricType, startDate, endDate) {
    try {
      return await this.prisma.analytics.findMany({
        where: {
          botId,
          metricType,
          date: {
            gte: startDate,
            lte: endDate
          }
        },
        orderBy: { date: 'asc' }
      });
    } catch (error) {
      console.error('Error getting analytics:', error);
      throw error;
    }
  }

  // Queue operations
  async createQueueJob(data) {
    try {
      return await this.prisma.queueJob.create({
        data
      });
    } catch (error) {
      console.error('Error creating queue job:', error);
      throw error;
    }
  }

  async updateQueueJob(id, data) {
    try {
      return await this.prisma.queueJob.update({
        where: { id },
        data
      });
    } catch (error) {
      console.error('Error updating queue job:', error);
      throw error;
    }
  }

  async getQueueJobs(queueName, status, limit = 50) {
    try {
      const where = { queueName };
      if (status) where.status = status;

      return await this.prisma.queueJob.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit
      });
    } catch (error) {
      console.error('Error getting queue jobs:', error);
      throw error;
    }
  }

  // Utility methods
  async executeRaw(query, params = []) {
    try {
      return await this.prisma.$executeRawUnsafe(query, params);
    } catch (error) {
      console.error('Error executing raw query:', error);
      throw error;
    }
  }

  async queryRaw(query, params = []) {
    try {
      return await this.prisma.$queryRawUnsafe(query, params);
    } catch (error) {
      console.error('Error querying raw:', error);
      throw error;
    }
  }

  // Transaction support
  async transaction(callback) {
    try {
      return await this.prisma.$transaction(callback);
    } catch (error) {
      console.error('Transaction error:', error);
      throw error;
    }
  }

  // Get connection status
  getStatus() {
    return {
      connected: this.isConnected,
      client: !!this.prisma
    };
  }

  // Graceful shutdown
  async shutdown() {
    try {
      if (this.prisma) {
        await this.prisma.$disconnect();
        this.isConnected = false;
        console.log('Prisma client disconnected');
      }
    } catch (error) {
      console.error('Error shutting down Prisma:', error);
    }
  }
}

// Create and export singleton instance
const prismaConfig = new PrismaConfig();

module.exports = prismaConfig;