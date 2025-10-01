# 🤖 WhatsApp Hybrid Bot - Preview Guide

This guide will help you preview the WhatsApp Hybrid Bot application on your local machine.

## 🚀 Quick Start Options

### Option 1: Windows Users (Recommended)

Run the Windows batch script:
```bash
preview.bat
```

### Option 2: Linux/Mac Users

Run the shell script:
```bash
chmod +x preview.sh
./preview.sh
```

### Option 3: Docker Preview (All Platforms)

If you prefer using Docker:
```bash
chmod +x preview-docker.sh
./preview-docker.sh
```

### Option 4: Manual Setup

If you prefer to set up manually:

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Initialize database**
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

## 🌐 Accessing the Application

Once the application is running, you can access:

- **Dashboard**: http://localhost:3003
- **API Health Check**: http://localhost:3003/api/health
- **API Metrics**: http://localhost:3003/api/metrics

## 📱 Application Features

### Dashboard Sections

1. **Bot Management**
   - Create and manage WhatsApp bot instances
   - Monitor bot status and performance
   - Start/stop bot instances

2. **Conversations**
   - View real-time conversations
   - Message history and threading
   - Conversation analytics

3. **AI Services**
   - Configure AI providers (OpenAI, Claude, GLM-4.5)
   - Monitor AI service usage
   - Test AI responses

4. **Monitoring**
   - System health metrics
   - Performance analytics
   - Log viewing

### Key Features

- **Real-time Updates**: Live dashboard with WebSocket connections
- **Queue Management**: Advanced message processing with Bull Queue
- **Security**: JWT authentication, rate limiting, input validation
- **Scalability**: Horizontal scaling support with load balancing
- **Monitoring**: Comprehensive health checks and metrics

## 🔧 Configuration

### Environment Variables

The preview script will create a basic `.env` file for you. Here are the key variables:

```bash
# Application
NODE_ENV=development
PORT=3003

# Database
DATABASE_URL="file:./dev.db"  # SQLite for development

# Security
JWT_SECRET=your-jwt-secret-key
ENCRYPTION_KEY=your-encryption-key-32-chars-long

# WhatsApp (replace with actual tokens)
WHATSAPP_TOKEN=your-whatsapp-token
WHATSAPP_VERIFY_TOKEN=your-verify-token

# AI Services (replace with actual API keys)
OPENAI_API_KEY=your-openai-api-key
ANTHROPIC_API_KEY=your-anthropic-api-key
GLM_API_KEY=your-glm-api-key

# Redis (optional for development)
REDIS_HOST=localhost
REDIS_PORT=6379
```

### Database Setup

For development, the application uses SQLite by default. If you want to use PostgreSQL:

1. Install PostgreSQL
2. Create a database:
   ```sql
   CREATE DATABASE whatsapp_bot;
   ```
3. Update your `.env` file:
   ```bash
   DATABASE_URL=postgresql://username:password@localhost:5432/whatsapp_bot
   ```
4. Run migrations:
   ```bash
   npx prisma migrate dev
   ```

## 🐛 Troubleshooting

### Common Issues

1. **Port already in use**
   - Change the PORT in your `.env` file
   - Or stop the process using the port:
     ```bash
     # Windows
     netstat -ano | findstr :3003
     taskkill /PID <PID> /F
     
     # Linux/Mac
     lsof -ti:3003 | xargs kill -9
     ```

2. **Database connection errors**
   - Ensure your database server is running
   - Check the DATABASE_URL in your `.env` file
   - For SQLite, make sure the file path is correct

3. **Permission errors**
   - Make sure the scripts have execute permissions:
     ```bash
     chmod +x preview.sh
     chmod +x preview-docker.sh
     ```

4. **Node.js version issues**
   - Ensure you have Node.js 18+ installed
   - Check with: `node -v`

### Getting Help

If you encounter issues:

1. Check the console output for error messages
2. Review the logs in the `logs` directory
3. Check the health endpoint: http://localhost:3003/api/health
4. Refer to the main README.md for more detailed documentation

## 📊 Monitoring

### Health Checks

The application provides several health check endpoints:

- **Basic Health**: `/api/health`
- **Detailed Health**: `/api/health/detailed`
- **Metrics**: `/api/metrics`

### Logs

Logs are stored in the `logs` directory:
- `app.log` - Application logs
- `error.log` - Error logs
- `access.log` - HTTP access logs
- `security.log` - Security-related logs

## 🚀 Production Deployment

For production deployment, please refer to the [DEPLOYMENT.md](./DEPLOYMENT.md) file which covers:

- Docker production configuration
- SSL/TLS setup
- Database optimization
- Monitoring setup
- Security hardening
- Performance tuning

## 🎯 Next Steps

Once you have the preview running:

1. **Explore the Dashboard**: Navigate through different sections
2. **Create a Bot**: Set up your first WhatsApp bot instance
3. **Configure AI Services**: Add your AI provider API keys
4. **Test the Features**: Send messages and monitor the system
5. **Review the Code**: Explore the implementation details

Enjoy exploring the WhatsApp Hybrid Bot! 🎉
