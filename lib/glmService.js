const { logger } = require('../config/logger');

class GLMService {
    constructor() {
        this.apiKey = process.env.GLM_API_KEY;
        this.baseURL = 'https://api.z.ai/api/paas/v4/chat/completions';

        if (!this.apiKey) {
            logger.error('GLM API key not configured');
        }
    }

    async generateResponse(prompt, options = {}) {
        try {
            const {
                model = 'glm-4.6',
                temperature = 0.7,
                maxTokens = 1000,
                topP = 0.9,
                stream = false,
                messages = []
            } = options;

            // Prepare messages array
            const chatMessages = [
                {
                    role: 'system',
                    content: 'You are a helpful assistant for WhatsApp bot. Provide concise and helpful responses.'
                },
                ...messages,
                {
                    role: 'user',
                    content: prompt
                }
            ];

            const requestBody = {
                model,
                messages: chatMessages,
                temperature,
                max_tokens: maxTokens,
                top_p: topP,
                stream
            };

            logger.info('Sending request to GLM-4.6 API', {
                model,
                promptLength: prompt.length,
                messageCount: chatMessages.length
            });

            const response = await fetch(this.baseURL, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json',
                    'Accept-Language': 'en-US,en'
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorData = await response.json();
                logger.error('GLM-4.6 API error', {
                    status: response.status,
                    error: errorData
                });
                throw new Error(`GLM-4.6 API error: ${errorData.error?.message || 'Unknown error'}`);
            }

            const data = await response.json();

            if (!data.choices || data.choices.length === 0) {
                throw new Error('No response from GLM-4.6 API');
            }

            const responseText = data.choices[0].message.content;

            logger.info('Received response from GLM-4.6 API', {
                responseLength: responseText.length,
                usage: data.usage
            });

            return {
                text: responseText,
                usage: data.usage,
                model: data.model
            };

        } catch (error) {
            logger.error('Error generating GLM-4.6 response', {
                error: error.message,
                stack: error.stack
            });
            throw error;
        }
    }

    async generateStreamResponse(prompt, options = {}, onChunk) {
        try {
            const {
                model = 'glm-4.6',
                temperature = 0.7,
                maxTokens = 1000,
                topP = 0.9,
                messages = []
            } = options;

            // Prepare messages array
            const chatMessages = [
                {
                    role: 'system',
                    content: 'You are a helpful assistant for WhatsApp bot. Provide concise and helpful responses.'
                },
                ...messages,
                {
                    role: 'user',
                    content: prompt
                }
            ];

            const requestBody = {
                model,
                messages: chatMessages,
                temperature,
                max_tokens: maxTokens,
                top_p: topP,
                stream: true
            };

            logger.info('Sending stream request to GLM-4.6 API', {
                model,
                promptLength: prompt.length,
                messageCount: chatMessages.length
            });

            const response = await fetch(this.baseURL, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json',
                    'Accept-Language': 'en-US,en'
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errorData = await response.json();
                logger.error('GLM-4.6 API error', {
                    status: response.status,
                    error: errorData
                });
                throw new Error(`GLM-4.6 API error: ${errorData.error?.message || 'Unknown error'}`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            let fullResponse = '';

            while (true) {
                const { done, value } = await reader.read();

                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');

                // Process all complete lines except the last one (which might be incomplete)
                for (let i = 0; i < lines.length - 1; i++) {
                    const line = lines[i].trim();

                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);

                        if (data === '[DONE]') {
                            logger.info('GLM-4.6 stream completed');
                            if (onChunk) onChunk({ done: true, text: fullResponse });
                            return fullResponse;
                        }

                        try {
                            const parsed = JSON.parse(data);
                            if (parsed.choices && parsed.choices.length > 0) {
                                const chunk = parsed.choices[0].delta?.content || '';
                                fullResponse += chunk;

                                if (onChunk) {
                                    onChunk({
                                        done: false,
                                        text: chunk,
                                        fullText: fullResponse
                                    });
                                }
                            }
                        } catch (e) {
                            // Ignore JSON parse errors for non-JSON lines
                        }
                    }
                }

                // Keep the incomplete line for the next iteration
                buffer = lines[lines.length - 1];
            }

            return fullResponse;

        } catch (error) {
            logger.error('Error generating GLM-4.6 stream response', {
                error: error.message,
                stack: error.stack
            });
            throw error;
        }
    }

