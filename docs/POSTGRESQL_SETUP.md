# PostgreSQL Migration Setup Guide

This guide will help you complete the migration from MySQL to PostgreSQL for the Ghana Statistical Service application.

## Prerequisites

1. **PostgreSQL Server**: Ensure PostgreSQL is installed and running on your system
2. **PHP PostgreSQL Extension**: Make sure `pdo_pgsql` extension is enabled in PHP

## Setup Steps

### 1. Check PHP PostgreSQL Support

Run this command to check if PostgreSQL support is available:
```bash
php check_php_extensions.php
```

If PostgreSQL support is missing, enable it in your `php.ini` file:
```ini
extension=pdo_pgsql
extension=pgsql
```

### 2. Create Database

Connect to PostgreSQL and create the database:
```sql
CREATE DATABASE gss_database;
```

### 3. Import Database Schema

Run the PostgreSQL setup script:
```bash
psql -U postgres -d gss_database -f database_postgresql.sql
```

Or connect to PostgreSQL and run the SQL file manually.

### 4. Update Configuration

The following files have been updated for PostgreSQL:

- `api/config.php` - Main database configuration
- `check_db.php` - Database check script
- `test_connection.php` - Connection test script
- `api/test_connection.php` - API connection test

### 5. Test the Connection

Run these test scripts to verify everything is working:

```bash
# Test basic PostgreSQL connection
php test_postgresql.php

# Test database structure
php check_db.php

# Test API connection
php api/test_connection.php

# Test main connection
php test_connection.php
```

## Key Changes Made

### Database Configuration (`api/config.php`)
- Changed from `mysql:` to `pgsql:` PDO driver
- Updated connection string to include port
- Changed default user from `root` to `postgres`

### SQL Syntax Updates
- `AUTO_INCREMENT` → `SERIAL`
- `INT` → `INTEGER`
- `SHOW TABLES` → `information_schema.tables` queries
- MySQL-specific syntax replaced with PostgreSQL equivalents

### New Files Created
- `database_postgresql.sql` - Complete PostgreSQL schema
- `test_postgresql.php` - PostgreSQL connection test
- `check_php_extensions.php` - PHP extension checker

## Default Credentials

- **Host**: localhost
- **Port**: 5432
- **Database**: gss_database
- **Username**: postgres
- **Password**: (empty - update in `api/config.php` if needed)

## Troubleshooting

### Connection Issues
1. Verify PostgreSQL is running: `pg_ctl status`
2. Check if database exists: `psql -U postgres -l`
3. Verify PHP extensions: `php -m | grep pgsql`

### Permission Issues
1. Ensure PostgreSQL user has proper permissions
2. Check `pg_hba.conf` for authentication settings
3. Verify database ownership and privileges

### Common Errors
- **"could not find driver"**: Enable `pdo_pgsql` in php.ini
- **"database does not exist"**: Create the database first
- **"authentication failed"**: Check username/password in config

## Testing Checklist

- [ ] PostgreSQL server is running
- [ ] Database `gss_database` exists
- [ ] PHP has PostgreSQL support enabled
- [ ] All tables are created successfully
- [ ] Sample data is inserted
- [ ] API endpoints work correctly
- [ ] Web interface connects properly

## Next Steps

After completing the setup:
1. Test all application features
2. Update any remaining MySQL-specific code
3. Update backup/restore procedures for PostgreSQL
4. Consider updating documentation and deployment scripts
