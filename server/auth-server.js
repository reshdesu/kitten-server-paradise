// Session-based authentication server for Stable Diffusion WebUI
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const app = express();
const PORT = process.env.AUTH_PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';
const WEBUI_URL = process.env.WEBUI_URL || 'http://localhost:7860';

// Middleware
app.use(cors({
    origin: ['http://localhost:3000', 'http://yamanik-psyd:3000', 'http://yamanik-psyd', 'http://localhost:7860'],
    credentials: true // Important: Allow cookies
}));
app.use(express.json());

// Simple user store (use a database in production)
const users = new Map();

// Default admin user (change these credentials!)
const defaultUsername = process.env.ADMIN_USERNAME || 'admin';
const defaultPassword = process.env.ADMIN_PASSWORD || 'admin123';

// Initialize default user (plain text for development - hash in production!)
users.set(defaultUsername, {
    username: defaultUsername,
    password: defaultPassword, // Hash this in production!
    role: 'admin'
});

console.log(`Default user created: ${defaultUsername}`);

// Store active sessions
const activeSessions = new Set();

// Authentication endpoint
app.post('/api/v1/auth', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ 
                error: 'Username and password are required' 
            });
        }

        const user = users.get(username);
        if (!user) {
            return res.status(401).json({ 
                error: 'Invalid credentials' 
            });
        }

        // Simple password comparison (use bcrypt.compare in production!)
        if (password !== user.password) {
            return res.status(401).json({ 
                error: 'Invalid credentials' 
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { 
                username: user.username, 
                role: user.role 
            },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        // Store session
        activeSessions.add(token);

        // Set HTTP-only cookie
        res.cookie('auth_token', token, {
            httpOnly: true,
            secure: false, // Set to true in production with HTTPS
            sameSite: 'lax',
            maxAge: 24 * 60 * 60 * 1000 // 24 hours
        });

        res.json({
            success: true,
            token, // Still return token for localStorage (optional)
            user: {
                username: user.username,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Authentication error:', error);
        res.status(500).json({ 
            error: 'Internal server error' 
        });
    }
});

// Verify token endpoint (used by Nginx auth_request)
app.get('/api/v1/verify', (req, res) => {
    try {
        // Check Authorization header first
        let token = null;
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.split(' ')[1];
        }

        // If no Authorization header, check cookie
        if (!token && req.headers.cookie) {
            const cookies = req.headers.cookie.split(';');
            for (let cookie of cookies) {
                const [name, value] = cookie.trim().split('=');
                if (name === 'auth_token') {
                    token = value;
                    break;
                }
            }
        }

        if (!token) {
            return res.status(401).json({ error: 'No token provided' });
        }

        // Check if session is active
        if (!activeSessions.has(token)) {
            return res.status(401).json({ error: 'Session expired' });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        res.status(200).json({ 
            valid: true, 
            user: decoded 
        });

    } catch (error) {
        res.status(401).json({ 
            error: 'Invalid token' 
        });
    }
});

// Logout endpoint
app.post('/api/v1/logout', (req, res) => {
    try {
        // Get token from cookie or header
        let token = null;
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.split(' ')[1];
        }

        if (!token && req.headers.cookie) {
            const cookies = req.headers.cookie.split(';');
            for (let cookie of cookies) {
                const [name, value] = cookie.trim().split('=');
                if (name === 'auth_token') {
                    token = value;
                    break;
                }
            }
        }

        if (token) {
            activeSessions.delete(token);
        }

        // Clear cookie
        res.clearCookie('auth_token');
        res.json({ success: true, message: 'Logged out successfully' });

    } catch (error) {
        res.status(500).json({ error: 'Logout failed' });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Authentication server running on port ${PORT}`);
    console.log(`WebUI URL configured: ${WEBUI_URL}`);
    console.log(`Default credentials: ${defaultUsername} / ${defaultPassword}`);
    console.log('Using session-based authentication with cookies');
});

export default app;