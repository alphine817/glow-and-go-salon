
'use strict';


const CONFIG = {
    ANIMATION: {
        DURATION: 800,
        STAGGER_DELAY: 100,
        THRESHOLD: 0.1
    },
    FORM: {
        MIN_DATE_OFFSET: 0,
        MAX_DATE_OFFSET: 90,
        PHONE_REGEX: /^[\d\s\-\+\(\)]{10,}$/,
        EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    API: {
        ENDPOINT: '/api/bookings',
        TIMEOUT: 5000
    },
    STORAGE: {
        PREFIX: 'glow_go_',
        BOOKINGS_KEY: 'bookings'
    }
};


const Utils = {
    /**
     * Debounce function for performance optimization
     * @param {Function} func - Function to debounce
     * @param {number} wait - Milliseconds to wait
     * @returns {Function} Debounced function
     */
    debounce: (func, wait = 300) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    /**
     * Throttle function for scroll events
     * @param {Function} func - Function to throttle
     * @param {number} limit - Milliseconds limit
     * @returns {Function} Throttled function
     */
    throttle: (func, limit = 100) => {
        let inThrottle;
        return function (...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },

    /**
     * Format date for display
     * @param {string} dateString - ISO date string
     * @returns {string} Formatted date
     */
    formatDate: (dateString) => {
        const options = {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        };
        return new Date(dateString).toLocaleDateString('en-US', options);
    },

    /**
     * Format currency
     * @param {number} amount - Amount to format
     * @returns {string} Formatted currency
     */
    formatCurrency: (amount) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    },

    /**
     * Generate unique ID
     * @returns {string} Unique identifier
     */
    generateId: () => {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    },

    /**
     * Sanitize HTML to prevent XSS
     * @param {string} str - String to sanitize
     * @returns {string} Sanitized string
     */
    sanitizeHtml: (str) => {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },

    /**
     * Check if element is in viewport
     * @param {Element} element - DOM element
     * @returns {boolean} Is in viewport
     */
    isInViewport: (element) => {
        const rect = element.getBoundingClientRect();
        return (
            rect.top >= 0 &&
            rect.left >= 0 &&
            rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
            rect.right <= (window.innerWidth || document.documentElement.clientWidth)
        );
    }
};


const State = {
    data: {
        currentSection: 'home',
        isMobileMenuOpen: false,
        isModalOpen: false,
        bookings: [],
        galleryFilter: 'all'
    },

    /**
     * Get state value
     * @param {string} key - State key
     * @returns {*} State value
     */
    get(key) {
        return this.data[key];
    },

    /**
     * Set state value
     * @param {string} key - State key
     * @param {*} value - New value
     */
    set(key, value) {
        this.data[key] = value;
        this.notify(key, value);
    },

    /**
     * Subscribe to state changes
     * @param {Function} callback - Callback function
     */
    subscribers: [],
    subscribe(callback) {
        this.subscribers.push(callback);
    },

    /**
     * Notify subscribers of state change
     */
    notify(key, value) {
        this.subscribers.forEach(cb => cb(key, value));
    }
};

const StorageManager = {
    /**
     * Save data to localStorage
     * @param {string} key - Storage key
     * @param {*} data - Data to store
     */
    save(key, data) {
        try {
            const serialized = JSON.stringify(data);
            localStorage.setItem(`${CONFIG.STORAGE.PREFIX}${key}`, serialized);
            return true;
        } catch (error) {
            console.error('Storage save error:', error);
            return false;
        }
    },

    /**
     * Load data from localStorage
     * @param {string} key - Storage key
     * @returns {*} Stored data or null
     */
    load(key) {
        try {
            const serialized = localStorage.getItem(`${CONFIG.STORAGE.PREFIX}${key}`);
            return serialized ? JSON.parse(serialized) : null;
        } catch (error) {
            console.error('Storage load error:', error);
            return null;
        }
    },

    /**
     * Remove data from localStorage
     * @param {string} key - Storage key
     */
    remove(key) {
        localStorage.removeItem(`${CONFIG.STORAGE.PREFIX}${key}`);
    }
};


const NotificationSystem = {
    container: null,

    init() {
        this.container = document.getElementById('toast-container');
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'toast-container';
            this.container.className = 'fixed top-4 right-4 z-[9999] space-y-3 pointer-events-none';
            document.body.appendChild(this.container);
        }
    },

    /**
     * Show toast notification
     * @param {string} title - Notification title
     * @param {string} message - Notification message
     * @param {string} type - Notification type (success, error, warning, info)
     * @param {number} duration - Display duration in ms
     */
    show(title, message, type = 'success', duration = 5000) {
        if (!this.container) this.init();

        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };

        const colors = {
            success: 'border-l-4 border-green-500',
            error: 'border-l-4 border-red-500',
            warning: 'border-l-4 border-yellow-500',
            info: 'border-l-4 border-blue-500'
        };

        const toast = document.createElement('div');
        toast.className = `toast bg-white rounded-lg shadow-xl p-4 max-w-sm w-full pointer-events-auto ${colors[type]}`;
        toast.setAttribute('role', 'alert');
        toast.setAttribute('aria-live', 'polite');

        toast.innerHTML = `
      <div class="flex items-start gap-3">
        <i class="fas ${icons[type]} text-${type === 'success' ? 'green' : type === 'error' ? 'red' : type === 'warning' ? 'yellow' : 'blue'}-500 mt-0.5 text-lg"></i>
        <div class="flex-1">
          <h4 class="font-semibold text-neutral-900 text-sm">${Utils.sanitizeHtml(title)}</h4>
          <p class="text-neutral-600 text-sm mt-1 leading-relaxed">${Utils.sanitizeHtml(message)}</p>
        </div>
        <button onclick="this.parentElement.parentElement.remove()" 
                class="text-neutral-400 hover:text-neutral-600 transition-colors"
                aria-label="Close notification">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `;

        this.container.appendChild(toast);


        if (duration > 0) {
            setTimeout(() => {
                toast.classList.add('hiding');
                setTimeout(() => toast.remove(), 300);
            }, duration);
        }

        return toast;
    }
};


