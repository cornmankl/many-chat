const axios = require('axios');

// Add retry utility function
const retryOperation = async (operation, maxRetries = 3, delay = 1000) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(2, i)));
    }
  }
};

class GLMService {
  constructor(config) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://open.bigmodel.cn/api/paas/v4';
    this.model = config.model || 'glm-4.5';
    this.maxTokens = config.maxTokens || 1000;
    this.temperature = config.temperature || 0.7;
    // Add timeout configuration
    this.timeout = config.timeout || 30000; // 30 seconds default
  }

  async chatCompletions(messages, options = {}) {
    try {
      const response = await retryOperation(async () => {
        return await axios.post(`${this.baseUrl}/chat/completions`, {
          model: this.model,
          messages: messages,
          max_tokens: options.maxTokens || this.maxTokens,
          temperature: options.temperature || this.temperature,
          stream: false
        }, {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: this.timeout
        });
      }, options.maxRetries || 3);

      return response.data;
    } catch (error) {
      console.error('GLM API Error:', error.response?.data || error.message);
      
      // More detailed error categorization
      let errorCode = 'GLM_API_ERROR';
      let errorMessage = error.message;
      
      if (error.code === 'ECONNABORTED') {
        errorCode = 'GLM_TIMEOUT_ERROR';
        errorMessage = 'Request to GLM API timed out';
      } else if (error.response?.status === 401) {
        errorCode = 'GLM_AUTH_ERROR';
        errorMessage = 'Invalid API key for GLM service';
      } else if (error.response?.status === 429) {
        errorCode = 'GLM_RATE_LIMIT_ERROR';
        errorMessage = 'Rate limit exceeded for GLM service';
      } else if (error.response?.status >= 500) {
        errorCode = 'GLM_SERVER_ERROR';
        errorMessage = 'GLM service server error';
      }
      
      throw new Error(`${errorCode}: ${errorMessage}`);
    }
  }

  async generateImage(prompt, options = {}) {
    try {
      // GLM-4.5 doesn't have native image generation, so we'll use a text-based approach
      // or integrate with another service for image generation
      const imagePrompt = `Generate a detailed description for an image based on this prompt: "${prompt}"`;
      
      const response = await this.chatCompletions([
        { role: 'user', content: imagePrompt }
      ]);

      return {
        data: [{
          description: response.choices[0].message.content,
          prompt: prompt
        }]
      };
    } catch (error) {
      console.error('GLM Image Generation Error:', error);
      throw new Error(`GLM Image Generation Error: ${error.message}`);
    }
  }

  async analyzeSentiment(text, options = {}) {
    try {
      const sentimentPrompt = `Analyze the sentiment of the following text and respond with JSON only:
{
  "sentiment": "positive|negative|neutral",
  "confidence": 0.95,
  "emotions": ["happy", "sad", "angry", "excited", "calm"],
  "explanation": "Brief explanation of the analysis"
}

Text: "${text}"`;

      const response = await this.chatCompletions([
        { role: 'system', content: 'You are a sentiment analysis expert. Respond with valid JSON only.' },
        { role: 'user', content: sentimentPrompt }
      ], {
        temperature: 0.3
      });

      const analysisText = response.choices[0].message.content;
      try {
        return JSON.parse(analysisText);
      } catch (parseError) {
        throw new Error('Failed to parse sentiment analysis response');
      }
    } catch (error) {
      console.error('GLM Sentiment Analysis Error:', error);
      throw new Error(`GLM Sentiment Analysis Error: ${error.message}`);
    }
  }

  async generateContent(type, topic, options = {}) {
    try {
      const { tone = 'professional', length = 'medium', keywords = [] } = options;
      
      const contentPrompt = `Generate ${type} content about "${topic}" with the following requirements:
    - Tone: ${tone}
    - Length: ${length}
    - Include these keywords: ${keywords.join(', ')}
    - Make it engaging and informative
    - Format for WhatsApp messaging (simple text, no markdown)
    
    Respond with the content only.`;

      const response = await this.chatCompletions([
        { role: 'system', content: 'You are a content creation expert.' },
        { role: 'user', content: contentPrompt }
      ], {
        temperature: 0.8,
        maxTokens: 500
      });

      return response.choices[0].message.content;
    } catch (error) {
      console.error('GLM Content Generation Error:', error);
      throw new Error(`GLM Content Generation Error: ${error.message}`);
    }
  }

  async whatsappAssistant(message, botPersonality, conversationHistory = []) {
    try {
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

      // Add conversation history if provided
      if (conversationHistory && Array.isArray(conversationHistory)) {
        conversationHistory.forEach(msg => {
          messages.push({
            role: msg.direction === 'incoming' ? 'user' : 'assistant',
            content: msg.message
          });
        });
      }

      const response = await this.chatCompletions(messages, {
        temperature: 0.7,
        maxTokens: 300
      });

      return response.choices[0].message.content;
    } catch (error) {
      console.error('GLM WhatsApp Assistant Error:', error);
      throw new Error(`GLM WhatsApp Assistant Error: ${error.message}`);
    }
  }

  async testConnection() {
    try {
      const testResponse = await this.chatCompletions([
        { role: 'user', content: 'Hello, this is a test message.' }
      ], {
        maxTokens: 10,
        temperature: 0.1
      });

      return {
        success: true,
        model: this.model,
        response: testResponse.choices[0].message.content
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = GLMService;