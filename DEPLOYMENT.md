# 🚀 WhatsApp Bot Dashboard - Production Deployment Guide

This guide covers the complete production deployment of the WhatsApp Bot Dashboard with enterprise-grade architecture, security, and reliability features.

## 📋 Table of Contents
- [Prerequisites](#prerequisites)
- [Architecture Overview](#architecture-overview)
- [Environment Setup](#environment-setup)
- [Docker Deployment](#docker-deployment)
- [Security Configuration](#security-configuration)
- [Monitoring & Observability](#monitoring--observability)
- [Backup & Recovery](#backup--recovery)
- [Performance Tuning](#performance-tuning)
- [Troubleshooting](#troubleshooting)

---

## 🔧 Prerequisites

### System Requirements
- **OS**: Ubuntu 20.04 LTS or CentOS 8+ (64-bit)
- **CPU**: Minimum 4 cores, Recommended 8+ cores
- **RAM**: Minimum 8GB, Recommended 16GB+
- **Storage**: Minimum 100GB SSD, Recommended 500GB+
- **Network**: Static IP with ports 80, 443, 3003, 5432, 6379 accessible

### Software Prerequisites
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2 for process management
sudo npm install -g pm2

# Install monitoring tools
sudo apt install -y htop iotop nethogs
```

---

## 🏗️ Architecture Overview

```
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│ Load        │────▶│ Application  │────▶│ Queue       │
│ Balancer    │    │ Servers      │    │ Workers     │
│ (Nginx)     │    │ (Node.js)    │    │ (Bull)      │
└─────────────┘    └──────────────┘    └─────────────┘
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│ SSL/TLS     │    │ Database     │    │ Redis       │
│ Termination │    │ (PostgreSQL) │    │ Cache       │
└─────────────┘    └──────────────┘    └─────────────┘
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐    ┌──────────────┐    ┌─────────────┐
│ Monitoring  │    │ File Storage │    │ Backup      │
│ (Grafana)   │    │ (Local/S3)   │    │ System      │
└─────────────┘    └──────────────┘    └─────────────┘
```

---

## 🌍 Environment Setup

### 1. Create Environment Configuration

```bash
# Create project directory
mkdir -p /opt/whatsapp-bot
cd /opt/whatsapp-bot

# Clone repository
git clone <your-repository-url> .

# Create production environment file
cp .env.example .env.production
```

### 2. Configure Environment Variables

Edit `.env.production`:

```bash
# Application
NODE_ENV=production
PORT=3003
HOSTNAME=0.0.0.0

# Database
DATABASE_URL=postgresql://postgres:${POSTGRES_PASSWORD}@postgres:5432/whatsapp_bot
DB_POOL_SIZE=20

# Redis
REDIS_HOST=redis-cluster
REDIS_PORT=6379
REDIS_PASSWORD=your_secure_redis_password

# Security
JWT_SECRET=your_super_secure_jwt_secret_here_min_32_chars
ENCRYPTION_KEY=your_32_byte_hex_encryption_key_here
API_KEY=your_api_key_here

# WhatsApp
WHATSAPP_TOKEN=your_whatsapp_business_api_token
WHATSAPP_VERIFY_TOKEN=your_webhook_verify_token
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
WHATSAPP_BUSINESS_ID=your_business_account_id

# AI Services
OPENAI_API_KEY=your_openai_api_key
ANTHROPIC_API_KEY=your_anthropic_api_key
GOOGLE_AI_API_KEY=your_google_ai_api_key
GLM_API_KEY=your_glm_api_key

# Database Passwords
POSTGRES_PASSWORD=your_very_secure_postgres_password
POSTGRES_REPLICATION_PASSWORD=your_replication_password

# Monitoring
GRAFANA_PASSWORD=your_grafana_admin_password

# Backup
BACKUP_SCHEDULE=0 2 * * *  # Daily at 2 AM
RETENTION_DAYS=30
S3_BUCKET=your-backup-bucket-name
WEBHOOK_URL=your_slack_webhook_for_notifications

# Rate Limiting
RATE_LIMIT_WINDOW=60000
RATE_LIMIT_MAX=100
```

### 3. Generate Secure Keys

```bash
# Generate JWT Secret (32+ characters)
openssl rand -hex 32

# Generate Encryption Key (32 bytes hex)
openssl rand -hex 32

# Generate API Key
openssl rand -hex 24
```

---

## 🐳 Docker Deployment

### 1. Build and Deploy

```bash
# Set environment
export COMPOSE_FILE=docker-compose.prod.yml

# Build images
docker-compose build --no-cache

# Start services
docker-compose up -d

# Check status
docker-compose ps
```

### 2. Initialize Database

```bash
# Run database migrations
docker-compose exec api-gateway npx prisma migrate deploy

# Generate Prisma client
docker-compose exec api-gateway npx prisma generate

# Seed initial data (optional)
docker-compose exec api-gateway npx prisma db seed
```

### 3. Verify Deployment

```bash
# Check health endpoint
curl http://localhost/api/health

# Check metrics
curl http://localhost/api/metrics

# View logs
docker-compose logs -f api-gateway
```

---

## 🔒 Security Configuration

### 1. SSL/TLS Setup

```bash
# Create SSL directory
mkdir -p ssl

# Generate certificate (or use Let's Encrypt)
sudo certbot certonly --standalone -d yourdomain.com
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem ssl/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem ssl/
sudo chown -R $USER:$USER ssl/
```

### 2. Nginx Configuration

Create `nginx.conf`:

```nginx
events {
    worker_connections 1024;
}

http {
    upstream api_servers {
        server api-gateway:3003 max_fails=3 fail_timeout=30s;
    }

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=webhook:10m rate=100r/s;

    server {
        listen 80;
        server_name yourdomain.com;
        return 301 https://$server_name$request_uri;
    }

    server {
        listen 443 ssl http2;
        server_name yourdomain.com;

        ssl_certificate /etc/nginx/ssl/fullchain.pem;
        ssl_certificate_key /etc/nginx/ssl/privkey.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384;
        ssl_prefer_server_ciphers off;

        # Security headers
        add_header X-Frame-Options DENY;
        add_header X-Content-Type-Options nosniff;
        add_header X-XSS-Protection "1; mode=block";
        add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload";

        # API routes
        location /api/ {
            limit_req zone=api burst=20 nodelay;
            proxy_pass http://api_servers;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_cache_bypass $http_upgrade;
            proxy_read_timeout 60s;
        }

        # Webhook routes (higher rate limit)
        location /api/webhook {
            limit_req zone=webhook burst=50 nodelay;
            proxy_pass http://api_servers;
            # ... same proxy settings
        }

        # Static files
        location / {
            proxy_pass http://api_servers;
            # ... same proxy settings
        }

        # Health check
        location /health {
            access_log off;
            proxy_pass http://api_servers/api/health;
        }
    }
}
```

### 3. Firewall Configuration

```bash
# Enable UFW
sudo ufw enable

# Allow SSH
sudo ufw allow ssh

# Allow HTTP/HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Allow database (only from app servers)
sudo ufw allow from 172.0.0.0/8 to any port 5432

# Allow Redis (only from app servers)
sudo ufw allow from 172.0.0.0/8 to any port 6379

# Check status
sudo ufw status
```

---

## 📊 Monitoring & Observability

### 1. Prometheus Configuration

Create `monitoring/prometheus.yml`:

```yaml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'whatsapp-bot'
    static_configs:
      - targets: ['api-gateway:3003']
    metrics_path: '/api/metrics'
    scrape_interval: 30s

  - job_name: 'postgres'
    static_configs:
      - targets: ['postgres:5432']

  - job_name: 'redis'
    static_configs:
      - targets: ['redis-cluster:6379']
```

### 2. Grafana Dashboards

Access Grafana at `http://yourdomain.com:3000` and import dashboards for:
- Application performance
- Database metrics
- Redis metrics
- System resources
- Queue statistics

### 3. Log Aggregation

```bash
# Configure log rotation
sudo tee /etc/logrotate.d/whatsapp-bot << EOF
/opt/whatsapp-bot/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    copytruncate
}
EOF
```

---

## 💾 Backup & Recovery

### 1. Automated Backups

```bash
# Make backup script executable
chmod +x scripts/backup.sh

# Add to crontab
sudo crontab -e
# Add line: 0 2 * * * /opt/whatsapp-bot/scripts/backup.sh
```

### 2. Manual Backup

```bash
# Create backup
./scripts/backup.sh

# List backups
ls -la /backup/output/

# Test restore (on test environment)
tar -xzf whatsapp_bot_backup_YYYYMMDD_HHMMSS.tar.gz
```

### 3. Disaster Recovery

```bash
# Stop services
docker-compose down

# Restore database
docker-compose exec postgres psql -U postgres -d whatsapp_bot < backup/database_backup.sql

# Restore application data
docker cp backup/app_data/. container_name:/app/data/

# Start services
docker-compose up -d
```

---

## ⚡ Performance Tuning

### 1. Database Optimization

```sql
-- Add to PostgreSQL configuration
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200

-- Create indexes for better performance
CREATE INDEX CONCURRENTLY idx_messages_timestamp ON messages(timestamp);
CREATE INDEX CONCURRENTLY idx_conversations_updated_at ON conversations(updated_at);
CREATE INDEX CONCURRENTLY idx_webhooks_created_at ON webhooks(created_at);
```

### 2. Redis Optimization

```redis
# Redis configuration optimizations
maxmemory 512mb
maxmemory-policy allkeys-lru
save 900 1
save 300 10
save 60 10000
```

### 3. Application Tuning

```javascript
// Node.js optimization environment variables
NODE_OPTIONS="--max-old-space-size=2048 --optimize-for-size"
UV_THREADPOOL_SIZE=128
```

---

## 🚨 Troubleshooting

### Common Issues

#### 1. Database Connection Issues
```bash
# Check database status
docker-compose exec postgres pg_isready

# View logs
docker-compose logs postgres

# Reset connection
docker-compose restart postgres
```

#### 2. Redis Connection Issues
```bash
# Test Redis connection
docker-compose exec redis-cluster redis-cli ping

# Check memory usage
docker-compose exec redis-cluster redis-cli info memory

# Clear cache if needed
docker-compose exec redis-cluster redis-cli flushdb
```

#### 3. High Memory Usage
```bash
# Check container resource usage
docker stats

# Restart application with memory limits
docker-compose up -d --force-recreate api-gateway
```

#### 4. Queue Backlog Issues
```bash
# Check queue status
curl http://localhost/api/metrics?service=queue

# Clear failed jobs
docker-compose exec api-gateway npm run queue:clear-failed

# Scale workers
docker-compose up -d --scale queue-worker=3
```

### Log Analysis

```bash
# View application logs
docker-compose logs -f --tail=100 api-gateway

# Search for errors
docker-compose logs api-gateway 2>&1 | grep -i error

# Monitor real-time logs
tail -f logs/application.log | grep -E "(ERROR|WARN|CRITICAL)"
```

### Health Monitoring

```bash
# Comprehensive health check
curl -s http://localhost/api/health | jq

# System resource monitoring
docker-compose exec api-gateway cat /proc/meminfo
docker-compose exec api-gateway df -h
```

---

## 🔄 Maintenance

### Daily Tasks
- [ ] Check application health
- [ ] Review error logs
- [ ] Monitor disk usage
- [ ] Verify backup completion

### Weekly Tasks
- [ ] Update dependencies
- [ ] Clean old log files
- [ ] Optimize database
- [ ] Review security alerts

### Monthly Tasks
- [ ] Security patch updates
- [ ] Performance analysis
- [ ] Backup verification
- [ ] Capacity planning

---

## 📞 Support

For production support and issues:
- 🐛 **Bugs**: Create GitHub issue with logs
- 📧 **Security**: Email security@yourdomain.com
- 💬 **General**: Check documentation first
- 🔧 **Professional Support**: Contact your system administrator

---

## 📝 Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2024-01-15 | Initial production release |
| 1.1.0 | 2024-01-20 | Added monitoring and reliability features |

---

*This deployment guide ensures enterprise-grade production setup with security, scalability, and reliability built-in.*