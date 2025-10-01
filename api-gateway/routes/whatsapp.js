const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();
const { io } = require('../index');

// Mock database for WhatsApp bots (in real implementation, use Prisma)
const bots = new Map();
const sessions = new Map();

// Validation middleware
const validateBotCreation = [
  body('name').trim().notEmpty().withMessage('Bot name is required'),
  body('phoneNumber').trim().notEmpty().withMessage('Phone number is required'),
  body('webhookUrl').optional().isURL().withMessage('Valid webhook URL required')
];

// Create a new WhatsApp bot
router.post('/bots', validateBotCreation, (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, phoneNumber, webhookUrl, aiEnabled } = req.body;
    const botId = `bot_${Date.now()}`;
    
    const bot = {
      id: botId,
      name,
      phoneNumber,
      webhookUrl,
      aiEnabled: aiEnabled || false,
      status: 'created',
      createdAt: new Date().toISOString(),
      userId: req.user.userId
    };

    bots.set(botId, bot);
    
    // Emit real-time update
    io.emit('bot-created', bot);

    res.status(201).json({
      success: true,
      bot
    });
  } catch (error) {
    console.error('Error creating bot:', error);
    res.status(500).json({ error: 'Failed to create bot' });
  }
});

// Get all bots for user
router.get('/bots', (req, res) => {
  try {
    const userBots = Array.from(bots.values()).filter(bot => bot.userId === req.user.userId);
    res.json({ bots: userBots });
  } catch (error) {
    console.error('Error fetching bots:', error);
    res.status(500).json({ error: 'Failed to fetch bots' });
  }
});

// Get specific bot
router.get('/bots/:id', (req, res) => {
  try {
    const bot = bots.get(req.params.id);
    if (!bot || bot.userId !== req.user.userId) {
      return res.status(404).json({ error: 'Bot not found' });
    }
    res.json({ bot });
  } catch (error) {
    console.error('Error fetching bot:', error);
    res.status(500).json({ error: 'Failed to fetch bot' });
  }
});

// Start bot session
router.post('/bots/:id/start', (req, res) => {
  try {
    const bot = bots.get(req.params.id);
    if (!bot || bot.userId !== req.user.userId) {
      return res.status(404).json({ error: 'Bot not found' });
    }

    bot.status = 'starting';
    sessions.set(req.params.id, {
      status: 'initializing',
      connectedAt: new Date().toISOString()
    });

    // Simulate bot startup
    setTimeout(() => {
      bot.status = 'running';
      sessions.get(req.params.id).status = 'connected';
      
      // Emit real-time update
      io.to(`bot-${req.params.id}`).emit('bot-status-changed', {
        botId: req.params.id,
        status: 'running'
      });
    }, 3000);

    res.json({ success: true, message: 'Bot starting...' });
  } catch (error) {
    console.error('Error starting bot:', error);
    res.status(500).json({ error: 'Failed to start bot' });
  }
});

// Stop bot session
router.post('/bots/:id/stop', (req, res) => {
  try {
    const bot = bots.get(req.params.id);
    if (!bot || bot.userId !== req.user.userId) {
      return res.status(404).json({ error: 'Bot not found' });
    }

    bot.status = 'stopped';
    sessions.delete(req.params.id);

    // Emit real-time update
    io.to(`bot-${req.params.id}`).emit('bot-status-changed', {
      botId: req.params.id,
      status: 'stopped'
    });

    res.json({ success: true, message: 'Bot stopped' });
  } catch (error) {
    console.error('Error stopping bot:', error);
    res.status(500).json({ error: 'Failed to stop bot' });
  }
});

// Send message
router.post('/bots/:id/send', [
  body('to').trim().notEmpty().withMessage('Recipient number is required'),
  body('message').trim().notEmpty().withMessage('Message is required')
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const bot = bots.get(req.params.id);
    if (!bot || bot.userId !== req.user.userId) {
      return res.status(404).json({ error: 'Bot not found' });
    }

    if (bot.status !== 'running') {
      return res.status(400).json({ error: 'Bot is not running' });
    }

    const { to, message, mediaUrl } = req.body;
    
    const messageObj = {
      id: `msg_${Date.now()}`,
      botId: req.params.id,
      to,
      message,
      mediaUrl,
      status: 'sent',
      timestamp: new Date().toISOString()
    };

    // Emit real-time message update
    io.to(`bot-${req.params.id}`).emit('message-sent', messageObj);

    res.json({ success: true, message: messageObj });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Get bot messages
router.get('/bots/:id/messages', (req, res) => {
  try {
    const bot = bots.get(req.params.id);
    if (!bot || bot.userId !== req.user.userId) {
      return res.status(404).json({ error: 'Bot not found' });
    }

    // Mock messages - in real implementation, fetch from database
    const messages = [
      {
        id: 'msg_1',
        botId: req.params.id,
        from: '1234567890',
        message: 'Hello!',
        direction: 'incoming',
        timestamp: new Date(Date.now() - 3600000).toISOString()
      },
      {
        id: 'msg_2',
        botId: req.params.id,
        to: '1234567890',
        message: 'Hi there!',
        direction: 'outgoing',
        timestamp: new Date(Date.now() - 3500000).toISOString()
      }
    ];

    res.json({ messages });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

module.exports = router;