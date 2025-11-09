// Admin Panel JavaScript
document.addEventListener('DOMContentLoaded', function() {
    
    // Global variables
    let currentUser = null;
    let dashboardData = null;
    
    // API base URL
    const API_BASE_URL = 'api/admin.php';
    const API_CONTACT_BASE_URL = 'api/contact.php';
    
    // Initialize the page
    initEventListeners();
    checkAuthStatus();
    
    function initEventListeners() {
        // Login form
        document.getElementById('loginForm').addEventListener('submit', handleLogin);
        
        // Password toggle
        document.getElementById('togglePassword').addEventListener('click', togglePassword);
        
        // Logout button
        document.getElementById('logoutBtn').addEventListener('click', handleLogout);
        
        // Quick action buttons
        const backupBtn = document.getElementById('backupBtn');
        if (backupBtn) {
            backupBtn.addEventListener('click', handleBackup);
        }

        const exportBtn = document.getElementById('exportBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                const exportModal = new bootstrap.Modal(document.getElementById('exportModal'));
                exportModal.show();
            });
        }

        const exportDataBtn = document.getElementById('exportDataBtn');
        if (exportDataBtn) {
            exportDataBtn.addEventListener('click', handleExport);
        }
        
        const reportsBtn = document.getElementById('reportsBtn');
        if (reportsBtn) {
            reportsBtn.addEventListener('click', function() {
                showSection('reportsSection');
                fetchReportData(document.getElementById('reportType').value || 'population_trends'); // Fetch default report on click
            });
        }
        const settingsBtn = document.getElementById('settingsBtn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', handleSettings);
        }

        const saveSettingsBtn = document.getElementById('saveSettingsBtn');
        if (saveSettingsBtn) {
            saveSettingsBtn.addEventListener('click', handleSaveSettings);
        }

        // Contact messages navigation
        document.getElementById('navContactMessages').addEventListener('click', function(e) {
            e.preventDefault();
            showSection('contactMessagesSection');
            fetchContactMessages();
        });

        document.getElementById('refreshMessagesBtn').addEventListener('click', fetchContactMessages);

        // Reports navigation
        document.getElementById('navReports').addEventListener('click', function(e) {
            e.preventDefault();
            showSection('reportsSection');
        });

        document.getElementById('reportType').addEventListener('change', function() {
            fetchReportData(this.value);
        });

        document.getElementById('generateReportBtn').addEventListener('click', function() {
            fetchReportData(document.getElementById('reportType').value);
        });
    }
    
    async function checkAuthStatus() {
        try {
            const response = await fetch(`${API_BASE_URL}?action=check_auth`);
            const data = await response.json();
            
            if (response.ok && data.authenticated) {
                currentUser = data.user;
                showSection('dashboardSection');
                loadDashboardData();
            } else {
                showSection('loginSection');
            }
        } catch (error) {
            console.error('Auth check error:', error);
            showSection('loginSection');
        }
    }
    
    async function handleLogin(e) {
        e.preventDefault();
        
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        
        if (!username || !password) {
            showNotification('Please enter both username and password', 'error');
            return;
        }
        
        showLoading(true);
        
        try {
            const response = await fetch(`${API_BASE_URL}?action=login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                currentUser = data.user;
                showNotification('Login successful!', 'success');
                showSection('dashboardSection');
                loadDashboardData();
            } else {
                showNotification(data.error || 'Login failed', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            showNotification('Network error occurred', 'error');
        } finally {
            showLoading(false);
        }
    }
    
    async function handleLogout() {
        try {
            const response = await fetch(`${API_BASE_URL}?action=logout`, {
                method: 'POST'
            });
            
            if (response.ok) {
                showNotification('Logged out successfully', 'success');
                currentUser = null;
                showSection('loginSection');
            }
        } catch (error) {
            console.error('Logout error:', error);
            showNotification('Logout failed', 'error');
        }
    }
    
    async function loadDashboardData() {
        showLoading(true);
        
        try {
            const response = await fetch(`${API_BASE_URL}?action=stats`);
            const data = await response.json();
            
            if (response.ok) {
                dashboardData = data;
                displayDashboardData(data);
            } else {
                showNotification('Failed to load dashboard data', 'error');
            }
        } catch (error) {
            console.error('Dashboard data error:', error);
            showNotification('Failed to load dashboard data', 'error');
        } finally {
            showLoading(false);
        }
    }
    
    async function fetchContactMessages() {
        showLoading(true);
        try {
            const response = await fetch(`${API_CONTACT_BASE_URL}?action=get_messages`);
            const data = await response.json();
            if (response.ok && data.success) {
                displayContactMessages(data.messages);
                showNotification(`Loaded ${data.messages.length} contact messages.`, 'success');
            } else {
                showNotification(data.error || 'Failed to fetch contact messages.', 'error');
            }
        } catch (error) {
            console.error('Error fetching contact messages:', error);
            showNotification('Network error occurred while fetching messages.', 'error');
        } finally {
            showLoading(false);
        }
    }

    function displayContactMessages(messages) {
        const messagesTableBody = document.getElementById('messagesTableBody');
        messagesTableBody.innerHTML = ''; // Clear existing messages

        if (messages.length === 0) {
            messagesTableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted">
                        <i class="fas fa-info-circle me-2"></i>No contact messages received yet.
                    </td>
                </tr>
            `;
            return;
        }

        messages.forEach(message => {
            const row = messagesTableBody.insertRow();
            row.innerHTML = `
                <td>${message.id}</td>
                <td>${new Date(message.created_at).toLocaleString()}</td>
                <td>${message.first_name} ${message.last_name}</td>
                <td>${message.email}</td>
                <td>${message.subject}</td>
                <td>${message.message.substring(0, 70)}...</td>
                <td>
                    <button class="btn btn-sm btn-info view-message-btn" data-id="${message.id}" title="View Message">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-danger delete-message-btn" data-id="${message.id}" title="Delete Message">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
        });

        // Add event listeners for new buttons
        messagesTableBody.querySelectorAll('.view-message-btn').forEach(button => {
            button.addEventListener('click', handleViewMessage);
        });
        messagesTableBody.querySelectorAll('.delete-message-btn').forEach(button => {
            button.addEventListener('click', handleDeleteMessage);
        });
    }

    function handleViewMessage(e) {
        const messageId = e.currentTarget.dataset.id;
        showNotification(`Viewing message ${messageId}`, 'info');
        // In a real app, you'd open a modal with the full message content
    }

    async function handleDeleteMessage(e) {
        const messageId = e.currentTarget.dataset.id;
        if (!confirm(`Are you sure you want to delete message ${messageId}?`)) {
            return;
        }

        showNotification(`Deleting message ${messageId}...`, 'info');
        // In a real app, you'd send a DELETE request to the API
        // For now, simulate success and refresh
        setTimeout(() => {
            showNotification(`Message ${messageId} deleted successfully!`, 'success');
            fetchContactMessages(); // Refresh the list
        }, 1000);
    }

    async function fetchReportData(reportType) {
        console.log('fetchReportData called with reportType:', reportType);
        showLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}?action=get_report_data&type=${reportType}`);
            const data = await response.json();

            if (response.ok && data.success) {
                displayReportData(data);
                showNotification(`Generated '${reportType}' report successfully!`, 'success');
            } else {
                showNotification(data.message || 'Failed to generate report.', 'error');
            }
        } catch (error) {
            console.error('Error fetching report data:', error);
            showNotification('Network error occurred while generating report.', 'error');
        } finally {
            showLoading(false);
        }
    }

    function displayReportData(report) {
        console.log('displayReportData called with report:', report);
        const reportOutput = document.getElementById('reportOutput');
        reportOutput.innerHTML = '';

        if (!report.success) {
            reportOutput.innerHTML = `<p class="text-danger text-center">${report.message || 'Failed to load report data.'}</p>`;
            return;
        }

        let html = `<h6>Report Type: ${report.report_type.replace(/_/g, ' ').toUpperCase()}</h6>`;
        html += `<div style="width: 80%; margin: auto;"><canvas id="reportChart"></canvas></div>`;
        reportOutput.innerHTML = html;

        const ctx = document.getElementById('reportChart').getContext('2d');
        let chart;

        if (report.report_type === 'population_trends') {
            const labels = report.data.map(item => item.year);
            const populations = report.data.map(item => item.total_population);
            chart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Total Population',
                        data: populations,
                        backgroundColor: 'rgba(75, 192, 192, 0.6)',
                        borderColor: 'rgba(75, 192, 192, 1)',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });
        } else if (report.report_type === 'contact_summary') {
            const labels = report.data.map(item => item.subject);
            const counts = report.data.map(item => item.count);
            chart = new Chart(ctx, {
                type: 'pie',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Number of Messages',
                        data: counts,
                        backgroundColor: [
                            'rgba(255, 99, 132, 0.6)',
                            'rgba(54, 162, 235, 0.6)',
                            'rgba(255, 206, 86, 0.6)',
                            'rgba(75, 192, 192, 0.6)',
                            'rgba(153, 102, 255, 0.6)',
                            'rgba(255, 159, 64, 0.6)'
                        ],
                        borderColor: [
                            'rgba(255, 99, 132, 1)',
                            'rgba(54, 162, 235, 1)',
                            'rgba(255, 206, 86, 1)',
                            'rgba(75, 192, 192, 1)',
                            'rgba(153, 102, 255, 1)',
                            'rgba(255, 159, 64, 1)'
                        ],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                }
            });
        } else {
            reportOutput.innerHTML = `<p class="text-muted text-center">No chart display available for this report type.</p>`;
        }
    }
    
    function displayDashboardData(data) {
        console.log('displayDashboardData called with data:', data);
        // Update admin name
        document.getElementById('adminName').textContent = currentUser.username;
        
        // Display statistics cards
        displayStatsCards(data.table_stats);
        
        // Display database table
        displayDatabaseTable(data.table_stats);
        
        // Display population statistics
        displayPopulationStats(data.population_stats);
        
        // Display recent activity
        displayRecentActivity(data.recent_activity);
    }
    
    function displayStatsCards(tableStats) {
        console.log('displayStatsCards called with tableStats:', tableStats);
        const statsCardsContainer = document.getElementById('statsCards');
        
        const totalRecords = Object.values(tableStats).reduce((sum, count) => sum + count, 0);
        const totalTables = Object.keys(tableStats).length;
        
        const cards = [
            {
                icon: 'fas fa-database',
                number: totalTables,
                label: 'Database Tables',
                trend: 'Active'
            },
            {
                icon: 'fas fa-table',
                number: totalRecords.toLocaleString(),
                label: 'Total Records',
                trend: 'Updated'
            },
            {
                icon: 'fas fa-users',
                number: '11',
                label: 'Districts',
                trend: 'Covered'
            },
            {
                icon: 'fas fa-map-marker-alt',
                number: '15+',
                label: 'Localities',
                trend: 'Monitored'
            }
        ];
        
        statsCardsContainer.innerHTML = cards.map(card => `
            <div class="col-lg-3 col-md-6 mb-3">
                <div class="stat-card fade-in-up">
                    <div class="icon">
                        <i class="${card.icon}"></i>
                    </div>
                    <div class="number">${card.number}</div>
                    <div class="label">${card.label}</div>
                    <div class="trend positive">
                        <i class="fas fa-check-circle me-1"></i>${card.trend}
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    function displayDatabaseTable(tableStats) {
        console.log('displayDatabaseTable called with tableStats:', tableStats);
        const databaseTable = document.getElementById('databaseTable');
        
        const tableData = [
            { name: 'Localities 2000', records: tableStats.localities_2000 || 0 },
            { name: 'Localities 2010', records: tableStats.localities_2010 || 0 },
            { name: 'Localities 2021', records: tableStats.localities_2021 || 0 },
            { name: 'Districts 2000', records: tableStats.districts_2000 || 0 },
            { name: 'Districts 2010', records: tableStats.districts_2010 || 0 },
            { name: 'Districts 2021', records: tableStats.districts_2021 || 0 }
        ];
        
        databaseTable.innerHTML = tableData.map(table => `
            <tr>
                <td><strong>${table.name}</strong></td>
                <td>${table.records.toLocaleString()}</td>
                <td>${new Date().toLocaleDateString()}</td>
                <td>
                    <span class="status-badge status-active">
                        <i class="fas fa-check-circle me-1"></i>Active
                    </span>
                </td>
            </tr>
        `).join('');
    }
    
    function displayPopulationStats(populationStats) {
        console.log('displayPopulationStats called with populationStats:', populationStats);
        const populationStatsContainer = document.getElementById('populationStats');
        
        const years = [2000, 2010, 2021];
        
        populationStatsContainer.innerHTML = years.map(year => {
            const stats = populationStats[year] || { total_population: 0, total_households: 0 };
            return `
                <div class="col-lg-4 col-md-6 mb-3">
                    <div class="population-stat fade-in-up">
                        <div class="year">${year} Census</div>
                        <div class="total">${stats.total_population.toLocaleString()}</div>
                        <div class="households">${stats.total_households.toLocaleString()} Households</div>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    function displayRecentActivity(activities) {
        console.log('displayRecentActivity called with activities:', activities);
        const recentActivityContainer = document.getElementById('recentActivity');
        
        if (!activities || activities.length === 0) {
            recentActivityContainer.innerHTML = `
                <div class="text-center text-muted">
                    <i class="fas fa-info-circle me-2"></i>No recent activity
                </div>
            `;
            return;
        }
        
        // Take last 5 activities
        const recentActivities = activities.slice(-5).reverse();
        
        recentActivityContainer.innerHTML = recentActivities.map(activity => {
            const activityType = getActivityType(activity);
            return `
                <div class="activity-item">
                    <div class="activity-icon ${activityType.icon}">
                        <i class="${activityType.iconClass}"></i>
                    </div>
                    <div class="activity-content">
                        <div class="activity-title">${activityType.title}</div>
                        <div class="activity-time">${formatActivityTime(activity)}</div>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    function getActivityType(activity) {
        if (activity.includes('LOGIN_SUCCESS')) {
            return {
                icon: 'login',
                iconClass: 'fas fa-sign-in-alt',
                title: 'User Login'
            };
        } else if (activity.includes('LOGOUT')) {
            return {
                icon: 'logout',
                iconClass: 'fas fa-sign-out-alt',
                title: 'User Logout'
            };
        } else if (activity.includes('Database')) {
            return {
                icon: 'data',
                iconClass: 'fas fa-database',
                title: 'Database Operation'
            };
        } else {
            return {
                icon: 'data',
                iconClass: 'fas fa-cog',
                title: 'System Activity'
            };
        }
    }
    
    function formatActivityTime(activity) {
        // Extract timestamp from activity log
        const timestampMatch = activity.match(/\[(.*?)\]/);
        if (timestampMatch) {
            const timestamp = new Date(timestampMatch[1]);
            return timestamp.toLocaleString();
        }
        return 'Recently';
    }
    
    async function handleBackup() {
        showLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}?action=backup`);
            const data = await response.json();
            if (response.ok) {
                showNotification(`Backup created: ${data.file}`, 'success');
            } else {
                showNotification(data.error || 'Backup failed', 'error');
            }
        } catch (error) {
            showNotification('An error occurred during backup.', 'error');
        } finally {
            showLoading(false);
        }
    }
    
    async function handleExport() {
        const exportType = document.getElementById('exportType').value;
        const exportRange = document.getElementById('exportRange').value;

        if (!exportType || !exportRange) {
            showNotification('Please select export type and range.', 'error');
            return;
        }

        showLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}?action=export&type=${exportType}&range=${exportRange}`);
            const data = await response.json();
            if (response.ok && data.success) {
                showNotification(`Export successful: ${data.file}`, 'success');
                // Trigger download
                const link = document.createElement('a');
                link.href = data.url;
                link.download = data.file;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                // Hide modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('exportModal'));
                modal.hide();
            } else {
                showNotification(data.error || 'Export failed', 'error');
            }
        } catch (error) {
            showNotification('An error occurred during export.', 'error');
        } finally {
            showLoading(false);
        }
    }
    
    async function handleReports() {
        showLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}?action=report`);
            const data = await response.json();

            if (response.ok) {
                showNotification('Report generated successfully!', 'success');
                // Trigger download
                const link = document.createElement('a');
                link.href = data.url;
                link.download = data.file;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            } else {
                showNotification(data.error || 'Failed to generate report.', 'error');
            }
        } catch (error) {
            showNotification('An error occurred while generating the report.', 'error');
        } finally {
            showLoading(false);
        }
    }
    
    function handleSettings() {
        if (!currentUser) return;

        // Populate the modal with current user data
        document.getElementById('fullName').value = currentUser.full_name || '';
        document.getElementById('email').value = currentUser.email || '';
        
        // Clear password fields
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
    }

    async function handleSaveSettings() {
        const fullName = document.getElementById('fullName').value;
        const email = document.getElementById('email').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (newPassword !== confirmPassword) {
            showNotification('Passwords do not match.', 'error');
            return;
        }

        const payload = {
            fullName,
            email,
            newPassword
        };

        showLoading(true);
        try {
            const response = await fetch(`${API_BASE_URL}?action=update_profile`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (response.ok) {
                showNotification('Settings saved successfully!', 'success');
                // Update current user info
                currentUser.full_name = fullName;
                currentUser.email = email;
                document.getElementById('adminUsername').textContent = fullName;
                // Hide modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('settingsModal'));
                modal.hide();
            } else {
                showNotification(data.error || 'Failed to save settings.', 'error');
            }

        } catch (error) {
            showNotification('An error occurred while saving settings.', 'error');
        } finally {
            showLoading(false);
        }
    }
    
    function togglePassword() {
        const passwordField = document.getElementById('password');
        const toggleBtn = document.getElementById('togglePassword');
        const icon = toggleBtn.querySelector('i');
        
        if (passwordField.type === 'password') {
            passwordField.type = 'text';
            icon.className = 'fas fa-eye-slash';
        } else {
            passwordField.type = 'password';
            icon.className = 'fas fa-eye';
        }
    }
    
    function showSection(sectionId) {
        const sections = document.querySelectorAll('main .container > section');
        sections.forEach(section => {
            section.style.display = 'none';
        });
        document.getElementById(sectionId).style.display = 'block';

        const isLoggedIn = sectionId !== 'loginSection';

        // Show sidebar if logged in
        document.getElementById('sidebar').style.display = isLoggedIn ? 'block' : 'none';

        // Show header links if logged in
        document.getElementById('userProfileContainer').style.display = isLoggedIn ? 'block' : 'none';
        document.getElementById('logoutBtnContainer').style.display = isLoggedIn ? 'block' : 'none';

        if (isLoggedIn) {
            document.getElementById('mainContent').classList.add('col-md-9', 'ms-sm-auto', 'col-lg-10', 'px-md-4');
        } else {
            document.getElementById('mainContent').classList.remove('col-md-9', 'ms-sm-auto', 'col-lg-10', 'px-md-4');
        }
    }
    
    function showLoading(show) {
        const loadingOverlay = document.getElementById('loadingOverlay');
        loadingOverlay.style.display = show ? 'flex' : 'none';
    }
    
    function showNotification(message, type = 'info') {
        // Create notification element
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
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + Enter to submit login form
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            const activeElement = document.activeElement;
            if (activeElement.closest('#loginForm')) {
                document.getElementById('loginForm').dispatchEvent(new Event('submit'));
            }
        }
        
        // Escape key to logout
        if (e.key === 'Escape' && currentUser) {
            handleLogout();
        }
    });
    
    // Auto-focus username field on page load
    document.getElementById('username').focus();
    
    // Console welcome message
    console.log(`
    🔐 Admin Panel - Ghana Statistical Services Upper West
    
    🔧 Features:
    - Secure authentication system
    - Database overview and statistics
    - Population data management
    - System monitoring and activity logs
    
    ⌨️ Keyboard Shortcuts:
    - Ctrl/Cmd + Enter: Submit login form
    - Escape: Logout (when logged in)
    
    📞 For support: upperwest@gss.gov.gh
    `);
});

                title: 'User Login'

            };

        } else if (activity.includes('LOGOUT')) {

            return {

                icon: 'logout',

                iconClass: 'fas fa-sign-out-alt',

                title: 'User Logout'

            };

        } else if (activity.includes('Database')) {

            return {

                icon: 'data',

                iconClass: 'fas fa-database',

                title: 'Database Operation'

            };

        } else {

            return {

                icon: 'data',

                iconClass: 'fas fa-cog',

                title: 'System Activity'

            };

        }

    }

    

    function formatActivityTime(activity) {

        // Extract timestamp from activity log

        const timestampMatch = activity.match(/\[(.*?)\]/);

        if (timestampMatch) {

            const timestamp = new Date(timestampMatch[1]);

            return timestamp.toLocaleString();

        }

        return 'Recently';

    }

    

    async function handleBackup() {

        showLoading(true);

        try {

            const response = await fetch(`${API_BASE_URL}?action=backup`);

            const data = await response.json();

            if (response.ok) {

                showNotification(`Backup created: ${data.file}`, 'success');

            } else {

                showNotification(data.error || 'Backup failed', 'error');

            }

        } catch (error) {

            showNotification('An error occurred during backup.', 'error');

        } finally {

            showLoading(false);

        }

    }

    

    async function handleExport() {

        const table = document.getElementById('exportTableSelect').value;

        showLoading(true);

        try {

            const response = await fetch(`${API_BASE_URL}?action=export&table=${table}`);

            const data = await response.json();

            if (response.ok) {

                showNotification(`Exported ${table} to ${data.file}`, 'success');

                // Hide modal

                const modal = bootstrap.Modal.getInstance(document.getElementById('exportModal'));

                modal.hide();

            } else {

                showNotification(data.error || 'Export failed', 'error');

            }

        } catch (error) {

            showNotification('An error occurred during export.', 'error');

        } finally {

            showLoading(false);

        }

    }

    

    async function handleReports() {

        showLoading(true);

        try {

            const response = await fetch(`${API_BASE_URL}?action=report`);

            const data = await response.json();



            if (response.ok) {

                showNotification('Report generated successfully!', 'success');

                // Trigger download

                const link = document.createElement('a');

                link.href = data.url;

                link.download = data.file;

                document.body.appendChild(link);

                link.click();

                document.body.removeChild(link);

            } else {

                showNotification(data.error || 'Failed to generate report.', 'error');

            }

        } catch (error) {

            showNotification('An error occurred while generating the report.', 'error');

        } finally {

            showLoading(false);

        }

    }

    

    function handleSettings() {

        if (!currentUser) return;



        // Populate the modal with current user data

        document.getElementById('fullName').value = currentUser.full_name || '';

        document.getElementById('email').value = currentUser.email || '';

        

        // Clear password fields

        document.getElementById('newPassword').value = '';

        document.getElementById('confirmPassword').value = '';

    }



    async function handleSaveSettings() {

        const fullName = document.getElementById('fullName').value;

        const email = document.getElementById('email').value;

        const newPassword = document.getElementById('newPassword').value;

        const confirmPassword = document.getElementById('confirmPassword').value;



        if (newPassword !== confirmPassword) {

            showNotification('Passwords do not match.', 'error');

            return;

        }



        const payload = {

            fullName,

            email,

            newPassword

        };



        showLoading(true);

        try {

            const response = await fetch(`${API_BASE_URL}?action=update_profile`, {

                method: 'POST',

                headers: {

                    'Content-Type': 'application/json',

                },

                body: JSON.stringify(payload)

            });



            const data = await response.json();



            if (response.ok) {

                showNotification('Settings saved successfully!', 'success');

                // Update current user info

                currentUser.full_name = fullName;

                currentUser.email = email;

                document.getElementById('adminUsername').textContent = fullName;

                // Hide modal

                const modal = bootstrap.Modal.getInstance(document.getElementById('settingsModal'));

                modal.hide();

            } else {

                showNotification(data.error || 'Failed to save settings.', 'error');

            }



        } catch (error) {

            showNotification('An error occurred while saving settings.', 'error');

        } finally {

            showLoading(false);

        }

    }

    

    function togglePassword() {

        const passwordField = document.getElementById('password');

        const toggleBtn = document.getElementById('togglePassword');

        const icon = toggleBtn.querySelector('i');

        

        if (passwordField.type === 'password') {

            passwordField.type = 'text';

            icon.className = 'fas fa-eye-slash';

        } else {

            passwordField.type = 'password';

            icon.className = 'fas fa-eye';

        }

    }

    

    function showLogin() {

        console.log('showLogin called.');
        document.getElementById('loginSection').style.display = 'block';

        document.getElementById('dashboardSection').style.display = 'none';

    }

    

    function showDashboard() {

        alert('Dashboard should be visible now!'); // TEMPORARY DEBUG
        console.log('showDashboard called.');
        document.getElementById('loginSection').style.display = 'none';

        document.getElementById('dashboardSection').style.display = 'block';

        document.getElementById('contactMessagesSection').style.display = 'none'; // Hide messages section
        document.getElementById('reportsSection').style.display = 'none'; // Hide reports section
    }

    function showContactMessagesSection() {
        document.getElementById('loginSection').style.display = 'none';
        document.getElementById('dashboardSection').style.display = 'none';
        document.getElementById('contactMessagesSection').style.display = 'block';
        document.getElementById('reportsSection').style.display = 'none'; // Hide reports section
    }

    function showReportsSection() {
        document.getElementById('loginSection').style.display = 'none';
        document.getElementById('dashboardSection').style.display = 'none';
        document.getElementById('contactMessagesSection').style.display = 'none';
        document.getElementById('reportsSection').style.display = 'block';
    }

    

    function showLoading(show) {

        const loadingOverlay = document.getElementById('loadingOverlay');

        loadingOverlay.style.display = show ? 'flex' : 'none';

    }

    

    function showNotification(message, type = 'info') {

        // Create notification element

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

        

        // Auto remove after 5 seconds

        setTimeout(() => {

            if (notification.parentNode) {

                notification.remove();

            }

        }, 5000);

    }

    

    // Add keyboard shortcuts

    document.addEventListener('keydown', function(e) {

        // Ctrl/Cmd + Enter to submit login form

        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {

            const activeElement = document.activeElement;

            if (activeElement.closest('#loginForm')) {

                document.getElementById('loginForm').dispatchEvent(new Event('submit'));

            }

        }

        

        // Escape key to logout

        if (e.key === 'Escape' && currentUser) {

            handleLogout();

        }

    });

    

    // Auto-focus username field on page load

    document.getElementById('username').focus();

    

    // Console welcome message

    console.log(`

    🔐 Admin Panel - Ghana Statistical Services Upper West

    

    🔧 Features:

    - Secure authentication system

    - Database overview and statistics

    - Population data management

    - System monitoring and activity logs

    

    ⌨️ Keyboard Shortcuts:

    - Ctrl/Cmd + Enter: Submit login form

    - Escape: Logout (when logged in)

    

    📞 For support: upperwest@gss.gov.gh

    `);

});


