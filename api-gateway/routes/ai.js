const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();
const ZAI = require('z-ai-web-dev-sdk');

// AI service instance
let zaiInstance = null;

// Initialize AI service
async function initializeAI() {
  try {
    if (!zaiInstance) {
      zaiInstance = await ZAI.create();
    }
    return zaiInstance;
  } catch (error) {
    console.error('Failed to initialize AI service:', error);
    throw new Error('AI service initialization failed');
  }
}

// Generate AI response for WhatsApp message
router.post('/generate-response', [
  body('message').trim().notEmpty().withMessage('Message is required'),
  body('botId').trim().notEmpty().withMessage('Bot ID is required'),
  body('context').optional().isObject()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { message, botId, context } = req.body;
    
    // Initialize AI service
    const zai = await initializeAI();

    // Create system prompt for WhatsApp bot
    const systemPrompt = `You are a helpful WhatsApp bot assistant. 
    - Keep responses concise and friendly
    - Use emojis occasionally to make messages more engaging
    - Be helpful and professional
    - If you don't know something, say so honestly
    - Format responses for WhatsApp (avoid markdown, use simple text)
    - Respond in the same language as the user's message`;

    // Prepare conversation context
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message }
    ];

    // Add context if provided
    if (context && context.conversationHistory) {
      context.conversationHistory.forEach(msg => {
        messages.push({
          role: msg.direction === 'incoming' ? 'user' : 'assistant',
          content: msg.message
        });
      });
    }

    // Generate AI response
    const completion = await zai.chat.completions.create({
      messages,
      temperature: 0.7,
      max_tokens: 500
    });

    const aiResponse = completion.choices[0]?.message?.content || 'Sorry, I could not generate a response.';

    res.json({
      success: true,
      response: aiResponse,
      botId,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error generating AI response:', error);
    res.status(500).json({ 
      error: 'Failed to generate AI response',
      details: error.message 
    });
  }
});

// Generate image for WhatsApp
router.post('/generate-image', [
  body('prompt').trim().notEmpty().withMessage('Prompt is required'),
  body('botId').trim().notEmpty().withMessage('Bot ID is required'),
  body('size').optional().isIn(['256x256', '512x512', '1024x1024']).withMessage('Invalid size')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { prompt, botId, size = '512x512' } = req.body;
    
    // Initialize AI service
    const zai = await initializeAI();

    // Generate image
    const response = await zai.images.generations.create({
      prompt,
      size
    });

    const imageBase64 = response.data[0]?.base64;

    if (!imageBase64) {
      return res.status(500).json({ error: 'Failed to generate image' });
    }

    res.json({
      success: true,
      image: imageBase64,
      botId,
      size,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error generating image:', error);
    res.status(500).json({ 
      error: 'Failed to generate image',
      details: error.message 
    });
  }
});

// Analyze message sentiment
router.post('/analyze-sentiment', [
  body('message').trim().notEmpty().withMessage('Message is required'),
  body('botId').trim().notEmpty().withMessage('Bot ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { message, botId } = req.body;
    
    // Initialize AI service
    const zai = await initializeAI();

    const sentimentPrompt = `Analyze the sentiment of this WhatsApp message and respond with JSON only:
    {
      "sentiment": "positive|negative|neutral",
      "confidence": 0.95,
      "emotions": ["happy", "excited"],
      "suggested_response": "A helpful response suggestion"
    }
    
    Message: "${message}"`;

    const completion = await zai.chat.completions.create({
      messages: [
        { role: 'system', content: 'You are a sentiment analysis expert. Respond with valid JSON only.' },
        { role: 'user', content: sentimentPrompt }
      ],
      temperature: 0.3
    });

    const analysisText = completion.choices[0]?.message?.content;
    
    try {
      const analysis = JSON.parse(analysisText);
      res.json({
        success: true,
        analysis,
        botId,
        timestamp: new Date().toISOString()
      });
    } catch (parseError) {
      throw new Error('Failed to parse AI response');
    }

  } catch (error) {
    console.error('Error analyzing sentiment:', error);
    res.status(500).json({ 
      error: 'Failed to analyze sentiment',
      details: error.message 
    });
  }
});

// Get AI service status
router.get('/status', (req, res) => {
  try {
    res.json({
      success: true,
      service: 'AI Service',
      status: zaiInstance ? 'online' : 'offline',
      initialized: !!zaiInstance,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error checking AI status:', error);
    res.status(500).json({ error: 'Failed to check AI status' });
  }
});

// Web search for AI responses
router.post('/web-search', [
  body('query').trim().notEmpty().withMessage('Search query is required'),
  body('botId').trim().notEmpty().withMessage('Bot ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { query, botId, num = 5 } = req.body;
    
    // Initialize AI service
    const zai = await initializeAI();

    // Perform web search
    const searchResult = await zai.functions.invoke("web_search", {
      query,
      num
    });

    res.json({
      success: true,
      results: searchResult,
      botId,
      query,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error performing web search:', error);
    res.status(500).json({ 
      error: 'Failed to perform web search',
      details: error.message 
    });
  }
});

module.exports = router;