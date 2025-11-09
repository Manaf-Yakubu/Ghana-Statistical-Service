/**
 * StatsBank Dashboard JavaScript
 * Handles data fetching, visualization, filtering, and export functionality
 */

class StatsBankDashboard {
    constructor() {
        this.apiBase = 'api/statsbank_proxy.php';
        this.currentData = [];
        this.filteredData = [];
        this.currentTable = 'disability_table';
        this.charts = {};
        this.currentPage = 1;
        this.recordsPerPage = 25;
        this.sortColumn = null;
        this.sortDirection = 'asc';
        
        this.init();
    }
    
    async init() {
        this.setupEventListeners();
        this.showLoading(true);
        
        try {
            // Load data with better error handling and performance
            await Promise.all([
                this.loadTables(),
                this.loadDimensions()
            ]);
            
            await this.loadTableData();
            
            // Update UI components
            this.updateSummaryCards();
            this.renderCharts();
            this.renderTable();
            
            // Add success indicator
            this.showSuccessMessage('Dashboard loaded successfully!');
        } catch (error) {
            console.error('Dashboard initialization error:', error);
            this.showError('Failed to initialize dashboard. Please refresh the page.');
        } finally {
            this.showLoading(false);
        }
    }
    
    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });
        
        // Filters
        document.getElementById('tableSelect').addEventListener('change', (e) => {
            this.currentTable = e.target.value;
            this.loadTableData();
        });
        
        document.getElementById('applyFilters').addEventListener('click', () => this.applyFilters());
        document.getElementById('clearFilters').addEventListener('click', () => this.clearFilters());
        
        // Table controls
        document.getElementById('searchInput').addEventListener('input', (e) => this.searchData(e.target.value));
        document.getElementById('recordsPerPage').addEventListener('change', (e) => {
            this.recordsPerPage = e.target.value === 'all' ? 'all' : parseInt(e.target.value);
            this.currentPage = 1;
            this.renderTable();
        });
        
        // Table sorting
        document.querySelectorAll('[data-sort]').forEach(header => {
            header.addEventListener('click', (e) => this.sortTable(e.target.dataset.sort));
        });
        
        // Pagination
        document.getElementById('prevPage').addEventListener('click', () => this.changePage(-1));
        document.getElementById('nextPage').addEventListener('click', () => this.changePage(1));
        
        // Export buttons
        document.getElementById('exportCSV').addEventListener('click', () => this.exportData('csv'));
        document.getElementById('exportExcel').addEventListener('click', () => this.exportData('excel'));
        document.getElementById('exportJSON').addEventListener('click', () => this.exportData('json'));
        
        // Refresh data
        document.getElementById('refreshData').addEventListener('click', () => this.refreshData());
    }
    
    async loadTables() {
        try {
            const response = await fetch(`${this.apiBase}?action=tables`);
            const result = await response.json();
            
            if (result.success) {
                this.populateTableSelect(result.data.tables || []);
                this.updateDataSource(result.source);
            } else {
                throw new Error(result.error || 'Failed to load tables');
            }
        } catch (error) {
            console.error('Error loading tables:', error);
            this.showError('Failed to load available tables');
        }
    }
    
    async loadTableData() {
        try {
            const response = await fetch(`${this.apiBase}?action=data&table=${this.currentTable}`);
            const result = await response.json();
            
            if (result.success) {
                this.currentData = result.data.dataset || [];
                this.filteredData = [...this.currentData];
                this.updateLastUpdated(result.data.metadata?.last_updated);
                this.updateSummaryCards();
                this.renderCharts();
                this.renderTable();
            } else {
                throw new Error(result.error || 'Failed to load table data');
            }
        } catch (error) {
            console.error('Error loading table data:', error);
            this.showError('Failed to load table data');
        }
    }
    
    async loadDimensions() {
        try {
            const response = await fetch(`${this.apiBase}?action=dimensions&table=${this.currentTable}`);
            const result = await response.json();
            
            if (result.success && result.data.dimensions) {
                this.populateFilterSelects(result.data.dimensions);
            }
        } catch (error) {
            console.error('Error loading dimensions:', error);
        }
    }
    
    populateTableSelect(tables) {
        const select = document.getElementById('tableSelect');
        select.innerHTML = '<option value="">Select a dataset...</option>';
        
        tables.forEach(table => {
            const option = document.createElement('option');
            option.value = table.id;
            option.textContent = table.title;
            if (table.id === this.currentTable) option.selected = true;
            select.appendChild(option);
        });
    }
    
    populateFilterSelects(dimensions) {
        const filterMappings = {
            'region': 'regionFilter',
            'difficulty_type': 'difficultyFilter',
            'severity': 'severityFilter',
            'gender': 'genderFilter',
            'age_group': 'ageGroupFilter'
        };
        
        dimensions.forEach(dimension => {
            const selectId = filterMappings[dimension.id];
            if (selectId) {
                const select = document.getElementById(selectId);
                const currentValue = select.value;
                
                select.innerHTML = `<option value="">All ${dimension.name}</option>`;
                dimension.values.forEach(value => {
                    const option = document.createElement('option');
                    option.value = value;
                    option.textContent = value;
                    if (value === currentValue) option.selected = true;
                    select.appendChild(option);
                });
            }
        });
    }
    
    applyFilters() {
        const filters = {
            region: document.getElementById('regionFilter').value,
            difficulty_type: document.getElementById('difficultyFilter').value,
            severity: document.getElementById('severityFilter').value,
            gender: document.getElementById('genderFilter').value,
            age_group: document.getElementById('ageGroupFilter').value
        };
        
        // Show loading for filter operation
        this.showMiniLoading(true);
        
        try {
            this.filteredData = this.currentData.filter(record => {
                return Object.entries(filters).every(([key, value]) => {
                    if (!value) return true; // No filter applied for this field
                    return record[key] && String(record[key]).trim() === String(value).trim();
                });
            });
            
            console.log(`Applied filters:`, filters);
            console.log(`Filtered data count: ${this.filteredData.length}`);
            if (this.filteredData.length > 0) {
                console.log('Sample filtered record:', this.filteredData[0]);
            }
            
            this.currentPage = 1;
            
            // Use requestAnimationFrame for smooth updates
            requestAnimationFrame(() => {
                this.updateSummaryCards();
                this.renderCharts();
                this.renderTable();
                this.showMiniLoading(false);
                
                // Show filter results
                const resultCount = this.filteredData.length;
                this.showSuccessMessage(`Filter applied: ${resultCount} records found`);
            });
        } catch (error) {
            console.error('Filter error:', error);
            this.showError('Failed to apply filters');
            this.showMiniLoading(false);
        }
    }
    
    clearFilters() {
        document.querySelectorAll('.filter-select').forEach(select => {
            select.selectedIndex = 0;
        });
        document.getElementById('searchInput').value = '';
        
        this.filteredData = [...this.currentData];
        this.currentPage = 1;
        this.updateSummaryCards();
        this.renderCharts();
        this.renderTable();
    }
    
    searchData(query) {
        if (!query.trim()) {
            this.applyFilters();
            return;
        }
        
        const searchTerm = query.toLowerCase();
        this.filteredData = this.currentData.filter(record => {
            return Object.values(record).some(value => 
                String(value).toLowerCase().includes(searchTerm)
            );
        });
        
        this.currentPage = 1;
        this.renderTable();
    }
    
    sortTable(column) {
        if (this.sortColumn === column) {
            this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortColumn = column;
            this.sortDirection = 'asc';
        }
        
        this.filteredData.sort((a, b) => {
            let valueA = a[column];
            let valueB = b[column];
            
            // Handle numeric values
            if (!isNaN(valueA) && !isNaN(valueB)) {
                valueA = parseFloat(valueA);
                valueB = parseFloat(valueB);
            } else {
                valueA = String(valueA).toLowerCase();
                valueB = String(valueB).toLowerCase();
            }
            
            if (valueA < valueB) return this.sortDirection === 'asc' ? -1 : 1;
            if (valueA > valueB) return this.sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
        
        this.updateSortIndicators();
        this.renderTable();
    }
    
    updateSortIndicators() {
        document.querySelectorAll('[data-sort]').forEach(header => {
            header.classList.remove('sorted-asc', 'sorted-desc');
            if (header.dataset.sort === this.sortColumn) {
                header.classList.add(`sorted-${this.sortDirection}`);
            }
        });
    }
    
    renderTable() {
        const tbody = document.getElementById('tableBody');
        const startIndex = this.recordsPerPage === 'all' ? 0 : (this.currentPage - 1) * this.recordsPerPage;
        const endIndex = this.recordsPerPage === 'all' ? this.filteredData.length : startIndex + this.recordsPerPage;
        const pageData = this.filteredData.slice(startIndex, endIndex);
        
        if (pageData.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="loading-cell">
                        <i class="fas fa-search"></i>
                        <p>No data matches your current filters</p>
                        <button class="btn btn-secondary" onclick="dashboard.clearFilters()">
                            <i class="fas fa-times"></i> Clear Filters
                        </button>
                    </td>
                </tr>
            `;
            this.updatePagination();
            return;
        }
        
        // Use document fragment for better performance
        const fragment = document.createDocumentFragment();
        
        pageData.forEach((record, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><span class="region-badge">${record.region || 'N/A'}</span></td>
                <td><span class="difficulty-badge">${record.difficulty_type || 'N/A'}</span></td>
                <td><span class="severity-badge severity-${(record.severity || '').toLowerCase().replace(/\s+/g, '-')}">${record.severity || 'N/A'}</span></td>
                <td><span class="gender-badge gender-${(record.gender || '').toLowerCase()}">${record.gender || 'N/A'}</span></td>
                <td>${record.age_group || 'N/A'}</td>
                <td><strong>${this.formatNumber(record.population_count)}</strong></td>
                <td><span class="percentage-badge">${record.percentage}%</span></td>
            `;
            
            // Add animation delay for staggered effect
            row.style.animationDelay = `${index * 0.05}s`;
            row.classList.add('table-row-animate');
            
            fragment.appendChild(row);
        });
        
        tbody.innerHTML = '';
        tbody.appendChild(fragment);
        
        this.updatePagination();
    }
    
    updatePagination() {
        const totalRecords = this.filteredData.length;
        const totalPages = this.recordsPerPage === 'all' ? 1 : Math.ceil(totalRecords / this.recordsPerPage);
        const startRecord = this.recordsPerPage === 'all' ? 1 : (this.currentPage - 1) * this.recordsPerPage + 1;
        const endRecord = this.recordsPerPage === 'all' ? totalRecords : Math.min(this.currentPage * this.recordsPerPage, totalRecords);
        
        // Update pagination info
        document.getElementById('paginationInfo').textContent = 
            `Showing ${startRecord}-${endRecord} of ${totalRecords} records`;
        
        // Update pagination controls
        document.getElementById('prevPage').disabled = this.currentPage <= 1;
        document.getElementById('nextPage').disabled = this.currentPage >= totalPages;
        
        // Update page numbers
        const pageNumbers = document.getElementById('pageNumbers');
        pageNumbers.innerHTML = '';
        
        if (totalPages > 1 && this.recordsPerPage !== 'all') {
            const maxVisible = 5;
            let startPage = Math.max(1, this.currentPage - Math.floor(maxVisible / 2));
            let endPage = Math.min(totalPages, startPage + maxVisible - 1);
            
            if (endPage - startPage < maxVisible - 1) {
                startPage = Math.max(1, endPage - maxVisible + 1);
            }
            
            for (let i = startPage; i <= endPage; i++) {
                const pageBtn = document.createElement('button');
                pageBtn.className = `page-number ${i === this.currentPage ? 'active' : ''}`;
                pageBtn.textContent = i;
                pageBtn.addEventListener('click', () => this.goToPage(i));
                pageNumbers.appendChild(pageBtn);
            }
        }
    }
    
    changePage(direction) {
        const totalPages = this.recordsPerPage === 'all' ? 1 : Math.ceil(this.filteredData.length / this.recordsPerPage);
        const newPage = this.currentPage + direction;
        
        if (newPage >= 1 && newPage <= totalPages) {
            this.currentPage = newPage;
            this.renderTable();
        }
    }
    
    goToPage(page) {
        this.currentPage = page;
        this.renderTable();
    }
    
    updateSummaryCards() {
        const totalPopulation = this.filteredData.reduce((sum, record) => sum + (record.population_count || 0), 0);
        const withDifficulties = this.filteredData
            .filter(record => record.severity !== 'No difficulty')
            .reduce((sum, record) => sum + (record.population_count || 0), 0);
        const difficultyRate = totalPopulation > 0 ? (withDifficulties / totalPopulation * 100).toFixed(1) : 0;
        const regionsCount = new Set(this.filteredData.map(record => record.region)).size;
        
        document.getElementById('totalPopulation').textContent = this.formatNumber(totalPopulation);
        document.getElementById('withDifficulties').textContent = this.formatNumber(withDifficulties);
        document.getElementById('difficultyRate').textContent = `${difficultyRate}%`;
        document.getElementById('regionsCount').textContent = regionsCount;
    }
    
    renderCharts() {
        // Destroy existing charts to prevent memory leaks and infinite growth
        this.destroyAllCharts();
        
        // Add delay to ensure DOM is ready
        setTimeout(() => {
            this.renderDifficultyTypesChart();
            this.renderSeverityChart();
            this.renderRegionalChart();
            this.renderGenderChart();
            this.renderAgeGroupChart();
        }, 100);
    }
    
    destroyAllCharts() {
        Object.keys(this.charts).forEach(key => {
            if (this.charts[key] && typeof this.charts[key].destroy === 'function') {
                this.charts[key].destroy();
                this.charts[key] = null;
            }
        });
    }
    
    renderDifficultyTypesChart() {
        const ctx = document.getElementById('difficultyTypesChart');
        if (!ctx) return;
        
        const data = this.aggregateData('difficulty_type', 'population_count');
        const labels = Object.keys(data);
        const values = Object.values(data);
        
        // Show "No Data" message if no filtered data
        if (labels.length === 0 || values.every(v => v === 0 || v === null || v === undefined)) {
            this.showNoDataMessage(ctx, 'No difficulty type data available for current filters');
            return;
        }
        
        this.charts.difficultyTypes = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: values,
                    backgroundColor: [
                        '#1e3a8a', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'
                    ],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                aspectRatio: 1,
                layout: {
                    padding: {
                        top: 10,
                        bottom: 10
                    }
                },
                animation: {
                    duration: 1000,
                    easing: 'easeInOutQuart'
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            usePointStyle: true,
                            boxWidth: 12,
                            font: {
                                size: 11
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((context.parsed / total) * 100).toFixed(1);
                                return `${context.label}: ${context.formattedValue} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }
    
    renderSeverityChart() {
        const ctx = document.getElementById('severityChart');
        if (!ctx) return;
        
        const data = this.aggregateData('severity', 'population_count');
        const labels = Object.keys(data);
        const values = Object.values(data);
        
        // Show "No Data" message if no filtered data
        if (labels.length === 0 || values.every(v => v === 0 || v === null || v === undefined)) {
            this.showNoDataMessage(ctx, 'No severity level data available for current filters');
            return;
        }
        
        this.charts.severity = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    data: values,
                    backgroundColor: ['#10b981', '#f59e0b', '#ef4444', '#6b7280'],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                aspectRatio: 1,
                layout: {
                    padding: {
                        top: 10,
                        bottom: 10
                    }
                },
                animation: {
                    duration: 1000,
                    easing: 'easeInOutQuart'
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            usePointStyle: true,
                            boxWidth: 12,
                            font: {
                                size: 11
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((context.parsed / total) * 100).toFixed(1);
                                return `${context.label}: ${context.formattedValue} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }
    
    renderRegionalChart() {
        const ctx = document.getElementById('regionalChart');
        if (!ctx) return;
        
        const data = this.aggregateData('region', 'population_count');
        const labels = Object.keys(data);
        const values = Object.values(data);
        
        // Show "No Data" message if no filtered data
        if (labels.length === 0 || values.every(v => v === 0 || v === null || v === undefined)) {
            this.showNoDataMessage(ctx, 'No regional data available for current filters');
            return;
        }
        
        this.charts.regional = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Population Count',
                    data: values,
                    backgroundColor: '#1e3a8a',
                    borderColor: '#1e40af',
                    borderWidth: 1,
                    borderRadius: 4,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                aspectRatio: 2,
                layout: {
                    padding: {
                        top: 10,
                        bottom: 10
                    }
                },
                animation: {
                    duration: 1200,
                    easing: 'easeInOutQuart'
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#e2e8f0'
                        },
                        ticks: {
                            callback: function(value) {
                                return new Intl.NumberFormat().format(value);
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            maxRotation: 45,
                            font: {
                                size: 10
                            }
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${new Intl.NumberFormat().format(context.parsed.y)}`;
                            }
                        }
                    }
                }
            }
        });
    }
    
    renderGenderChart() {
        const ctx = document.getElementById('genderChart');
        if (!ctx) return;
        
        const data = this.aggregateData('gender', 'population_count');
        const labels = Object.keys(data);
        const values = Object.values(data);
        
        // Show "No Data" message if no filtered data
        if (labels.length === 0 || values.every(v => v === 0 || v === null || v === undefined)) {
            this.showNoDataMessage(ctx, 'No gender data available for current filters');
            return;
        }
        
        this.charts.gender = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Population Count',
                    data: values,
                    backgroundColor: ['#3b82f6', '#ef4444'],
                    borderColor: ['#1e40af', '#dc2626'],
                    borderWidth: 1,
                    borderRadius: 6,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                aspectRatio: 1.5,
                layout: {
                    padding: {
                        top: 10,
                        bottom: 10
                    }
                },
                animation: {
                    duration: 1000,
                    easing: 'easeInOutQuart'
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#e2e8f0'
                        },
                        ticks: {
                            callback: function(value) {
                                return new Intl.NumberFormat().format(value);
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${new Intl.NumberFormat().format(context.parsed.y)}`;
                            }
                        }
                    }
                }
            }
        });
    }
    
    renderAgeGroupChart() {
        const ctx = document.getElementById('ageGroupChart');
        if (!ctx) return;
        
        const data = this.aggregateData('age_group', 'population_count');
        const labels = Object.keys(data);
        const values = Object.values(data);
        
        // Show "No Data" message if no filtered data
        if (labels.length === 0 || values.every(v => v === 0 || v === null || v === undefined)) {
            this.showNoDataMessage(ctx, 'No age group data available for current filters');
            return;
        }
        
        this.charts.ageGroup = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Population Count',
                    data: values,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#10b981',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 6,
                    pointHoverRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                aspectRatio: 1.5,
                layout: {
                    padding: {
                        top: 10,
                        bottom: 10
                    }
                },
                animation: {
                    duration: 1500,
                    easing: 'easeInOutQuart'
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#e2e8f0'
                        },
                        ticks: {
                            callback: function(value) {
                                return new Intl.NumberFormat().format(value);
                            }
                        }
                    },
                    x: {
                        grid: {
                            color: '#f1f5f9'
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${new Intl.NumberFormat().format(context.parsed.y)}`;
                            }
                        }
                    }
                }
            }
        });
    }
    
    aggregateData(groupBy, sumField) {
        const result = {};
        
        if (!this.filteredData || this.filteredData.length === 0) {
            console.log('No filtered data available for aggregation');
            return result;
        }
        
        console.log(`Aggregating ${this.filteredData.length} records by ${groupBy}`);
        
        this.filteredData.forEach(record => {
            if (record && record[groupBy] !== undefined && record[groupBy] !== null) {
                const key = String(record[groupBy]).trim() || 'Unknown';
                const value = parseFloat(record[sumField]) || 0;
                // Changed condition: allow zero values, just check for valid numbers
                if (!isNaN(value) && isFinite(value)) {
                    result[key] = (result[key] || 0) + value;
                }
            }
        });
        
        console.log(`Aggregation result for ${groupBy}:`, result);
        return result;
    }
    
    showNoDataMessage(ctx, message) {
        const canvas = ctx;
        const context = canvas.getContext('2d');
        
        // Clear the canvas
        context.clearRect(0, 0, canvas.width, canvas.height);
        
        // Set text properties
        context.fillStyle = '#6b7280';
        context.font = '16px Arial, sans-serif';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        
        // Draw the message
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        context.fillText(message, centerX, centerY);
        
        // Draw an icon
        context.fillStyle = '#d1d5db';
        context.font = '24px Arial, sans-serif';
        context.fillText('📊', centerX, centerY - 30);
    }
    
    renderHeatmapChart() {
        const ctx = document.getElementById('heatmapChart');
        if (!ctx) return;
        
        // Create a simple matrix visualization using bar chart
        const difficulties = [...new Set(this.filteredData.map(d => d.difficulty_type))];
        const severities = [...new Set(this.filteredData.map(d => d.severity))];
        
        const datasets = severities.map((severity, index) => {
            const data = difficulties.map(difficulty => {
                const records = this.filteredData.filter(d => 
                    d.difficulty_type === difficulty && d.severity === severity
                );
                return records.reduce((sum, r) => sum + (r.population_count || 0), 0);
            });
            
            return {
                label: severity,
                data: data,
                backgroundColor: ['#ef4444', '#f59e0b', '#10b981', '#6b7280'][index] || '#6b7280',
                borderWidth: 1
            };
        });
        
        this.charts.heatmap = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: difficulties,
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        stacked: true,
                        ticks: {
                            maxRotation: 45
                        }
                    },
                    y: {
                        stacked: true,
                        beginAtZero: true
                    }
                },
                plugins: {
                    legend: {
                        position: 'top'
                    }
                }
            }
        });
    }
    
    renderTrendChart() {
        const ctx = document.getElementById('trendChart');
        if (!ctx) return;
        
        // Create trend analysis by region
        const regions = [...new Set(this.filteredData.map(d => d.region))].slice(0, 5);
        const datasets = regions.map((region, index) => {
            const regionData = this.filteredData.filter(d => d.region === region);
            const ageGroups = [...new Set(regionData.map(d => d.age_group))].sort();
            
            const data = ageGroups.map(ageGroup => {
                const records = regionData.filter(d => d.age_group === ageGroup);
                return records.reduce((sum, r) => sum + (r.population_count || 0), 0);
            });
            
            const colors = ['#1e3a8a', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b'];
            
            return {
                label: region,
                data: data,
                borderColor: colors[index] || '#6b7280',
                backgroundColor: colors[index] + '20' || '#6b728020',
                borderWidth: 2,
                tension: 0.4,
                fill: false
            };
        });
        
        const ageGroups = [...new Set(this.filteredData.map(d => d.age_group))].sort();
        
        this.charts.trend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ageGroups,
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return new Intl.NumberFormat().format(value);
                            }
                        }
                    }
                },
                plugins: {
                    legend: {
                        position: 'top'
                    }
                }
            }
        });
    }
    
    exportData(format) {
        const includeFiltered = document.getElementById('includeFiltered').checked;
        const includeMetadata = document.getElementById('includeMetadata').checked;
        
        const dataToExport = includeFiltered ? this.filteredData : this.currentData;
        
        switch (format) {
            case 'csv':
                this.exportCSV(dataToExport, includeMetadata);
                break;
            case 'excel':
                this.exportExcel(dataToExport, includeMetadata);
                break;
            case 'json':
                this.exportJSON(dataToExport, includeMetadata);
                break;
        }
    }
    
    exportCSV(data, includeMetadata) {
        let csv = '';
        
        if (includeMetadata) {
            csv += `# StatsBank Disability Data Export\n`;
            csv += `# Generated: ${new Date().toISOString()}\n`;
            csv += `# Records: ${data.length}\n\n`;
        }
        
        if (data.length > 0) {
            const headers = Object.keys(data[0]);
            csv += headers.join(',') + '\n';
            
            data.forEach(record => {
                const values = headers.map(header => {
                    const value = record[header];
                    return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
                });
                csv += values.join(',') + '\n';
            });
        }
        
        this.downloadFile(csv, 'statsbank-disability-data.csv', 'text/csv');
    }
    
    exportExcel(data, includeMetadata) {
        const wb = XLSX.utils.book_new();
        
        // Main data sheet
        const ws = XLSX.utils.json_to_sheet(data);
        XLSX.utils.book_append_sheet(wb, ws, 'Disability Data');
        
        // Metadata sheet
        if (includeMetadata) {
            const metadata = [
                ['Export Information'],
                ['Generated', new Date().toISOString()],
                ['Records', data.length],
                ['Source', 'StatsBank API - PHC 2021'],
                ['Table', this.currentTable]
            ];
            const metaWs = XLSX.utils.aoa_to_sheet(metadata);
            XLSX.utils.book_append_sheet(wb, metaWs, 'Metadata');
        }
        
        XLSX.writeFile(wb, 'statsbank-disability-data.xlsx');
    }
    
    exportJSON(data, includeMetadata) {
        const exportData = {
            data: data,
            ...(includeMetadata && {
                metadata: {
                    generated: new Date().toISOString(),
                    records: data.length,
                    source: 'StatsBank API - PHC 2021',
                    table: this.currentTable
                }
            })
        };
        
        const json = JSON.stringify(exportData, null, 2);
        this.downloadFile(json, 'statsbank-disability-data.json', 'application/json');
    }
    
    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    
    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        
        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');
        
        // Render charts if switching to charts tab
        if (tabName === 'charts') {
            // Destroy existing charts first to prevent conflicts
            this.destroyAllCharts();
            setTimeout(() => {
                this.renderGenderChart();
                this.renderAgeGroupChart();
                // Add heatmap and trend charts if needed
                this.renderHeatmapChart();
                this.renderTrendChart();
            }, 200);
        }
    }
    
    updateDataSource(source) {
        const badge = document.getElementById('dataSource');
        badge.textContent = source === 'api' ? 'Live API' : 'Sample Data';
        badge.className = `source-badge ${source}`;
    }
    
    updateLastUpdated(date) {
        const element = document.getElementById('lastUpdated');
        if (element && date) {
            element.textContent = new Date(date).toLocaleDateString();
        }
    }
    
    formatNumber(num) {
        return new Intl.NumberFormat().format(num);
    }
    
    showLoading(show) {
        const overlay = document.getElementById('loadingOverlay');
        overlay.style.display = show ? 'flex' : 'none';
    }
    
    showError(message) {
        this.showNotification(message, 'error');
    }
    
    showSuccessMessage(message) {
        this.showNotification(message, 'success');
    }
    
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas ${type === 'error' ? 'fa-exclamation-triangle' : type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i>
                <span>${message}</span>
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
        
        // Animate in
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
    }
    
    async refreshData() {
        this.showMiniLoading(true);
        try {
            // Clear existing data
            this.currentData = [];
            this.filteredData = [];
            
            // Refresh data
            await Promise.all([
                this.loadTableData(),
                this.loadDimensions()
            ]);
            
            // Update UI
            this.updateSummaryCards();
            this.renderCharts();
            this.renderTable();
            
            this.showSuccessMessage('Data refreshed successfully!');
        } catch (error) {
            console.error('Error refreshing data:', error);
            this.showError('Failed to refresh data. Please try again.');
        } finally {
            this.showMiniLoading(false);
        }
    }
    
    showMiniLoading(show) {
        const refreshBtn = document.getElementById('refreshData');
        if (show) {
            refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing...';
            refreshBtn.disabled = true;
        } else {
            refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh Data';
            refreshBtn.disabled = false;
        }
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new StatsBankDashboard();
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + R for refresh
        if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
            e.preventDefault();
            window.dashboard.refreshData();
        }
        
        // Escape to clear filters
        if (e.key === 'Escape') {
            window.dashboard.clearFilters();
        }
        
        // Ctrl/Cmd + F to focus search
        if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
            e.preventDefault();
            document.getElementById('searchInput').focus();
        }
    });
    
    // Add performance monitoring
    if ('performance' in window) {
        window.addEventListener('load', () => {
            const loadTime = performance.now();
            console.log(`Dashboard loaded in ${loadTime.toFixed(2)}ms`);
        });
    }
});
