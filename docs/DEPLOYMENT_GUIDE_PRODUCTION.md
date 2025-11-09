# Production Deployment Guide - Ghana Statistical Service

This guide provides step-by-step instructions for deploying the Ghana Statistical Service web application in a production environment.

## Prerequisites

Before deploying the application, ensure you have:

- Web server (Apache/Nginx)
- PHP 8.0 or higher with PDO PostgreSQL extension
- PostgreSQL 12 or higher
- SSL certificate for HTTPS
- Domain name or static IP address

## Installation Steps

### 1. Server Setup

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install Apache
sudo apt install apache2 -y

# Install PHP and required extensions
sudo apt install php php-pgsql php-mbstring php-xml php-curl php-json php-zip -y

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib -y

# Install SSL support
sudo apt install certbot python3-certbot-apache -y
```

### 2. Database Configuration

```sql
-- Create database
CREATE DATABASE gss_database;

-- Create user and grant privileges
CREATE USER gss_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE gss_database TO gss_user;
```

### 3. Application Deployment

1. Clone the repository:
```bash
cd /var/www/html
sudo git clone https://github.com/Manaf-Yakubu/ghana-statistical-service.git
sudo mv ghana-statistical-service gss
```

2. Configure the database connection in `api/config.php`:
```php
$host = 'localhost';
$port = '5432';
$dbname = 'gss_database';
$username = 'gss_user';
$password = 'your_secure_password';
```

3. Import the database schema:
```bash
sudo -u postgres psql -d gss_database -f /var/www/html/gss/scripts/database_postgresql.sql
```

4. Import CSV data:
```bash
cd /var/www/html/gss
sudo php scripts/import_csv_postgresql.php
```

5. Set proper file permissions:
```bash
sudo chown -R www-data:www-data /var/www/html/gss
sudo chmod -R 755 /var/www/html/gss
sudo chmod -R 644 /var/www/html/gss/assets
```

### 4. Apache Configuration

Create virtual host configuration:

```apache
<VirtualHost *:80>
    ServerName gss.yoursite.com
    DocumentRoot /var/www/html/gss
    
    <Directory /var/www/html/gss>
        AllowOverride All
        Require all granted
        DirectoryIndex index.html
    </Directory>
    
    # Security headers
    Header always set X-Content-Type-Options nosniff
    Header always set X-Frame-Options DENY
    Header always set X-XSS-Protection "1; mode=block"
    
    ErrorLog ${APACHE_LOG_DIR}/gss_error.log
    CustomLog ${APACHE_LOG_DIR}/gss_access.log combined
</VirtualHost>

<VirtualHost *:443>
    ServerName gss.yoursite.com
    DocumentRoot /var/www/html/gss
    
    SSLEngine on
    SSLCertificateFile /etc/letsencrypt/live/gss.yoursite.com/fullchain.pem
    SSLCertificateKeyFile /etc/letsencrypt/live/gss.yoursite.com/privkey.pem
    
    <Directory /var/www/html/gss>
        AllowOverride All
        Require all granted
        DirectoryIndex index.html
    </Directory>
    
    # Security headers
    Header always set Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
    Header always set X-Content-Type-Options nosniff
    Header always set X-Frame-Options DENY
    Header always set X-XSS-Protection "1; mode=block"
    
    ErrorLog ${APACHE_LOG_DIR}/gss_ssl_error.log
    CustomLog ${APACHE_LOG_DIR}/gss_ssl_access.log combined
</VirtualHost>
```

### 5. SSL Certificate Setup

```bash
# Obtain SSL certificate
sudo certbot --apache -d gss.yoursite.com

