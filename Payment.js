class PaymentManager {
    constructor() {
        this.stripe = null;
        this.elements = null;
        this.paymentElement = null;
        this.init();
    }

    async init() {
        if (document.getElementById('payment-element')) {
            await this.initializeStripe();
        }
    }

    async initializeStripe() {
        try {
            // Em produção, isso viria do backend
            const clientSecret = 'setup_client_secret_here';
            
            this.stripe = Stripe('pk_test_your_publishable_key_here');
            this.elements = this.stripe.elements({
                clientSecret,
                appearance: {
                    theme: 'stripe'
                }
            });

            this.paymentElement = this.elements.create('payment');
            this.paymentElement.mount('#payment-element');

        } catch (error) {
            console.error('Erro ao inicializar Stripe:', error);
            this.showMessage('Erro ao configurar pagamento', 'error');
        }
    }

    async processPayment() {
        const submitButton = document.getElementById('submit-payment');
        submitButton.disabled = true;
        submitButton.textContent = 'Processando...';

        window.app?.showLoading('Processando pagamento...');

        try {
            // Simular processamento de pagamento
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // Em produção, isso seria a chamada real do Stripe
            const { error } = await this.stripe.confirmPayment({
                elements: this.elements,
                confirmParams: {
                    return_url: `${window.location.origin}/payment-success.html`,
                },
            });

            if (error) {
                throw new Error(error.message);
            }

            window.app?.showNotification('Pagamento processado com sucesso!', 'success');
            
            // Simular criação de usuário
            await this.createUserAfterPayment();

        } catch (error) {
            console.error('Erro no pagamento:', error);
            this.showMessage(error.message || 'Erro ao processar pagamento', 'error');
            submitButton.disabled = false;
            submitButton.textContent = 'Pagar R$20,00';
        } finally {
            window.app?.hideLoading();
        }
    }

    async createUserAfterPayment() {
        try {
            // Simular criação de usuário após pagamento
            const mockUser = {
                email: 'usuario@exemplo.com',
                accessKey: 'novaai_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
            };

            window.app?.showNotification('Conta criada com sucesso! Redirecionando...', 'success');
            
            // Salvar e redirecionar
            localStorage.setItem('novaai_token', mockUser.accessKey);
            localStorage.setItem('novaai_user', JSON.stringify(mockUser));
            
            setTimeout(() => {
                window.location.href = 'chat.html';
            }, 2000);

        } catch (error) {
            console.error('Erro ao criar usuário:', error);
            this.showMessage('Pagamento processado, mas houve um erro ao criar sua conta. Entre em contato com o suporte.', 'warning');
        }
    }

    showMessage(message, type) {
        if (window.app) {
            window.app.showNotification(message, type);
        } else {
            alert(message);
        }
    }
}

// Inicializar gerenciador de pagamento
document.addEventListener('DOMContentLoaded', function() {
    window.paymentManager = new PaymentManager();
});