const express = require('express');
const router = express.Router();
const fs = require('fs').promises;
const path = require('path');

const USERS_FILE = path.join(__dirname, 'users.json');

// Carregar usuários do arquivo JSON
async function loadUsers() {
    try {
        const data = await fs.readFile(USERS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        const initialUsers = {
            users: [],
            admin: {
                token: process.env.ADMIN_TOKEN || 'admin-master-key-2024',
                access: 'full'
            }
        };
        await saveUsers(initialUsers);
        return initialUsers;
    }
}

// Salvar usuários no arquivo JSON
async function saveUsers(users) {
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2));
}

// Gerar token de acesso
function generateToken() {
    return 'novaai_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// Verificar se token é válido e não expirou
function isTokenValid(user) {
    if (!user.tokenExpires) return false;
    return new Date(user.tokenExpires) > new Date();
}

// Verificar chave de acesso
router.post('/verify', async (req, res) => {
    try {
        const { accessKey } = req.body;
        const usersData = await loadUsers();

        // Verificar se é admin
        if (accessKey === usersData.admin.token) {
            return res.json({
                valid: true,
                token: usersData.admin.token,
                user: {
                    id: 'admin',
                    name: 'Administrador',
                    role: 'admin',
                    plan: 'admin'
                }
            });
        }

        // Verificar usuários normais
        const user = usersData.users.find(u => u.accessKey === accessKey && isTokenValid(u));
        
        if (user) {
            return res.json({
                valid: true,
                token: user.accessKey,
                user: {
                    id: user.id,
                    name: user.name || 'Usuário',
                    email: user.email,
                    role: 'user',
                    plan: 'premium',
                    expires: user.tokenExpires
                }
            });
        }

        res.status(401).json({
            valid: false,
            message: 'Chave de acesso inválida ou expirada'
        });

    } catch (error) {
        console.error('Erro ao verificar acesso:', error);
        res.status(500).json({ message: 'Erro interno do servidor' });
    }
});

// Validar token (para rotas protegidas)
router.post('/validate', async (req, res) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');
        
        if (!token) {
            return res.status(401).json({ valid: false });
        }

        const usersData = await loadUsers();

        // Verificar admin
        if (token === usersData.admin.token) {
            return res.json({
                valid: true,
                user: {
                    id: 'admin',
                    name: 'Administrador',
                    role: 'admin'
                }
            });
        }

        // Verificar usuário normal
        const user = usersData.users.find(u => u.accessKey === token && isTokenValid(u));
        
        if (user) {
            return res.json({
                valid: true,
                user: {
                    id: user.id,
                    name: user.name || 'Usuário',
                    email: user.email,
                    role: 'user'
                }
            });
        }

        res.status(401).json({ valid: false });

    } catch (error) {
        console.error('Erro ao validar token:', error);
        res.status(500).json({ valid: false });
    }
});

// Criar novo usuário (após pagamento)
router.post('/create-user', async (req, res) => {
    try {
        const { email, name, paymentId } = req.body;
        const usersData = await loadUsers();

        // Verificar se email já existe
        const existingUser = usersData.users.find(u => u.email === email);
        if (existingUser) {
            return res.status(400).json({ 
                success: false, 
                message: 'Usuário já existe com este email' 
            });
        }

        // Gerar datas
        const now = new Date();
        const expires = new Date(now);
        expires.setDate(expires.getDate() + 30); // 30 dias

        // Criar novo usuário
        const newUser = {
            id: 'user_' + Date.now(),
            email,
            name: name || email.split('@')[0],
            accessKey: generateToken(),
            tokenExpires: expires.toISOString(),
            paymentId,
            createdAt: now.toISOString(),
            status: 'active'
        };

        usersData.users.push(newUser);
        await saveUsers(usersData);

        res.json({
            success: true,
            user: newUser,
            message: 'Usuário criado com sucesso'
        });

    } catch (error) {
        console.error('Erro ao criar usuário:', error);
        res.status(500).json({ success: false, message: 'Erro ao criar usuário' });
    }
});

// Painel admin - Listar usuários
router.get('/admin/users', async (req, res) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');
        const usersData = await loadUsers();

        if (token !== usersData.admin.token) {
            return res.status(403).json({ message: 'Acesso negado' });
        }

        res.json({
            users: usersData.users.map(user => ({
                id: user.id,
                email: user.email,
                name: user.name,
                status: user.status,
                createdAt: user.createdAt,
                expires: user.tokenExpires,
                paymentId: user.paymentId
            }))
        });

    } catch (error) {
        console.error('Erro ao listar usuários:', error);
        res.status(500).json({ message: 'Erro interno' });
    }
});

// Atualizar usuário (admin)
router.put('/admin/users/:id', async (req, res) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');
        const usersData = await loadUsers();

        if (token !== usersData.admin.token) {
            return res.status(403).json({ message: 'Acesso negado' });
        }

        const userId = req.params.id;
        const userIndex = usersData.users.findIndex(u => u.id === userId);
        
        if (userIndex === -1) {
            return res.status(404).json({ message: 'Usuário não encontrado' });
        }

        // Atualizar usuário
        usersData.users[userIndex] = {
            ...usersData.users[userIndex],
            ...req.body,
            updatedAt: new Date().toISOString()
        };

        await saveUsers(usersData);

        res.json({
            success: true,
            user: usersData.users[userIndex]
        });

    } catch (error) {
        console.error('Erro ao atualizar usuário:', error);
        res.status(500).json({ message: 'Erro interno' });
    }
});

module.exports = router;