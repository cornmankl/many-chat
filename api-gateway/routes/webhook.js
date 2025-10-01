const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();
const { io } = require('../index');

// Store webhooks (in real implementation, use database)
const webhooks = new Map();

// Verify webhook signature (simplified version)
const verifyWebhookSignature = (req, res, next) => {
  const signature = req.header('X-Webhook-Signature');
  const secret = process.env.WEBHOOK_SECRET || 'your-webhook-secret';
  
  // In production, implement proper HMAC verification
  // For now, we'll skip verification for development
  next();
};

// Create webhook subscription
router.post('/subscribe', [
  body('url').isURL().withMessage('Valid URL is required'),
  body('events').isArray().withMessage('Events must be an array'),
  body('botId').trim().notEmpty().withMessage('Bot ID is required')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { url, events, botId, secret } = req.body;
    
    const webhookId = `webhook_${Date.now()}`;
    const webhook = {
      id: webhookId,
      url,
      events,
      botId,
      secret: secret || process.env.WEBHOOK_SECRET,
      isActive: true,
      createdAt: new Date().toISOString(),
      lastTriggered: null
    };

    webhooks.set(webhookId, webhook);

    res.status(201).json({
      success: true,
      webhook,
      message: 'Webhook subscription created successfully'
    });
  } catch (error) {
    console.error('Error creating webhook:', error);
    res.status(500).json({ error: 'Failed to create webhook' });
  }
});

// List webhooks for a bot
router.get('/list/:botId', (req, res) => {
  try {
    const { botId } = req.params;
    const botWebhooks = Array.from(webhooks.values()).filter(w => w.botId === botId);
    
    res.json({
      success: true,
      webhooks: botWebhooks
    });
  } catch (error) {
    console.error('Error listing webhooks:', error);
    res.status(500).json({ error: 'Failed to list webhooks' });
  }
});

// Delete webhook
router.delete('/:webhookId', (req, res) => {
  try {
    const { webhookId } = req.params;
    
    if (!webhooks.has(webhookId)) {
      return res.status(404).json({ error: 'Webhook not found' });
    }

    webhooks.delete(webhookId);
    
    res.json({
      success: true,
      message: 'Webhook deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting webhook:', error);
    res.status(500).json({ error: 'Failed to delete webhook' });
  }
});

// Test webhook
router.post('/test', [
  body('url').isURL().withMessage('Valid URL is required'),
  body('event').trim().notEmpty().withMessage('Event type is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { url, event, payload = {} } = req.body;
    
    const testPayload = {
      event,
      timestamp: new Date().toISOString(),
      test: true,
      ...payload
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Event': event,
          'X-Webhook-Signature': 'test-signature'
        },
        body: JSON.stringify(testPayload)
      });

      const result = {
        success: response.ok,
        status: response.status,
        statusText: response.statusText,
        timestamp: new Date().toISOString()
      };

      res.json({
        success: true,
        result,
        message: 'Webhook test completed'
      });
    } catch (fetchError) {
      res.json({
        success: false,
        error: 'Failed to reach webhook URL',
        details: fetchError.message
      });
    }
  } catch (error) {
    console.error('Error testing webhook:', error);
    res.status(500).json({ error: 'Failed to test webhook' });
  }
});

// Trigger webhook (internal function)
const triggerWebhook = async (event, botId, data) => {
  try {
    const botWebhooks = Array.from(webhooks.values()).filter(w => 
      w.botId === botId && 
      w.isActive && 
      w.events.includes(event)
    );

    const promises = botWebhooks.map(async (webhook) => {
      try {
        const payload = {
          event,
          botId,
          timestamp: new Date().toISOString(),
          data
        };

        const response = await fetch(webhook.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Webhook-Event': event,
            'X-Webhook-Signature': 'signature-placeholder' // Implement proper signing
          },
          body: JSON.stringify(payload)
        });

        // Update last triggered time
        webhook.lastTriggered = new Date().toISOString();

        return {
          webhookId: webhook.id,
          success: response.ok,
          status: response.status
        };
      } catch (error) {
        return {
          webhookId: webhook.id,
          success: false,
          error: error.message
        };
      }
    });

    const results = await Promise.all(promises);
    return results;
  } catch (error) {
    console.error('Error triggering webhooks:', error);
    return [];
  }
};

// WhatsApp message received webhook endpoint
router.post('/whatsapp/message', verifyWebhookSignature, (req, res) => {
  try {
    const { from, message, botId, timestamp } = req.body;
    
    // Trigger webhooks
    triggerWebhook('message.received', botId, {
      from,
      message,
      timestamp
    });

    // Emit real-time event
    io.emit('whatsapp-message-received', {
      from,
      message,
      botId,
      timestamp
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error handling WhatsApp message webhook:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

// WhatsApp message sent webhook endpoint
router.post('/whatsapp/message-sent', verifyWebhookSignature, (req, res) => {
  try {
    const { to, message, messageId, botId, timestamp } = req.body;
    
    // Trigger webhooks
    triggerWebhook('message.sent', botId, {
      to,
      message,
      messageId,
      timestamp
    });

    // Emit real-time event
    io.emit('whatsapp-message-sent', {
      to,
      message,
      messageId,
      botId,
      timestamp
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error handling WhatsApp message sent webhook:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

// Bot status change webhook endpoint
router.post('/bot/status-changed', verifyWebhookSignature, (req, res) => {
  try {
    const { botId, status, previousStatus, timestamp } = req.body;
    
    // Trigger webhooks
    triggerWebhook('bot.status_changed', botId, {
      status,
      previousStatus,
      timestamp
    });

    // Emit real-time event
    io.emit('bot-status-changed', {
      botId,
      status,
      previousStatus,
      timestamp
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error handling bot status webhook:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

// Export trigger function for internal use
module.exports = router;
module.exports.triggerWebhook = triggerWebhook;