const ModalSystem = {
    container: null,
    content: null,
    previousActiveElement: null,

    init() {
        this.container = document.getElementById('modal-container');
        this.content = document.getElementById('modal-content');

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && State.get('isModalOpen')) {
                this.close();
            }
        });
    },

    /**
     * Open modal with content
     * @param {string} title - Modal title
     * @param {string} content - HTML content
     */
    open(title, content) {
        if (!this.container) this.init();

        this.previousActiveElement = document.activeElement;

        this.content.innerHTML = `
      <div class="p-6 border-b border-neutral-200 flex justify-between items-center">
        <h3 id="modal-title" class="font-serif text-xl font-bold text-neutral-900">${Utils.sanitizeHtml(title)}</h3>
        <button onclick="ModalSystem.close()" 
                class="text-neutral-400 hover:text-neutral-600 transition-colors p-2 rounded-lg hover:bg-neutral-100"
                aria-label="Close modal">
          <i class="fas fa-times text-lg"></i>
        </button>
      </div>
      <div class="p-6">
        ${content}
      </div>
    `;

        this.container.classList.remove('hidden');

        void this.container.offsetWidth;
        this.container.classList.add('active');
        State.set('isModalOpen', true);


        setTimeout(() => {
            const focusable = this.content.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
            if (focusable) focusable.focus();
        }, 100);


        document.body.style.overflow = 'hidden';
    },

    close() {
        if (!this.container) return;

        this.container.classList.remove('active');
        setTimeout(() => {
            this.container.classList.add('hidden');
            this.content.innerHTML = '';
            State.set('isModalOpen', false);
            document.body.style.overflow = '';

            if (this.previousActiveElement) {
                this.previousActiveElement.focus();
            }
        }, 300);
    }
};


