# 🤖 WhatsApp Hybrid Bot - AI-Powered Messaging Platform

A comprehensive WhatsApp bot solution with GLM-4.6 AI integration, ManyChat support, and modern web dashboard. Built with Next.js 15, TypeScript, and enterprise-grade architecture.

## ✨ Key Features

### 🤖 AI-Powered Conversations
- **GLM-4.6 Integration** - Advanced AI responses with streaming support
- **Smart Message Analysis** - Intent detection, sentiment analysis, entity extraction
- **Context-Aware Responses** - Maintains conversation history and context
- **Multi-Language Support** - Supports multiple languages with proper encoding

### 📱 WhatsApp Integration
- **ManyChat Integration** - Seamless WhatsApp messaging via ManyChat API
- **Webhook Support** - Real-time message processing and delivery confirmations
- **Message Templates** - Dynamic content rendering with variable replacement
- **Media Support** - Text, images, buttons, and interactive messages

### 🎛️ Modern Dashboard
- **Real-time Monitoring** - Live bot status, message analytics, system health
- **Bot Management** - Create, configure, and manage multiple WhatsApp bots
- **Conversation Analytics** - Detailed insights and performance metrics
- **User-Friendly Interface** - Intuitive design with dark/light mode support

### 🏗️ Enterprise Architecture
- **Microservices Design** - Scalable, maintainable architecture
- **Horizontal Scaling** - Load balancing with Nginx, multiple API instances
- **Queue-Based Processing** - Bull Queue with priority and rate limiting
- **Circuit Breaker Pattern** - Resilient error handling and recovery
- **Comprehensive Logging** - Structured logging with Winston and Logtail

## 🚀 Technology Stack

### 🎯 Core Framework
- **Next.js 15** - React framework with App Router
- **TypeScript 5** - Type-safe development
- **Node.js** - Backend runtime environment

### 🎨 Frontend & UI
- **Tailwind CSS** - Utility-first styling
- **shadcn/ui** - High-quality component library
- **Lucide React** - Beautiful icon library
- **Framer Motion** - Smooth animations

### 🤖 AI & Messaging
- **GLM-4.6** - Advanced AI language model
- **ManyChat API** - WhatsApp Business integration
- **Socket.IO** - Real-time communication

### 🗄️ Database & Storage
- **PostgreSQL** - Primary database with replication
- **Redis** - Caching and session management
- **Prisma ORM** - Type-safe database operations

### 🔧 Infrastructure & DevOps
- **Docker & Docker Compose** - Containerization
- **Nginx** - Load balancer and reverse proxy
- **Kubernetes** - Container orchestration (optional)
- **Prometheus & Grafana** - Monitoring and metrics

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL 13+
- Redis 6+
- Docker & Docker Compose (optional)

## 🚀 Quick Start

### 1. Clone Repository
```bash
git clone https://github.com/cornmankl/many-chat.git
cd many-chat
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Setup
Create `.env.local` file:
```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/whatsapp_bot"

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# JWT & Security
JWT_SECRET=your_jwt_secret
ENCRYPTION_KEY=your_encryption_key

# ManyChat Integration
MANYCHAT_API_TOKEN=your_manychat_token
MANYCHAT_WEBHOOK_SECRET=your_webhook_secret

# WhatsApp Business
WHATSAPP_PHONE_NUMBER_ID=+1234567890
WHATSAPP_BUSINESS_ACCOUNT_ID=your_business_account_id

# GLM-4.6 AI
GLM_API_KEY=your_glm_api_key

# Application
NEXT_PUBLIC_APP_URL=http://localhost:3003
WEBHOOK_URL=http://localhost:3003/api/webhook/whatsapp
```

### 4. Database Setup
```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma db push

# Seed database (optional)
npx prisma db seed
```

### 5. Start Development Server
```bash
npm run dev
```

### 6. Access Application
- **Dashboard**: http://localhost:3003
- **Live Demo**: http://localhost:3003/demo
- **API Health**: http://localhost:3003/api/health

## 🐳 Docker Deployment

### Development
```bash
docker-compose up -d
```

### Production
```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 📱 WhatsApp Bot Setup

