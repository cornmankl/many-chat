#!/bin/bash

# WhatsApp Hybrid Bot Docker Preview Script
# This script helps you preview the application using Docker

echo "🐳 WhatsApp Hybrid Bot Docker Preview"
echo "====================================="
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

echo "✅ Docker version: $(docker --version)"

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

echo "✅ Docker Compose version: $(docker-compose --version)"

echo ""
echo "🐳 Starting services with Docker Compose..."
echo ""

# Create a simple docker-compose file for preview if it doesn't exist
if [ ! -f docker-compose.preview.yml ]; then
    echo "Creating docker-compose.preview.yml for preview..."
    cat > docker-compose.preview.yml << EOF
version: '3.8'

services:
  # PostgreSQL Database
  postgres:
    image: postgres:15-alpine
    environment:
      - POSTGRES_DB=whatsapp_bot
      - POSTGRES_USER=bot_user
      - POSTGRES_PASSWORD=bot_password
    ports:
      - "5432:5432"
    volumes:
      - postgres-preview-data:/var/lib/postgresql/data
    networks:
      - whatsapp-bot-network
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U bot_user -d whatsapp_bot"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Redis
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-preview-data:/data
    networks:
      - whatsapp-bot-network
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Dashboard (Next.js)
  dashboard:
    build:
      context: .
      dockerfile: Dockerfile.dashboard
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - NEXT_PUBLIC_API_URL=http://localhost:3003
      - DATABASE_URL=postgresql://bot_user:bot_password@postgres:5432/whatsapp_bot
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - redis
    volumes:
      - .:/app
      - /app/node_modules
      - /app/.next
    networks:
      - whatsapp-bot-network
    restart: unless-stopped
    command: npm run dev

volumes:
  postgres-preview-data:
    driver: local
  redis-preview-data:
    driver: local

networks:
  whatsapp-bot-network:
    driver: bridge
EOF
fi

# Start the services
docker-compose -f docker-compose.preview.yml up -d

echo ""
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check if services are running
echo ""
echo "📊 Service Status:"
docker-compose -f docker-compose.preview.yml ps

echo ""
echo "🚀 Application is starting up..."
echo "Dashboard will be available at: http://localhost:3000"
echo ""
echo "To view logs:"
echo "  docker-compose -f docker-compose.preview.yml logs -f"
echo ""
echo "To stop the application:"
echo "  docker-compose -f docker-compose.preview.yml down"
echo ""
echo "Press Ctrl+C to exit this script (the containers will continue running)"
echo ""

# Wait for user input to stop
read -p "Press Enter to stop the application..."

# Stop the services
echo ""
echo "🛑 Stopping services..."
docker-compose -f docker-compose.preview.yml down

echo "✅ Application stopped."
