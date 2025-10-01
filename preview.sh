#!/bin/bash

# WhatsApp Hybrid Bot Preview Script
# This script helps you preview the application in development mode

echo "🤖 WhatsApp Hybrid Bot Preview Setup"
echo "====================================="
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version 18+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed."
    exit 1
fi

echo "✅ npm version: $(npm -v)"

# Check if PostgreSQL is running (optional)
if command -v pg_isready &> /dev/null; then
    if pg_isready -h localhost -p 5432 &> /dev/null; then
        echo "✅ PostgreSQL is running"
    else
        echo "⚠️  PostgreSQL is not running. You may need to start it or use Docker."
    fi
else
    echo "⚠️  PostgreSQL is not installed. You may need to install it or use Docker."
fi

# Check if Redis is running (optional)
if command -v redis-cli &> /dev/null; then
    if redis-cli ping &> /dev/null; then
        echo "✅ Redis is running"
    else
        echo "⚠️  Redis is not running. You may need to start it or use Docker."
    fi
else
    echo "⚠️  Redis is not installed. You may need to install it or use Docker."
fi

echo ""
echo "📦 Installing dependencies..."
npm install

echo ""
echo "🗄️ Setting up database..."
# Generate Prisma client
npx prisma generate

# Check if .env file exists
if [ ! -f .env ]; then
    echo ""
    echo "⚠️  .env file not found. Creating a basic .env file for development..."
    cat > .env << EOF
# Application
NODE_ENV=development
PORT=3003

# Database (SQLite for development)
DATABASE_URL="file:./dev.db"

# Security
JWT_SECRET=your-jwt-secret-key-change-in-production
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
REDIS_PASSWORD=

# Frontend URLs
NEXT_PUBLIC_API_URL=http://localhost:3003
NEXT_PUBLIC_AI_SERVICE_URL=http://localhost:3002
EOF
    echo "✅ Basic .env file created. Please update it with your actual API keys."
fi

echo ""
echo "🚀 Starting the application..."
echo "The dashboard will be available at: http://localhost:3003"
echo ""
echo "Press Ctrl+C to stop the application"
echo ""

# Start the development server
npm run dev
