class AIChat {
    constructor() {
        this.conversationHistory = [];
        this.currentChatId = this.generateChatId();
        this.init();
    }

    init() {
        this.loadChatHistory();
        this.setupEventListeners();
        this.updateChatHistoryUI();
    }

    setupEventListeners() {
        const messageInput = document.getElementById('messageInput');
        const sendButton = document.getElementById('sendButton');

        if (messageInput && sendButton) {
            messageInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });

            messageInput.addEventListener('input', this.autoResizeTextarea.bind(this));

            const themeToggle = document.getElementById('themeToggle');
            if (themeToggle) {
                themeToggle.addEventListener('click', () => {
                    window.app?.toggleTheme?.();
                });
            }
        }
    }

    autoResizeTextarea() {
        const textarea = document.getElementById('messageInput');
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }

    async sendMessage() {
        const messageInput = document.getElementById('messageInput');
        const message = messageInput.value.trim();

        if (!message) return;

        this.addMessageToChat('user', message);
        messageInput.value = '';
        this.autoResizeTextarea();

        this.showTypingIndicator();

        try {
            const token = localStorage.getItem('novaai_token');
            
            // Simular resposta da IA
            await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
            
            const responses = [
                "Entendi sua solicitação! Vou ajudar você a criar um infoproduto completo. Primeiro, vamos definir o tema principal e o público-alvo. Que tal começarmos pelo título e estrutura dos módulos?",
                "Perfeito! Para desenvolver esse site, recomendo usar HTML5, CSS3 e JavaScript. Posso gerar o código base para você. Qual é o tipo de negócio para o qual você quer o site?",
                "Excelente ideia! Para sua estratégia de marketing, sugiro focar em conteúdo orgânico nas redes sociais e um funnel de vendas com email marketing. Posso criar um plano detalhado para você.",
                "Claro! Vou gerar o código que você precisa. Para melhor atendê-lo, poderia especificar qual funcionalidade exata você quer implementar?"
            ];
            
            const randomResponse = responses[Math.floor(Math.random() * responses.length)];
            
            this.removeTypingIndicator();
            this.addMessageToChat('assistant', randomResponse);

            this.saveToHistory(message, randomResponse);

        } catch (error) {
            console.error('Erro ao enviar mensagem:', error);
            this.removeTypingIndicator();
            this.addMessageToChat('assistant', 'Desculpe, ocorreu um erro. Tente novamente em alguns instantes.');
        }
    }

    addMessageToChat(role, content) {
        const messagesContainer = document.getElementById('messagesContainer');
        
        const welcomeMessage = messagesContainer.querySelector('.welcome-message');
        if (welcomeMessage && this.conversationHistory.length === 0) {
            welcomeMessage.style.display = 'none';
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        messageContent.textContent = content;

        messageDiv.appendChild(messageContent);
        messagesContainer.appendChild(messageDiv);

        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        this.conversationHistory.push({ role, content });
    }

    showTypingIndicator() {
        const messagesContainer = document.getElementById('messagesContainer');
        
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message assistant';
        typingDiv.id = 'typing-indicator';
        
        const typingContent = document.createElement('div');
        typingContent.className = 'message-content typing';
        typingContent.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
        
        typingDiv.appendChild(typingContent);
        messagesContainer.appendChild(typingDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    removeTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    saveToHistory(userMessage, aiResponse) {
        const chatHistory = JSON.parse(localStorage.getItem('novaai_chat_history') || '{}');
        
        if (!chatHistory[this.currentChatId]) {
            chatHistory[this.currentChatId] = {
                id: this.currentChatId,
                title: userMessage.substring(0, 50) + (userMessage.length > 50 ? '...' : ''),
                createdAt: new Date().toISOString(),
                messages: []
            };
        }

        chatHistory[this.currentChatId].messages.push(
            { role: 'user', content: userMessage },
            { role: 'assistant', content: aiResponse }
        );

        localStorage.setItem('novaai_chat_history', JSON.stringify(chatHistory));
        this.updateChatHistoryUI();
    }

    loadChatHistory() {
        const chatHistory = JSON.parse(localStorage.getItem('novaai_chat_history') || '{}');
        return chatHistory;
    }

    updateChatHistoryUI() {
        const chatHistory = this.loadChatHistory();
        const historyContainer = document.getElementById('chatHistory');
        
        if (!historyContainer) return;

        historyContainer.innerHTML = '';

        Object.values(chatHistory)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .forEach(chat => {
                const chatItem = document.createElement('div');
                chatItem.className = 'chat-history-item';
                chatItem.textContent = chat.title;
                chatItem.addEventListener('click', () => this.loadChat(chat.id));
                historyContainer.appendChild(chatItem);
            });
    }

    loadChat(chatId) {
        const chatHistory = this.loadChatHistory();
        const chat = chatHistory[chatId];
        
        if (chat) {
            this.currentChatId = chatId;
            this.conversationHistory = [...chat.messages];
            
            const messagesContainer = document.getElementById('messagesContainer');
            messagesContainer.innerHTML = '';
            
            chat.messages.forEach(msg => {
                this.addMessageToChat(msg.role, msg.content);
            });
        }
    }

    newChat() {
        this.currentChatId = this.generateChatId();
        this.conversationHistory = [];
        
        const messagesContainer = document.getElementById('messagesContainer');
        messagesContainer.innerHTML = `
            <div class="welcome-message">
                <h2>Olá! Sou a NovaAI</h2>
                <p>Como posso ajudar você hoje?</p>
                <div class="quick-actions">
                    <button class="quick-btn" onclick="quickAction('infoproduto')">Criar infoproduto</button>
                    <button class="quick-btn" onclick="quickAction('site')">Desenvolver site</button>
                    <button class="quick-btn" onclick="quickAction('marketing')">Estratégia de marketing</button>
                    <button class="quick-btn" onclick="quickAction('codigo')">Gerar código</button>
                </div>
            </div>
        `;
        
        window.app?.showNotification('Novo chat iniciado', 'info');
    }

    generateChatId() {
        return 'chat_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
}

// Funções globais
function sendMessage() {
    window.aiChat.sendMessage();
}

function newChat() {
    window.aiChat.newChat();
}

function quickAction(type) {
    const prompts = {
        infoproduto: "Quero criar um infoproduto sobre [tema]. Me ajude a desenvolver a estrutura, conteúdo e estratégia de vendas.",
        site: "Preciso desenvolver um site para [tipo de negócio]. Ajude-me com a estrutura, design e funcionalidades necessárias.",
        marketing: "Crie uma estratégia de marketing digital completa para [produto/serviço] incluindo funnel de vendas e automações.",
        codigo: "Preciso de código para [funcionalidade específica]. Gere o código completo com explicações."
    };

    const messageInput = document.getElementById('messageInput');
    messageInput.value = prompts[type];
    messageInput.focus();
    window.aiChat.autoResizeTextarea();
}

// Inicializar chat quando a página carregar
document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('chat.html')) {
        window.aiChat = new AIChat();
    }
});