# 🤖 WhatsApp Bot Dashboard - Enterprise Edition

A comprehensive, enterprise-grade WhatsApp bot management dashboard built with modern technologies and production-ready architecture. Features advanced queue management, AI integration, real-time monitoring, and comprehensive security.

## ✨ Features

### 🎯 Core Features
- **Multi-Bot Management**: Create and manage multiple WhatsApp bot instances
- **Real-time Dashboard**: Live monitoring of conversations, metrics, and system health
- **AI Integration**: Support for OpenAI GPT, Claude, Gemini, and GLM-4.5
- **Queue Management**: Advanced message processing with Bull Queue and Redis
- **Security First**: JWT authentication, rate limiting, input validation, encryption

### 🚀 Advanced Features
- **Circuit Breaker Pattern**: Automatic failure handling and recovery
- **Health Monitoring**: Comprehensive system health checks and metrics
- **Backup System**: Automated database and application backups
- **Performance Analytics**: Real-time performance monitoring and reporting
- **Scalable Architecture**: Docker-based deployment with horizontal scaling

### 🛡️ Security Features
- Rate limiting with different tiers
- Input sanitization and validation
- Encrypted sensitive data storage
- Security headers and CSRF protection
- Suspicious activity detection

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js UI    │────▶│   Express API   │────▶│  Queue Workers  │
│   Dashboard     │    │   Gateway       │    │   (Bull/Redis)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   PostgreSQL    │    │     Redis       │    │   AI Services   │
│   Database      │    │   Cache/Queue   │    │ (GPT/Claude/GLM)│
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose (optional)

### Environment Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd whatsapp-bot-dashboard
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Initialize database**
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3003](http://localhost:3003) to view the dashboard.

### Docker Deployment

```bash
# Development
docker-compose up -d

# Production
docker-compose -f docker-compose.prod.yml up -d
```

## 📊 Dashboard Features

### Bot Management
- Create and configure WhatsApp bot instances
- Real-time status monitoring (Connected/Disconnected/Error)
- Individual bot performance metrics
- Start/stop bot instances

### Conversation Monitoring
- Real-time conversation view
- Message history and threading
- Participant management
- Conversation analytics

### AI Services Integration
- Multiple AI provider support:
  - OpenAI (GPT-3.5, GPT-4)
  - Anthropic (Claude)
  - Google (Gemini)
  - Zhipu AI (GLM-4.5)
- Custom AI service configuration
- Usage tracking and analytics
- Circuit breaker protection

### System Monitoring
- Real-time system metrics
- Application logs viewer
- Webhook event tracking
- Performance analytics
- Health check dashboard

## 🛠️ Technology Stack

### Frontend
- **Next.js 15** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI components
- **Lucide Icons** - Icon system

### Backend
- **Node.js** - Runtime environment
- **Prisma** - Database ORM
- **PostgreSQL** - Primary database
- **Redis** - Caching and queues
- **Bull Queue** - Job processing

### Infrastructure
- **Docker** - Containerization
- **Nginx** - Load balancing
- **Prometheus** - Metrics collection
- **Grafana** - Monitoring dashboard

## 🔧 Configuration

### Environment Variables

```bash
# Application
NODE_ENV=development
PORT=3003
DATABASE_URL=postgresql://user:pass@localhost:5432/whatsapp_bot

# Security
JWT_SECRET=your-secret-key
ENCRYPTION_KEY=your-encryption-key

# WhatsApp
WHATSAPP_TOKEN=your-whatsapp-token
WHATSAPP_VERIFY_TOKEN=your-verify-token

# AI Services
OPENAI_API_KEY=your-openai-key
ANTHROPIC_API_KEY=your-anthropic-key
GLM_API_KEY=your-glm-key

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
```

### Database Schema

The application uses Prisma with the following main entities:
- Users and authentication
- Bot instances and configurations
- Messages and conversations
- AI services and usage tracking
- Webhooks and event logs
- Analytics and metrics

## 📈 Monitoring & Analytics

### Health Checks
- **GET /api/health** - Comprehensive system health
- **GET /api/metrics** - Performance metrics
- Database connectivity
- Redis status
- Queue health
- Memory and CPU usage

### Performance Metrics
- Request/response times
- Error rates
- Queue processing statistics
- AI service usage
- Database performance

## 🔐 Security

### Authentication & Authorization
- JWT-based authentication
- Role-based access control
- API key management
- Session management

### Security Measures
- Rate limiting (per endpoint)
- Input validation and sanitization
- SQL injection prevention
- XSS protection
- CSRF tokens
- Security headers

### Data Protection
- Encryption at rest
- Sensitive data masking
- Audit logging
- Backup encryption

## 🚢 Production Deployment

For production deployment, see [DEPLOYMENT.md](./DEPLOYMENT.md) which covers:
- Server requirements and setup
- Docker production configuration
- SSL/TLS configuration
- Database optimization
- Monitoring setup
- Backup procedures
- Security hardening
- Performance tuning

## 📚 API Documentation

### Authentication
```bash
# Login
POST /api/auth/login
{
  "username": "admin",
  "password": "password"
}

# Protected routes require Authorization header
Authorization: Bearer <jwt-token>
```

### Bot Management
```bash
# List all bots
GET /api/bots

# Create new bot
POST /api/bots
{
  "name": "Customer Service Bot",
  "phoneNumber": "+1234567890"
}

# Get bot details
GET /api/bots/{id}

# Update bot
PUT /api/bots/{id}

# Delete bot
DELETE /api/bots/{id}
```

### Monitoring
```bash
# System health
GET /api/health

# Performance metrics
GET /api/metrics

# Queue statistics
GET /api/metrics?service=queue
```

## 🧪 Testing

```bash
# Run tests
npm test

# Type checking
npm run type-check

# Linting
npm run lint

# Build verification
npm run build
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Run the test suite
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Next.js team for the amazing framework
- shadcn for the beautiful UI components
- Prisma team for the excellent ORM
- All the open-source contributors

## 📞 Support

For support and questions:
- 📚 Check the [documentation](./docs)
- 🐛 Report bugs via GitHub issues
- 💬 Join our [Discord community]()
- 📧 Email: support@yourcompany.com

---

**Built with ❤️ for the WhatsApp automation community**