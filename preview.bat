@echo off
REM WhatsApp Hybrid Bot Preview Script for Windows
REM This script helps you preview the application in development mode

echo 🤖 WhatsApp Hybrid Bot Preview Setup
echo =====================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 18+ first.
    pause
    exit /b 1
)

echo ✅ Node.js version: 
node -v

REM Check if npm is installed
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ npm is not installed.
    pause
    exit /b 1
)

echo ✅ npm version: 
npm -v

echo.
echo 📦 Installing dependencies...
npm install

echo.
echo 🗄️ Setting up database...
REM Generate Prisma client
npx prisma generate

REM Check if .env file exists
if not exist .env (
    echo.
    echo ⚠️  .env file not found. Creating a basic .env file for development...
    (
        echo # Application
        echo NODE_ENV=development
        echo PORT=3003
        echo.
        echo # Database ^(SQLite for development^)
        echo DATABASE_URL="file:./dev.db"
        echo.
        echo # Security
        echo JWT_SECRET=your-jwt-secret-key-change-in-production
        echo ENCRYPTION_KEY=your-encryption-key-32-chars-long
        echo.
        echo # WhatsApp ^(replace with actual tokens^)
        echo WHATSAPP_TOKEN=your-whatsapp-token
        echo WHATSAPP_VERIFY_TOKEN=your-verify-token
        echo.
        echo # AI Services ^(replace with actual API keys^)
        echo OPENAI_API_KEY=your-openai-api-key
        echo ANTHROPIC_API_KEY=your-anthropic-api-key
        echo GLM_API_KEY=your-glm-api-key
        echo.
        echo # Redis ^(optional for development^)
        echo REDIS_HOST=localhost
        echo REDIS_PORT=6379
        echo REDIS_PASSWORD=
        echo.
        echo # Frontend URLs
        echo NEXT_PUBLIC_API_URL=http://localhost:3003
        echo NEXT_PUBLIC_AI_SERVICE_URL=http://localhost:3002
    ) > .env
    echo ✅ Basic .env file created. Please update it with your actual API keys.
)

echo.
echo 🚀 Starting the application...
echo The dashboard will be available at: http://localhost:3003
echo.
echo Press Ctrl+C to stop the application
echo.

REM Start the development server
npm run dev
