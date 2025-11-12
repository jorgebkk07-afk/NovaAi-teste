const express = require('express');
const router = express.Router();

// Configuração do Stripe (em produção, use variáveis de ambiente)
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_your_secret_key_here');

// Criar sessão de pagamento
router.post('/create-checkout-session', async (req, res) => {
    try {
        const { email, name } = req.body;

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'brl',
                        product_data: {
                            name: 'NovaAI - Assinatura Mensal',
                            description: 'Acesso completo à IA criativa por 30 dias'
                        },
                        unit_amount: 2000, // R$20,00
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            success_url: `${process.env.BASE_URL || 'http://localhost:3000'}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.BASE_URL || 'http://localhost:3000'}/payment-cancel`,
            customer_email: email,
            metadata: {
                customer_name: name,
                product: 'novaai_subscription'
            }
        });

        res.json({ id: session.id });

    } catch (error) {
        console.error('Erro ao criar sessão de pagamento:', error);
        res.status(500).json({ error: 'Erro ao processar pagamento' });
    }
});

// Webhook para processar pagamentos bem-sucedidos
router.post('/webhook', express.raw({type: 'application/json'}), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
        event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        console.error('Webhook signature verification failed.', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the checkout.session.completed event
    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;

        // Criar usuário no sistema
        try {
            await createUserFromPayment(session);
            console.log('Usuário criado com sucesso:', session.customer_email);
        } catch (error) {
            console.error('Erro ao criar usuário:', error);
        }
    }

    res.json({received: true});
});

// Função para criar usuário a partir do pagamento
async function createUserFromPayment(session) {
    const response = await fetch(`http://localhost:${process.env.PORT || 3000}/api/auth/create-user`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: session.customer_email,
            name: session.metadata.customer_name,
            paymentId: session.id
        })
    });

    if (!response.ok) {
        throw new Error('Falha ao criar usuário');
    }

    return await response.json();
}

// Verificar status do pagamento
router.get('/session-status', async (req, res) => {
    const { session_id } = req.query;

    try {
        const session = await stripe.checkout.sessions.retrieve(session_id);

        res.json({
            status: session.status,
            customer_email: session.customer_email
        });
    } catch (error) {
        console.error('Erro ao verificar status:', error);
        res.status(500).json({ error: 'Erro ao verificar status' });
    }
});

// Rota simulada para desenvolvimento
router.post('/simulate-payment', async (req, res) => {
    try {
        const { email, name } = req.body;
        
        // Simular processamento de pagamento
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Criar usuário diretamente (para desenvolvimento)
        const createUserResponse = await fetch(`http://localhost:${process.env.PORT || 3000}/api/auth/create-user`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: email || 'usuario@exemplo.com',
                name: name || 'Usuário Teste',
                paymentId: 'simulated_payment_' + Date.now()
            })
        });

        if (createUserResponse.ok) {
            const userData = await createUserResponse.json();
            res.json({
                success: true,
                user: userData.user,
                message: 'Pagamento simulado com sucesso'
            });
        } else {
            throw new Error('Falha ao criar usuário');
        }

    } catch (error) {
        console.error('Erro no pagamento simulado:', error);
        res.status(500).json({ success: false, message: 'Erro no pagamento simulado' });
    }
});

module.exports = router;