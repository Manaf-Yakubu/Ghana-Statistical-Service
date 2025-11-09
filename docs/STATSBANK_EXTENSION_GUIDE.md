# StatsBank Dashboard Extension Guide

This guide explains how to extend the StatsBank Dashboard to work with other modules and datasets from the Ghana Statistical Service StatsBank API.

## Overview

The StatsBank Dashboard is designed with a modular architecture that can be easily extended to support additional datasets beyond the "Difficulties in Performing Activities" module. The system consists of three main components:

1. **PHP Proxy API** (`api/statsbank_proxy.php`) - Handles API requests and CORS
2. **Frontend Dashboard** (`statsbank-dashboard.html`) - User interface
3. **JavaScript Controller** (`assets/js/dashboard-script.js`) - Data management and visualization

## Architecture

### Data Flow
```
StatsBank API → PHP Proxy → JavaScript Frontend → Charts/Tables
```

### Key Components
- **StatsBankProxy Class**: Handles API communication with fallback data
- **StatsBankDashboard Class**: Manages frontend interactions and visualizations
- **Responsive UI**: Modern, mobile-friendly interface
- **Export System**: CSV, Excel, and JSON export functionality

## Adding New Modules

### Step 1: Update the PHP Proxy

Edit `api/statsbank_proxy.php` to add support for new modules:

```php
// Add new base URLs for different modules
private $moduleUrls = [
    'disability' => 'https://statsbank.statsghana.gov.gh:443/api/v1/en/PHC 2021 StatsBank/Difficulties in Performing Activities/',
    'population' => 'https://statsbank.statsghana.gov.gh:443/api/v1/en/PHC 2021 StatsBank/Population/',
    'housing' => 'https://statsbank.statsghana.gov.gh:443/api/v1/en/PHC 2021 StatsBank/Housing/',
    'education' => 'https://statsbank.statsghana.gov.gh:443/api/v1/en/PHC 2021 StatsBank/Education/',
    'employment' => 'https://statsbank.statsghana.gov.gh:443/api/v1/en/PHC 2021 StatsBank/Employment/'
];

// Update constructor to accept module parameter
public function __construct($module = 'disability') {
    $this->baseUrl = $this->moduleUrls[$module] ?? $this->moduleUrls['disability'];
    // ... rest of constructor
}
```

### Step 2: Add Module-Specific Fallback Data

Create fallback data generators for each module:

```php
private function getPopulationFallbackData() {
    // Generate realistic population data
    $regions = ['Greater Accra', 'Ashanti', 'Western', ...];
    $ageGroups = ['0-4', '5-9', '10-14', ...];
    // ... implementation
}

private function getHousingFallbackData() {
    // Generate housing statistics
    $housingTypes = ['Detached house', 'Semi-detached house', ...];
    // ... implementation
}
```

### Step 3: Update Frontend Module Selection

Add module selection to the HTML:

```html
<div class="module-selector">
    <label for="moduleSelect">StatsBank Module:</label>
    <select id="moduleSelect" class="filter-select">
        <option value="disability">Difficulties in Performing Activities</option>
        <option value="population">Population Statistics</option>
        <option value="housing">Housing Conditions</option>
        <option value="education">Education Statistics</option>
        <option value="employment">Employment Data</option>
    </select>
</div>
```

### Step 4: Extend JavaScript Controller

Update the `StatsBankDashboard` class:

```javascript
class StatsBankDashboard {
    constructor() {
        this.currentModule = 'disability';
        this.moduleConfigs = {
            disability: {
                name: 'Difficulties in Performing Activities',
                primaryKey: 'difficulty_type',
                summaryFields: ['population_count', 'percentage']
            },
            population: {
                name: 'Population Statistics',
                primaryKey: 'age_group',
                summaryFields: ['total_population', 'male_population', 'female_population']
            }
            // ... other modules
        };
    }
    
    async loadModule(module) {
        this.currentModule = module;
        this.apiBase = `api/statsbank_proxy.php?module=${module}`;
        await this.loadTables();
        await this.loadTableData();
        this.updateUI();
    }
}
```

## Module Configuration Examples

### Population Module
```javascript
const populationConfig = {
    name: 'Population Statistics',
    dimensions: ['region', 'age_group', 'gender', 'locality_type'],
    charts: [
        { type: 'pyramid', field: 'age_group' },
        { type: 'bar', field: 'region' },
        { type: 'pie', field: 'gender' }
    ],
    summaryCards: [
        { title: 'Total Population', field: 'total_population' },
        { title: 'Male Population', field: 'male_population' },
        { title: 'Female Population', field: 'female_population' },
        { title: 'Dependency Ratio', field: 'dependency_ratio' }
    ]
};
```

### Housing Module
```javascript
const housingConfig = {
    name: 'Housing Conditions',
    dimensions: ['region', 'housing_type', 'tenure_status', 'main_material'],
    charts: [
        { type: 'doughnut', field: 'housing_type' },
        { type: 'bar', field: 'tenure_status' },
        { type: 'stacked-bar', fields: ['main_material', 'region'] }
    ],
    summaryCards: [
        { title: 'Total Households', field: 'total_households' },
        { title: 'Owner Occupied', field: 'owner_occupied' },
        { title: 'Rental Units', field: 'rental_units' },
        { title: 'Average Occupancy', field: 'avg_occupancy' }
    ]
};
```

## Adding Custom Visualizations

### Step 1: Define Chart Types

Add new chart types to the dashboard:

