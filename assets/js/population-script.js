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
                setTimeout(() => hideSuggestions('localitySuggestions'), 150);
            });
        }
        
        // District input for auto-suggestions
        const districtInput = document.getElementById('districtInput');
        if (districtInput) {
            districtInput.addEventListener('input', debounce((e) => handleSuggestions(e, 'district'), 300));
            districtInput.addEventListener('focus', (e) => handleSuggestionsFocus(e, 'district'));
            districtInput.addEventListener('blur', () => {
                setTimeout(() => hideSuggestions('districtSuggestions'), 150);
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
            
            if (type === 'locality') {
                item.innerHTML = `
                    <div class="suggestion-main">${suggestion.locality_name}</div>
                    <div class="suggestion-district">${suggestion.district_name}</div>
                `;
                item.addEventListener('click', () => {
                    document.getElementById('localityInput').value = suggestion.locality_name;
                    hideSuggestions(containerId);
                });
            } else {
                item.innerHTML = `
                    <div class="suggestion-main">${suggestion.district_name}</div>
                `;
                item.addEventListener('click', () => {
                    document.getElementById('districtInput').value = suggestion.district_name;
                    hideSuggestions(containerId);
                });
            }
            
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
        const resultsSection = document.getElementById('results-section');
        if (resultsSection) {
            resultsSection.style.display = 'none';
        }
    }
    
    // Initialize auto-suggestions container
    function initAutoSuggestions() {
        const searchInput = document.getElementById('searchInput');
        if (!searchInput) return;
        
        // Create suggestions container if it doesn't exist
        let suggestionsContainer = document.getElementById('suggestions-container');
        if (!suggestionsContainer) {
            suggestionsContainer = document.createElement('div');
            suggestionsContainer.id = 'suggestions-container';
            suggestionsContainer.className = 'suggestions-container';
            suggestionsContainer.style.cssText = `
                position: absolute;
                top: 100%;
                left: 0;
                right: 0;
                background: white;
                border: 1px solid #ddd;
                border-top: none;
                border-radius: 0 0 4px 4px;
                max-height: 200px;
                overflow-y: auto;
                z-index: 1000;
                display: none;
                box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            `;
            
            // Make search input container relative
            const searchContainer = searchInput.parentElement;
            if (searchContainer) {
                searchContainer.style.position = 'relative';
                searchContainer.appendChild(suggestionsContainer);
            }
        }
    }

    // Handle main search form submission
    async function handleSearchSubmit(e) {
        e.preventDefault();
        
        const searchInput = document.getElementById('searchInput');
        const searchType = document.getElementById('searchType');
        const yearSelect = document.getElementById('yearSelect');
        
        if (!searchInput || !searchType || !yearSelect) {
            showNotification('Search form elements not found', 'error');
            return;
        }
        
        const searchTerm = searchInput.value.trim();
        const type = searchType.value;
        const year = yearSelect.value;
        
        if (!searchTerm || !type || !year) {
            showNotification('Please fill in all search fields', 'error');
            return;
        }
        
        showLoading(true);
        hideSuggestions();
        
        try {
            let url;
            if (type === 'locality') {
                url = `${API_BASE_URL}?action=locality&locality=${encodeURIComponent(searchTerm)}&year=${year}`;
            } else if (type === 'district') {
                url = `${API_BASE_URL}?action=district&district=${encodeURIComponent(searchTerm)}&year=${year}`;
            }
            
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.error) {
                showNotification(data.error, 'error');
                return;
            }
            
            if (data.data && data.data.length > 0) {
                currentData = data;
                displaySearchResults(data, type, searchTerm, year);
                showNotification(`Found ${data.data.length} result(s)`, 'success');
            } else {
                showNotification(`No data found for ${searchTerm} in ${year}`, 'info');
                hideResults();
            }
        } catch (error) {
            console.error('Search error:', error);
            showNotification('Failed to fetch data. Please try again.', 'error');
        } finally {
            showLoading(false);
        }
    }

    // Handle search input for auto-suggestions
    async function handleSearchInput(e) {
        const searchTerm = e.target.value.trim();
        const searchType = document.getElementById('searchType')?.value;
        const year = document.getElementById('yearSelect')?.value;
        
        if (searchTerm.length < 2 || !searchType || !year) {
            hideSuggestions();
            return;
        }
        
        try {
            let action;
            if (searchType === 'locality') {
                action = 'suggest_localities';
            } else if (searchType === 'district') {
                action = 'suggest_districts';
            } else {
                hideSuggestions();
                return;
            }
            
            const response = await fetch(`${API_BASE_URL}?action=${action}&q=${encodeURIComponent(searchTerm)}&year=${year}&limit=10`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.suggestions && data.suggestions.length > 0) {
                showSuggestions(data.suggestions, searchType);
            } else {
                hideSuggestions();
            }
        } catch (error) {
            console.error('Suggestion error:', error);
            hideSuggestions();
        }
    }

    // Handle search input focus
    function handleSearchFocus(e) {
        const searchTerm = e.target.value.trim();
        if (searchTerm.length >= 2) {
            handleSearchInput(e);
        }
    }

    // Show auto-suggestions
    function showSuggestions(suggestions, type) {
        const suggestionsContainer = document.getElementById('suggestions-container');
        if (!suggestionsContainer) return;
        
        suggestionsContainer.innerHTML = suggestions.map(item => {
            const name = type === 'locality' ? item.locality_name : item.district_name;
            const district = type === 'locality' ? ` (${item.district_name})` : '';
            return `
                <div class="suggestion-item" data-name="${name}" style="
                    padding: 8px 12px;
                    cursor: pointer;
                    border-bottom: 1px solid #eee;
                    transition: background-color 0.2s;
                " onmouseover="this.style.backgroundColor='#f5f5f5'" 
                   onmouseout="this.style.backgroundColor='white'"
                   onclick="selectSuggestion('${name}')">
                    <strong>${name}</strong>${district}
                </div>
            `;
        }).join('');
        
        suggestionsContainer.style.display = 'block';
    }
    
    // Hide auto-suggestions
    function hideSuggestions() {
        const suggestionsContainer = document.getElementById('suggestions-container');
        if (suggestionsContainer) {
            suggestionsContainer.style.display = 'none';
        }
    }
    
    // Select a suggestion
    function selectSuggestion(name) {
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.value = name;
            hideSuggestions();
            searchInput.focus();
        }
    }
    
    // Display search results
    function displaySearchResults(data, type, searchTerm, year) {
        
        if (!data || !data.data || data.data.length === 0) {
            hideResults();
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
    
    // Hide results section
    function hideResults() {
        const resultsSection = document.getElementById('resultsSection');
        if (resultsSection) {
            resultsSection.classList.add('d-none');
            resultsSection.style.display = 'none';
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
        
        // Ensure we have a results section
        const resultsSection = document.getElementById('resultsSection');
        if (!resultsSection) return;
        
        // Show results section
        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth' });
        
        // Ensure data.data is an array
        const tableData = Array.isArray(data.data) ? data.data : [];
        
        // Display summary cards if we have data
        if (tableData.length > 0) {
            // Ensure we have a summary object with all required fields
            if (!data.summary || typeof data.summary !== 'object') {
                data.summary = {
                    total_population: 0,
                    total_male: 0,
                    total_female: 0,
                    total_households: 0,
                    total_head_male: 0,
                    total_head_female: 0
                };
            }
            displaySummaryCards(data.summary, type, name, year);
        }
        
        // Display data table
        const districtHeader = document.getElementById('districtHeader');
        if (districtHeader) {
            districtHeader.style.display = type === 'locality' ? 'none' : '';
        }
        
        // Display the data table with the prepared data
        displayDataTable(tableData, type);
        
        // Create charts if we have data
        if (tableData.length > 0) {
            try {
                createCharts(tableData, type);
            } catch (chartError) {
                console.error('Error creating charts:', chartError);
                // Continue even if charts fail
            }
        }
        
        // Show status message
        const count = tableData.length;
        const message = count > 0 
            ? `Found ${count} record(s) for ${type === 'locality' ? 'locality' : 'district'} "${name}" in ${year}`
            : `No data found for ${type === 'locality' ? 'locality' : 'district'} "${name}" in ${year}`;
        
        showNotification(message, count > 0 ? 'success' : 'info');
    }
    
    function displaySummaryCards(summary, type, name, year) {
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
                    <td colspan="7" class="text-center text-muted">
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

        // Create enhanced charts using new API
        createGenderChart(data, type);
        createHouseholdChart(data, type);
        
        // Load additional chart data if we have multiple localities/districts
        if (data.length > 1) {
            loadPopulationChart(data, type);
        }
    }
    
    function createGenderChart(data, type) {
        const male = data.reduce((sum, r) => sum + Number(r.male_population || 0), 0);
        const female = data.reduce((sum, r) => sum + Number(r.female_population || 0), 0);
        const genderCtx = document.getElementById('genderChart').getContext('2d');
        
        genderChart = new Chart(genderCtx, {
            type: 'bar',
            data: {
                labels: ['Male', 'Female'],
                datasets: [{
                    label: 'Population',
                    data: [male, female],
                    backgroundColor: ['#3b82f6', '#60a5fa'],
                    borderColor: ['#1e40af', '#3b82f6'],
                    borderWidth: 2,
                    hoverOffset: 4,
                    borderRadius: 5 // Added for differentiation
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
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return value.toLocaleString();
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
                        borderWidth: 1,
                        borderRadius: 5 // Added for differentiation
                    },
                    {
                        label: 'Male Heads',
                        data: data.map(item => item.head_male),
                        backgroundColor: '#3b82f6',
                        borderColor: '#2563eb',
                        borderWidth: 1,
                        borderRadius: 5 // Added for differentiation
                    },
                    {
                        label: 'Female Heads',
                        data: data.map(item => item.head_female),
                        backgroundColor: '#60a5fa',
                        borderColor: '#3b82f6',
                        borderWidth: 1,
                        borderRadius: 5 // Added for differentiation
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
    
    async function loadPopulationChart(data, type) {
        // This could load additional chart data from the API
        // For now, we'll create a simple population comparison chart
        const populationCtx = document.getElementById('populationChart');
        if (!populationCtx) return;
        
        populationChart = new Chart(populationCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: data.map(item => type === 'locality' ? item.locality_name : item.district_name),
                datasets: [{
                    label: 'Total Population',
                    data: data.map(item => item.total_population),
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderColor: '#3b82f6',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#1e40af',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2,
                    pointRadius: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Population Distribution',
                        color: '#1f2937',
                        font: { size: 16, weight: 'bold' }
                    },
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `Population: ${ctx.parsed.y.toLocaleString()}`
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
                        ticks: { 
                            color: '#6b7280',
                            maxRotation: 45
                        },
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
    
    function showLoading(show) {
        const loadingElement = document.getElementById('loadingIndicator');
        if (loadingElement) {
            loadingElement.style.display = show ? 'block' : 'none';
        }
    }
    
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
                opacity: 0;
                transition: opacity 0.3s ease;
            `;
            document.body.appendChild(notification);
        }
        
        // Set notification style based on type
        const colors = {
            success: '#10b981',
            error: '#ef4444',
            info: '#3b82f6',
            warning: '#f59e0b'
        };
        
        notification.style.backgroundColor = colors[type] || colors.info;
        notification.textContent = message;
        notification.style.opacity = '1';
        
        // Hide after 3 seconds
        setTimeout(() => {
            notification.style.opacity = '0';
        }, 3000);
    }

    // Make selectSuggestion globally accessible
    window.selectSuggestion = selectSuggestion;
    
    // Auto-complete functionality
    function initializeAutoComplete() {
        const searchInput = document.getElementById('searchInput');
        const searchType = document.getElementById('searchType');
        const yearSelect = document.getElementById('yearSelect');
        
        if (!searchInput) return;
        
        const suggestionsContainer = document.createElement('div');
        suggestionsContainer.className = 'suggestions-container';
        searchInput.parentNode.insertBefore(suggestionsContainer, searchInput.nextSibling);
        
        let debounceTimeout;
        
        // Event delegation for suggestion clicks
        suggestionsContainer.addEventListener('click', function(e) {
            const suggestion = e.target.closest('.suggestion-item');
            if (suggestion) {
                searchInput.value = suggestion.dataset.value;
                suggestionsContainer.style.display = 'none';
                // Trigger search immediately when a suggestion is clicked
                triggerSearch(searchInput.value, searchType.value, yearSelect.value);
            }
        });
        
        // Handle input changes
        searchInput.addEventListener('input', function() {
            clearTimeout(debounceTimeout);
            const query = this.value.trim();
            
            if (query.length < 2) {
                suggestionsContainer.style.display = 'none';
                return;
            }
            
            debounceTimeout = setTimeout(() => {
                fetchSuggestions(
                    query, 
                    searchType.value, 
                    yearSelect.value
                ).then(suggestions => {
                    displaySuggestions(suggestions, suggestionsContainer);
                });
            }, 300);
        });
        
        // Hide suggestions when clicking outside
        document.addEventListener('click', function(e) {
            if (!searchInput.contains(e.target) && !suggestionsContainer.contains(e.target)) {
                suggestionsContainer.style.display = 'none';
            }
        });
    }

    async function fetchSuggestions(query, type, year) {
        try {
            const endpoint = type === 'locality' ? 'suggest_localities' : 'suggest_districts';
            const response = await fetch(`api/population.php?action=${endpoint}&q=${encodeURIComponent(query)}&year=${year}`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            return data.success ? data.suggestions : [];
            
        } catch (error) {
            console.error('Error fetching suggestions:', error);
            showNotification('Error loading suggestions. Please try again.', 'error');
            return [];
        }
    }

    function displaySuggestions(suggestions, container) {
        if (!suggestions || suggestions.length === 0) {
            container.style.display = 'none';
            return;
        }
        
        container.innerHTML = '';
        
        suggestions.forEach(suggestion => {
            const item = document.createElement('div');
            item.className = 'suggestion-item';
            item.dataset.value = suggestion.value;
            
            // For localities, show district in smaller text
            if (suggestion.district) {
                item.innerHTML = `
                    <div class="suggestion-main">${suggestion.label}</div>
                    <div class="suggestion-district">${suggestion.district}</div>
                `;
            } else {
                item.textContent = suggestion.label;
            }
            
            container.appendChild(item);
        });
        
        container.style.display = 'block';
    }

    async function triggerSearch(query, type, year) {
        if (!query || query.length < 2) {
            showNotification('Please enter at least 2 characters to search', 'warning');
            return;
        }
        
        try {
            showLoading(true);
            
            const endpoint = type === 'locality' ? 'search_localities' : 'search_districts';
            const response = await fetch(`api/population.php?action=${endpoint}&q=${encodeURIComponent(query)}&year=${year}`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.success && data.data && data.data.length > 0) {
                displayResults(data.data, type, query, year);
                updateSummaryCards(data.summary, type, query, year);
            } else {
                showNotification('No results found', 'info');
                clearResults();
            }
            
        } catch (error) {
            console.error('Search error:', error);
            showNotification('Error performing search. Please try again.', 'error');
        } finally {
            showLoading(false);
        }
    }

    // Initialize when DOM is ready
    document.addEventListener('DOMContentLoaded', function() {
        initializeAutoComplete();
        
        // Handle search form submission
        const searchForm = document.getElementById('searchForm');
        if (searchForm) {
            searchForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const query = document.getElementById('searchInput').value.trim();
                const type = document.getElementById('searchType').value;
                const year = document.getElementById('yearSelect').value;
                triggerSearch(query, type, year);
            });
        }
    });

    // Function to format population numbers with commas
    function formatPopulation(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    // Function to load districts into the dropdown
    async function loadDistricts(year = '2021') {
        const districtSelect = document.getElementById('district');
        const districtContainer = document.getElementById('district-container');
        const loadingIndicator = document.createElement('div');
        
        if (!districtSelect) return;

        try {
            // Show loading state
            districtSelect.disabled = true;
            districtSelect.innerHTML = '<option value="">Loading districts...</option>';
            
            // Add loading indicator
            loadingIndicator.className = 'loading-indicator';
            loadingIndicator.textContent = 'Loading...';
            if (districtContainer) {
                districtContainer.appendChild(loadingIndicator);
            }

            const response = await fetch(`api/population.php?action=districts&year=${year}`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const result = await response.json();
            
            // Clear loading indicator
            if (districtContainer && loadingIndicator.parentNode) {
                districtContainer.removeChild(loadingIndicator);
            }
            
            // Clear previous options
            districtSelect.innerHTML = '';
            
            if (result.success && result.data && result.data.length > 0) {
                // Add default option
                const defaultOption = document.createElement('option');
                defaultOption.value = '';
                defaultOption.textContent = '-- Select a District --';
                districtSelect.appendChild(defaultOption);
                
                // Add districts to the dropdown
                result.data.forEach(district => {
                    const option = document.createElement('option');
                    option.value = district.district_name;
                    
                    // Format the display text with population
                    let displayText = district.district_name;
                    if (district.total_population) {
                        displayText += ` (${formatPopulation(district.total_population)})`;
                    }
                    
                    option.textContent = displayText;
                    option.dataset.population = district.total_population || 0;
                    
                    // Store additional data if available
                    if (district.male_population !== undefined) {
                        option.dataset.male = district.male_population;
                    }
                    if (district.female_population !== undefined) {
                        option.dataset.female = district.female_population;
                    }
                    if (district.households !== undefined) {
                        option.dataset.households = district.households;
                    }
                    
                    districtSelect.appendChild(option);
                });
                
                // Enable the select
                districtSelect.disabled = false;
                
                // Update statistics if available
                updateDistrictStats(result);
                
                console.log(`Successfully loaded ${result.count} districts for ${year}`);
            } else {
                // No data or error
                const errorOption = document.createElement('option');
                errorOption.textContent = result.message || 'No districts available';
                districtSelect.appendChild(errorOption);
                console.error('Failed to load districts:', result.message || 'Unknown error');
            }
            
        } catch (error) {
            console.error('Error loading districts:', error);
            
            // Clear loading indicator
            if (districtContainer && loadingIndicator.parentNode) {
                districtContainer.removeChild(loadingIndicator);
            }
            
            // Show error message
            districtSelect.innerHTML = '';
            const errorOption = document.createElement('option');
            errorOption.textContent = 'Error loading districts. Please try again.';
            districtSelect.appendChild(errorOption);
            
            // Show error to user
            showNotification('Error loading districts. Please check console for details.', 'error');
        } finally {
            // Ensure the select is always enabled, even if there was an error
            districtSelect.disabled = false;
        }
    }

    // Function to update district statistics
    function updateDistrictStats(districtData) {
        const statsContainer = document.getElementById('district-stats');
        if (!statsContainer) return;
        
        if (districtData.success && districtData.count > 0) {
            statsContainer.innerHTML = `
                <div class="stat-item">
                    <span class="stat-label">Districts:</span>
                    <span class="stat-value">${districtData.count}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Total Population:</span>
                    <span class="stat-value">${formatPopulation(districtData.total_population || 0)}</span>
                </div>
                ${districtData.last_updated ? `
                <div class="stat-item">
                    <span class="stat-label">Last Updated:</span>
                    <span class="stat-value">${new Date(districtData.last_updated).toLocaleString()}</span>
                </div>` : ''}
            `;
            statsContainer.style.display = 'block';
        } else {
            statsContainer.style.display = 'none';
        }
    }

    // Add event listener for district selection
    document.addEventListener('DOMContentLoaded', function() {
        const districtSelect = document.getElementById('district');
        if (districtSelect) {
            districtSelect.addEventListener('change', function() {
                const selectedOption = this.options[this.selectedIndex];
                if (selectedOption.value) {
                    // You can add additional actions when a district is selected
                    console.log('Selected district:', {
                        name: selectedOption.value,
                        population: selectedOption.dataset.population,
                        male: selectedOption.dataset.male,
                        female: selectedOption.dataset.female,
                        households: selectedOption.dataset.households
                    });
                }
            });
        }
        
        // Load districts when the page loads
        const yearSelect = document.getElementById('year');
        if (yearSelect) {
            // Load districts for the default year
            loadDistricts(yearSelect.value);
            
            // Update districts when year changes
            yearSelect.addEventListener('change', function() {
                loadDistricts(this.value);
            });
        }
    });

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