const FormHandler = {
    form: null,
    submitBtn: null,

    init() {
        this.form = document.getElementById('booking-form');
        if (!this.form) return;

        this.submitBtn = document.getElementById('submit-booking');

        const dateInput = document.getElementById('booking-date');
        if (dateInput) {
            const today = new Date().toISOString().split('T')[0];
            dateInput.setAttribute('min', today);
        }

        this.form.querySelectorAll('input, select, textarea').forEach(field => {
            field.addEventListener('blur', () => this.validateField(field));
            field.addEventListener('input', () => this.clearError(field));
        });

        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    },

    /**
     * Validate individual field
     * @param {Element} field - Form field
     * @returns {boolean} Is valid
     */
    validateField(field) {
        const formGroup = field.closest('.form-group');
        let isValid = true;
        let message = '';

        if (field.required && !field.value.trim()) {
            isValid = false;
            message = 'This field is required';
        }

        switch (field.type) {
            case 'email':
                if (field.value && !CONFIG.FORM.EMAIL_REGEX.test(field.value)) {
                    isValid = false;
                    message = 'Please enter a valid email address';
                }
                break;
            case 'tel':
                if (field.value && !CONFIG.FORM.PHONE_REGEX.test(field.value)) {
                    isValid = false;
                    message = 'Please enter a valid phone number';
                }
                break;
            case 'date':
                if (field.value) {
                    const selected = new Date(field.value);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    if (selected < today) {
                        isValid = false;
                        message = 'Please select a future date';
                    }
                }
                break;
        }

        if (!isValid) {
            formGroup.classList.add('has-error');
            const errorEl = formGroup.querySelector('.error-message');
            if (errorEl) errorEl.textContent = message;
        } else {
            formGroup.classList.remove('has-error');
        }

        return isValid;
    },

    /**
     * Clear error state
     * @param {Element} field - Form field
     */
    clearError(field) {
        const formGroup = field.closest('.form-group');
        formGroup.classList.remove('has-error');
    },

    /**
     * Validate entire form
     * @returns {boolean} Is valid
     */
    validateForm() {
        let isValid = true;
        this.form.querySelectorAll('input, select, textarea').forEach(field => {
            if (field.required && !this.validateField(field)) {
                isValid = false;
            }
        });
        return isValid;
    },

    /**
     * Handle form submission
     * @param {Event} e - Submit event
     */
    async handleSubmit(e) {
        e.preventDefault();

        if (!this.validateForm()) {
            NotificationSystem.show('Validation Error', 'Please correct the errors in the form.', 'error');
            return;
        }

        const formData = new FormData(this.form);
        const data = Object.fromEntries(formData.entries());

        data.id = Utils.generateId();
        data.createdAt = new Date().toISOString();
        data.status = 'pending';

        const originalText = this.submitBtn.innerHTML;
        this.submitBtn.disabled = true;
        this.submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';

        try {

            await new Promise(resolve => setTimeout(resolve, 1500));

            const bookings = StorageManager.load(CONFIG.STORAGE.BOOKINGS_KEY) || [];
            bookings.push(data);
            StorageManager.save(CONFIG.STORAGE.BOOKINGS_KEY, bookings);

            this.form.reset();
            NotificationSystem.show(
                'Booking Confirmed!',
                `Thank you ${data.name}! Your appointment for ${this.getServiceName(data.service)} on ${Utils.formatDate(data.date)} at ${data.time} has been requested. We'll contact you shortly to confirm.`,
                'success',
                8000
            );

        } catch (error) {
            console.error('Booking error:', error);
            NotificationSystem.show('Error', 'Something went wrong. Please try again or contact us directly.', 'error');
        } finally {
            this.submitBtn.disabled = false;
            this.submitBtn.innerHTML = originalText;
        }
    },

    /**
     * Get service display name
     * @param {string} value - Service value
     * @returns {string} Display name
     */
    getServiceName(value) {
        const services = {
            hair: 'Hair Styling',
            spa: 'Spa Treatment',
            nails: 'Nail Artistry',
            makeup: 'Makeup Artistry',
            skincare: 'Advanced Skin Care',
            bridal: 'Bridal Package'
        };
        return services[value] || value;
    }
};


