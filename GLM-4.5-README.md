# GLM-4.5 AI Service Integration

This document provides comprehensive information about the GLM-4.5 AI service integration in the WhatsApp Hybrid Bot platform.

## Overview

GLM-4.5 is an advanced large language model developed by Zhipu AI, now integrated as a premium AI service option for your WhatsApp bots. This integration provides:

- **Advanced Natural Language Processing**: State-of-the-art language understanding and generation
- **Multilingual Support**: Excellent performance across multiple languages
- **Contextual Understanding**: Deep comprehension of conversation context
- **Customizable Behavior**: Configurable temperature, token limits, and model parameters
- **Enterprise-Grade Security**: Secure API communication with data privacy protection

## Features

### Core Capabilities
- **Chat Completions**: Generate human-like responses for WhatsApp conversations
- **Sentiment Analysis**: Analyze user messages for emotional context
- **Content Generation**: Create engaging content for various purposes
- **WhatsApp Assistant**: Specialized responses optimized for WhatsApp messaging
- **Multi-turn Conversations**: Maintain context across extended conversations

### Technical Specifications
- **Model**: GLM-4.5 (latest version)
- **Context Window**: Up to 128K tokens
- **API Version**: v4
- **Response Format**: JSON-compatible with OpenAI API structure
- **Rate Limits**: Configurable based on your API plan

## Configuration

### Environment Variables

Add the following to your `.env` file:

```env
# GLM-4.5 Configuration
GLM_API_KEY=your-glm-api-key-here
GLM_MODEL=glm-4.5
GLM_BASE_URL=https://open.bigmodel.cn/api/paas/v4
GLM_MAX_TOKENS=1000
GLM_TEMPERATURE=0.7
```

### Parameters

| Parameter | Description | Default | Range |
|-----------|-------------|---------|-------|
| `GLM_API_KEY` | Your GLM API key | Required | - |
| `GLM_MODEL` | Model version | `glm-4.5` | `glm-4.5`, `glm-4`, `glm-3-turbo` |
| `GLM_BASE_URL` | API base URL | `https://open.bigmodel.cn/api/paas/v4` | Custom endpoints |
| `GLM_MAX_TOKENS` | Maximum response tokens | `1000` | 1-8192 |
| `GLM_TEMPERATURE` | Response randomness | `0.7` | 0.0-2.0 |

## API Endpoints

### 1. Chat Completions
```
POST /api/ai-services/glm/chat/completions
```

**Request Body:**
```json
{
  "messages": [
    {
      "role": "user",
      "content": "Hello, how are you?"
    }
  ],
  "temperature": 0.7,
  "max_tokens": 500,
  "model": "glm-4.5",
  "apiKey": "your-api-key"
}
```

**Response:**
```json
{
  "id": "glm_1234567890",
  "object": "chat.completion",
  "created": 1640995200,
  "model": "glm-4.5",
  "service": "glm",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "I'm doing well, thank you! How can I help you today?"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 15,
    "completion_tokens": 12,
    "total_tokens": 27
  }
}
```

### 2. Service Test
```
POST /api/ai-services/glm/test
```

**Request Body:**
```json
{
  "apiKey": "your-api-key",
  "baseUrl": "https://open.bigmodel.cn/api/paas/v4",
  "model": "glm-4.5"
}
```

**Response:**
```json
{
  "success": true,
  "message": "GLM service connection successful",
  "model": "glm-4.5",
  "response": "Hello! This is a test response.",
  "timestamp": "2024-01-16T10:30:00.000Z"
}
```

### 3. Sentiment Analysis
```
POST /ai-service/glm/sentiment/analyze
```

**Request Body:**
```json
{
  "text": "I love this product! It's amazing!",
  "context": "product review"
}
```

**Response:**
```json
{
  "success": true,
  "analysis": {
    "sentiment": "positive",
    "confidence": 0.95,
    "emotions": ["happy", "excited"],
    "explanation": "The text expresses strong positive emotion with enthusiasm."
  },
  "service": "glm",
  "timestamp": "2024-01-16T10:30:00.000Z"
}
```

## Usage Examples

### Basic Chat Completion
```javascript
const response = await fetch('/api/ai-services/glm/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    messages: [
      { role: 'user', content: 'What is the weather like today?' }
    ],
    apiKey: 'your-glm-api-key',
    temperature: 0.7,
    max_tokens: 150
  })
});

const data = await response.json();
console.log(data.choices[0].message.content);
```

### WhatsApp Bot Integration
```javascript
const whatsappResponse = await fetch('/ai-service/glm/whatsapp/assistant', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    message: userMessage,
    botId: bot.id,
    botPersonality: "You are a helpful customer service assistant",
    conversationHistory: previousMessages
  })
});

const response = await whatsappResponse.json();
// Send response back to WhatsApp user
```

