class AuthManager {
    constructor() {
        this.currentUser = null;
        this.tokenKey = 'novaai_token';
        this.userKey = 'novaai_user';
        this.init();
    }

    init() {
        if (window.location.pathname.includes('chat.html')) {
            this.checkAuth();
        }
        
        const token = localStorage.getItem(this.tokenKey);
        const user = localStorage.getItem(this.userKey);
        
        if (token && user) {
            this.currentUser = JSON.parse(user);
            this.validateToken(token);
        }
    }

    async validateToken(token) {
        try {
            const response = await fetch('/api/auth/validate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.currentUser = data.user;
                return true;
            } else {
                this.logout();
                return false;
            }
        } catch (error) {
            console.error('Erro ao validar token:', error);
            this.logout();
            return false;
        }
    }

    async verifyAccess() {
        const accessKey = document.getElementById('accessKey').value.trim();
        
        if (!accessKey) {
            this.showMessage('Por favor, digite sua chave de acesso', 'error');
            return;
        }

        window.app?.showLoading('Verificando acesso...');

        try {
            const response = await fetch('/api/auth/verify', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ accessKey })
            });

            const data = await response.json();

            if (response.ok && data.valid) {
                localStorage.setItem(this.tokenKey, data.token);
                localStorage.setItem(this.userKey, JSON.stringify(data.user));
                window.app?.showNotification('Acesso concedido!', 'success');
                setTimeout(() => {
                    window.location.href = 'chat.html';
                }, 1000);
            } else {
                this.showMessage(data.message || 'Chave de acesso inválida', 'error');
            }
        } catch (error) {
            console.error('Erro ao verificar acesso:', error);
            this.showMessage('Erro ao conectar com o servidor', 'error');
        } finally {
            window.app?.hideLoading();
        }
    }

    checkAuth() {
        const token = localStorage.getItem(this.tokenKey);
        if (!token) {
            window.location.href = 'index.html';
            return;
        }

        this.validateToken(token).then(valid => {
            if (!valid) {
                window.location.href = 'index.html';
            }
        });
    }

    logout() {
        localStorage.removeItem(this.tokenKey);
        localStorage.removeItem(this.userKey);
        this.currentUser = null;
        window.app?.showNotification('Sessão encerrada', 'info');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }

    showMessage(message, type = 'info') {
        if (window.app) {
            window.app.showNotification(message, type);
        } else {
            alert(message);
        }
    }
}

// Funções globais para os botões HTML
function verifyAccess() {
    const auth = new AuthManager();
    auth.verifyAccess();
}

function showPayment() {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('paymentForm').style.display = 'block';
}

function showLogin() {
    document.getElementById('paymentForm').style.display = 'none';
    document.getElementById('loginForm').style.display = 'block';
}

// Inicializar auth manager quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
    window.authManager = new AuthManager();
    
    // Configurar logout no chat
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            window.authManager.logout();
        });
    }

    // Enter para submeter acesso
    const accessKeyInput = document.getElementById('accessKey');
    if (accessKeyInput) {
        accessKeyInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                verifyAccess();
            }
        });
    }
});