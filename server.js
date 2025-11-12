const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authController = require('./authController');
const paymentController = require('./paymentController');
const aiController = require('./aiController');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Rotas da API
app.use('/api/auth', authController);
app.use('/api/payment', paymentController);
app.use('/api/ai', aiController);

// Servir arquivos estáticos
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.get('/chat', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/chat.html'));
});

// Rota de saúde da API
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'online', 
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// Inicializar servidor
app.listen(PORT, () => {
    console.log(`🚀 NovaAI servidor rodando na porta ${PORT}`);
    console.log(`📁 Ambiente: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🌐 URL: http://localhost:${PORT}`);
});