# Set up automatic renewal
sudo crontab -e
# Add this line:
0 12 * * * /usr/bin/certbot renew --quiet
```

## Security Considerations

- **HTTPS Only**: Redirect all HTTP traffic to HTTPS
- **Database Security**: Use strong passwords and limit database user privileges
- **File Permissions**: Ensure proper file ownership and permissions
- **Regular Updates**: Keep PHP, PostgreSQL, and server software updated
- **Backup Strategy**: Implement automated database and file backups
- **Monitoring**: Set up log monitoring and alerting
- **Firewall**: Configure UFW or iptables to limit access

## Performance Optimization

### PHP Configuration

Edit `/etc/php/8.0/apache2/php.ini`:
```ini
; Enable OPcache
opcache.enable=1
opcache.memory_consumption=128
opcache.interned_strings_buffer=8
opcache.max_accelerated_files=4000
opcache.revalidate_freq=2

; Increase memory limits
memory_limit = 256M
max_execution_time = 60
upload_max_filesize = 10M
post_max_size = 10M
```

### PostgreSQL Optimization

Edit `/etc/postgresql/12/main/postgresql.conf`:
```conf
# Memory settings
shared_buffers = 256MB
effective_cache_size = 1GB
work_mem = 4MB
maintenance_work_mem = 64MB

# Connection settings
max_connections = 100

# Logging
log_statement = 'all'
log_duration = on
```

### Apache Optimization

Enable compression in `/etc/apache2/mods-available/deflate.conf`:
```apache
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript application/json
</IfModule>
```

## Backup Strategy

### Automated Database Backup

Create `/usr/local/bin/backup_gss.sh`:
```bash
#!/bin/bash
BACKUP_DIR="/var/backups/gss"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# Database backup
pg_dump -U gss_user gss_database > $BACKUP_DIR/db_backup_$DATE.sql

# File backup
tar -czf $BACKUP_DIR/files_backup_$DATE.tar.gz /var/www/html/gss

# Remove backups older than 30 days
find $BACKUP_DIR -name "*.sql" -mtime +30 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete
```

Add to crontab:
```bash
sudo crontab -e
# Add daily backup at 2 AM
0 2 * * * /usr/local/bin/backup_gss.sh
```

## Monitoring

### Log Monitoring

Set up logrotate for application logs in `/etc/logrotate.d/gss`:
```
/var/log/apache2/gss*.log {
    daily
    missingok
    rotate 52
    compress
    delaycompress
    notifempty
    create 644 www-data www-data
    postrotate
        systemctl reload apache2
    endscript
}
```

### System Monitoring

Monitor these metrics:
- Database performance and connections
- Web server response times
- Disk space usage
- Memory usage
- Error rates

## Troubleshooting

### Common Issues

1. **Database connection errors**: 
   - Check PostgreSQL service: `sudo systemctl status postgresql`
   - Verify credentials in `api/config.php`
   - Check PostgreSQL logs: `/var/log/postgresql/`

2. **Permission denied**: 
   - Verify file ownership: `ls -la /var/www/html/gss`
   - Check Apache error logs: `/var/log/apache2/gss_error.log`

3. **SSL certificate issues**:
   - Verify certificate validity: `sudo certbot certificates`
   - Check Apache SSL configuration
   - Ensure firewall allows HTTPS (port 443)

4. **Performance issues**:
   - Check PostgreSQL slow query log
   - Monitor Apache access logs for slow requests
   - Verify OPcache is enabled: `php -i | grep opcache`

### Emergency Procedures

1. **Database corruption**:
   - Stop Apache: `sudo systemctl stop apache2`
   - Restore from latest backup
   - Verify data integrity
   - Restart services

2. **Security breach**:
   - Immediately change all passwords
   - Review access logs for suspicious activity
   - Update all software packages
   - Consider taking site offline temporarily

## Developer Information

**Developed by**: Yakubu Abdul Manaf  
**GitHub**: https://github.com/Manaf-Yakubu  
**Organization**: Ghana Statistical Service - Upper West Regional Office

## Support

For technical support:
1. Check application logs first
2. Create an issue on GitHub repository
3. Contact the developer via GitHub
4. Reach out to GSS Upper West Regional Office

---

**Production deployment requires careful planning and testing. Always test in a staging environment first.**