const NavigationController = {
    navbar: null,
    mobileMenu: null,
    mobileMenuBtn: null,
    menuIcon: null,

    init() {
        this.navbar = document.getElementById('navbar');
        this.mobileMenu = document.getElementById('mobile-menu');
        this.mobileMenuBtn = document.getElementById('mobile-menu-btn');
        this.menuIcon = document.getElementById('menu-icon');

        window.addEventListener('scroll', Utils.throttle(() => this.handleScroll(), 100));

        if (this.mobileMenuBtn) {
            this.mobileMenuBtn.addEventListener('click', () => this.toggleMobileMenu());
        }

        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => this.handleAnchorClick(e));
        });

        window.addEventListener('resize', Utils.debounce(() => {
            if (window.innerWidth >= 1024 && State.get('isMobileMenuOpen')) {
                this.closeMobileMenu();
            }
        }, 250));
    },

    handleScroll() {
        const scrolled = window.scrollY > 50;
        this.navbar.classList.toggle('glass-effect', scrolled);
        this.navbar.classList.toggle('shadow-md', scrolled);
        this.navbar.classList.toggle('py-2', scrolled);
        this.navbar.classList.toggle('py-4', !scrolled);
    },

    toggleMobileMenu() {
        const isOpen = State.get('isMobileMenuOpen');
        if (isOpen) {
            this.closeMobileMenu();
        } else {
            this.openMobileMenu();
        }
    },

    openMobileMenu() {
        this.mobileMenu.classList.remove('hidden');
        this.menuIcon.classList.remove('fa-bars');
        this.menuIcon.classList.add('fa-times');
        this.mobileMenuBtn.setAttribute('aria-expanded', 'true');
        State.set('isMobileMenuOpen', true);
        document.body.style.overflow = 'hidden';
    },

    closeMobileMenu() {
        this.mobileMenu.classList.add('hidden');
        this.menuIcon.classList.remove('fa-times');
        this.menuIcon.classList.add('fa-bars');
        this.mobileMenuBtn.setAttribute('aria-expanded', 'false');
        State.set('isMobileMenuOpen', false);
        document.body.style.overflow = '';
    },

    /**
     * Handle anchor link clicks
     * @param {Event} e - Click event
     */
    handleAnchorClick(e) {
        e.preventDefault();
        const targetId = e.currentTarget.getAttribute('href');
        const target = document.querySelector(targetId);

        if (target) {
            const offset = this.navbar.offsetHeight + 20;
            const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - offset;

            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });

            document.querySelectorAll('.nav-link').forEach(link => {
                link.classList.remove('text-primary-300');
                link.classList.remove('active');
            });
            e.currentTarget.classList.add('text-primary-300');
            e.currentTarget.classList.add('active');

            if (State.get('isMobileMenuOpen')) {
                this.closeMobileMenu();
            }
        }
    }
};
const ScrollRevealController = {
    observer: null,

    init() {
        const options = {
            root: null,
            rootMargin: '0px 0px -50px 0px',
            threshold: CONFIG.ANIMATION.THRESHOLD
        };

        this.observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                    this.observer.unobserve(entry.target);
                }
            });
        }, options);

        document.querySelectorAll('.scroll-reveal').forEach(el => {
            this.observer.observe(el);
        });
    }
};