### Sentiment Analysis
```javascript
const sentimentResult = await fetch('/ai-service/glm/sentiment/analyze', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    text: customerMessage,
    context: 'customer support'
  })
});

const analysis = await sentimentResult.json();
console.log('Sentiment:', analysis.analysis.sentiment);
console.log('Confidence:', analysis.analysis.confidence);
```

## Frontend Integration

The GLM-4.5 service is fully integrated into the dashboard UI:

### 1. AI Services Section
- **Service Card**: GLM-4.5 appears in the AI services grid with purple branding
- **Configuration Button**: Dedicated GLM configuration button for quick access
- **Status Indicator**: Real-time service status and health monitoring
- **Usage Statistics**: Track requests, tokens, and usage patterns

### 2. GLM Configuration Dialog
- **Basic Configuration**: API key, base URL, and model selection
- **Advanced Settings**: Token limits, temperature, and security options
- **Testing Tools**: Built-in connection testing and validation
- **Usage Monitoring**: Real-time usage statistics and analytics

### 3. Service Management
- **Toggle Activation**: Enable/disable GLM service for specific bots
- **Parameter Configuration**: Customize behavior per bot instance
- **Usage Analytics**: Monitor performance and cost across bots

## Security Considerations

### API Key Security
- **Environment Variables**: Store API keys securely in environment variables
- **Encryption**: All API communications use TLS 1.3 encryption
- **Access Control**: Implement proper authentication and authorization
- **Key Rotation**: Regularly rotate API keys for enhanced security

### Data Privacy
- **No Training Data**: Your data is not used for model training
- **Secure Processing**: All data is processed in secure environments
- **Compliance**: Meets enterprise security and compliance standards
- **Audit Trail**: Complete logging of API usage for auditing

## Performance Optimization

### Best Practices
- **Caching**: Implement response caching for common queries
- **Batch Processing**: Group multiple requests when possible
- **Connection Pooling**: Reuse API connections for better performance
- **Error Handling**: Implement robust error handling and retry logic

### Rate Limiting
- **Default Limits**: Respect API rate limits (typically 60 requests per minute)
- **Exponential Backoff**: Implement backoff strategies for rate limit errors
- **Queue Management**: Use the built-in queue system for high-volume scenarios
- **Monitoring**: Track API usage to avoid unexpected limits

## Troubleshooting

### Common Issues

#### 1. API Key Invalid
**Error**: `401 Unauthorized`
**Solution**: 
- Verify API key is correct
- Check API key permissions
- Ensure key is not expired

#### 2. Rate Limit Exceeded
**Error**: `429 Too Many Requests`
**Solution**:
- Implement rate limiting in your application
- Use exponential backoff
- Consider upgrading your API plan

#### 3. Invalid Model
**Error**: `400 Bad Request - Invalid model`
**Solution**:
- Verify model name is correct
- Check model availability in your region
- Use supported model versions

#### 4. Connection Timeout
**Error**: `Connection timeout`
**Solution**:
- Check network connectivity
- Verify base URL is correct
- Increase timeout values

### Debug Mode
Enable debug logging for troubleshooting:

```javascript
// In development
process.env.DEBUG = 'glm:*';

// Check service status
const status = await fetch('/ai-service/status');
const statusData = await status.json();
console.log('GLM Service Status:', statusData);
```

## Support

### Resources
- **Official Documentation**: [Zhipu AI GLM Documentation](https://open.bigmodel.cn/)
- **API Reference**: [GLM API Reference](https://open.bigmodel.cn/api/paas/v4)
- **Community**: Join our Discord community for support
- **Issues**: Report bugs and request features on GitHub

### Getting Help
1. **Documentation**: Check this README and official docs
2. **Community**: Ask questions in our community channels
3. **Support Tickets**: Create support tickets for enterprise issues
4. **Status Page**: Monitor service status and incidents

## Future Enhancements

### Planned Features
- **Fine-tuning Support**: Custom model fine-tuning capabilities
- **Batch Processing**: Enhanced batch API support
- **Streaming Responses**: Real-time streaming chat completions
- **Advanced Analytics**: Detailed usage analytics and insights
- **Multi-modal Support**: Image and audio processing capabilities

### Integration Roadmap
- **Enhanced UI/UX**: Improved configuration interface
- **Advanced Monitoring**: Real-time performance monitoring
- **Cost Optimization**: Smart cost management features
- **Security Enhancements**: Advanced security features

## License

This GLM-4.5 integration is part of the WhatsApp Hybrid Bot platform and is subject to the same license terms.

---

**Note**: This integration requires a valid GLM API key from Zhipu AI. Please ensure you have the necessary API access and permissions before configuring the service.