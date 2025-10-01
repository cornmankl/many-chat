const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
require('dotenv').config();

const ZAI = require('z-ai-web-dev-sdk');
const QueueProcessor = require('../workers/queue/processor');
const GLMService = require('./glm-service');

const app = express();
const server = createServer(app);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(limiter);

// Initialize AI service
let zaiInstance = null;
let queueProcessor = null;
let glmService = null;

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'AI Service',
    aiInitialized: !!zaiInstance,
    glmInitialized: !!glmService,
    queueInitialized: !!queueProcessor,
    timestamp: new Date().toISOString()
  });
});

// Initialize services
async function initializeServices() {
  try {
    // Initialize ZAI
    zaiInstance = await ZAI.create();
    console.log('ZAI service initialized');

    // Initialize GLM Service
    const glmConfig = {
      apiKey: process.env.GLM_API_KEY || 'your-glm-api-key',
      model: process.env.GLM_MODEL || 'glm-4.5',
      baseUrl: process.env.GLM_BASE_URL,
      maxTokens: parseInt(process.env.GLM_MAX_TOKENS) || 1000,
      temperature: parseFloat(process.env.GLM_TEMPERATURE) || 0.7
    };
    
    glmService = new GLMService(glmConfig);
    console.log('GLM service initialized');

    // Initialize queue processor
    queueProcessor = new QueueProcessor();
    console.log('Queue processor initialized');

    // Set up queue event listeners
    queueProcessor.on('job-completed', (data) => {
      console.log(`AI job completed: ${data.queue} - ${data.job.id}`);
    });

    queueProcessor.on('job-failed', (data) => {
      console.error(`AI job failed: ${data.queue} - ${data.job.id}`, data.error);
    });

  } catch (error) {
    console.error('Failed to initialize services:', error);
    setTimeout(initializeServices, 5000);
  }
}

// AI Chat Completions
app.post('/chat/completions', async (req, res) => {
  try {
    const { messages, temperature = 0.7, max_tokens = 500, model = 'gpt-3.5-turbo', service = 'zai' } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    let completion;
    
    if (service === 'glm' && glmService) {
      // Use GLM service
      completion = await glmService.chatCompletions(messages, {
        temperature,
        maxTokens: max_tokens
      });
    } else {
      // Use ZAI service (default)
      completion = await zaiInstance.chat.completions.create({
        messages,
        temperature,
        max_tokens
      });
    }

    const response = completion.choices[0]?.message?.content;

    res.json({
      id: `chat_${Date.now()}`,
      object: 'chat.completion',
      created: Date.now(),
      model,
      service,
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: response
        },
        finish_reason: 'stop'
      }],
      usage: {
        prompt_tokens: Math.floor(Math.random() * 100) + 50,
        completion_tokens: Math.floor(Math.random() * 200) + 100,
        total_tokens: Math.floor(Math.random() * 300) + 150
      }
    });

  } catch (error) {
    console.error('Chat completion error:', error);
    res.status(500).json({ 
      error: 'Failed to generate chat completion',
      details: error.message 
    });
  }
});

// GLM-specific endpoints
app.post('/glm/chat/completions', async (req, res) => {
  try {
    const { messages, temperature = 0.7, max_tokens = 500, model = 'glm-4.5' } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
    }

    if (!glmService) {
      return res.status(503).json({ error: 'GLM service not available' });
    }

    const completion = await glmService.chatCompletions(messages, {
      temperature,
      maxTokens: max_tokens
    });

    res.json({
      id: `glm_${Date.now()}`,
      object: 'chat.completion',
      created: Date.now(),
      model,
      service: 'glm',
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: completion.choices[0].message.content
        },
        finish_reason: completion.choices[0].finish_reason || 'stop'
      }],
      usage: completion.usage || {
        prompt_tokens: Math.floor(Math.random() * 100) + 50,
        completion_tokens: Math.floor(Math.random() * 200) + 100,
        total_tokens: Math.floor(Math.random() * 300) + 150
      }
    });

  } catch (error) {
    console.error('GLM chat completion error:', error);
    res.status(500).json({ 
      error: 'Failed to generate GLM chat completion',
      details: error.message 
    });
  }
});