const GalleryController = {
    /**
     * Filter gallery items
     * @param {string} category - Category to filter by
     */
    filter(category) {
        State.set('galleryFilter', category);

        document.querySelectorAll('.gallery-filter').forEach(btn => {
            const isActive = btn.dataset.filter === category;
            btn.classList.toggle('active', isActive);
            btn.classList.toggle('bg-primary-500', isActive);
            btn.classList.toggle('text-white', isActive);
            btn.classList.toggle('bg-white', !isActive);
            btn.classList.toggle('text-neutral-600', !isActive);
        });

        const items = document.querySelectorAll('.gallery-item');
        items.forEach(item => {
            const itemCategory = item.dataset.category;
            const shouldShow = category === 'all' || itemCategory === category;

            if (shouldShow) {
                item.style.display = 'block';
                setTimeout(() => {
                    item.style.opacity = '1';
                    item.style.transform = 'scale(1)';
                }, 50);
            } else {
                item.style.opacity = '0';
                item.style.transform = 'scale(0.8)';
                setTimeout(() => {
                    item.style.display = 'none';
                }, 300);
            }
        });
    },

    showFullGallery() {
        ModalSystem.open('Full Gallery', `
      <div class="text-center py-12">
        <i class="fas fa-images text-6xl text-primary-200 mb-4"></i>
        <p class="text-neutral-600">Full gallery page with categorized albums would open here.</p>
        <p class="text-sm text-neutral-400 mt-2">Featuring high-resolution images, before/after comparisons, and video testimonials.</p>
      </div>
    `);
    }
};


const ServiceDetails = {
    /**
     * Show service details modal
     * @param {string} serviceId - Service identifier
     */
    show(serviceId) {
        const services = {
            hair: {
                title: 'Hair Styling Services',
                content: `
          <div class="space-y-4">
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Women's Haircut & Style</span>
              <span class="font-bold text-primary-600">$45 - $85</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Men's Haircut</span>
              <span class="font-bold text-primary-600">$35 - $55</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Full Color</span>
              <span class="font-bold text-primary-600">$85 - $150</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Highlights/Balayage</span>
              <span class="font-bold text-primary-600">$120 - $250</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Keratin Treatment</span>
              <span class="font-bold text-primary-600">$200 - $350</span>
            </div>
            <div class="mt-6 p-4 bg-primary-50 rounded-lg">
              <p class="text-sm text-neutral-600"><i class="fas fa-info-circle text-primary-500 mr-2"></i>All services include consultation, shampoo, and styling. Prices vary based on hair length and complexity.</p>
            </div>
          </div>
        `
            },
            spa: {
                title: 'Spa Treatments',
                content: `
          <div class="space-y-4">
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Swedish Massage (60 min)</span>
              <span class="font-bold text-primary-600">$85</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Deep Tissue Massage (60 min)</span>
              <span class="font-bold text-primary-600">$95</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Hot Stone Therapy (90 min)</span>
              <span class="font-bold text-primary-600">$140</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Signature Facial</span>
              <span class="font-bold text-primary-600">$95 - $150</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Body Wrap Treatment</span>
              <span class="font-bold text-primary-600">$120</span>
            </div>
          </div>
        `
            },
            nails: {
                title: 'Nail Artistry',
                content: `
          <div class="space-y-4">
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Classic Manicure</span>
              <span class="font-bold text-primary-600">$35</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Gel Manicure</span>
              <span class="font-bold text-primary-600">$55</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Spa Pedicure</span>
              <span class="font-bold text-primary-600">$65</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Acrylic Full Set</span>
              <span class="font-bold text-primary-600">$75</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Custom Nail Art (per nail)</span>
              <span class="font-bold text-primary-600">$5 - $15</span>
            </div>
          </div>
        `
            },
            makeup: {
                title: 'Makeup Artistry',
                content: `
          <div class="space-y-4">
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Natural/Everyday Makeup</span>
              <span class="font-bold text-primary-600">$75</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Evening/Special Event</span>
              <span class="font-bold text-primary-600">$95</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Editorial/Photoshoot</span>
              <span class="font-bold text-primary-600">$150</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Bridal Makeup (includes trial)</span>
              <span class="font-bold text-primary-600">$250</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Makeup Lesson (2 hours)</span>
              <span class="font-bold text-primary-600">$180</span>
            </div>
          </div>
        `
            },
            skincare: {
                title: 'Advanced Skin Care',
                content: `
          <div class="space-y-4">
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Medical-Grade Facial</span>
              <span class="font-bold text-primary-600">$95 - $180</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Microdermabrasion</span>
              <span class="font-bold text-primary-600">$125</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Chemical Peel</span>
              <span class="font-bold text-primary-600">$150 - $300</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>LED Light Therapy</span>
              <span class="font-bold text-primary-600">$85</span>
            </div>
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Skin Consultation</span>
              <span class="font-bold text-primary-600">$50 (waived with treatment)</span>
            </div>
          </div>
        `
            },
            bridal: {
                title: 'Bridal Packages',
                content: `
          <div class="space-y-4">
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Essential Bridal Package</span>
              <span class="font-bold text-primary-600">$350</span>
            </div>
            <p class="text-sm text-neutral-500 -mt-2 mb-2">Hair, makeup, and manicure for bride</p>
            
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Deluxe Bridal Package</span>
              <span class="font-bold text-primary-600">$550</span>
            </div>
            <p class="text-sm text-neutral-500 -mt-2 mb-2">All services + trial session + spa treatment</p>
            
            <div class="flex justify-between items-center py-3 border-b border-neutral-100">
              <span>Ultimate Bridal Experience</span>
              <span class="font-bold text-primary-600">$850</span>
            </div>
            <p class="text-sm text-neutral-500 -mt-2 mb-2">Full package + 2 bridesmaids + champagne service</p>
            
            <div class="mt-6 p-4 bg-rose-50 rounded-lg">
              <p class="text-sm text-neutral-600"><i class="fas fa-gift text-rose-500 mr-2"></i>All packages include complimentary touch-up kit and bridal party discount vouchers.</p>
            </div>
          </div>
        `
            }
        };

        const service = services[serviceId];
        if (service) {
            ModalSystem.open(service.title, service.content);
        }
    }
};


