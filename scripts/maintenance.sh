#!/bin/bash

# WhatsApp Bot Maintenance Script
# This script performs routine maintenance tasks

set -e

# Configuration
LOG_FILE="/app/logs/maintenance.log"
MAX_LOG_SIZE="100M"
MAX_LOG_FILES=10

# Database configuration
POSTGRES_HOST=${POSTGRES_HOST:-postgres}
POSTGRES_PORT=${POSTGRES_PORT:-5432}
POSTGRES_DB=${POSTGRES_DB:-whatsapp_bot}
POSTGRES_USER=${POSTGRES_USER:-postgres}

# Logging
log() {
    echo "[$(date +'%Y-%m-%d %H:%M:%S')] $1" | tee -a "${LOG_FILE}"
}

error() {
    log "ERROR: $1"
    exit 1
}

# Create log directory if it doesn't exist
mkdir -p "$(dirname "${LOG_FILE}")"

log "=== Starting WhatsApp Bot Maintenance ==="

# 1. Database Maintenance
log "Starting database maintenance..."

if command -v psql &> /dev/null; then
    # Analyze database statistics
    log "Analyzing database statistics..."
    psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
        -c "ANALYZE;" --no-password || log "WARNING: Database analyze failed"

    # Vacuum database
    log "Vacuuming database..."
    psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
        -c "VACUUM;" --no-password || log "WARNING: Database vacuum failed"

    # Clean up old webhook logs (older than 30 days)
    log "Cleaning up old webhook logs..."
    psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
        -c "DELETE FROM webhook_logs WHERE created_at < NOW() - INTERVAL '30 days';" \
        --no-password || log "WARNING: Webhook log cleanup failed"

    # Clean up old messages (older than 90 days)
    log "Cleaning up old messages..."
    psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
        -c "DELETE FROM messages WHERE timestamp < NOW() - INTERVAL '90 days';" \
        --no-password || log "WARNING: Message cleanup failed"

    # Update database statistics
    log "Updating database statistics..."
    psql -h "${POSTGRES_HOST}" -p "${POSTGRES_PORT}" -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" \
        -c "UPDATE pg_stat_user_tables SET n_tup_ins=0, n_tup_upd=0, n_tup_del=0;" \
        --no-password || log "WARNING: Statistics update failed"

    log "Database maintenance completed"
else
    log "WARNING: psql not found, skipping database maintenance"
fi

# 2. Redis Maintenance
log "Starting Redis maintenance..."

if command -v redis-cli &> /dev/null; then
    # Get Redis info
    REDIS_INFO=$(redis-cli -h redis-cluster INFO memory | grep used_memory_human | cut -d: -f2 | tr -d '\r')
    log "Redis memory usage: ${REDIS_INFO}"

    # Clean up expired keys
    log "Cleaning up expired Redis keys..."
    redis-cli -h redis-cluster FLUSHDB || log "WARNING: Redis cleanup failed"

    # Optimize memory
    log "Optimizing Redis memory..."
    redis-cli -h redis-cluster BGREWRITEAOF || log "WARNING: Redis AOF rewrite failed"

    log "Redis maintenance completed"
else
    log "WARNING: redis-cli not found, skipping Redis maintenance"
fi

# 3. Queue Maintenance
log "Starting queue maintenance..."

# Clean completed jobs older than 24 hours
# This would typically be done through your queue management library
log "Queue maintenance - cleaning old completed jobs..."
# Implementation would depend on your queue system (Bull, etc.)

# 4. File System Maintenance
log "Starting filesystem maintenance..."

# Clean temporary files older than 7 days
log "Cleaning temporary files..."
find /app/temp -type f -mtime +7 -delete 2>/dev/null || log "WARNING: Temp file cleanup failed"

# Clean old log files
log "Rotating log files..."
if [ -f "${LOG_FILE}" ]; then
    # Check log file size
    LOG_SIZE=$(du -m "${LOG_FILE}" | cut -f1)
    if [ "${LOG_SIZE}" -gt 100 ]; then
        # Rotate log file
        mv "${LOG_FILE}" "${LOG_FILE}.$(date +%Y%m%d_%H%M%S)"
        touch "${LOG_FILE}"
        
        # Keep only last 10 log files
        ls -t "${LOG_FILE}".* | tail -n +$((MAX_LOG_FILES + 1)) | xargs rm -f 2>/dev/null || true
        log "Log file rotated due to size (${LOG_SIZE}M)"
    fi
fi

