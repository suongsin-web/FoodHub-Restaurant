#!/bin/bash
# Daily MySQL backup. Run as root via cron (sudo crontab -e):
#   0 2 * * * /home/ubuntu/foodhub/deploy/backup.sh
set -e
DIR=/home/ubuntu/backups
mkdir -p "$DIR"
mysqldump --single-transaction foodhub | gzip > "$DIR/foodhub-$(date +%F).sql.gz"
# keep the last 14 days
find "$DIR" -name "foodhub-*.sql.gz" -mtime +14 -delete