### 1. ManyChat Configuration
1. Create account at [ManyChat](https://manychat.com)
2. Get API token from ManyChat dashboard
3. Configure webhook URL: `https://your-domain.com/api/webhook/whatsapp`
4. Set up WhatsApp Business connection

### 2. GLM-4.6 AI Setup
1. Get API key from [Z.ai](https://api.z.ai)
2. Configure base URL: `https://api.z.ai/api/paas/v4`
3. Set model to `glm-4.6`

### 3. Webhook Configuration
1. Set up ngrok for local development:
   ```bash
   ngrok http 3003
   ```
2. Update webhook URL in ManyChat with ngrok URL
3. Configure webhook secret for security

## 🎛️ Dashboard Features

### 🤖 Bot Management
- Create and configure multiple WhatsApp bots
- Real-time bot status monitoring
- Performance metrics and analytics
- Bot configuration export/import

### 💬 Conversation Management
- Live conversation monitoring
- Message history and analytics
- Customer information management
- Conversation assignment and tagging

### 🧠 AI Services
- GLM-4.6 model configuration
- AI response testing and tuning
- Usage analytics and cost tracking
- Model performance monitoring

### 📊 Monitoring & Analytics
- System health monitoring
- Real-time metrics dashboard
- Error tracking and logging
- Performance optimization insights

## 🔧 API Endpoints

### Health & Monitoring
- `GET /api/health` - System health check
- `GET /api/metrics` - Prometheus metrics

### WhatsApp Integration
- `POST /api/whatsapp/send` - Send WhatsApp messages
- `POST /api/webhook/whatsapp` - ManyChat webhook handler

### AI Services
- `POST /api/ai/glm` - GLM-4.6 AI chat completions
- `GET /api/ai/glm` - AI service health check

### ManyChat Integration
- `POST /api/manychat/send` - Send via ManyChat API

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   WhatsApp      │    │   ManyChat      │    │   GLM-4.6 AI    │
│   Business      │◄───┤   Platform      │◄───┤   Service       │
│   Account       │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Load Balancer (Nginx)                       │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────┐
│                 API Gateway (Next.js)                          │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │   Webhook   │ │   WhatsApp  │ │   AI API    │              │
│  │   Handler   │ │   Service   │ │   Routes    │              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Queue System (Bull)                         │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │   Critical  │ │    High     │ │    Normal   │              │
│  │   Queue     │ │   Queue     │ │   Queue     │              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Data Layer                                   │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │ PostgreSQL  │ │    Redis    │ │   Workers   │              │
│  │  Database   │ │    Cache    │ │ (Playwright)│              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
```

## 🔒 Security Features

- **JWT Authentication** - Secure API access
- **Rate Limiting** - Prevent abuse and DDoS
- **Input Validation** - Sanitize and validate all inputs
- **Encryption** - AES-256-GCM for sensitive data
- **Security Headers** - Comprehensive security headers
- **Circuit Breaker** - Resilient error handling

## 📊 Monitoring & Logging

- **Structured Logging** - Winston with multiple transports
- **Health Checks** - Comprehensive system monitoring
- **Metrics Collection** - Prometheus-compatible metrics
- **Error Tracking** - Detailed error logging and tracking
- **Performance Monitoring** - Real-time performance insights

## 🚀 Deployment Options

### 1. Docker Compose (Recommended)
```bash
docker-compose up -d
```

### 2. Kubernetes
```bash
kubectl apply -f k8s/
```

### 3. Manual Deployment
```bash
npm run build
npm start
```

## 🧪 Testing

### Run All Tests
```bash
npm test
```

### Test Specific Components
```bash
# Test AI API
node test-ai.js

# Test WhatsApp API
node test-whatsapp.js

# Test ManyChat API
node test-manychat.js

# Test All APIs
node test-all-apis.js
```

## 📈 Performance Optimization

- **Horizontal Scaling** - Multiple API instances
- **Redis Caching** - Fast data retrieval
- **Queue Processing** - Asynchronous message handling
- **Connection Pooling** - Efficient database connections
- **CDN Integration** - Fast static asset delivery

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: Check the `/docs` folder
- **Issues**: [GitHub Issues](https://github.com/cornmankl/many-chat/issues)
- **Discussions**: [GitHub Discussions](https://github.com/cornmankl/many-chat/discussions)

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - React framework
- [GLM-4.6](https://chat.z.ai/) - AI language model
- [ManyChat](https://manychat.com/) - WhatsApp integration
- [shadcn/ui](https://ui.shadcn.com/) - UI components
- [Prisma](https://prisma.io/) - Database ORM

---

**Built with ❤️ by [cornmankl](https://github.com/cornmankl) | Powered by GLM-4.6 AI 🤖**