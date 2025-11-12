// app.js - Arquivo principal do frontend da NovaAI
class NovaAIApp {
    constructor() {
        this.currentPage = this.getCurrentPage();
        this.init();
    }

    init() {
        this.setupServiceWorker();
        this.setupGlobalEventListeners();
        this.setupTheme();
        this.setupAnalytics();
        this.showAppVersion();
        this.setupErrorHandling();
    }

    getCurrentPage() {
        const path = window.location.pathname;
        if (path.includes('chat.html')) return 'chat';
        if (path.includes('payment')) return 'payment';
        return 'home';
    }

    setupServiceWorker() {
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js')
                    .then(registration => {
                        console.log('SW registered: ', registration);
                    })
                    .catch(registrationError => {
                        console.log('SW registration failed: ', registrationError);
                    });
            });
        }
    }

    setupGlobalEventListeners() {
        // Teclas de atalho globais
        document.addEventListener('keydown', (e) => {
            // Ctrl + / para focar na busca
            if (e.ctrlKey && e.key === '/') {
                e.preventDefault();
                this.focusSearch();
            }

            // Esc para limpar ou voltar
            if (e.key === 'Escape') {
                this.handleEscapeKey();
            }

            // Ctrl + K para novo chat (apenas no chat)
            if (e.ctrlKey && e.key === 'k') {
                e.preventDefault();
                if (this.currentPage === 'chat') {
                    window.aiChat?.newChat();
                }
            }
        });

        // Prevenir ações indesejadas
        document.addEventListener('contextmenu', (e) => {
            if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') {
                return;
            }
        });
    }

    setupTheme() {
        const savedTheme = localStorage.getItem('novaai_theme');
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        
        let theme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
        
        this.applyTheme(theme);
        
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!savedTheme) {
                this.applyTheme(e.matches ? 'dark' : 'light');
            }
        });
    }

    applyTheme(theme) {
        document.body.setAttribute('data-theme', theme);
        document.body.classList.toggle('dark-mode', theme === 'dark');
        localStorage.setItem('novaai_theme', theme);
        
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
            themeToggle.onclick = () => {
                this.applyTheme(theme === 'dark' ? 'light' : 'dark');
            };
        }
        
        this.updateThemeColor(theme);
    }

    updateThemeColor(theme) {
        const themeColor = theme === 'dark' ? '#0f172a' : '#2563eb';
        const metaThemeColor = document.querySelector('meta[name="theme-color"]');
        
        if (metaThemeColor) {
            metaThemeColor.setAttribute('content', themeColor);
        }
    }

    setupAnalytics() {
        this.trackPageView();
        this.trackUserEngagement();
    }

    trackPageView() {
        const pageData = {
            page: this.currentPage,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            language: navigator.language
        };
        
        console.log('Page View:', pageData);
    }

    trackUserEngagement() {
        let lastActivity = Date.now();
        
        const activities = ['mousemove', 'keydown', 'click', 'scroll'];
        
        activities.forEach(activity => {
            document.addEventListener(activity, () => {
                lastActivity = Date.now();
            });
        });
    }

    focusSearch() {
        if (this.currentPage === 'chat') {
            const messageInput = document.getElementById('messageInput');
            if (messageInput) {
                messageInput.focus();
                return;
            }
        }
        
        const firstInput = document.querySelector('input[type="text"], input[type="email"]');
        if (firstInput) {
            firstInput.focus();
        }
    }

    handleEscapeKey() {
        if (this.currentPage === 'chat') {
            const messageInput = document.getElementById('messageInput');
            if (messageInput && messageInput.value.trim() === '') {
                document.querySelector('.sidebar')?.classList.toggle('collapsed');
            } else {
                messageInput.value = '';
                window.aiChat?.autoResizeTextarea();
            }
        } else {
            this.closeModals();
        }
    }

    closeModals() {
        const modals = document.querySelectorAll('.modal, .dialog');
        modals.forEach(modal => {
            if (modal.style.display !== 'none') {
                modal.style.display = 'none';
            }
        });
    }

    showLoading(message = 'Carregando...') {
        this.hideLoading();
        
        const loadingEl = document.createElement('div');
        loadingEl.id = 'global-loading';
        loadingEl.innerHTML = `
            <div class="loading-overlay">
                <div class="loading-spinner"></div>
                <p>${message}</p>
            </div>
        `;
        
        document.body.appendChild(loadingEl);
    }

    hideLoading() {
        const loadingEl = document.getElementById('global-loading');
        if (loadingEl) {
            loadingEl.remove();
        }
    }

    showNotification(message, type = 'info', duration = 5000) {
        this.hideNotification();
        
        const notification = document.createElement('div');
        notification.id = 'global-notification';
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-message">${message}</span>
                <button class="notification-close" onclick="app.hideNotification()">×</button>
            </div>
        `;
        
        if (!document.querySelector('#notification-styles')) {
            const styles = document.createElement('style');
            styles.id = 'notification-styles';
            styles.textContent = `
                .notification {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: white;
                    border-left: 4px solid #2563eb;
                    border-radius: 8px;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                    z-index: 10000;
                    max-width: 400px;
                    animation: slideIn 0.3s ease;
                }
                
                [data-theme="dark"] .notification {
                    background: #1e293b;
                    color: white;
                }
                
                .notification-success { border-left-color: #10b981; }
                .notification-error { border-left-color: #ef4444; }
                .notification-warning { border-left-color: #f59e0b; }
                .notification-info { border-left-color: #2563eb; }
                
                .notification-content {
                    padding: 1rem;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }
                
                .notification-close {
                    background: none;
                    border: none;
                    font-size: 1.5rem;
                    cursor: pointer;
                    margin-left: 1rem;
                    color: inherit;
                }
                
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(styles);
        }
        
        document.body.appendChild(notification);
        
        if (duration > 0) {
            setTimeout(() => {
                this.hideNotification();
            }, duration);
        }
        
        return notification;
    }

    hideNotification() {
        const notification = document.getElementById('global-notification');
        if (notification) {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }
    }

    showAppVersion() {
        const version = '1.0.0';
        console.log(`%c NovaAI v${version}`, 'color: #2563eb; font-weight: bold; font-size: 16px;');
        
        const footer = document.querySelector('footer');
        if (footer && !footer.querySelector('.app-version')) {
            const versionEl = document.createElement('div');
            versionEl.className = 'app-version';
            versionEl.style.marginTop = '1rem';
            versionEl.style.fontSize = '0.8rem';
            versionEl.style.color = 'var(--text-secondary)';
            versionEl.textContent = `v${version}`;
            footer.appendChild(versionEl);
        }
    }

    formatDate(date) {
        return new Date(date).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    formatCurrency(amount, currency = 'BRL') {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: currency
        }).format(amount);
    }

    truncateText(text, maxLength = 100) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    setupErrorHandling() {
        window.addEventListener('error', (e) => {
            console.error('Erro global:', e.error);
            this.showNotification('Ocorreu um erro inesperado. Tente recarregar a página.', 'error');
        });

        window.addEventListener('unhandledrejection', (e) => {
            console.error('Promise rejeitada:', e.reason);
            this.showNotification('Erro na aplicação. Tente novamente.', 'error');
        });
    }

    debounce(func, wait) {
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

    throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
}

// Inicializar aplicação quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    window.app = new NovaAIApp();
    
    setTimeout(() => {
        document.body.classList.add('loaded');
    }, 100);
});

// Exportar para uso em módulos
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NovaAIApp;
}