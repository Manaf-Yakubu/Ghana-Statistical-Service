// Disability Data Management Script
class DisabilityDataManager {
    constructor() {
        this.apiEndpoint = 'api/disability_api.php';
        this.charts = {};
        this.currentData = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.initializeCharts();
        // Load initial data immediately
        this.fetchData();
    }

    bindEvents() {
        document.getElementById('fetchDataBtn').addEventListener('click', () => {
            this.fetchData();
        });

        document.getElementById('resetFiltersBtn').addEventListener('click', () => {
            this.resetFilters();
        });

        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportToCSV();
        });

        // Table selector change event
        document.getElementById('tableSelector').addEventListener('change', () => {
            this.onTableChange();
        });

        // Auto-fetch on filter change
        const filters = ['regionFilter', 'disabilityType', 'ageGroup', 'gender', 'district'];
        filters.forEach(filterId => {
            const element = document.getElementById(filterId);
            if (element) {
                element.addEventListener('change', () => {
                    this.fetchData();
                });
            }
        });
    }

    showLoading() {
        document.getElementById('loadingSpinner').style.display = 'block';
        document.getElementById('errorMessage').style.display = 'none';
    }

    hideLoading() {
        document.getElementById('loadingSpinner').style.display = 'none';
    }

    showError(message) {
        document.getElementById('errorText').textContent = message;
        document.getElementById('errorMessage').style.display = 'block';
        this.hideLoading();
    }

    onTableChange() {
        const selectedTable = document.getElementById('tableSelector').value;
        
        // Show/hide relevant filters based on table selection
        this.toggleFilters(selectedTable);
        
        // Clear existing data and fetch new data
        this.clearDisplay();
        this.fetchData();
    }

    toggleFilters(selectedTable) {
        const disabilityFilters = ['disabilityTypeFilter', 'ageGroupFilter', 'genderFilter'];
        const localityFilters = ['districtFilter'];
        
        if (selectedTable === 'disability') {
            // Show disability-specific filters
            disabilityFilters.forEach(id => {
                document.getElementById(id).style.display = 'block';
            });
            localityFilters.forEach(id => {
                document.getElementById(id).style.display = 'none';
            });
        } else if (selectedTable.startsWith('localities_')) {
            // Show locality-specific filters
            disabilityFilters.forEach(id => {
                document.getElementById(id).style.display = 'none';
            });
            localityFilters.forEach(id => {
                document.getElementById(id).style.display = 'block';
            });
        } else {
            // Districts tables - show only region filter
            disabilityFilters.forEach(id => {
                document.getElementById(id).style.display = 'none';
            });
            localityFilters.forEach(id => {
                document.getElementById(id).style.display = 'none';
            });
        }
    }

    clearDisplay() {
        // Clear summary cards
        document.getElementById('totalPopulation').textContent = '-';
        document.getElementById('disabledPopulation').textContent = '-';
        document.getElementById('disabilityRate').textContent = '-';
        document.getElementById('mostCommon').textContent = '-';
        
        // Clear table
        const tableBody = document.getElementById('tableBody');
        tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted"><i class="fas fa-info-circle me-2"></i>Loading data...</td></tr>';
        
        // Clear charts
        Object.values(this.charts).forEach(chart => {
            if (chart) chart.destroy();
        });
        this.charts = {};
    }

    async fetchData() {
        this.showLoading();
        
        const filters = this.getFilters();
        
        try {
            const response = await fetch(this.apiEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(filters)
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            if (data.success) {
                this.currentData = data.data;
                this.updateDisplay(data.data);
            } else {
                throw new Error(data.message || 'Failed to fetch data');
            }
        } catch (error) {
            console.error('Error fetching data:', error);
            // Fallback to sample data if API fails
            this.loadSampleData();
        } finally {
            this.hideLoading();
        }
    }

    loadSampleData() {
        // Sample data structure matching the Ghana Statistical Service format
        const sampleData = {
            summary: {
                totalPopulation: 904695,
                disabledPopulation: 45234,
                disabilityRate: 5.0,
                mostCommon: 'Seeing'
            },
            byType: [
                { type: 'Seeing', male: 12500, female: 13200, total: 25700, percentage: 56.8 },
                { type: 'Hearing', male: 4200, female: 4800, total: 9000, percentage: 19.9 },
                { type: 'Walking', male: 3100, female: 2900, total: 6000, percentage: 13.3 },
                { type: 'Remembering', male: 1800, female: 1500, total: 3300, percentage: 7.3 },
                { type: 'Self Care', male: 700, female: 534, total: 1234, percentage: 2.7 }
            ],
            byAge: [
                { ageGroup: '0-14', male: 2500, female: 2300, total: 4800, percentage: 10.6 },
                { ageGroup: '15-64', male: 15200, female: 16800, total: 32000, percentage: 70.8 },
                { ageGroup: '65+', male: 4600, female: 3834, total: 8434, percentage: 18.6 }
            ],
            byRegion: [
                { region: 'Upper West', male: 22300, female: 22934, total: 45234, percentage: 100.0 }
            ],
            detailed: [
                { region: 'Upper West', type: 'Seeing', ageGroup: '0-14', male: 800, female: 900, total: 1700, percentage: 3.8 },
                { region: 'Upper West', type: 'Seeing', ageGroup: '15-64', male: 8500, female: 9200, total: 17700, percentage: 39.1 },
                { region: 'Upper West', type: 'Seeing', ageGroup: '65+', male: 3200, female: 3100, total: 6300, percentage: 13.9 },
                { region: 'Upper West', type: 'Hearing', ageGroup: '0-14', male: 600, female: 500, total: 1100, percentage: 2.4 },
                { region: 'Upper West', type: 'Hearing', ageGroup: '15-64', male: 2800, female: 3200, total: 6000, percentage: 13.3 },
                { region: 'Upper West', type: 'Hearing', ageGroup: '65+', male: 800, female: 1100, total: 1900, percentage: 4.2 }
            ]
        };

        this.currentData = sampleData;
        this.updateDisplay(sampleData);
    }

    updateDisplay(data) {
        const selectedTable = document.getElementById('tableSelector').value;
        
        if (selectedTable === 'disability') {
            this.updateSummaryCards(data.summary);
            this.updateCharts(data);
            this.updateTable(data.detailed);
        } else {
            // For other tables, show generic display
            this.updateGenericDisplay(data);
        }
    }

    updateGenericDisplay(data) {
        // Update summary cards with generic info
        document.getElementById('totalPopulation').textContent = data.summary?.totalRecords || 0;
        document.getElementById('disabledPopulation').textContent = data.summary?.tableName || 'N/A';
        document.getElementById('disabilityRate').textContent = 'N/A';
        document.getElementById('mostCommon').textContent = 'N/A';
        
        // Hide charts for non-disability tables
        const chartContainers = document.querySelectorAll('.chart-container');
        chartContainers.forEach(container => {
            container.style.display = 'none';
        });
        
        // Update table with generic data
        this.updateGenericTable(data);
    }

    updateGenericTable(data) {
        const tableBody = document.getElementById('tableBody');
        const tableHeader = document.querySelector('#disabilityTable thead tr');
        
        if (!data.detailed || data.detailed.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" class="text-center text-muted"><i class="fas fa-info-circle me-2"></i>No data available</td></tr>';
            return;
        }
        
        // Update table headers based on columns
        if (data.columns && data.columns.length > 0) {
            tableHeader.innerHTML = data.columns.map(col => 
                `<th>${col.charAt(0).toUpperCase() + col.slice(1).replace(/_/g, ' ')}</th>`
            ).join('');
        }
        
        // Clear existing rows
        tableBody.innerHTML = '';
        
        // Add data rows
        data.detailed.forEach(row => {
            const tr = document.createElement('tr');
            
            if (data.columns) {
                tr.innerHTML = data.columns.map(col => {
                    const value = row[col];
                    return `<td>${value !== null && value !== undefined ? value : 'N/A'}</td>`;
                }).join('');
            } else {
                // Fallback if no columns specified
                tr.innerHTML = Object.values(row).map(value => 
                    `<td>${value !== null && value !== undefined ? value : 'N/A'}</td>`
                ).join('');
            }
            
            tableBody.appendChild(tr);
        });
    }

    updateSummaryCards(summary) {
        document.getElementById('totalPopulation').textContent = summary.totalPopulation.toLocaleString();
        document.getElementById('disabledPopulation').textContent = summary.disabledPopulation.toLocaleString();
        document.getElementById('disabilityRate').textContent = summary.disabilityRate + '%';
        document.getElementById('mostCommon').textContent = summary.mostCommon;
    }

    initializeCharts() {
        // Disability Types Chart
        const typesCtx = document.getElementById('disabilityTypesChart').getContext('2d');
        this.charts.types = new Chart(typesCtx, {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: [
                        '#FF6384',
                        '#36A2EB',
                        '#FFCE56',
                        '#4BC0C0',
                        '#9966FF',
                        '#FF9F40'
                    ],
                    borderColor: '#fff',
                    borderWidth: 3,
                    hoverBorderWidth: 5,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '60%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            font: {
                                size: 12,
                                weight: 'bold'
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: '#fff',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${value.toLocaleString()} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });

        // Age Group Chart
        const ageCtx = document.getElementById('ageGroupChart').getContext('2d');
        this.charts.age = new Chart(ageCtx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'Male',
                    data: [],
                    backgroundColor: 'rgba(54, 162, 235, 0.8)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 2,
                    borderRadius: 6,
                    borderSkipped: false
                }, {
                    label: 'Female',
                    data: [],
                    backgroundColor: 'rgba(255, 99, 132, 0.8)',
                    borderColor: 'rgba(255, 99, 132, 1)',
                    borderWidth: 2,
                    borderRadius: 6,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            usePointStyle: true,
                            padding: 20,
                            font: {
                                size: 12,
                                weight: 'bold'
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: '#fff',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${context.parsed.y.toLocaleString()}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0,0,0,0.1)'
                        },
                        ticks: {
                            callback: function(value) {
                                return value.toLocaleString();
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });

        // Gender Chart
        const genderCtx = document.getElementById('genderChart').getContext('2d');
        this.charts.gender = new Chart(genderCtx, {
            type: 'pie',
            data: {
                labels: ['Male', 'Female'],
                datasets: [{
                    data: [],
                    backgroundColor: [
                        'rgba(54, 162, 235, 0.8)',
                        'rgba(255, 99, 132, 0.8)'
                    ],
                    borderColor: ['#36A2EB', '#FF6384'],
                    borderWidth: 3,
                    hoverBorderWidth: 5,
                    hoverOffset: 15
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true,
                            font: {
                                size: 14,
                                weight: 'bold'
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: '#fff',
                        borderWidth: 1,
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${value.toLocaleString()} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });

        // Regional Chart
        const regionalCtx = document.getElementById('regionalChart').getContext('2d');
        this.charts.regional = new Chart(regionalCtx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'Population with Disabilities',
                    data: [],
                    backgroundColor: [
                        '#FF6384',
                        '#36A2EB', 
                        '#FFCE56',
                        '#4BC0C0',
                        '#9966FF',
                        '#FF9F40',
                        '#FF6384',
                        '#C9CBCF',
                        '#4BC0C0',
                        '#FF9F40'
                    ],
                    borderColor: '#fff',
                    borderWidth: 2,
                    borderRadius: 8,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: '#fff',
                        borderWidth: 1
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: 'rgba(0,0,0,0.1)'
                        },
                        ticks: {
                            callback: function(value) {
                                return value.toLocaleString();
                            }
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    updateCharts(data) {
        // Update Disability Types Chart
        this.charts.types.data.labels = data.byType.map(item => item.type);
        this.charts.types.data.datasets[0].data = data.byType.map(item => item.total);
        this.charts.types.update();

        // Update Age Group Chart
        this.charts.age.data.labels = data.byAge.map(item => item.ageGroup);
        this.charts.age.data.datasets[0].data = data.byAge.map(item => item.male);
        this.charts.age.data.datasets[1].data = data.byAge.map(item => item.female);
        this.charts.age.update();

        // Update Gender Chart
        const totalMale = data.byAge.reduce((sum, item) => sum + item.male, 0);
        const totalFemale = data.byAge.reduce((sum, item) => sum + item.female, 0);
        this.charts.gender.data.datasets[0].data = [totalMale, totalFemale];
        this.charts.gender.update();

        // Update Regional Chart
        this.charts.regional.data.labels = data.byRegion.map(item => item.region);
        this.charts.regional.data.datasets[0].data = data.byRegion.map(item => item.total);
        this.charts.regional.update();
    }

    updateTable(detailedData) {
        const tbody = document.getElementById('tableBody');
        tbody.innerHTML = '';

        detailedData.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.region}</td>
                <td>${row.type}</td>
                <td>${row.ageGroup}</td>
                <td>${row.male.toLocaleString()}</td>
                <td>${row.female.toLocaleString()}</td>
                <td><strong>${row.total.toLocaleString()}</strong></td>
                <td>${row.percentage}%</td>
            `;
            tbody.appendChild(tr);
        });
    }

    getFilters() {
        const filters = {
            table: document.getElementById('tableSelector').value,
            region: document.getElementById('regionFilter').value
        };
        
        // Add table-specific filters
        const selectedTable = document.getElementById('tableSelector').value;
        if (selectedTable === 'disability') {
            filters.disabilityType = document.getElementById('disabilityType').value;
            filters.ageGroup = document.getElementById('ageGroup').value;
            filters.gender = document.getElementById('gender').value;
        } else if (selectedTable.startsWith('localities_')) {
            filters.district = document.getElementById('district').value;
        }
        
        return filters;
    }

    resetFilters() {
        document.getElementById('regionFilter').value = '';
        document.getElementById('disabilityType').value = '';
        document.getElementById('ageGroup').value = '';
        document.getElementById('gender').value = '';
        this.fetchData();
    }

    exportToCSV() {
        if (!this.currentData || !this.currentData.detailed) {
            this.showNotification('No data available to export', 'warning');
            return;
        }

        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const headers = ['Region', 'Disability Type', 'Age Group', 'Male', 'Female', 'Total', 'Percentage'];
        
        // Add metadata header
        const metadata = [
            '# Ghana Statistical Service - Disability Data Export',
            `# Generated on: ${new Date().toLocaleString()}`,
            `# Total Records: ${this.currentData.detailed.length}`,
            `# Source: PHC 2021 StatsBank`,
            '#',
            ''
        ];
        
        const csvContent = [
            ...metadata,
            headers.join(','),
            ...this.currentData.detailed.map(row => [
                `"${row.region}"`,
                `"${row.type}"`,
                `"${row.ageGroup}"`,
                row.male,
                row.female,
                row.total,
                `"${row.percentage}%"`
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ghana_disability_data_${timestamp}.csv`;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        this.showNotification('Data exported successfully!', 'success');
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `alert alert-${type === 'success' ? 'success' : type === 'warning' ? 'warning' : 'info'} alert-dismissible fade show position-fixed`;
        notification.style.cssText = `
            top: 20px;
            right: 20px;
            z-index: 9999;
            min-width: 300px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        `;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'} me-2"></i>
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(notification);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new DisabilityDataManager();
});