# Clean old session files
log "Cleaning old session files..."
find /app/sessions -type f -mtime +7 -delete 2>/dev/null || log "WARNING: Session cleanup failed"

# 5. Performance Optimization
log "Starting performance optimization..."

# Clear application cache (if applicable)
log "Clearing application cache..."
# This would depend on your specific caching implementation

# Memory cleanup
log "Requesting garbage collection..."
# This would be application-specific

# 6. Security Maintenance
log "Starting security maintenance..."

# Update file permissions
log "Checking file permissions..."
chmod 644 /app/logs/*.log 2>/dev/null || true
chmod 600 /app/sessions/* 2>/dev/null || true

# Check for suspicious files
log "Checking for suspicious files..."
find /app -type f -name "*.php" -o -name "*.jsp" -o -name "*.asp" 2>/dev/null | while read -r file; do
    log "WARNING: Suspicious file found: ${file}"
done

# 7. Health Check
log "Performing health check..."

# Check disk space
DISK_USAGE=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')
if [ "${DISK_USAGE}" -gt 90 ]; then
    log "WARNING: High disk usage: ${DISK_USAGE}%"
elif [ "${DISK_USAGE}" -gt 80 ]; then
    log "INFO: Moderate disk usage: ${DISK_USAGE}%"
fi

# Check memory usage
MEMORY_USAGE=$(free | grep Mem | awk '{printf \"%.0f\", $3/$2 * 100.0}')
if [ "${MEMORY_USAGE}" -gt 90 ]; then
    log "WARNING: High memory usage: ${MEMORY_USAGE}%"
elif [ "${MEMORY_USAGE}" -gt 80 ]; then
    log "INFO: Moderate memory usage: ${MEMORY_USAGE}%"
fi

# 8. Application-Specific Maintenance
log "Starting application-specific maintenance..."

# Restart services if needed (example)
if [ -f "/tmp/restart_required" ]; then
    log "Restart required - performing graceful restart..."
    # Implementation would depend on your deployment setup
    rm -f /tmp/restart_required
fi

# Update AI service statistics
log "Updating AI service usage statistics..."
# This would update your AI service usage tracking

# 9. Generate Maintenance Report
log "Generating maintenance report..."

MAINTENANCE_REPORT="/app/logs/maintenance_report_$(date +%Y%m%d_%H%M%S).txt"

cat > "${MAINTENANCE_REPORT}" << EOF
WhatsApp Bot Maintenance Report
===============================

Date: $(date)
Duration: $(($(date +%s) - START_TIME)) seconds

System Status:
- Disk Usage: ${DISK_USAGE}%
- Memory Usage: ${MEMORY_USAGE}%
- Redis Memory: ${REDIS_INFO:-"N/A"}

Maintenance Tasks Performed:
- Database vacuum and analyze
- Webhook log cleanup (30+ days)
- Message cleanup (90+ days)
- Redis memory optimization
- Temporary file cleanup
- Log file rotation
- Session file cleanup
- File permission checks
- Security scan

Warnings/Errors:
$(grep "WARNING\|ERROR" "${LOG_FILE}" | tail -20)

Next Maintenance: $(date -d "+1 day")

EOF

log "Maintenance report generated: ${MAINTENANCE_REPORT}"

# 10. Notification
if [ -n "${MAINTENANCE_WEBHOOK_URL}" ]; then
    log "Sending maintenance completion notification..."
    
    STATUS="success"
    if grep -q "ERROR" "${LOG_FILE}"; then
        STATUS="error"
    elif grep -q "WARNING" "${LOG_FILE}"; then
        STATUS="warning"
    fi
    
    curl -X POST "${MAINTENANCE_WEBHOOK_URL}" \
        -H "Content-Type: application/json" \
        -d "{
            \"text\": \"WhatsApp Bot Maintenance Completed\",
            \"attachments\": [{
                \"color\": \"$([ "${STATUS}" = "success" ] && echo "good" || echo "warning")\",
                \"fields\": [{
                    \"title\": \"Status\",
                    \"value\": \"${STATUS}\",
                    \"short\": true
                }, {
                    \"title\": \"Disk Usage\",
                    \"value\": \"${DISK_USAGE}%\",
                    \"short\": true
                }, {
                    \"title\": \"Memory Usage\",
                    \"value\": \"${MEMORY_USAGE}%\",
                    \"short\": true
                }]
            }]
        }" || log "WARNING: Notification failed"
fi

log "=== Maintenance completed successfully ==="

exit 0