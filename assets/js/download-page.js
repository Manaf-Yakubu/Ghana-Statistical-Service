// Filtered Downloads Page JS
document.addEventListener('DOMContentLoaded', () => {
    const API = 'api/population.php';
    const filterForm = document.getElementById('filterForm');
    const yearSelect = document.getElementById('filterYear');
    const districtSelect = document.getElementById('filterDistrict');
    const localityInput = document.getElementById('filterLocality');
    const limitSelect = document.getElementById('filterLimit');
    const resultsSection = document.getElementById('resultsSection');
    const bodyEl = document.getElementById('downloadBody');
    const summaryEl = document.getElementById('summaryCards');
    const exportCSVButton = document.getElementById('export-csv');
    const exportXLSXButton = document.getElementById('export-xlsx');
    const exportPDFButton = document.getElementById('export-pdf');

    let current = null;
    let charts = {};
    let tableData = []; // Store current table data for export

    // Fetch and populate districts from all years
    const fetchDistricts = async () => {
        console.log('Fetching districts from all years...');
        
        // Show loading state
        districtSelect.disabled = true;
        const currentDistrict = districtSelect.value; // Save current selection
        districtSelect.innerHTML = '<option value="">Loading districts...</option>';
        
        try {
            // Fetch districts from all years (2000, 2010, 2021)
            const url = `${API}?action=districts&_=${Date.now()}`; // No year parameter to get all years
            console.log('Fetching districts from:', url);
            
            const response = await fetch(url);
            console.log('API response status:', response.status);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('API Error Response:', errorText);
                throw new Error(`Failed to load districts (HTTP ${response.status})`);
            }
            
            const result = await response.json().catch(e => {
                console.error('Failed to parse JSON response:', e);
                throw new Error('Invalid response from server');
            });
            
            console.log(`Received ${result.data?.length || 0} districts from all years`);
            
            if (!result || typeof result !== 'object') {
                throw new Error('Invalid response format: expected an object');
            }
            
            if (!result.success) {
                throw new Error(result.message || 'Failed to fetch districts');
            }
            
            if (!result.data || !Array.isArray(result.data)) {
                console.warn('No districts array in response:', result);
                throw new Error('No districts data found in response');
            }
            
            if (result.data.length === 0) {
                console.warn('No districts found');
                districtSelect.innerHTML = `<option value="">No districts available</option>`;
                return;
            }
            
            console.log(`Successfully loaded ${result.data.length} districts from all years`);
            populateDistrictDropdown(result.data, currentDistrict);
            
            // If we have a selected district from a previous selection, try to select it
            if (currentDistrict) {
                // Use a small timeout to ensure the DOM is updated
                setTimeout(() => {
                    const option = Array.from(districtSelect.options).find(
                        opt => opt.value && opt.value.toLowerCase() === currentDistrict.toLowerCase()
                    );
                    if (option) {
                        option.selected = true;
                        // Trigger change event to load localities for the selected district
                        districtSelect.dispatchEvent(new Event('change'));
                    }
                }, 100);
            }
            
        } catch (error) {
            console.error('Error in fetchDistricts:', error);
            districtSelect.innerHTML = '<option value="">Error loading districts</option>';
            showNotification(`Error: ${error.message}`, 'error');
        } finally {
            districtSelect.disabled = false;
        }
    };

        // Populate the district dropdown
    const populateDistrictDropdown = (districts, selectedDistrict = '') => {
        try {
            console.log('Populating district dropdown with:', districts);
            districtSelect.innerHTML = '<option value="">All Districts</option>';
            
            if (!districts || !Array.isArray(districts)) {
                console.error('Invalid districts data:', districts);
                districtSelect.innerHTML = '<option value="">Error: Invalid districts data</option>';
                return;
            }
            
            // Track added districts to prevent duplicates (case-insensitive)
            const addedDistricts = new Set();
            
            // Sort districts alphabetically by district_name
            const sortedDistricts = [...districts].sort((a, b) => {
                const nameA = (a.district_name || '').toUpperCase();
                const nameB = (b.district_name || '').toUpperCase();
                return nameA.localeCompare(nameB);
            });
            
            // Add each district to the dropdown
            sortedDistricts.forEach(district => {
                if (!district || !district.district_name) return;
                
                const districtName = district.district_name.trim();
                if (!districtName) return;
                
                // Check for duplicates (case-insensitive)
                const lowerName = districtName.toLowerCase();
                if (addedDistricts.has(lowerName)) return;
                addedDistricts.add(lowerName);
                
                // Format the display text with year only (no population)
                let displayText = districtName;
                if (district.census_year) {
                    displayText += ` (${district.census_year})`;
                }
                
                const option = document.createElement('option');
                option.value = districtName;
                option.textContent = displayText;
                
                // Handle selection (case-insensitive comparison)
                if (selectedDistrict && selectedDistrict.toLowerCase() === lowerName) {
                    option.selected = true;
                }
                
                districtSelect.appendChild(option);
            });
            
            // Log if the selected district wasn't found
            if (selectedDistrict && ![...districtSelect.options].some(opt => opt.value === selectedDistrict)) {
                console.warn(`Previously selected district '${selectedDistrict}' not found in new list`);
            }
            
            console.log('District dropdown populated with', districtSelect.length, 'options');
        } catch (error) {
            console.error('Error populating district dropdown:', error);
            districtSelect.innerHTML = '<option value="">Error loading districts</option>';
        }
    };

    // Fetch initial districts (from all years)
    fetchDistricts();

    // Note: We don't need to re-fetch districts when year changes since we load all districts from all years

    // Autocomplete for locality input
    const autoCompleteJS = new autoComplete({
        selector: '#filterLocality',
        placeHolder: "type to filter localities",
        data: {
            src: async (query) => {
                if (query.length < 2) return [];
                const year = yearSelect.value;
                const district = districtSelect.value;
                let url = `${API}?action=suggest_localities&year=${year}&term=${encodeURIComponent(query)}`;
                if (district) {
                    url += `&district=${encodeURIComponent(district)}`;
                }
                try {
                    console.log('Fetching locality suggestions from:', url);
                    const response = await fetch(url);
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                    const data = await response.json();
                    console.log('Locality suggestions received:', data);
                    return data.suggestions || [];
                } catch (error) {
                    console.error('Error fetching locality suggestions:', error);
                    return [];
                }
            },
            keys: ["locality_name"],
            cache: false
        },
        resultItem: {
            highlight: true
        },
        events: {
            input: {
                selection: (event) => {
                    const feedback = event.detail;
                    if (feedback.selection && feedback.selection.value) {
                        localityInput.value = feedback.selection.value.locality_name;
                        // Optionally trigger form submission
                        // filterForm.dispatchEvent(new Event('submit'));
                    }
                }
            }
        }
    });

    // Handle form submission
    filterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        console.log('Filter form submitted.');

        const payload = {
            action: 'localities_by_district',
            year: yearSelect.value,
            district: districtSelect.value,
            locality: localityInput.value.trim(),
            limit: limitSelect.value
        };
        console.log('Sending parameters to API:', payload);

        const params = new URLSearchParams(payload);
        const url = `${API}?${params.toString()}`;
        console.log('Request URL:', url);

        try {
            const res = await fetch(url);
            console.log('API response object:', res);

            if (!res.ok) {
                const errorText = await res.text();
                console.error('API returned an error:', res.status, errorText);
                alert(`Error: ${res.status} - ${errorText}`);
                return;
            }

            const data = await res.json();
            console.log('Received data from API:', data);

            current = data;
            render(data);
        } catch (error) {
            console.error('An error occurred during fetch:', error);
            alert('An unexpected error occurred. Please check the console for details.');
        }
    });

    // Render table with data
    function render(data) {
        console.log('Rendering data...');
        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth' });

        // Enhanced summary with more statistics
        const s = data.summary || {};
        const count = data.count || 0;
        summaryEl.innerHTML = `
            <div class="col-lg-2 col-md-4 mb-3">
                <div class="summary-card">
                    <div class="icon"><i class="fas fa-map-marker-alt"></i></div>
                    <div class="number">${count}</div>
                    <div class="label">Localities Found</div>
                </div>
            </div>
            <div class="col-lg-2 col-md-4 mb-3">
                <div class="summary-card">
                    <div class="icon"><i class="fas fa-users"></i></div>
                    <div class="number">${(s.total_population||0).toLocaleString()}</div>
                    <div class="label">Total Population</div>
                </div>
            </div>
            <div class="col-lg-2 col-md-4 mb-3">
                <div class="summary-card">
                    <div class="icon"><i class="fas fa-male"></i></div>
                    <div class="number">${(s.total_male||0).toLocaleString()}</div>
                    <div class="label">Male</div>
                </div>
            </div>
            <div class="col-lg-2 col-md-4 mb-3">
                <div class="summary-card">
                    <div class="icon"><i class="fas fa-female"></i></div>
                    <div class="number">${(s.total_female||0).toLocaleString()}</div>
                    <div class="label">Female</div>
                </div>
            </div>
            <div class="col-lg-2 col-md-4 mb-3">
                <div class="summary-card">
                    <div class="icon"><i class="fas fa-home"></i></div>
                    <div class="number">${(s.total_households||0).toLocaleString()}</div>
                    <div class="label">Households</div>
                </div>
            </div>
            <div class="col-lg-2 col-md-4 mb-3">
                <div class="summary-card">
                    <div class="icon"><i class="fas fa-chart-line"></i></div>
                    <div class="number">${(s.average_population||0).toLocaleString()}</div>
                    <div class="label">Avg Population</div>
                </div>
            </div>
        `;

        // Add visualizations section
        addVisualizationsSection();

        // Enhanced table with sorting
        const rows = (data.data||[]).map((r, index) => `
            <tr>
                <td><strong>${r.locality_name}</strong></td>
                <td>${r.district_name}</td>
                <td>${Number(r.male_population).toLocaleString()}</td>
                <td>${Number(r.female_population).toLocaleString()}</td>
                <td><strong>${Number(r.total_population).toLocaleString()}</strong></td>
                <td>${r.households !== null ? Number(r.households).toLocaleString() : '-'}</td>
                <td>${r.head_male !== null ? Number(r.head_male).toLocaleString() : '-'}</td>
                <td>${r.head_female !== null ? Number(r.head_female).toLocaleString() : '-'}</td>
            </tr>
        `).join('');
        bodyEl.innerHTML = rows || `<tr><td colspan="8" class="text-center text-muted">No data found</td></tr>`;

        // Create charts if we have data
        if (data.data && data.data.length > 0) {
            createFilterCharts(data);
        }
        
        // Add notification
        showNotification(`Found ${count} localities in ${data.district || 'selected district'} (${data.year})`, 'success');
    }

    function addVisualizationsSection() {
        // Check if visualizations section already exists
        let vizSection = document.getElementById('visualizationsSection');
        if (!vizSection) {
            vizSection = document.createElement('div');
            vizSection.id = 'visualizationsSection';
            vizSection.className = 'row mb-4';
            vizSection.innerHTML = `
                <div class="col-lg-6 mb-3">
                    <div class="card">
                        <div class="card-header">
                            <h6><i class="fas fa-chart-pie me-2"></i>Population Distribution</h6>
                        </div>
                        <div class="card-body">
                            <canvas id="filterGenderChart" width="400" height="200"></canvas>
                        </div>
                    </div>
                </div>
                <div class="col-lg-6 mb-3">
                    <div class="card">
                        <div class="card-header">
                            <h6><i class="fas fa-chart-bar me-2"></i>Top 10 Localities</h6>
                        </div>
                        <div class="card-body">
                            <canvas id="filterTopChart" width="400" height="200"></canvas>
                        </div>
                    </div>
                </div>
            `;
            
            // Insert before the table
            const tableCard = document.querySelector('.table-card').parentElement.parentElement;
            tableCard.parentNode.insertBefore(vizSection, tableCard);
        }
    }

    function createFilterCharts(data) {
        console.log('Creating filter charts...');
        // Destroy existing charts
        Object.values(charts).forEach(chart => {
            if (chart) chart.destroy();
        });

        // Gender distribution pie chart
        const s = data.summary;
        const genderCtx = document.getElementById('filterGenderChart');
        if (genderCtx) {
            charts.gender = new Chart(genderCtx.getContext('2d'), {
                type: 'bar',
                data: {
                    labels: ['Male', 'Female'],
                    datasets: [{
                        data: [s.total_male, s.total_female],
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
                        legend: { 
                            position: 'bottom',
                            labels: { color: '#374151' }
                        },
                        tooltip: { 
                            callbacks: { 
                                label: (ctx) => {
                                    const total = s.total_male + s.total_female;
                                    const value = ctx.parsed.y;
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
                                callback: (value) => value.toLocaleString(),
                                color: '#6b7280'
                            },
                            grid: { color: 'rgba(0,0,0,0.1)' }
                        }
                    }
                }
            });
        }

        // Top localities bar chart
        const topCtx = document.getElementById('filterTopChart');
        if (topCtx && data.data.length > 0) {
            const topLocalities = data.data
                .sort((a, b) => b.total_population - a.total_population)
                .slice(0, 10);
                
            charts.top = new Chart(topCtx.getContext('2d'), {
                type: 'bar',
                data: {
                    labels: topLocalities.map(item => {
                        const name = item.locality_name;
                        return name.length > 12 ? name.substring(0, 12) + '...' : name;
                    }),
                    datasets: [{
                        label: 'Population',
                        data: topLocalities.map(item => item.total_population),
                        backgroundColor: '#1e3a8a',
                        borderColor: '#1e40af',
                        borderWidth: 1,
                        borderRadius: 5 // Added for differentiation
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                title: (tooltipItems) => {
                                    const index = tooltipItems[0].dataIndex;
                                    return topLocalities[index].locality_name;
                                },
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
    }

    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `alert alert-${type === 'error' ? 'danger' : type} alert-dismissible fade show position-fixed`;
        notification.style.cssText = `
            top: 100px;
            right: 20px;
            z-index: 9999;
            min-width: 300px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        `;
        
        notification.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }

    // Downloads
    exportCSVButton.addEventListener('click', () => {
        if (!current || !current.data || !current.data.length) return alert('No data to download');
        
        // Create CSV content from tableData
        const headers = Object.keys(current.data[0]).join(',');
        const csvRows = current.data.map(row => {
            return Object.values(row).map(value => {
                const strValue = String(value || '');
                // Escape commas and quotes
                if (strValue.includes(',') || strValue.includes('"')) {
                    return `"${strValue.replace(/"/g, '""')}"`;
                }
                return strValue;
            }).join(',');
        });

        const csvContent = [headers, ...csvRows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `localities_${current.district||'all'}_${current.year}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    });

    exportXLSXButton.addEventListener('click', () => {
        if (!current || !current.data || !current.data.length) return alert('No data to download');
        const ws = XLSX.utils.json_to_sheet(current.data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Localities');
        XLSX.writeFile(wb, `localities_${current.district||'district'}_${current.year}.xlsx`);
    });

    exportPDFButton.addEventListener('click', () => {
        if (!current || !current.data || !current.data.length) return alert('No data to download');
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('l', 'pt', 'a4');
        doc.setFontSize(16);
        doc.text(`Localities - ${current.district} (${current.year})`, 40, 40);
        const body = current.data.map(r => [r.locality_name, r.district_name, r.male_population, r.female_population, r.total_population, r.households, r.head_male, r.head_female]);
        doc.autoTable({
            startY: 60,
            head: [['Locality', 'District', 'Male', 'Female', 'Total', 'Households', 'Male Heads', 'Female Heads']],
            body,
            styles: { fontSize: 8 },
            headStyles: { fillColor: [30,58,138], textColor: 255 }
        });
        doc.save(`localities_${current.district||'district'}_${current.year}.pdf`);
    });
});
