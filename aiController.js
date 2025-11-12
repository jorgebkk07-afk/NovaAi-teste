const express = require('express');
const router = express.Router();
const { Configuration, OpenAIApi } = require('openai');

// Configurar OpenAI (DeepSeek pode ser usado via API compatível)
const configuration = new Configuration({
    apiKey: process.env.OPENAI_API_KEY || 'your_openai_api_key_here',
});

const openai = new OpenAIApi(configuration);

// Middleware para verificar autenticação
router.use(async (req, res, next) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');
        
        if (!token) {
            return res.status(401).json({ error: 'Token de acesso necessário' });
        }

        // Verificar token com auth controller
        const authResponse = await fetch(`http://localhost:${process.env.PORT || 3000}/api/auth/validate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (!authResponse.ok) {
            return res.status(401).json({ error: 'Token inválido ou expirado' });
        }

        next();
    } catch (error) {
        console.error('Erro na verificação de autenticação:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// Chat com IA
router.post('/chat', async (req, res) => {
    try {
        const { message, history = [] } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Mensagem é obrigatória' });
        }

        // Preparar histórico de conversa
        const messages = [
            {
                role: 'system',
                content: `Você é a NovaAI, uma assistente inteligente e criativa especializada em:
                
- Criação de infoprodutos (ebooks, cursos, templates)
- Desenvolvimento de sites e aplicativos
- Estratégias de marketing digital
- Geração de código (HTML, CSS, JavaScript, React, etc.)
- Planejamento de negócios e personas
- Automações e sistemas

Forneça respostas completas, práticas e acionáveis. Seja direta e útil, focando em soluções que possam ser implementadas imediatamente.

Formate suas respostas de forma clara, usando markdown quando apropriado para melhor legibilidade.`
            },
            ...history.slice(-6),
            { role: 'user', content: message }
        ];

        // Verificar se a API key está configurada
        if (!process.env.OPENAI_API_KEY && !process.env.DEEPSEEK_API_KEY) {
            // Modo de demonstração - retornar resposta simulada
            const demoResponses = [
                `Entendi sua solicitação sobre "${message}". Vou ajudar você a desenvolver isso! 

**Próximos passos:**
1. Defina o escopo principal
2. Estruture o conteúdo
3. Desenvolva o material
4. Planeje o lançamento

Posso te ajudar em qual dessas etapas?`,

                `Perfeito! Para implementar "${message}", recomendo:

**Tecnologias sugeridas:**
- Frontend: HTML5, CSS3, JavaScript
- Backend: Node.js ou PHP
- Banco de dados: MySQL ou MongoDB

**Próximas ações:**
1. Prototipagem da interface
2. Desenvolvimento das funcionalidades
3. Testes e otimizações

Qual parte você gostaria de focar primeiro?`,

                `Excelente ideia! Para sua estratégia de "${message}", sugiro:

**Plano de Ação:**
1. Pesquisa de mercado e personas
2. Conteúdo e posicionamento
3. Canais de distribuição
4. Métricas e otimização

**Ferramentas recomendadas:**
- Google Analytics
- Mailchimp
- Canva para designs

Vamos começar pela pesquisa de mercado?`
            ];

            const randomResponse = demoResponses[Math.floor(Math.random() * demoResponses.length)];
            
            // Simular delay de processamento
            await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
            
            return res.json({ response: randomResponse });
        }

        const completion = await openai.createChatCompletion({
            model: process.env.AI_MODEL || 'gpt-3.5-turbo',
            messages: messages,
            max_tokens: 2000,
            temperature: 0.7,
        });

        const response = completion.data.choices[0].message.content;

        res.json({ response });

    } catch (error) {
        console.error('Erro no chat com IA:', error);
        
        if (error.response?.status === 429) {
            return res.status(429).json({ error: 'Limite de requisições excedido. Tente novamente em alguns instantes.' });
        }
        
        if (error.response?.status === 401) {
            return res.status(500).json({ error: 'Erro de configuração da API da IA.' });
        }

        res.status(500).json({ error: 'Erro ao processar sua mensagem. Tente novamente.' });
    }
});

// Geração de código específico
router.post('/generate-code', async (req, res) => {
    try {
        const { description, language, requirements } = req.body;

        const prompt = `Gere código ${language} para: ${description}
        
Requisitos: ${requirements}

Forneça:
1. Código completo e funcional
2. Explicação breve do funcionamento
3. Instruções de uso
4. Possíveis extensões ou melhorias

Formate a resposta em markdown.`;

        const completion = await openai.createChatCompletion({
            model: process.env.AI_MODEL || 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 2500,
            temperature: 0.5,
        });

        const response = completion.data.choices[0].message.content;

        res.json({ code: response });

    } catch (error) {
        console.error('Erro ao gerar código:', error);
        res.status(500).json({ error: 'Erro ao gerar código' });
    }
});

// Criação de estrutura de infoproduto
router.post('/create-infoproduct', async (req, res) => {
    try {
        const { topic, audience, goals } = req.body;

        const prompt = `Crie a estrutura completa de um infoproduto sobre: ${topic}

Público-alvo: ${audience}
Objetivos: ${goals}

Forneça:
1. Título e subtítulo atraentes
2. Estrutura de módulos/capítulos
3. Conteúdo detalhado de cada seção
4. Exercícios ou atividades práticas
5. Estratégia de preço e lançamento
6. Material complementar (checklists, templates, etc.)`;

        const completion = await openai.createChatCompletion({
            model: process.env.AI_MODEL || 'gpt-3.5-turbo',
            messages: [{ role: 'user', content: prompt }],
            max_tokens: 3000,
            temperature: 0.7,
        });

        const response = completion.data.choices[0].message.content;

        res.json({ structure: response });

    } catch (error) {
        console.error('Erro ao criar infoproduto:', error);
        res.status(500).json({ error: 'Erro ao criar estrutura do infoproduto' });
    }
});

module.exports = router;