    async analyzeMessage(message, context = {}) {
        try {
            const prompt = `
        Analyze the following WhatsApp message and provide insights:
        
        Message: "${message}"
        
        Context: ${JSON.stringify(context)}
        
        Please provide:
        1. Intent of the message
        2. Key entities mentioned
        3. Sentiment (positive, negative, neutral)
        4. Suggested response type
        5. Priority level (low, medium, high)
        
        Format your response as JSON.
      `;

            const response = await this.generateResponse(prompt, {
                temperature: 0.3,
                maxTokens: 500
            });

            try {
                // Try to parse as JSON
                return JSON.parse(response.text);
            } catch (e) {
                // If parsing fails, return a structured object
                return {
                    intent: 'general',
                    entities: [],
                    sentiment: 'neutral',
                    responseType: 'text',
                    priority: 'medium',
                    analysis: response.text
                };
            }

        } catch (error) {
            logger.error('Error analyzing message with GLM-4.6', {
                error: error.message,
                message: message.substring(0, 100) // Log first 100 chars of message
            });
            throw error;
        }
    }

    async generateBotResponse(userMessage, conversationHistory = [], botPersonality = '') {
        try {
            const personalityPrompt = botPersonality
                ? `Bot personality: ${botPersonality}\n\n`
                : '';

            const historyContext = conversationHistory.length > 0
                ? `Previous conversation:\n${conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n')}\n\n`
                : '';

            const prompt = `
        ${personalityPrompt}
        ${historyContext}
        User message: "${userMessage}"
        
        Please provide a helpful and concise response as a WhatsApp bot. Keep the response under 160 characters if possible.
      `;

            const response = await this.generateResponse(prompt, {
                temperature: 0.7,
                maxTokens: 150,
                messages: conversationHistory.slice(-5) // Include last 5 messages for context
            });

            return response.text;

        } catch (error) {
            logger.error('Error generating bot response with GLM-4.6', {
                error: error.message,
                userMessage: userMessage.substring(0, 100)
            });
            throw error;
        }
    }

    async generateProductRecommendation(userQuery, products = []) {
        try {
            const productsContext = products.length > 0
                ? `Available products:\n${products.map(p => `- ${p.name}: ${p.description} (Price: $${p.price})`).join('\n')}\n\n`
                : '';

            const prompt = `
        ${productsContext}
        User query: "${userQuery}"
        
        Please recommend the most suitable product based on the user's query. 
        If no products are available, suggest what they might be looking for.
        
        Format your response as JSON with the following structure:
        {
          "recommendation": "Product name or suggestion",
          "reason": "Why this product is recommended",
          "confidence": 0.95,
          "alternatives": ["Alternative 1", "Alternative 2"]
        }
      `;

            const response = await this.generateResponse(prompt, {
                temperature: 0.3,
                maxTokens: 300
            });

            try {
                return JSON.parse(response.text);
            } catch (e) {
                // If parsing fails, return a structured object
                return {
                    recommendation: 'No specific recommendation',
                    reason: response.text,
                    confidence: 0.5,
                    alternatives: []
                };
            }

        } catch (error) {
            logger.error('Error generating product recommendation with GLM-4.6', {
                error: error.message,
                userQuery: userQuery.substring(0, 100)
            });
            throw error;
        }
    }

    async generateOrderStatusUpdate(orderDetails) {
        try {
            const prompt = `
        Order details: ${JSON.stringify(orderDetails)}
        
        Generate a friendly WhatsApp message to update the customer about their order status.
        Include:
        1. Order number
        2. Current status
        3. Estimated delivery time
        4. Any important notes
        
        Keep the message concise and under 160 characters if possible.
      `;

            const response = await this.generateResponse(prompt, {
                temperature: 0.5,
                maxTokens: 100
            });

            return response.text;

        } catch (error) {
            logger.error('Error generating order status update with GLM-4.6', {
                error: error.message,
                orderDetails: JSON.stringify(orderDetails).substring(0, 100)
            });
            throw error;
        }
    }

    async healthCheck() {
        try {
            const response = await this.generateResponse('Hello', { maxTokens: 10 });

            return {
                status: 'healthy',
                model: 'glm-4',
                responseTime: Date.now(),
                apiKeyConfigured: !!this.apiKey
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                error: error.message,
                model: 'glm-4',
                responseTime: Date.now(),
                apiKeyConfigured: !!this.apiKey
            };
        }
    }
}

module.exports = GLMService;
