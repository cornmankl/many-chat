const { db } = require('../lib/db');
const { queues } = require('../config/queue');
const logger = require('../config/logger');
const GLMService = require('./glmService');

// Add a custom error class for better error handling
class WhatsAppServiceError extends Error {
  constructor(message, code, details = {}) {
    super(message);
    this.name = 'WhatsAppServiceError';
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

class WhatsAppService {
  constructor() {
    this.glmService = GLMService;
    this.conversationHistory = new Map(); // Store conversation history by user ID
    this.priorityMap = {
      'urgent': 'critical',
      'high': 'high',
      'normal': 'normal',
      'low': 'low',
      'bulk': 'low'
    };
  }

  async processIncomingMessage(messageData) {
    try {
      const { from, to, message, timestamp, messageType = 'text' } = messageData;

      // Validate required fields
      if (!from || !to || !message) {
        throw new WhatsAppServiceError(
          'Missing required fields',
          'MISSING_FIELDS',
          { from: !!from, to: !!to, message: !!message }
        );
      }

      // Determine priority based on message content or sender
      const priority = this.determinePriority(messageData);

      // Add to appropriate queue
      const job = await queues[this.priorityMap[priority]].add('incoming-message', {
        from,
        to,
        message,
        timestamp,
        messageType,
        direction: 'incoming'
      }, {
        priority: this.getPriorityValue(priority),
        removeOnComplete: 10,
        removeOnFail: 5
      });

      logger.info(`Queued incoming message from ${from} with priority ${priority}`, {
        jobId: job.id,
        priority,
        from
      });

      return { success: true, jobId: job.id, priority };
    } catch (error) {
      logger.error('Failed to queue incoming message:', {
        error: error.message,
        stack: error.stack,
        code: error.code,
        details: error.details
      });

      // Re-throw custom errors, wrap others
      if (error instanceof WhatsAppServiceError) {
        throw error;
      } else {
        throw new WhatsAppServiceError(
          'Failed to process incoming message',
          'PROCESSING_ERROR',
          { originalError: error.message }
        );
      }
    }
  }

  async sendOutgoingMessage(messageData) {
    try {
      const { to, message, from, messageType = 'text', priority = 'normal' } = messageData;

      // Add to appropriate queue
      const job = await queues[this.priorityMap[priority]].add('outgoing-message', {
        to,
        message,
        from,
        messageType,
        direction: 'outgoing',
        timestamp: new Date().toISOString()
      }, {
        priority: this.getPriorityValue(priority),
        removeOnComplete: 10,
        removeOnFail: 5,
        attempts: 3
      });

      logger.info(`Queued outgoing message to ${to} with priority ${priority}`, {
        jobId: job.id,
        priority,
        to
      });

      return { success: true, jobId: job.id, priority };
    } catch (error) {
      logger.error('Failed to queue outgoing message:', error);
      throw error;
    }
  }

  async processWhatsAppMessage(type, data) {
    try {
      switch (type) {
        case 'incoming-message':
          return await this.handleIncomingMessage(data);

        case 'outgoing-message':
          return await this.handleOutgoingMessage(data);

        default:
          throw new Error(`Unknown message type: ${type}`);
      }
    } catch (error) {
      logger.error(`Failed to process ${type}:`, error);
      throw error;
    }
  }

  async handleIncomingMessage(data) {
    const { from, to, message, timestamp, messageType } = data;

    try {
      // Store message in database
      const storedMessage = await db.message.create({
        data: {
          messageId: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          botId: to, // Assuming 'to' is the bot ID
          direction: 'INCOMING',
          from,
          to,
          content: message,
          messageType: messageType.toUpperCase(),
          status: 'RECEIVED',
          timestamp: new Date(timestamp)
        }
      });

      // Update conversation
      await this.updateConversation(from, to, message);

      // Trigger AI processing if needed
      if (this.requiresAIResponse(message)) {
        await queues.ai.add('analyze-message', {
          messageId: storedMessage.id,
          from,
          message,
          context: await this.getConversationContext(from, to)
        }, {
          priority: 1,
          removeOnComplete: 5
        });
      }

      // Add to analytics queue
      await queues.analytics.add('message-received', {
        messageId: storedMessage.id,
        from,
        timestamp,
        messageType
      });

      logger.info(`Processed incoming message from ${from}`, {
        messageId: storedMessage.id,
        from
      });

      return { success: true, messageId: storedMessage.id };
    } catch (error) {
      logger.error('Failed to handle incoming message:', error);
      throw error;
    }
  }

  async handleOutgoingMessage(data) {
    const { to, message, from, messageType } = data;

    try {
      // Store message in database
      const storedMessage = await db.message.create({
        data: {
          messageId: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          botId: from,
          direction: 'OUTGOING',
          from,
          to,
          content: message,
          messageType: messageType.toUpperCase(),
          status: 'PENDING',
          timestamp: new Date()
        }
      });

      // Send via WhatsApp (this would integrate with your WhatsApp client)
      const sendResult = await this.sendViaWhatsApp(to, message, messageType);

      // Update message status
      await db.message.update({
        where: { id: storedMessage.id },
        data: {
          status: sendResult.success ? 'SENT' : 'FAILED',
          processedAt: new Date()
        }
      });

      // Update conversation
      await this.updateConversation(from, to, message);

      // Add to analytics queue
      await queues.analytics.add('message-sent', {
        messageId: storedMessage.id,
        to,
        timestamp: new Date(),
        messageType,
        success: sendResult.success
      });

      logger.info(`Processed outgoing message to ${to}`, {
        messageId: storedMessage.id,
        to,
        success: sendResult.success
      });

      return { success: sendResult.success, messageId: storedMessage.id };
    } catch (error) {
      logger.error('Failed to handle outgoing message:', error);
      throw error;
    }
  }

  async sendViaWhatsApp(to, message, messageType) {
    // This would integrate with your actual WhatsApp client
    // For now, we'll simulate the sending process

    try {
      // Simulate WhatsApp API call
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Simulate success/failure based on some logic
      const success = Math.random() > 0.1; // 90% success rate

      if (success) {
        return { success: true, messageId: `wa_${Date.now()}` };
      } else {
        throw new Error('WhatsApp sending failed');
      }
    } catch (error) {
      logger.error('WhatsApp sending failed:', error);
      return { success: false, error: error.message };
    }
  }

  async updateConversation(from, to, lastMessage) {
    try {
      const conversation = await db.conversation.upsert({
        where: {
          botId_participant: {
            botId: to,
            participant: from
          }
        },
        update: {
          lastMessage,
          messageCount: {
            increment: 1
          },
          updatedAt: new Date()
        },
        create: {
          botId: to,
          participant: from,
          lastMessage,
          messageCount: 1,
          isActive: true
        }
      });

      return conversation;
    } catch (error) {
      logger.error('Failed to update conversation:', error);
      throw error;
    }
  }

  async getConversationContext(from, to, limit = 10) {
    try {
      const messages = await db.message.findMany({
        where: {
          botId: to,
          from: from,
          direction: 'INCOMING'
        },
        orderBy: {
          timestamp: 'desc'
        },
        take: limit
      });

      return messages.map(msg => ({
        message: msg.content,
        timestamp: msg.timestamp,
        messageType: msg.messageType
      }));
    } catch (error) {
      logger.error('Failed to get conversation context:', error);
      return [];
    }
  }

  determinePriority(messageData) {
    const { message, from } = messageData;

    // Check for urgent keywords
    const urgentKeywords = ['urgent', 'emergency', 'help', 'asap', 'immediately'];
    const hasUrgentKeyword = urgentKeywords.some(keyword =>
      message.toLowerCase().includes(keyword)
    );

    if (hasUrgentKeyword) {
      return 'urgent';
    }

    // Check for high priority senders (you can implement your own logic)
    const highPrioritySenders = ['admin', 'support', 'vip'];
    if (highPrioritySenders.some(sender => from.includes(sender))) {
      return 'high';
    }

    // Default priority
    return 'normal';
  }

  getPriorityValue(priority) {
    const priorityValues = {
      'urgent': 10,
      'high': 7,
      'normal': 5,
      'low': 3,
      'bulk': 1
    };
    return priorityValues[priority] || 5;
  }

  requiresAIResponse(message) {
    // Simple logic to determine if message needs AI response
    const questionWords = ['?', 'what', 'how', 'why', 'when', 'where', 'who'];
    const hasQuestion = questionWords.some(word =>
      message.toLowerCase().includes(word)
    );

    return hasQuestion || message.length > 20;
  }

  async getQueueStats() {
    const stats = {};

    for (const [queueName, queue] of Object.entries(queues)) {
      if (['critical', 'high', 'normal', 'low'].includes(queueName)) {
        const [waiting, active, completed, failed] = await Promise.all([
          queue.getWaiting(),
          queue.getActive(),
          queue.getCompleted(),
          queue.getFailed()
        ]);

        stats[queueName] = {
          waiting: waiting.length,
          active: active.length,
          completed: completed.length,
          failed: failed.length
        };
      }
    }

    return stats;
  }

  async bulkSendMessages(messages, priority = 'low') {
    const results = [];

    for (const messageData of messages) {
      try {
        const result = await this.sendOutgoingMessage({
          ...messageData,
          priority
        });
        results.push(result);
      } catch (error) {
        logger.error('Failed to queue bulk message:', error);
        results.push({ success: false, error: error.message });
      }
    }

    return results;
  }

  async getMessageStats(startDate, endDate) {
    try {
      const stats = await db.$queryRaw`
        SELECT 
          DATE(timestamp) as date,
          direction,
          status,
          COUNT(*) as count
        FROM messages
        WHERE timestamp BETWEEN ${startDate} AND ${endDate}
        GROUP BY DATE(timestamp), direction, status
        ORDER BY date DESC
      `;

      return stats;
    } catch (error) {
      logger.error('Failed to get message stats:', error);
      return [];
    }
  }

  // ManyChat Integration Methods

  async sendViaManyChat(subscriberId, messageData) {
    try {
      const { message, messageType = 'text', buttons = [] } = messageData;

      // Prepare message payload for ManyChat
      const payload = {
        subscriber_id: subscriberId,
        data: {
          version: 'v2',
          content: {
            type: messageType,
            text: message
          }
        }
      };

      // Add buttons if provided
      if (buttons.length > 0) {
        payload.data.content.buttons = buttons;
      }

      // Get ManyChat API token
      const manychatApiToken = process.env.MANYCHAT_API_TOKEN;
      if (!manychatApiToken) {
        throw new WhatsAppServiceError(
          'ManyChat API token not configured',
          'CONFIG_ERROR'
        );
      }

      // Send to ManyChat API
      const response = await fetch(`https://api.manychat.com/fb/sending/send?subscriber_id=${subscriberId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${manychatApiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new WhatsAppServiceError(
          'Failed to send message via ManyChat',
          'MANYCHAT_ERROR',
          { status: response.status, details: errorData }
        );
      }

      const result = await response.json();

      logger.info(`Message sent via ManyChat to subscriber ${subscriberId}`, {
        messageId: result.message_id,
        messageType
      });

      return {
        success: true,
        messageId: result.message_id,
        provider: 'manychat'
      };

    } catch (error) {
      logger.error('Failed to send message via ManyChat:', {
        error: error.message,
        subscriberId,
        stack: error.stack
      });

      if (error instanceof WhatsAppServiceError) {
        throw error;
      } else {
        throw new WhatsAppServiceError(
          'Failed to send message via ManyChat',
          'MANYCHAT_ERROR',
          { originalError: error.message }
        );
      }
    }
  }

  // Process ManyChat webhook events
  async processManyChatWebhook(webhookData) {
    try {
      const { event, sender, conversation, message } = webhookData;

      logger.info('Processing ManyChat webhook', {
        event,
        senderId: sender?.id,
        conversationId: conversation?.id,
        messageType: message?.type
      });

      switch (event) {
        case 'message_received':
          return await this.handleManyChatMessage(webhookData);
        case 'message_delivered':
          return await this.handleDeliveryConfirmation(webhookData);
        case 'message_read':
          return await this.handleReadConfirmation(webhookData);
        default:
          logger.warn(`Unhandled ManyChat event: ${event}`);
          return { status: 'ignored', event };
      }
    } catch (error) {
      logger.error('Error processing ManyChat webhook:', {
        error: error.message,
        stack: error.stack
      });
      throw error;
    }
  }

  // Handle incoming message from ManyChat
  async handleManyChatMessage(webhookData) {
    const { sender, message, conversation } = webhookData;

    // Convert ManyChat message format to internal format
    const internalMessage = {
      from: sender.id,
      to: 'bot',
      message: message.text || message.content,
      timestamp: new Date().toISOString(),
      messageType: message.type || 'text',
      senderName: sender.name,
      conversationId: conversation.id,
      provider: 'manychat',
      useAI: true // Enable AI processing for ManyChat messages
    };

    // Process the message through the enhanced flow
    return await this.processMessage(internalMessage);
  }

  // Handle message delivery confirmation
  async handleDeliveryConfirmation(webhookData) {
    const { message, conversation } = webhookData;

    logger.info('Message delivery confirmed', {
      messageId: message.id,
      conversationId: conversation.id
    });

    // Update message status in database
    // This would typically update a message record to mark it as delivered
    // Implementation depends on your database schema

    return { status: 'delivered', messageId: message.id };
  }

  // Handle message read confirmation
  async handleReadConfirmation(webhookData) {
    const { message, conversation } = webhookData;

    logger.info('Message read confirmed', {
      messageId: message.id,
      conversationId: conversation.id
    });

    // Update message status in database
    // This would typically update a message record to mark it as read
    // Implementation depends on your database schema

    return { status: 'read', messageId: message.id };
  }

  // Check if message should be routed through ManyChat
  shouldUseManyChat(messageData) {
    // Route through ManyChat if:
    // 1. Explicitly configured to use ManyChat
    // 2. Recipient is a ManyChat subscriber
    // 3. Message type is supported by ManyChat

    return (
      messageData.provider === 'manychat' ||
      messageData.useManyChat === true ||
      (messageData.to && messageData.to.startsWith('manychat_'))
    );
  }

  // Enhanced send message method that routes through ManyChat if needed
  async sendMessage(messageData) {
    if (this.shouldUseManyChat(messageData)) {
      // Extract subscriber ID from recipient
      const subscriberId = messageData.to.replace('manychat_', '');

      // Prepare message data for ManyChat
      const manychatData = {
        text: messageData.message,
        type: messageData.messageType || 'text',
        buttons: messageData.buttons || []
      };

      return await this.sendViaManyChat(subscriberId, manychatData);
    } else {
      // Use regular WhatsApp sending
      return await this.sendOutgoingMessage(messageData);
    }
  }

  // Process incoming message with AI analysis
  async processIncomingMessageWithAI(messageData) {
    try {
      const { from, message, conversationId } = messageData;

      // Get or create conversation history
      if (!this.conversationHistory.has(from)) {
        this.conversationHistory.set(from, []);
      }

      const history = this.conversationHistory.get(from);

      // Add user message to history
      history.push({
        role: 'user',
        content: message,
        timestamp: new Date().toISOString()
      });

      // Analyze message with GLM-4.6
      const analysis = await this.glmService.analyzeMessage(message, {
        conversationId,
        messageCount: history.length
      });

      // Generate AI response
      const aiResponse = await this.glmService.generateBotResponse(
        message,
        history,
        'You are a helpful WhatsApp bot assistant. Be friendly, concise, and helpful.'
      );

      // Add AI response to history
      history.push({
        role: 'assistant',
        content: aiResponse,
        timestamp: new Date().toISOString()
      });

      // Keep only last 10 messages in history
      if (history.length > 10) {
        this.conversationHistory.set(from, history.slice(-10));
      }

      // Prepare response data
      const responseData = {
        to: from,
        message: aiResponse,
        messageType: 'text',
        provider: 'whatsapp',
        aiAnalysis: analysis,
        conversationId
      };

      // Send response
      const result = await this.sendOutgoingMessage(responseData);

      // Log the interaction
      logger.info('AI-powered message processed', {
        from,
        message: message.substring(0, 100),
        response: aiResponse.substring(0, 100),
        intent: analysis.intent,
        sentiment: analysis.sentiment
      });

      return {
        success: true,
        messageId: result.messageId,
        aiResponse,
        analysis
      };

    } catch (error) {
      logger.error('Error processing message with AI', {
        error: error.message,
        from: messageData.from,
        message: messageData.message?.substring(0, 100)
      });

      // Fallback to regular processing
      return await this.processIncomingMessage(messageData);
    }
  }

  // Generate product recommendation using GLM-4.6
  async generateProductRecommendation(userQuery, products = [], userId) {
    try {
      const recommendation = await this.glmService.generateProductRecommendation(userQuery, products);

      logger.info('Product recommendation generated', {
        userId,
        query: userQuery.substring(0, 100),
        recommendation: recommendation.recommendation,
        confidence: recommendation.confidence
      });

      return recommendation;
    } catch (error) {
      logger.error('Error generating product recommendation', {
        error: error.message,
        userId,
        query: userQuery.substring(0, 100)
      });

      throw error;
    }
  }

  // Generate order status update using GLM-4.6
  async generateOrderStatusUpdate(orderDetails, userId) {
    try {
      const statusMessage = await this.glmService.generateOrderStatusUpdate(orderDetails);

      logger.info('Order status update generated', {
        userId,
        orderId: orderDetails.orderId,
        status: orderDetails.status
      });

      return statusMessage;
    } catch (error) {
      logger.error('Error generating order status update', {
        error: error.message,
        userId,
        orderDetails: JSON.stringify(orderDetails).substring(0, 100)
      });

      throw error;
    }
  }

  // Get conversation history for a user
  getConversationHistory(userId) {
    return this.conversationHistory.get(userId) || [];
  }

  // Clear conversation history for a user
  clearConversationHistory(userId) {
    this.conversationHistory.delete(userId);
    logger.info('Conversation history cleared', { userId });
  }

  // Enhanced message processing with AI routing
  async processMessage(messageData) {
    try {
      const { message, useAI = true } = messageData;

      // Check if AI processing is enabled
      if (useAI && this.glmService) {
        // Check if message contains keywords that trigger AI processing
        const aiKeywords = ['help', 'recommend', 'suggest', 'what is', 'how to', 'tell me', 'explain'];
        const containsAIKeyword = aiKeywords.some(keyword =>
          message.toLowerCase().includes(keyword)
        );

        if (containsAIKeyword) {
          return await this.processIncomingMessageWithAI(messageData);
        }
      }

      // Default to regular processing
      return await this.processIncomingMessage(messageData);

    } catch (error) {
      logger.error('Error in enhanced message processing', {
        error: error.message,
        messageData: {
          from: messageData.from,
          message: messageData.message?.substring(0, 100)
        }
      });

      throw error;
    }
  }
}

module.exports = WhatsAppService;