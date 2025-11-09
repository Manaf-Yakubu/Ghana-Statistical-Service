# Ghana Statistical Services Upper West - Setup Guide

This guide will help you set up the complete GSS Upper West website with database, backend API, and frontend components.

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Web Server**: Apache/Nginx with PHP support
- **PHP**: Version 7.4 or higher
- **MySQL**: Version 5.7 or higher (or MariaDB 10.2+)
- **Web Browser**: Modern browser with JavaScript enabled

## 🗄️ Database Setup

### 1. Create Database

1. Open your MySQL client (phpMyAdmin, MySQL Workbench, or command line)
2. Run the SQL script from `database.sql`:

```bash
mysql -u root -p < database.sql
```

Or copy and paste the contents of `database.sql` into your MySQL client.

### 2. Database Configuration

Update the database connection settings in `api/config.php`:

```php
define('DB_HOST', 'localhost');     // Your database host
define('DB_NAME', 'gss_database');  // Database name
define('DB_USER', 'your_username'); // Your MySQL username
define('DB_PASS', 'your_password'); // Your MySQL password
```

## 🌐 Web Server Configuration

### Apache Configuration

1. Place all files in your web server directory (e.g., `/var/www/html/gss-upperwest/`)
2. Ensure the `api/logs/` directory is writable:

```bash
chmod 755 api/logs/
chown www-data:www-data api/logs/
```

3. Create `.htaccess` file in the root directory:

```apache
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^api/(.*)$ api/$1 [L,QSA]

# Enable CORS for API
<IfModule mod_headers.c>
    Header always set Access-Control-Allow-Origin "*"
    Header always set Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS"
    Header always set Access-Control-Allow-Headers "Content-Type, Authorization"
</IfModule>
```

### Nginx Configuration

Add this to your Nginx server block:

```nginx
location /api/ {
    try_files $uri $uri/ /api/index.php?$query_string;
    
    # Enable CORS
    add_header Access-Control-Allow-Origin *;
    add_header Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS";
    add_header Access-Control-Allow-Headers "Content-Type, Authorization";
}
```

## 🔧 Installation Steps

### Step 1: File Structure

Ensure your project structure looks like this:

```
gss-upperwest/
├── index.html                 # Main website
├── population-data.html       # Population data page
├── admin-panel.html          # Admin panel
├── styles.css                # Main website styles
├── population-styles.css     # Population page styles
├── admin-styles.css          # Admin panel styles
├── script.js                 # Main website JavaScript
├── population-script.js      # Population page JavaScript
├── admin-script.js           # Admin panel JavaScript
├── api/
│   ├── config.php            # Database configuration
│   ├── population.php        # Population data API
│   ├── admin.php             # Admin authentication API
│   └── logs/                 # API logs directory
├── database.sql              # Database schema and sample data
├── README.md                 # Project documentation
└── SETUP.md                  # This setup guide
```

### Step 2: Database Setup

1. **Create the database**:
   ```sql
   CREATE DATABASE gss_database;
   USE gss_database;
   ```

2. **Import the schema and data**:
   ```bash
   mysql -u root -p gss_database < database.sql
   ```

3. **Verify the tables**:
   ```sql
   SHOW TABLES;
   ```

### Step 3: API Configuration

1. **Update database credentials** in `api/config.php`
2. **Set proper permissions**:
   ```bash
   chmod 644 api/config.php
   chmod 755 api/
   chmod 777 api/logs/
   ```

### Step 4: Test the Installation

1. **Test the main website**: Open `index.html` in your browser
2. **Test the population data page**: Navigate to `population-data.html`
3. **Test the admin panel**: Navigate to `admin-panel.html`

## 🔐 Default Credentials

### Admin Panel Access

- **Username**: `admin`
- **Password**: `admin123`

⚠️ **Important**: Change these credentials after first login for security!

## 📊 Sample Data

The database comes with sample data for:

### Districts (2000, 2010, 2021)
- Wa Municipal
- Wa West
- Wa East
- Sissala West
- Sissala East
- Nadowli-Kaleo
- Lambussie-Karni
- Jirapa
- Daffiama-Bussie-Issa
- Nandom
- Lawra

### Localities (2000, 2010, 2021)
- Wa Central, Wa Airport, Wa Polytechnic
- Bamahu, Kambali, Dondoli, Wechiau
- Busa, Funsi, Bulenga, Tumu, Gwollu
- Nandom, Lawra, Jirapa

## 🚀 Usage Guide

### For Users

1. **Main Website**: Browse statistics, services, and information
2. **Population Data**: Query locality and district data by year
3. **Data Export**: Download data in Excel or PDF format

### For Administrators

1. **Admin Panel**: Access via `admin-panel.html`
2. **Database Management**: Monitor database statistics
3. **System Monitoring**: View recent activity logs

## 🔧 API Endpoints

### Population Data API (`api/population.php`)

- `GET ?action=locality&locality=name&year=2021` - Get locality data
- `GET ?action=district&district=name&year=2021` - Get district data
- `GET ?action=localities&year=2021` - Get all localities
- `GET ?action=districts&year=2021` - Get all districts

### Admin API (`api/admin.php`)

- `POST ?action=login` - Admin login
- `POST ?action=logout` - Admin logout
- `GET ?action=check_auth` - Check authentication status
- `GET ?action=stats` - Get dashboard statistics

## 🛠️ Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Check database credentials in `api/config.php`
   - Ensure MySQL service is running
   - Verify database exists

2. **API Not Working**
   - Check web server configuration
   - Verify PHP is enabled
   - Check file permissions

3. **Charts Not Displaying**
   - Ensure Chart.js is loaded
   - Check browser console for errors
   - Verify data is being returned from API

4. **Export Not Working**
   - Check if required libraries are loaded
   - Verify browser supports file downloads
   - Check console for JavaScript errors

### Debug Mode

Enable debug mode by adding this to `api/config.php`:

```php
error_reporting(E_ALL);
ini_set('display_errors', 1);
```

## 🔒 Security Considerations

1. **Change default admin credentials**
2. **Use HTTPS in production**
3. **Set proper file permissions**
4. **Regular database backups**
5. **Keep PHP and MySQL updated**

## 📞 Support

For technical support or questions:

- **Email**: upperwest@gss.gov.gh
- **Documentation**: Check `README.md` for detailed information
- **Issues**: Review troubleshooting section above

## 🚀 Production Deployment

### Recommended Production Setup

1. **Web Server**: Apache 2.4+ or Nginx 1.18+
2. **PHP**: 8.0+ with required extensions
3. **MySQL**: 8.0+ or MariaDB 10.5+
4. **SSL Certificate**: HTTPS enabled
5. **Backup Strategy**: Automated database backups
6. **Monitoring**: Server and application monitoring

### Performance Optimization

1. **Enable PHP OPcache**
2. **Use MySQL query caching**
3. **Implement CDN for static assets**
4. **Enable Gzip compression**
5. **Optimize images and assets**

---

**Built with ❤️ for the Upper West Region of Ghana**

*Last updated: December 2023*
