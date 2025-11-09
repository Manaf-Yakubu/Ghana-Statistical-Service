// Population Data Page JavaScript
document.addEventListener('DOMContentLoaded', function() {
    // Global variables
    let currentData = null;
    let populationChart = null;
    let householdChart = null;
    let genderChart = null;
    
    // API base URL
    const API_BASE_URL = 'api/population.php';
    
    // Initialize the page
    initEventListeners();
    
    // Utility function for debouncing input events
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
    
    function initEventListeners() {
        // Locality form event listener
        const localityForm = document.getElementById('localityForm');
        if (localityForm) {
            localityForm.addEventListener('submit', handleLocalitySubmit);
        }
        
        // District form event listener
        const districtForm = document.getElementById('districtForm');
        if (districtForm) {
            districtForm.addEventListener('submit', handleDistrictSubmit);
        }
        
        // Locality input for auto-suggestions
        const localityInput = document.getElementById('localityInput');
        if (localityInput) {
            localityInput.addEventListener('input', debounce((e) => handleSuggestions(e, 'locality'), 300));
            localityInput.addEventListener('focus', (e) => handleSuggestionsFocus(e, 'locality'));
            localityInput.addEventListener('blur', () => {
                setTimeout(() => hideSuggestions('localitySuggestions'), 200);
            });
        }
        
        // District input for auto-suggestions
        const districtInput = document.getElementById('districtInput');
        if (districtInput) {
            districtInput.addEventListener('input', debounce((e) => handleSuggestions(e, 'district'), 300));
            districtInput.addEventListener('focus', (e) => handleSuggestionsFocus(e, 'district'));
            districtInput.addEventListener('blur', () => {
                setTimeout(() => hideSuggestions('districtSuggestions'), 200);
            });
        }
        
        // Export buttons
        const exportExcelBtn = document.getElementById('exportExcel');
        const exportPDFBtn = document.getElementById('exportPDF');
        const exportCSVBtn = document.getElementById('exportCSV');
        
        if (exportExcelBtn) exportExcelBtn.addEventListener('click', exportToExcel);
        if (exportPDFBtn) exportPDFBtn.addEventListener('click', exportToPDF);
        if (exportCSVBtn) exportCSVBtn.addEventListener('click', exportToCSV);

        // Header scroll effect
        window.addEventListener('scroll', () => {
            const header = document.querySelector('.header');
            if (!header) return;
            if (window.scrollY > 80) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        }, { passive: true });
    }

    // Handle locality form submission
    async function handleLocalitySubmit(e) {
        e.preventDefault();
        
        const localityInput = document.getElementById('localityInput');
        const localityYear = document.getElementById('localityYear');
        
        if (!localityInput || !localityYear) {
            showNotification('Form elements not found', 'error');
            return;
        }
        
        const locality = localityInput.value.trim();
        const year = localityYear.value;
        
        if (!locality) {
            showNotification('Please enter a locality name', 'warning');
            return;
        }
        
        await performSearch('locality', locality, year);
    }
    
    // Handle district form submission
    async function handleDistrictSubmit(e) {
        e.preventDefault();
        
        const districtInput = document.getElementById('districtInput');
        const districtYear = document.getElementById('districtYear');
        
        if (!districtInput || !districtYear) {
            showNotification('Form elements not found', 'error');
            return;
        }
        
        const district = districtInput.value.trim();
        const year = districtYear.value;
        
        if (!district) {
            showNotification('Please enter a district name', 'warning');
            return;
        }
        
        await performSearch('district', district, year);
    }
    
    // Perform search for either locality or district
    async function performSearch(type, searchTerm, year) {
        showLoading(true);
        hideSuggestions('localitySuggestions');
        hideSuggestions('districtSuggestions');
        
        try {
            const url = `api/population.php?action=${type}&${type}=${encodeURIComponent(searchTerm)}&year=${year}`;
            console.log('Fetching:', url);
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('API Response:', data);
            
            if (data.data && data.data.length > 0) {
                displaySearchResults(data, type, searchTerm, year);
                showNotification(`Found ${data.data.length} result(s) for ${searchTerm}`, 'success');
            } else if (data.message) {
                showNotification(data.message, 'info');
                clearResults();
            } else {
                showNotification('No data found for the specified search', 'info');
                clearResults();
            }
        } catch (error) {
            console.error('Search error:', error);
            showNotification('Error occurred while searching. Please try again.', 'error');
            clearResults();
        } finally {
            showLoading(false);
        }
    }
    
    // Handle suggestions for both forms
    async function handleSuggestions(e, type) {
        const searchTerm = e.target.value.trim();
        const suggestionsId = type === 'locality' ? 'localitySuggestions' : 'districtSuggestions';
        
        if (searchTerm.length < 2) {
            hideSuggestions(suggestionsId);
            return;
        }
        
        try {
            const action = type === 'locality' ? 'suggest_localities' : 'suggest_districts';
            const url = `api/population.php?action=${action}&term=${encodeURIComponent(searchTerm)}`;
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.suggestions && data.suggestions.length > 0) {
                showSuggestions(data.suggestions, suggestionsId, type);
            } else {
                hideSuggestions(suggestionsId);
            }
        } catch (error) {
            console.error('Suggestions error:', error);
            hideSuggestions(suggestionsId);
        }
    }
    
    // Handle focus on suggestion inputs
    function handleSuggestionsFocus(e, type) {
        const searchTerm = e.target.value.trim();
        if (searchTerm.length >= 2) {
            handleSuggestions(e, type);
        }
    }
    
    // Show suggestions in dropdown
    function showSuggestions(suggestions, containerId, type) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        container.innerHTML = '';
        
        suggestions.forEach(suggestion => {
            const item = document.createElement('div');
            item.className = 'suggestion-item';
            item.style.cssText = `
                padding: 12px 15px;
                cursor: pointer;
                border-bottom: 1px solid #e5e7eb;
                transition: all 0.2s ease;
                background: white;
            `;
            
            if (type === 'locality') {
                item.innerHTML = `
                    <div class="suggestion-main" style="font-weight: 500; color: #1f2937;">${suggestion.locality_name}</div>
                    <div class="suggestion-district" style="font-size: 12px; color: #6b7280; margin-top: 2px;">${suggestion.district_name}</div>
                `;
                item.addEventListener('mousedown', (event) => {
                    event.preventDefault();
                });
                item.addEventListener('click', (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    const input = document.getElementById('localityInput');
                    if (input) {
                        input.value = suggestion.locality_name;
                        setTimeout(() => input.focus(), 10);
                    }
                    hideSuggestions(containerId);
                });
            } else {
                item.innerHTML = `
                    <div class="suggestion-main" style="font-weight: 500; color: #1f2937;">${suggestion.district_name}</div>
                `;
                item.addEventListener('mousedown', (event) => {
                    event.preventDefault();
                });
                item.addEventListener('click', (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    const input = document.getElementById('districtInput');
                    if (input) {
                        input.value = suggestion.district_name;
                        setTimeout(() => input.focus(), 10);
                    }
                    hideSuggestions(containerId);
                });
            }
            
            // Add hover effect
            item.addEventListener('mouseenter', () => {
                item.style.backgroundColor = '#f3f4f6';
                item.style.transform = 'translateX(2px)';
            });
            item.addEventListener('mouseleave', () => {
                item.style.backgroundColor = 'white';
                item.style.transform = 'translateX(0)';
            });
            
            container.appendChild(item);
        });
        
        container.style.display = 'block';
    }
    
    // Hide suggestions dropdown
    function hideSuggestions(containerId) {
        const container = document.getElementById(containerId);
        if (container) {
            container.style.display = 'none';
        }
    }
    
    // Clear search results
    function clearResults() {
        const resultsSection = document.getElementById('resultsSection');
        if (resultsSection) {
            resultsSection.classList.add('d-none');
        }
    }
    
    // Display search results
    function displaySearchResults(data, type, searchTerm, year) {
        if (!data || !data.data || data.data.length === 0) {
            clearResults();
            return;
        }
        
        currentData = data;
        
        // Show results section
        const resultsSection = document.getElementById('resultsSection');
        if (resultsSection) {
            resultsSection.classList.remove('d-none');
            resultsSection.style.display = 'block';
            resultsSection.scrollIntoView({ behavior: 'smooth' });
        }
        
        // Display summary cards
        if (data.summary) {
            displaySummaryCards(data.summary, type);
        }
        
        // Display data table
        displayDataTable(data.data, type);
        
        // Create charts
        createCharts(data.data, type);
    }
    
    function displaySummaryCards(summary, type) {
        const summaryCardsContainer = document.getElementById('summaryCards');
        if (!summaryCardsContainer) return;
        
        // Ensure summary has all required fields with default values
        const safeSummary = {
            total_population: summary?.total_population || 0,
            total_male: summary?.total_male || 0,
            total_female: summary?.total_female || 0,
            total_households: summary?.total_households || 0,
            total_head_male: summary?.total_head_male || 0,
            total_head_female: summary?.total_head_female || 0
        };
        
        // Format numbers with proper null/undefined checks
        const formatNumber = (num) => {
            const n = Number(num);
            return isNaN(n) ? '0' : n.toLocaleString();
        };
        
        const cards = [
            {
                icon: 'fas fa-users',
                number: formatNumber(safeSummary.total_population),
                label: 'Total Population'
            },
            {
                icon: 'fas fa-male',
                number: formatNumber(safeSummary.total_male),
                label: 'Male Population'
            },
            {
                icon: 'fas fa-female',
                number: formatNumber(safeSummary.total_female),
                label: 'Female Population'
            },
            {
                icon: 'fas fa-home',
                number: formatNumber(safeSummary.total_households),
                label: 'Total Households'
            },
            {
                icon: 'fas fa-user-tie',
                number: formatNumber(safeSummary.total_head_male),
                label: 'Male Heads'
            },
            {
                icon: 'fas fa-user-tie',
                number: formatNumber(safeSummary.total_head_female),
                label: 'Female Heads'
            }
        ];
        
        // Clear previous cards
        summaryCardsContainer.innerHTML = '';
        
        // Create and append card elements
        cards.forEach(card => {
            const cardElement = document.createElement('div');
            cardElement.className = 'col-md-2 col-sm-4 col-6 mb-3';
            cardElement.innerHTML = `
                <div class="card h-100 text-center border-0 shadow-sm">
                    <div class="card-body">
                        <div class="text-primary mb-2">
                            <i class="${card.icon}" style="font-size: 2rem;"></i>
                        </div>
                        <h4 class="card-title text-dark mb-1">${card.number}</h4>
                        <p class="card-text text-muted small">${card.label}</p>
                    </div>
                </div>
            `;
            summaryCardsContainer.appendChild(cardElement);
        });
    }
    
    function displayDataTable(data, type) {
        const tableBody = document.getElementById('tableBody');
        
        if (data.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center text-muted">
                        <i class="fas fa-info-circle me-2"></i>No data available
                    </td>
                </tr>
            `;
            return;
        }
        
        tableBody.innerHTML = data.map(item => `
            <tr>
                <td><strong>${type === 'locality' ? item.locality_name : item.district_name}</strong></td>
                <td>${type === 'locality' ? item.district_name : '-'}</td>
                <td>${item.male_population ? item.male_population.toLocaleString() : '0'}</td>
                <td>${item.female_population ? item.female_population.toLocaleString() : '0'}</td>
                <td><strong>${item.total_population ? item.total_population.toLocaleString() : '0'}</strong></td>
                <td>${item.households ? item.households.toLocaleString() : '-'}</td>
                <td>${item.head_male ? item.head_male.toLocaleString() : '-'}</td>
                <td>${item.head_female ? item.head_female.toLocaleString() : '-'}</td>
            </tr>
        `).join('');
    }
    
    function createCharts(data, type) {
        if (data.length === 0) return;
        
        // Destroy existing charts
        if (populationChart) populationChart.destroy();
        if (householdChart) householdChart.destroy();
        if (genderChart) genderChart.destroy();

        // Create enhanced charts
        createGenderChart(data, type);
        createHouseholdChart(data, type);
    }
    
    function createGenderChart(data, type) {
        const male = data.reduce((sum, r) => sum + Number(r.male_population || 0), 0);
        const female = data.reduce((sum, r) => sum + Number(r.female_population || 0), 0);
        const genderCtx = document.getElementById('genderChart').getContext('2d');
        
        genderChart = new Chart(genderCtx, {
            type: 'doughnut',
            data: {
                labels: ['Male', 'Female'],
                datasets: [{
                    label: 'Population',
                    data: [male, female],
                    backgroundColor: ['#3b82f6', '#ec4899'],
                    borderColor: ['#1e40af', '#be185d'],
                    borderWidth: 2,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Gender Distribution',
                        color: '#1f2937',
                        font: { size: 16, weight: 'bold' }
                    },
                    legend: { 
                        display: true,
                        position: 'bottom',
                        labels: { color: '#1f2937' }
                    },
                    tooltip: { 
                        callbacks: { 
                            label: (ctx) => {
                                const total = male + female;
                                const value = ctx.parsed;
                                if (total === 0) {
                                    return `${ctx.label}: ${value.toLocaleString()}`;
                                }
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${ctx.label}: ${value.toLocaleString()} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    function createHouseholdChart(data, type) {
        const householdCtx = document.getElementById('householdChart').getContext('2d');
        const labels = data.map(item => {
            const name = type === 'locality' ? item.locality_name : item.district_name;
            return name.length > 15 ? name.substring(0, 15) + '...' : name;
        });
        
        householdChart = new Chart(householdCtx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Total Households',
                        data: data.map(item => item.households),
                        backgroundColor: '#1e3a8a',
                        borderColor: '#1e40af',
                        borderWidth: 1
                    },
                    {
                        label: 'Male Heads',
                        data: data.map(item => item.head_male),
                        backgroundColor: '#3b82f6',
                        borderColor: '#2563eb',
                        borderWidth: 1
                    },
                    {
                        label: 'Female Heads',
                        data: data.map(item => item.head_female),
                        backgroundColor: '#60a5fa',
                        borderColor: '#3b82f6',
                        borderWidth: 1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Household Leadership',
                        color: '#1f2937',
                        font: { size: 16, weight: 'bold' }
                    },
                    legend: { 
                        display: true,
                        labels: { color: '#1f2937' }
                    },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const value = ctx.parsed.y;
                                return `${ctx.dataset.label}: ${value !== null ? value.toLocaleString() : '-'}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { 
                            callback: (value) => value.toLocaleString(),
                            color: '#6b7280'
                        },
                        grid: { color: 'rgba(0,0,0,0.1)' }
                    },
                    x: {
                        ticks: { color: '#6b7280' },
                        grid: { display: false }
                    }
                }
            }
        });
    }
    
    function exportToExcel() {
        if (!currentData || !currentData.data || currentData.data.length === 0) {
            showNotification('No data to export', 'error');
            return;
        }
        
        try {
            const worksheet = XLSX.utils.json_to_sheet(currentData.data);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Population Data');
            
            const fileName = `population_data_${currentData.year}_${Date.now()}.xlsx`;
            XLSX.writeFile(workbook, fileName);
            
            showNotification('Data exported to Excel successfully', 'success');
        } catch (error) {
            console.error('Export error:', error);
            showNotification('Failed to export data', 'error');
        }
    }
    
    function exportToPDF() {
        if (!currentData || !currentData.data || currentData.data.length === 0) {
            showNotification('No data to export', 'error');
            return;
        }
        
        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            
            // Add title
            doc.setFontSize(18);
            doc.text('Population Data Report', 20, 20);
            
            doc.setFontSize(12);
            doc.text(`Year: ${currentData.year}`, 20, 35);
            doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 45);
            
            // Add summary
            doc.setFontSize(14);
            doc.text('Summary Statistics', 20, 65);
            
            doc.setFontSize(10);
            const summary = currentData.summary;
            doc.text(`Total Population: ${summary.total_population.toLocaleString()}`, 20, 80);
            doc.text(`Male Population: ${summary.total_male.toLocaleString()}`, 20, 90);
            doc.text(`Female Population: ${summary.total_female.toLocaleString()}`, 20, 100);
            doc.text(`Total Households: ${summary.total_households.toLocaleString()}`, 20, 110);
            
            // Add table
            const tableData = currentData.data.map(item => [
                item.locality_name || item.district_name,
                item.male_population.toLocaleString(),
                item.female_population.toLocaleString(),
                item.total_population.toLocaleString(),
                item.households !== null ? item.households.toLocaleString() : '-',
                item.head_male !== null ? item.head_male.toLocaleString() : '-',
                item.head_female !== null ? item.head_female.toLocaleString() : '-'
            ]);
            
            doc.autoTable({
                startY: 130,
                head: [['Name', 'Male', 'Female', 'Total', 'Households', 'Male Heads', 'Female Heads']],
                body: tableData,
                theme: 'grid',
                headStyles: {
                    fillColor: [30, 58, 138],
                    textColor: 255
                }
            });
            
            const fileName = `population_data_${currentData.year}_${Date.now()}.pdf`;
            doc.save(fileName);
            
            showNotification('Data exported to PDF successfully', 'success');
        } catch (error) {
            console.error('Export error:', error);
            showNotification('Failed to export data', 'error');
        }
    }
    
    function exportToCSV() {
        if (!currentData || !currentData.data || currentData.data.length === 0) {
            showNotification('No data to export', 'error');
            return;
        }

        try {
            const data = currentData.data;
            const headers = Object.keys(data[0]);
            const csvRows = [headers.join(',')]; // CSV header row

            // Convert each data row to a CSV row
            for (const row of data) {
                const values = headers.map(header => {
                    const escaped = ('' + row[header]).replace(/"/g, '\"');
                    return `"${escaped}"`;
                });
                csvRows.push(values.join(','));
            }

            const csvString = csvRows.join('\n');
            const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
            
            // Create a link and trigger the download
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            const fileName = `population_data_${currentData.year}_${Date.now()}.csv`;
            link.setAttribute('download', fileName);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            showNotification('Data exported to CSV successfully', 'success');
        } catch (error) {
            console.error('CSV Export error:', error);
            showNotification('Failed to export data to CSV', 'error');
        }
    }
    
    // Show loading indicator
    function showLoading(show) {
        const loadingIndicator = document.getElementById('loadingIndicator');
        if (loadingIndicator) {
            if (show) {
                loadingIndicator.classList.remove('d-none');
            } else {
                loadingIndicator.classList.add('d-none');
            }
        }
    }
    
    // Show notification
    function showNotification(message, type = 'info') {
        // Create notification element if it doesn't exist
        let notification = document.getElementById('notification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'notification';
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 15px 20px;
                border-radius: 5px;
                color: white;
                font-weight: bold;
                z-index: 10000;
                max-width: 300px;
                transition: all 0.3s ease;
            `;
            document.body.appendChild(notification);
        }
        
        // Set notification style based on type
        const colors = {
            success: '#28a745',
            error: '#dc3545',
            warning: '#ffc107',
            info: '#17a2b8'
        };
        
        notification.style.backgroundColor = colors[type] || colors.info;
        notification.textContent = message;
        notification.style.display = 'block';
        
        // Auto-hide after 3 seconds
        setTimeout(() => {
            notification.style.display = 'none';
        }, 3000);
    }

    // Add keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + Enter to submit forms
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            const activeElement = document.activeElement;
            if (activeElement.closest('#localityForm')) {
                document.getElementById('localityForm').dispatchEvent(new Event('submit'));
            } else if (activeElement.closest('#districtForm')) {
                document.getElementById('districtForm').dispatchEvent(new Event('submit'));
            }
        }
        
        // Ctrl/Cmd + E to export Excel
        if ((e.ctrlKey || e.metaKey) && e.key === 'e') {
            e.preventDefault();
            exportToExcel();
        }
        
        // Ctrl/Cmd + P to export PDF
        if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
            e.preventDefault();
            exportToPDF();
        }
    });
    
    // Console welcome message
    console.log(`
    📊 Population Data Portal - Ghana Statistical Services Upper West
    
    🔧 Features:
    - Locality and district data queries
    - Interactive charts and visualizations
    - Excel and PDF export functionality
    - Real-time data from database
    
    ⌨️ Keyboard Shortcuts:
    - Ctrl/Cmd + Enter: Submit active form
    - Ctrl/Cmd + E: Export to Excel
    - Ctrl/Cmd + P: Export to PDF
    
    📞 For support: upperwest@gss.gov.gh
    `);
});
