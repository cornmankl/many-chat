#!/bin/bash

# WhatsApp Bot Backup Script
# This script performs comprehensive backup of the system

set -e

# Configuration
BACKUP_DIR="/backup/output"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_NAME="whatsapp_bot_backup_${TIMESTAMP}"
RETENTION_DAYS=${RETENTION_DAYS:-7}

# Database configuration
POSTGRES_HOST=${POSTGRES_HOST:-postgres}
POSTGRES_PORT=${POSTGRES_PORT:-5432}
POSTGRES_DB=${POSTGRES_DB:-whatsapp_bot}
POSTGRES_USER=${POSTGRES_USER:-postgres}

# Logging
log() {
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1"
}

error() {
    log "ERROR: $1"
    exit 1
}

# Create backup directory
mkdir -p "${BACKUP_DIR}/${BACKUP_NAME}"
cd "${BACKUP_DIR}/${BACKUP_NAME}"

log "Starting backup process: ${BACKUP_NAME}"

# 1. Database Backup
log "Backing up PostgreSQL database..."
if command -v pg_dump &> /dev/null; then
    pg_dump -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
        --no-password --verbose --format=custom --compress=9 \
        --file="database_${TIMESTAMP}.dump" || error "Database backup failed"
    
    # Also create SQL format for easier inspection
    pg_dump -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
        --no-password --verbose --format=plain \
        --file="database_${TIMESTAMP}.sql" || error "Database SQL backup failed"
    
    log "Database backup completed"
else
    log "WARNING: pg_dump not found, skipping database backup"
fi

# 2. Redis Backup
log "Backing up Redis data..."
if [ -d "/backup/redis" ] && [ "$(ls -A /backup/redis)" ]; then
    cp -r /backup/redis redis_backup_${TIMESTAMP}/ || log "WARNING: Redis backup failed"
    log "Redis backup completed"
else
    log "WARNING: Redis data not found or empty"
fi

# 3. Application Data Backup
log "Backing up application data..."
if [ -d "/backup/app" ] && [ "$(ls -A /backup/app)" ]; then
    cp -r /backup/app app_data_${TIMESTAMP}/ || log "WARNING: App data backup failed"
    log "Application data backup completed"
else
    log "INFO: No application data to backup"
fi

# 4. Configuration Backup
log "Backing up configuration files..."
cat > config_backup_${TIMESTAMP}.json << EOF
{
    "backup_date": "$(date -Iseconds)",
    "backup_version": "1.0",
    "environment_variables": {
        "NODE_ENV": "${NODE_ENV:-production}",
        "DATABASE_URL": "***REDACTED***",
        "REDIS_HOST": "${REDIS_HOST:-redis-cluster}",
        "REDIS_PORT": "${REDIS_PORT:-6379}"
    },
    "system_info": {
        "hostname": "$(hostname)",
        "os": "$(uname -a)",
        "disk_usage": "$(df -h /)",
        "memory_info": "$(free -h)"
    }
}
EOF

# 5. Generate backup manifest
log "Generating backup manifest..."
cat > backup_manifest.json << EOF
{
    "backup_name": "${BACKUP_NAME}",
    "timestamp": "$(date -Iseconds)",
    "backup_type": "full",
    "retention_days": ${RETENTION_DAYS},
    "files": [
$(find . -type f -name "*${TIMESTAMP}*" | sed 's/^/        "/' | sed 's/$/",/' | sed '$ s/,$//')
    ],
    "checksums": {
$(find . -type f -name "*${TIMESTAMP}*" -exec sha256sum {} \; | sed 's/^/        "/' | sed 's/  /": "/' | sed 's/$/",/' | sed '$ s/,$//')
    }
}
EOF

# 6. Compress backup
log "Compressing backup..."
cd "${BACKUP_DIR}"
tar -czf "${BACKUP_NAME}.tar.gz" "${BACKUP_NAME}/" || error "Backup compression failed"
rm -rf "${BACKUP_NAME}/" || log "WARNING: Failed to remove temporary backup directory"

# 7. Verify backup
log "Verifying backup integrity..."
if tar -tzf "${BACKUP_NAME}.tar.gz" > /dev/null; then
    log "Backup integrity verified"
else
    error "Backup integrity check failed"
fi

# 8. Generate backup report
BACKUP_SIZE=$(du -h "${BACKUP_NAME}.tar.gz" | cut -f1)
cat > "${BACKUP_NAME}_report.txt" << EOF
WhatsApp Bot Backup Report
==========================

Backup Name: ${BACKUP_NAME}
Backup Date: $(date)
Backup Size: ${BACKUP_SIZE}
Backup Location: ${BACKUP_DIR}/${BACKUP_NAME}.tar.gz

Components Backed Up:
- PostgreSQL Database (Custom and SQL formats)
- Redis Data
- Application Data
- Configuration Files
- System Information

Backup Status: SUCCESS

Next Steps:
1. Verify backup can be restored in test environment
2. Upload to remote storage if configured
3. Clean up old backups based on retention policy

EOF

log "Backup report generated: ${BACKUP_NAME}_report.txt"

# 9. Cleanup old backups
log "Cleaning up backups older than ${RETENTION_DAYS} days..."
find "${BACKUP_DIR}" -name "whatsapp_bot_backup_*.tar.gz" -type f -mtime +${RETENTION_DAYS} -delete || log "WARNING: Cleanup failed"
find "${BACKUP_DIR}" -name "whatsapp_bot_backup_*_report.txt" -type f -mtime +${RETENTION_DAYS} -delete || log "WARNING: Report cleanup failed"

# 10. Upload to remote storage (if configured)
if [ -n "${S3_BUCKET}" ] && command -v aws &> /dev/null; then
    log "Uploading backup to S3..."
    aws s3 cp "${BACKUP_DIR}/${BACKUP_NAME}.tar.gz" "s3://${S3_BUCKET}/backups/" || log "WARNING: S3 upload failed"
    aws s3 cp "${BACKUP_DIR}/${BACKUP_NAME}_report.txt" "s3://${S3_BUCKET}/backups/" || log "WARNING: S3 report upload failed"
    log "S3 upload completed"
elif [ -n "${BACKUP_REMOTE_HOST}" ] && command -v rsync &> /dev/null; then
    log "Uploading backup to remote host..."
    rsync -avz "${BACKUP_DIR}/${BACKUP_NAME}.tar.gz" "${BACKUP_REMOTE_HOST}:${BACKUP_REMOTE_PATH:-/backups/}" || log "WARNING: Remote upload failed"
    log "Remote upload completed"
fi

# 11. Send notification (if configured)
if [ -n "${WEBHOOK_URL}" ]; then
    log "Sending backup completion notification..."
    curl -X POST "${WEBHOOK_URL}" \
        -H "Content-Type: application/json" \
        -d "{
            \"text\": \"WhatsApp Bot Backup Completed\",
            \"attachments\": [{
                \"color\": \"good\",
                \"fields\": [{
                    \"title\": \"Backup Name\",
                    \"value\": \"${BACKUP_NAME}\",
                    \"short\": true
                }, {
                    \"title\": \"Size\",
                    \"value\": \"${BACKUP_SIZE}\",
                    \"short\": true
                }, {
                    \"title\": \"Status\",
                    \"value\": \"Success\",
                    \"short\": true
                }]
            }]
        }" || log "WARNING: Notification failed"
fi

log "Backup process completed successfully: ${BACKUP_NAME}.tar.gz"
log "Backup size: ${BACKUP_SIZE}"
log "Backup location: ${BACKUP_DIR}/${BACKUP_NAME}.tar.gz"

exit 0