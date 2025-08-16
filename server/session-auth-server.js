import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';

const app = express();
const PORT = process.env.AUTH_PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

app.use(cors({
    origin: ['http://localhost:3000', 'http://yamanik-psyd:3000', 'http://yamanik-psyd', 'http://localhost:7860'],
    credentials: true
}));
app.use(express.json());

const users = new Map();
const defaultUsername = 'admin';
const defaultPassword = 'admin123';

users.set(defaultUsername, {
    username: defaultUsername,
    password: defaultPassword,
    role: 'admin'
});

const activeSessions = new Set();

app.post('/api/v1/auth', async (req, res) => {
    console.log('🔐 AUTH REQUEST:', req.body);
    
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }

        const user = users.get(username);
        if (!user || password !== user.password) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
        activeSessions.add(token);

        res.cookie('auth_token', token, {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000
        });

        console.log('✅ LOGIN SUCCESS for user:', username);
        res.json({ success: true, token, user: { username: user.username, role: user.role } });

    } catch (error) {
        console.error('❌ AUTH ERROR:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.get('/api/v1/verify', (req, res) => {
    console.log('🔍 VERIFY REQUEST RECEIVED');
    console.log('Headers:', JSON.stringify(req.headers, null, 2));
    
    try {
        let token = null;
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.split(' ')[1];
            console.log('📝 Token from Authorization header:', token);
        }

        if (!token && req.headers.cookie) {
            console.log('🍪 Raw cookie header:', req.headers.cookie);
            const cookies = req.headers.cookie.split(';');
            for (let cookie of cookies) {
                const [name, value] = cookie.trim().split('=');
                if (name === 'auth_token') {
                    token = value;
                    console.log('📝 Token from cookie:', token);
                    break;
                }
            }
        }

        if (!token) {
            console.log('❌ NO TOKEN FOUND');
            return res.status(401).json({ error: 'No token provided' });
        }

        if (!activeSessions.has(token)) {
            console.log('❌ SESSION NOT FOUND');
            return res.status(401).json({ error: 'Session expired' });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        console.log('✅ TOKEN VERIFIED for user:', decoded.username);
        res.status(200).json({ valid: true, user: decoded });

    } catch (error) {
        console.log('❌ VERIFY FAILED:', error.message);
        res.status(401).json({ error: 'Invalid token' });
    }
});

app.get('/health', (req, res) => {
    res.json({ status: 'OK' });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log('🚀 Auth server running on port', PORT);
    console.log('👤 Default credentials: admin / admin123');
    console.log('🔍 Debug logging enabled');
});
