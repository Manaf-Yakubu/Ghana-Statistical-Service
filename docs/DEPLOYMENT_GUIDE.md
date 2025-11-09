# Ghana Statistical Service - Deployment Guide

## Quick Setup Steps

### 1. Copy Project to Web Server

**For XAMPP users:**
```bash
# Copy entire project folder to:
C:\xampp\htdocs\gss\
```

**For WAMP users:**
```bash
# Copy entire project folder to:
C:\wamp64\www\gss\
```

**Alternative - Use the setup script:**
- Double-click `setup_webserver.bat` (automatically detects your web server)

### 2. Start Your Web Server

**XAMPP:**
- Open XAMPP Control Panel
- Start Apache
- Start MySQL (if you still need it for other projects)

**WAMP:**
- Open WAMP Control Panel
- Start All Services

### 3. Access Your Application

Once copied and server is running, visit:
- **Main Site**: http://localhost/gss/
- **PostgreSQL Test**: http://localhost/gss/test_direct.php
- **Population Data**: http://localhost/gss/population-data.html
- **Admin Panel**: http://localhost/gss/admin-panel.html

### 4. Database Setup (if needed)

If PostgreSQL test shows missing database:
```sql
-- Connect to PostgreSQL
psql -U postgres

-- Create database
CREATE DATABASE gss_database;

-- Exit psql
\q

-- Import schema
psql -U postgres -d gss_database -f C:\xampp\htdocs\gss\database_postgresql.sql
```

## File Structure After Setup

```
C:\xampp\htdocs\gss\
├── index.html
├── population-data.html
├── admin-panel.html
├── api/
│   ├── config.php (PostgreSQL configured)
│   ├── population.php
│   └── admin.php
├── Data/
├── Img/
├── test_direct.php
├── database_postgresql.sql
└── ...
```

## Testing Checklist

- [ ] Web server (Apache) is running
- [ ] PostgreSQL service is running
- [ ] Project copied to web server directory
- [ ] Can access http://localhost/gss/
- [ ] PostgreSQL test passes: http://localhost/gss/test_direct.php
- [ ] Population data loads correctly
- [ ] Admin panel accessible

## Troubleshooting

**"Page not found" errors:**
- Ensure project is in correct web server directory
- Check Apache is running
- Verify URL: http://localhost/gss/ (not 127.0.0.1:8080)

**Database connection errors:**
- Confirm PostgreSQL is running
- Check credentials in `api/config.php`
- Ensure database `gss_database` exists

**PHP errors:**
- Enable `pdo_pgsql` extension in php.ini
- Restart Apache after php.ini changes