const App = {
    init() {
        console.log('🌟 Glow & Go Salon v2.0.0 initialized');
        console.log('📚 University Level Implementation');
        console.log('✨ Features: Modular ES6+, Accessibility, Performance Optimized');

        this.removeLoadingScreen();

        NavigationController.init();
        ScrollRevealController.init();
        FormHandler.init();
        ModalSystem.init();
        NotificationSystem.init();

        const savedBookings = StorageManager.load(CONFIG.STORAGE.BOOKINGS_KEY);
        if (savedBookings) {
            State.set('bookings', savedBookings);
            console.log(`📋 Loaded ${savedBookings.length} saved bookings`);
        }

        this.setupKeyboardShortcuts();

        console.log('✅ Application ready');
    },

    removeLoadingScreen() {
        const loader = document.getElementById('loading-screen');
        if (loader) {
            window.addEventListener('load', () => {
                setTimeout(() => {
                    loader.classList.add('hidden');
                    setTimeout(() => loader.remove(), 500);
                }, 500);
            });
        }
    },

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {

            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                const searchInput = document.getElementById('searchInput');
                if (searchInput) {
                    e.preventDefault();
                    searchInput.focus();
                }
            }

            if ((e.ctrlKey || e.metaKey) && e.key === 'm') {
                e.preventDefault();
                NavigationController.toggleMobileMenu();
            }
        });
    }
};

window.showServiceDetails = (serviceId) => ServiceDetails.show(serviceId);

window.filterGallery = (category) => GalleryController.filter(category);
window.showGalleryModal = () => GalleryController.showFullGallery();

window.closeModal = () => ModalSystem.close();

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
} else {
    App.init();
}

window.GlowGo = { State, Utils, StorageManager, CONFIG };