```javascript
renderPopulationPyramid(data) {
    const ctx = document.getElementById('populationPyramid');
    const maleData = data.filter(d => d.gender === 'Male');
    const femaleData = data.filter(d => d.gender === 'Female');
    
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [...new Set(data.map(d => d.age_group))],
            datasets: [
                {
                    label: 'Male',
                    data: maleData.map(d => -d.population_count), // Negative for left side
                    backgroundColor: '#3b82f6'
                },
                {
                    label: 'Female',
                    data: femaleData.map(d => d.population_count),
                    backgroundColor: '#ef4444'
                }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            scales: {
                x: {
                    stacked: true
                }
            }
        }
    });
}
```

### Step 2: Add Geographic Visualizations

For modules with geographic data, consider adding map visualizations:

```javascript
renderRegionalMap(data) {
    // Integration with mapping libraries like Leaflet or D3.js
    const mapData = this.aggregateByRegion(data);
    // ... map rendering logic
}
```

## API Integration Best Practices

### Error Handling
```javascript
async makeApiRequest(endpoint, params = {}) {
    try {
        const url = new URL(endpoint);
        Object.entries(params).forEach(([key, value]) => {
            url.searchParams.append(key, value);
        });
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('API request failed:', error);
        return this.getFallbackData();
    }
}
```

### Caching Strategy
```javascript
class DataCache {
    constructor(ttl = 300000) { // 5 minutes
        this.cache = new Map();
        this.ttl = ttl;
    }
    
    set(key, data) {
        this.cache.set(key, {
            data,
            timestamp: Date.now()
        });
    }
    
    get(key) {
        const item = this.cache.get(key);
        if (!item) return null;
        
        if (Date.now() - item.timestamp > this.ttl) {
            this.cache.delete(key);
            return null;
        }
        
        return item.data;
    }
}
```

## Deployment Considerations

### Environment Configuration
```php
// config/environment.php
return [
    'development' => [
        'api_base' => 'https://statsbank.statsghana.gov.gh:443/api/v1/en/',
        'cache_ttl' => 60, // 1 minute for development
        'debug' => true
    ],
    'production' => [
        'api_base' => 'https://statsbank.statsghana.gov.gh:443/api/v1/en/',
        'cache_ttl' => 3600, // 1 hour for production
        'debug' => false
    ]
];
```

### Performance Optimization
1. **Data Pagination**: Implement server-side pagination for large datasets
2. **Lazy Loading**: Load charts only when tabs are activated
3. **Data Compression**: Use gzip compression for API responses
4. **CDN Integration**: Serve static assets from CDN

### Security Considerations
1. **Input Validation**: Sanitize all user inputs and API parameters
2. **Rate Limiting**: Implement rate limiting for API requests
3. **CORS Configuration**: Properly configure CORS headers
4. **API Key Management**: Secure API key storage if required

## Testing New Modules

### Unit Testing
```javascript
// tests/module.test.js
describe('Population Module', () => {
    test('should load population data', async () => {
        const dashboard = new StatsBankDashboard();
        await dashboard.loadModule('population');
        expect(dashboard.currentData.length).toBeGreaterThan(0);
    });
    
    test('should render population pyramid', () => {
        const dashboard = new StatsBankDashboard();
        dashboard.filteredData = mockPopulationData;
        dashboard.renderPopulationPyramid();
        // Assert chart is rendered
    });
});
```

### Integration Testing
```php
// tests/api.test.php
class StatsBankApiTest extends PHPUnit\Framework\TestCase {
    public function testPopulationModuleApi() {
        $proxy = new StatsBankProxy('population');
        $result = $proxy->getTables();
        $this->assertTrue($result['success']);
        $this->assertNotEmpty($result['data']['tables']);
    }
}
```

## Example: Adding Education Module

Here's a complete example of adding an education statistics module:

### 1. Update PHP Proxy
```php
// Add to moduleUrls array
'education' => 'https://statsbank.statsghana.gov.gh:443/api/v1/en/PHC 2021 StatsBank/Education/'

// Add fallback data
private function getEducationFallbackData() {
    $educationLevels = ['No Education', 'Primary', 'JHS', 'SHS', 'Tertiary'];
    $regions = ['Greater Accra', 'Ashanti', 'Western', 'Eastern'];
    
    $data = [];
    foreach ($regions as $region) {
        foreach ($educationLevels as $level) {
            $data[] = [
                'region' => $region,
                'education_level' => $level,
                'male_count' => rand(1000, 50000),
                'female_count' => rand(1000, 50000),
                'total_count' => 0 // Will be calculated
            ];
        }
    }
    
    return $data;
}
```

### 2. Add Frontend Configuration
```javascript
const educationConfig = {
    name: 'Education Statistics',
    dimensions: ['region', 'education_level', 'gender', 'age_group'],
    charts: [
        { type: 'bar', field: 'education_level', title: 'Education Levels' },
        { type: 'doughnut', field: 'region', title: 'Regional Distribution' }
    ],
    summaryCards: [
        { title: 'Total Enrolled', field: 'total_count' },
        { title: 'Literacy Rate', field: 'literacy_rate' },
        { title: 'Gender Parity', field: 'gender_parity' }
    ]
};
```

### 3. Update Navigation
```html
<option value="education">Education Statistics</option>
```

This modular approach ensures that new StatsBank modules can be added with minimal code changes while maintaining consistency across the dashboard interface.

## Support and Maintenance

For questions or issues with extending the dashboard:

1. Check the existing module implementations for patterns
2. Review the StatsBank API documentation
3. Test with fallback data before connecting to live API
4. Follow the established coding standards and patterns

The dashboard is designed to be maintainable and extensible, following modern web development best practices.