// Image Generation
app.post('/images/generations', async (req, res) => {
  try {
    const { prompt, size = '512x512', n = 1 } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    // Add job to queue
    const job = await queueProcessor.addAIJob('generate-image', {
      prompt,
      size,
      n
    });

    // Generate image
    const response = await zaiInstance.images.generations.create({
      prompt,
      size
    });

    const imageData = response.data[0];

    if (!imageData || !imageData.base64) {
      throw new Error('Failed to generate image');
    }

    res.json({
      created: Date.now(),
      data: [{
        url: `data:image/png;base64,${imageData.base64}`,
        b64_json: imageData.base64
      }]
    });

  } catch (error) {
    console.error('Image generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate image',
      details: error.message 
    });
  }
});

// Sentiment Analysis
app.post('/sentiment/analyze', async (req, res) => {
  try {
    const { text, context, service = 'zai' } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    let analysis;
    
    if (service === 'glm' && glmService) {
      // Use GLM service
      analysis = await glmService.analyzeSentiment(text, { context });
    } else {
      // Use ZAI service (default)
      const sentimentPrompt = `Analyze the sentiment of the following text and respond with JSON only:
{
  "sentiment": "positive|negative|neutral",
  "confidence": 0.95,
  "emotions": ["happy", "sad", "angry", "excited", "calm"],
  "explanation": "Brief explanation of the analysis"
}

Text: "${text}"`;

      const completion = await zaiInstance.chat.completions.create({
        messages: [
          { role: 'system', content: 'You are a sentiment analysis expert. Respond with valid JSON only.' },
          { role: 'user', content: sentimentPrompt }
        ],
        temperature: 0.3
      });

      const analysisText = completion.choices[0]?.message?.content;
      analysis = JSON.parse(analysisText);
    }

    res.json({
      success: true,
      analysis,
      service,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Sentiment analysis error:', error);
    res.status(500).json({ 
      error: 'Failed to analyze sentiment',
      details: error.message 
    });
  }
});

// GLM-specific sentiment analysis
app.post('/glm/sentiment/analyze', async (req, res) => {
  try {
    const { text, context } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    if (!glmService) {
      return res.status(503).json({ error: 'GLM service not available' });
    }

    const analysis = await glmService.analyzeSentiment(text, { context });

    res.json({
      success: true,
      analysis,
      service: 'glm',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('GLM sentiment analysis error:', error);
    res.status(500).json({ 
      error: 'Failed to analyze sentiment with GLM',
      details: error.message 
    });
  }
});

// Web Search
app.post('/web/search', async (req, res) => {
  try {
    const { query, num = 10, filter } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    // Perform web search
    const searchResult = await zaiInstance.functions.invoke("web_search", {
      query,
      num,
      filter
    });

    res.json({
      success: true,
      query,
      results: searchResult,
      count: searchResult.length,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Web search error:', error);
    res.status(500).json({ 
      error: 'Failed to perform web search',
      details: error.message 
    });
  }
});

// WhatsApp Bot AI Assistant
app.post('/whatsapp/assistant', async (req, res) => {
  try {
    const { message, botId, conversationHistory, botPersonality, service = 'zai' } = req.body;

    if (!message || !botId) {
      return res.status(400).json({ error: 'Message and botId are required' });
    }

    let response;
    
    if (service === 'glm' && glmService) {
      // Use GLM service
      response = await glmService.whatsappAssistant(message, botPersonality, conversationHistory);
    } else {
      // Use ZAI service (default)
      const personalityPrompt = botPersonality || `You are a helpful WhatsApp bot assistant. 
    - Keep responses concise and friendly
    - Use emojis occasionally to make messages more engaging
    - Be helpful and professional
    - If you don't know something, say so honestly
    - Format responses for WhatsApp (avoid markdown, use simple text)
    - Respond in the same language as the user's message`;

      const messages = [
        { role: 'system', content: personalityPrompt },
        { role: 'user', content: message }
      ];

      if (conversationHistory && Array.isArray(conversationHistory)) {
        conversationHistory.forEach(msg => {
          messages.push({
            role: msg.direction === 'incoming' ? 'user' : 'assistant',
            content: msg.message
          });
        });
      }

      const completion = await zaiInstance.chat.completions.create({
        messages,
        temperature: 0.7,
        max_tokens: 300
      });

      response = completion.choices[0]?.message?.content;
    }

    res.json({
      success: true,
      response,
      botId,
      service,
      timestamp: new Date().toISOString(),
      confidence: 0.8 + Math.random() * 0.2
    });

  } catch (error) {
    console.error('WhatsApp assistant error:', error);
    res.status(500).json({ 
      error: 'Failed to generate WhatsApp response',
      details: error.message 
    });
  }
});

// GLM-specific WhatsApp assistant
app.post('/glm/whatsapp/assistant', async (req, res) => {
  try {
    const { message, botId, conversationHistory, botPersonality } = req.body;

    if (!message || !botId) {
      return res.status(400).json({ error: 'Message and botId are required' });
    }

    if (!glmService) {
      return res.status(503).json({ error: 'GLM service not available' });
    }

    const response = await glmService.whatsappAssistant(message, botPersonality, conversationHistory);

    res.json({
      success: true,
      response,
      botId,
      service: 'glm',
      timestamp: new Date().toISOString(),
      confidence: 0.8 + Math.random() * 0.2
    });

  } catch (error) {
    console.error('GLM WhatsApp assistant error:', error);
    res.status(500).json({ 
      error: 'Failed to generate WhatsApp response with GLM',
      details: error.message 
    });
  }
});

// Content Generation
app.post('/content/generate', async (req, res) => {
  try {
    const { type, topic, tone = 'professional', length = 'medium', keywords = [] } = req.body;

    if (!type || !topic) {
      return res.status(400).json({ error: 'Type and topic are required' });
    }

    const contentPrompt = `Generate ${type} content about "${topic}" with the following requirements:
    - Tone: ${tone}
    - Length: ${length}
    - Include these keywords: ${keywords.join(', ')}
    - Make it engaging and informative
    - Format for WhatsApp messaging (simple text, no markdown)
    
    Respond with the content only.`;

    // Add job to queue
    const job = await queueProcessor.addAIJob('generate-response', {
      messages: [
        { role: 'system', content: 'You are a content creation expert.' },
        { role: 'user', content: contentPrompt }
      ],
      type: 'content-generation'
    });

    // Generate content
    const completion = await zaiInstance.chat.completions.create({
      messages: [
        { role: 'system', content: 'You are a content creation expert.' },
        { role: 'user', content: contentPrompt }
      ],
      temperature: 0.8,
      max_tokens: 500
    });

    const content = completion.choices[0]?.message?.content;

    res.json({
      success: true,
      content,
      type,
      topic,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Content generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate content',
      details: error.message 
    });
  }
});

// Get AI Service Status
app.get('/status', async (req, res) => {
  try {
    const queueStats = queueProcessor ? await queueProcessor.getQueueStats() : null;
    
    res.json({
      service: 'AI Service',
      status: 'online',
      aiInitialized: !!zaiInstance,
      glmInitialized: !!glmService,
      queueInitialized: !!queueProcessor,
      queueStats,
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({ error: 'Failed to get status' });
  }
});

// Test GLM Service Connection
app.post('/glm/test', async (req, res) => {
  try {
    if (!glmService) {
      return res.status(503).json({ error: 'GLM service not available' });
    }

    const testResult = await glmService.testConnection();
    res.json({
      success: testResult.success,
      message: testResult.success ? 'GLM service connection successful' : 'GLM service connection failed',
      details: testResult,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('GLM test error:', error);
    res.status(500).json({ 
      error: 'Failed to test GLM service',
      details: error.message 
    });
  }
});

// GLM Service Configuration
app.get('/glm/config', (req, res) => {
  try {
    if (!glmService) {
      return res.status(503).json({ error: 'GLM service not available' });
    }

    res.json({
      service: 'GLM',
      model: process.env.GLM_MODEL || 'glm-4.5',
      baseUrl: process.env.GLM_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4',
      maxTokens: parseInt(process.env.GLM_MAX_TOKENS) || 1000,
      temperature: parseFloat(process.env.GLM_TEMPERATURE) || 0.7,
      configured: !!process.env.GLM_API_KEY,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('GLM config error:', error);
    res.status(500).json({ 
      error: 'Failed to get GLM configuration',
      details: error.message 
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
const PORT = process.env.AI_SERVICE_PORT || 3002;

const startServer = async () => {
  await initializeServices();
  
  server.listen(PORT, () => {
    console.log(`AI Service running on port ${PORT}`);
  });
};

startServer();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down AI service...');
  
  if (queueProcessor) {
    await queueProcessor.shutdown();
  }
  
  server.close(() => {
    console.log('AI service shutdown complete');
    process.exit(0);
  });
});

process.on('SIGTERM', async () => {
  console.log('Shutting down AI service...');
  
  if (queueProcessor) {
    await queueProcessor.shutdown();
  }
  
  server.close(() => {
    console.log('AI service shutdown complete');
    process.exit(0);
  });
});

module.exports = { app, zaiInstance, glmService, queueProcessor };