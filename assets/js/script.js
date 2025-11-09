// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    
    // Initialize all functions
    initScrollToTop();
    initSmoothScrolling();
    initNavbarScroll();
    initAnimatedCounters();
    initCharts();
    initContactForm();
    // Removed as there's no search form on index.html navbar
    // initSearchFunctionality();
    initAnimations();
    
    // Scroll to top functionality
    function initScrollToTop() {
        const scrollToTopBtn = document.createElement('button');
        scrollToTopBtn.className = 'scroll-to-top';
        scrollToTopBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
        document.body.appendChild(scrollToTopBtn);
        
        window.addEventListener('scroll', function() {
            if (window.pageYOffset > 300) {
                scrollToTopBtn.classList.add('show');
            } else {
                scrollToTopBtn.classList.remove('show');
            }
        });
        
        scrollToTopBtn.addEventListener('click', function() {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }
    
    // Smooth scrolling for navigation links
    function initSmoothScrolling() {
        const navLinks = document.querySelectorAll('a[href^="#"]');
        
        navLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                
                const targetId = this.getAttribute('href');
                const targetSection = document.querySelector(targetId);
                
                if (targetSection) {
                    const headerHeight = document.querySelector('.header').offsetHeight;
                    const targetPosition = targetSection.offsetTop - headerHeight;
                    
                    window.scrollTo({
                        top: targetPosition,
                        behavior: 'smooth'
                    });
                    
                    // Update active navigation link
                    updateActiveNavLink(targetId);
                }
            });
        });
    }
    
    // Update active navigation link based on scroll position
    function updateActiveNavLink(targetId) {
        const navLinks = document.querySelectorAll('.navbar-nav .nav-link');
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === targetId) {
                link.classList.add('active');
            }
        });
    }
    
    // Navbar scroll effect
    function initNavbarScroll() {
        const header = document.querySelector('.header');
        const onScroll = () => {
            const scrolled = window.pageYOffset || document.documentElement.scrollTop;
            if (scrolled > 80) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }
    
    // Animated counters for statistics
    function initAnimatedCounters() {
        const counters = document.querySelectorAll('.stat-number');
        const options = {
            threshold: 0.5,
            rootMargin: '0px 0px -100px 0px'
        };
        
        const observer = new IntersectionObserver(function(entries) {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const counter = entry.target;
                    const target = parseFloat(counter.getAttribute('data-target'));
                    const duration = 2000; // 2 seconds
                    const increment = target / (duration / 16); // 60fps
                    let current = 0;
                    
                    const timer = setInterval(() => {
                        current += increment;
                        if (current >= target) {
                            current = target;
                            clearInterval(timer);
                        }
                        
                        if (target % 1 === 0) {
                            counter.textContent = Math.floor(current).toLocaleString();
                        } else {
                            counter.textContent = current.toFixed(1);
                        }
                    }, 16);
                    
                    observer.unobserve(counter);
                }
            });
        }, options);
        
        counters.forEach(counter => {
            observer.observe(counter);
        });
    }
    
    // Initialize charts using Chart.js
    function initCharts() {
        // Population by District Chart
        const populationCtx = document.getElementById('populationChart');
        if (populationCtx) {
            new Chart(populationCtx, {
                type: 'bar',
                data: {
                    labels: ['Wa Municipal', 'Wa West', 'Wa East', 'Sissala West', 'Sissala East', 'Nadowli-Kaleo', 'Lambussie-Karni', 'Jirapa', 'Daffiama-Bussie-Issa', 'Nandom', 'Lawra'],
                    datasets: [{
                        label: 'Population',
                        data: [125000, 98000, 87000, 75000, 82000, 68000, 72000, 95000, 58000, 89000, 78000],
                        backgroundColor: [
                            '#1e3a8a',
                            '#3b82f6',
                            '#059669',
                            '#1e3a8a',
                            '#3b82f6',
                            '#059669',
                            '#1e3a8a',
                            '#3b82f6',
                            '#059669',
                            '#1e3a8a',
                            '#3b82f6'
                        ],
                        borderColor: '#000000',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: false,
                            title: {
                                display: true,
                                color: '#FFFFFF', // Set title color to white
                                font: {
                                    size: 16
                                }
                            }
                        },
                        title: {
                            display: true,
                            color: '#FFFFFF', // Set title color to white
                            font: {
                                size: 16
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
        
        // Economic Indicators Chart
        const economicCtx = document.getElementById('economicChart');
        if (economicCtx) {
            new Chart(economicCtx, {
                type: 'doughnut',
                data: {
                    labels: ['Agriculture', 'Services', 'Industry', 'Mining', 'Construction'],
                    datasets: [{
                        data: [45, 25, 15, 10, 5],
                        backgroundColor: [
                            '#1e3a8a',
                            '#3b82f6',
                            '#059669',
                            '#10b981',
                            '#60a5fa'
                        ],
                        borderWidth: 2,
                        borderColor: '#ffffff'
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
                                color: '#1f2937' // Set legend labels color to black/dark gray
                            },
                            title: {
                                display: true,
                                color: '#FFFFFF', // Set title color to white
                                font: {
                                    size: 16
                                }
                            }
                        }
                    }
                }
            });
        }
    }
    
    // Contact form handling
    function initContactForm() {
        const contactForm = document.getElementById('contactForm');
        
        if (contactForm) {
            contactForm.addEventListener('submit', function(e) {
                e.preventDefault();
                
                // Get form data
                const formData = new FormData(this);
                const submitBtn = this.querySelector('button[type="submit"]');
                const originalText = submitBtn.innerHTML;
                
                // Show loading state
                submitBtn.innerHTML = '<span class="loading"></span> Sending...';
                submitBtn.disabled = true;
                
                console.log('Sending contact form to:', 'api/contact.php');
                console.log('Form Data:', Object.fromEntries(formData.entries()));

                // Send form data to backend
                fetch('api/contact.php', {
                    method: 'POST',
                    body: new URLSearchParams(formData),
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded'
                    }
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        showNotification('Message sent successfully! We will get back to you soon.', 'success');
                        this.reset();
                    } else {
                        showNotification(data.error || 'Failed to send message.', 'error');
                    }
                })
                .catch(error => {
                    console.error('Error:', error);
                    showNotification('Network error occurred. Please try again.', 'error');
                })
                .finally(() => {
                    submitBtn.innerHTML = originalText;
                    submitBtn.disabled = false;
                });
            });
        }
    }
    
    // Search functionality
    function initSearchFunctionality() {
        const searchForm = document.querySelector('.navbar form');
        const searchInput = searchForm.querySelector('input[type="search"]');
        
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const searchTerm = searchInput.value.trim();
            
            if (searchTerm) {
                // Simulate search (replace with actual search functionality)
                showNotification(`Searching for: "${searchTerm}"`, 'info');
                searchInput.value = '';
            }
        });
    }
    
    // Animation on scroll
    function initAnimations() {
        const animatedElements = document.querySelectorAll('.service-card, .stat-card, .mission-card, .vision-card, .chart-container');
        
        const observer = new IntersectionObserver(function(entries) {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in-up');
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });
        
        animatedElements.forEach(element => {
            observer.observe(element);
        });
    }
    
    // Notification system
    function showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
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
    
    // Mobile menu toggle enhancement
    const navbarToggler = document.querySelector('.navbar-toggler');
    const navbarCollapse = document.querySelector('.navbar-collapse');
    
    if (navbarToggler && navbarCollapse) {
        // Close mobile menu when clicking on a link
        const mobileNavLinks = navbarCollapse.querySelectorAll('.nav-link');
        mobileNavLinks.forEach(link => {
            link.addEventListener('click', () => {
                if (window.innerWidth < 992) {
                    const bsCollapse = new bootstrap.Collapse(navbarCollapse);
                    bsCollapse.hide();
                }
            });
        });
    }
    
    // Publication download simulation
    const downloadButtons = document.querySelectorAll('.publication-card .btn');
    downloadButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            const publicationTitle = this.closest('.card').querySelector('.card-title').textContent;
            showNotification(`Downloading: ${publicationTitle}`, 'info');
            
            // Simulate download delay
            setTimeout(() => {
                showNotification(`${publicationTitle} downloaded successfully!`, 'success');
            }, 2000);
        });
    });
    
    // News read more functionality
    const newsLinks = document.querySelectorAll('.news-card .btn-link');
    newsLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const newsTitle = this.closest('.card').querySelector('.card-title').textContent;
            showNotification(`Opening: ${newsTitle}`, 'info');
        });
    });
    
    // Add hover effects to cards
    const cards = document.querySelectorAll('.card');
    cards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-5px)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
    
    // Initialize tooltips if Bootstrap is available
    if (typeof bootstrap !== 'undefined') {
        const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
        tooltipTriggerList.map(function (tooltipTriggerEl) {
            return new bootstrap.Tooltip(tooltipTriggerEl);
        });
    }
    
    // Add keyboard navigation support
    document.addEventListener('keydown', function(e) {
        // Escape key to close mobile menu
        if (e.key === 'Escape' && window.innerWidth < 992) {
            const navbarCollapse = document.querySelector('.navbar-collapse');
            if (navbarCollapse.classList.contains('show')) {
                const bsCollapse = new bootstrap.Collapse(navbarCollapse);
                bsCollapse.hide();
            }
        }
        
        // Ctrl/Cmd + K for search focus
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            const searchInput = document.querySelector('input[type="search"]');
            if (searchInput) {
                searchInput.focus();
            }
        }
    });
    
    // Performance optimization: Lazy loading for images
    const images = document.querySelectorAll('img[data-src]');
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.classList.remove('lazy');
                imageObserver.unobserve(img);
            }
        });
    });
    
    images.forEach(img => imageObserver.observe(img));
    
    // Add loading states for better UX
    window.addEventListener('load', function() {
        document.body.classList.add('loaded');
        
        // Hide loading screen if exists
        const loadingScreen = document.querySelector('.loading-screen');
        if (loadingScreen) {
            loadingScreen.style.opacity = '0';
            setTimeout(() => {
                loadingScreen.remove();
            }, 300);
        }
    });
    
    // Console welcome message
    console.log(`
    🎉 Welcome to Ghana Statistical Services - Upper West Region Website!
    
    🇬🇭 This website provides comprehensive statistical information for the Upper West Region of Ghana.
    
    📊 Features:
    - Interactive statistics dashboard
    - Real-time data visualization
    - Publication downloads
    - Contact form
    - Responsive design
    
    🔧 Built with:
    - HTML5, CSS3, JavaScript
    - Bootstrap 5
    - Chart.js
    - Font Awesome
    
    📞 For support: upperwest@gss.gov.gh
    `);
});

// Utility functions
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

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

// Export functions for potential external use
window.GSSWebsite = {
    showNotification,
    formatNumber,
    debounce
};
