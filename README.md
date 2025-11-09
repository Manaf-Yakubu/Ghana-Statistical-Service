# Ghana Statistical Service - Upper West Regional Office

A comprehensive web-based population data management system for the Ghana Statistical Service Upper West Regional Office.

## 🚀 Features

- **Population Data Visualization**: Interactive charts and tables displaying population statistics
- **Data Filtering**: Advanced filtering by district, locality, and year (2000, 2010, 2021)
- **Export Functionality**: Export data in CSV, Excel, and PDF formats
- **Admin Panel**: Secure administrative interface for data management
- **Responsive Design**: Mobile-friendly interface with modern UI/UX
- **PostgreSQL Integration**: Robust database backend with optimized queries

## 📊 Data Coverage

- **Years**: 2000, 2010, 2021 census data
- **Districts**: 11 districts in Upper West Region
- **Localities**: 2,711 localities across all years
- **Demographics**: Population by gender, households, and household heads

## 🛠 Technology Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+), Bootstrap 5
- **Backend**: PHP 8.x with PDO
- **Database**: PostgreSQL 17.6
- **Charts**: Chart.js
- **Export**: jsPDF, SheetJS (XLSX)
- **Server**: Apache (XAMPP)

## 📁 Project Structure

```
Ghana Statistical Service/
├── assets/
│   ├── css/           # Stylesheets
│   ├── js/            # JavaScript files
│   └── images/        # Images and logos
├── api/               # Backend API endpoints
├── Data/              # CSV data files
├── docs/              # Documentation
├── scripts/           # Database scripts
├── index.html         # Homepage
├── population-data.html # Population data page
├── data-download.html # Filter data page
└── admin-panel.html   # Admin interface
```

## 🔧 Installation

### Prerequisites

- XAMPP (Apache + PHP 8.x)
- PostgreSQL 17.6+
- Web browser (Chrome, Firefox, Safari, Edge)

### Setup Instructions

1. **Clone/Download the project**
   ```bash
   git clone https://github.com/Manaf-Yakubu/ghana-statistical-service.git
   cd ghana-statistical-service
   ```

2. **Database Setup**
   ```bash
   # Create database
   createdb -U postgres gss_database
   
   # Import schema
   psql -U postgres -d gss_database -f scripts/database_postgresql.sql
   
   # Import CSV data
   php scripts/import_csv_postgresql.php
   ```

3. **Configuration**
   - Update `api/config.php` with your database credentials
   - Ensure PostgreSQL service is running
   - Start Apache server via XAMPP

4. **Access the Application**
   - Homepage: `http://localhost/Ghana Statistical Service/`
   - Admin Panel: `http://localhost/Ghana Statistical Service/admin-panel.html`
   - Default admin credentials: `admin` / `admin123`

## 📖 Usage

### Population Data Page
- View population statistics by year and district
- Interactive charts showing demographic trends
- Export data in multiple formats

### Filter Data Page
- Advanced filtering by district and locality
- Real-time search with autocomplete
- Downloadable filtered datasets

### Admin Panel
- Database overview and statistics
- User management and system settings
- Data export and backup functionality

## 🔌 API Endpoints

- `GET /api/population.php?action=districts&year={year}` - Get districts by year
- `GET /api/population.php?action=localities&year={year}` - Get localities by year
- `GET /api/population.php?action=localities_by_district&year={year}&district={name}` - Get localities by district
- `GET /api/population.php?action=suggest_localities&term={search}` - Locality autocomplete

## 🔒 Security Features

- SQL injection prevention with prepared statements
- Input validation and sanitization
- Session-based authentication for admin panel
- CSRF protection on forms

## 🎨 UI/UX Features

- Modern, responsive design
- Accessibility compliance (WCAG 2.1)
- Dark/light theme support
- Mobile-first approach
- Loading states and error handling

## 📈 Performance

- Optimized PostgreSQL queries
- Lazy loading for large datasets
- Compressed assets and images
- Browser caching strategies

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Developer

**Yakubu Abdul Manaf**
- GitHub: [@Manaf-Yakubu](https://github.com/Manaf-Yakubu)
- Email: [Contact via GitHub](https://github.com/Manaf-Yakubu)

## 🏛 Organization

**Ghana Statistical Service - Upper West Regional Office**
- Address: P.O Box 73, Wa, Upper West Region, Ghana
- Website: [Ghana Statistical Service](https://www.statsghana.gov.gh)

## 📞 Support

For technical support or questions:
1. Create an issue on GitHub
2. Contact the developer via GitHub
3. Reach out to GSS Upper West Regional Office

## 🚀 Deployment

For production deployment:
1. Use a production-grade web server (Apache/Nginx)
2. Configure SSL/TLS certificates
3. Set up automated backups
4. Monitor system performance
5. Implement proper logging

## 📊 Database Schema

The system uses 7 main tables:
- `districts_2000`, `districts_2010`, `districts_2021`
- `localities_2000`, `localities_2010`, `localities_2021`
- `admin_users` (for authentication)

## 🔄 Updates & Maintenance

- Regular database backups recommended
- Monitor PostgreSQL performance
- Update dependencies periodically
- Review security configurations

---

**Built with ❤️ for Ghana Statistical Service Upper West Regional Office**
