module.exports = {
    // Configurações da aplicação
    app: {
        name: 'NovaAI',
        version: '1.0.0',
        port: process.env.PORT || 3000,
        env: process.env.NODE_ENV || 'development'
    },

    // Configurações de API
    api: {
        deepseek: {
            baseURL: process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com',
            apiKey: process.env.DEEPSEEK_API_KEY
        },
        openai: {
            apiKey: process.env.OPENAI_API_KEY
        },
        stripe: {
            secretKey: process.env.STRIPE_SECRET_KEY,
            webhookSecret: process.env.STRIPE_WEBHOOK_SECRET
        }
    },

    // Configurações de autenticação
    auth: {
        adminToken: process.env.ADMIN_TOKEN || 'admin-master-key-2024',
        tokenExpiryDays: 30
    },

    // Configurações de pagamento
    payment: {
        monthlyPrice: 2000, // em centavos (R$20,00)
        currency: 'brl',
        trialDays: 0
    }
};