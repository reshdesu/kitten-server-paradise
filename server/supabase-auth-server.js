import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import pg from 'pg';
import dotenv from 'dotenv';
import Joi from 'joi';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.AUTH_PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';
const REFRESH_SECRET = process.env.REFRESH_SECRET || 'your-refresh-secret-key';

// Security middleware
app.use(helmet());

// Rate limiting
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: { error: 'Too many login attempts, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : ['http://localhost:3000', 'http://localhost:7860'],
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));

// Supabase PostgreSQL connection
const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

// Database initialization
const initializeDatabase = async () => {
  try {
    // Users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'user',
        is_active BOOLEAN DEFAULT true,
        last_login TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Services table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS services (
        id SERIAL PRIMARY KEY,
        service_id VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        url VARCHAR(500) NOT NULL,
        port INTEGER,
        icon VARCHAR(10),
        auth_type VARCHAR(20) DEFAULT 'external',
        category VARCHAR(50) DEFAULT 'Other',
        enabled BOOLEAN DEFAULT true,
        health_check_type VARCHAR(20) DEFAULT 'http',
        health_check_endpoint VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Sessions table for better session management
    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_sessions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        session_token VARCHAR(500) UNIQUE NOT NULL,
        refresh_token VARCHAR(500) UNIQUE,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ip_address INET,
        user_agent TEXT
      )
    `);

    // Create default admin user if not exists
    const adminExists = await pool.query('SELECT id FROM users WHERE username = $1', [process.env.ADMIN_USERNAME || 'admin']);
    
    if (adminExists.rows.length === 0) {
      const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 12);
      await pool.query(`
        INSERT INTO users (username, email, password_hash, role)
        VALUES ($1, $2, $3, $4)
      `, [
        process.env.ADMIN_USERNAME || 'admin',
        process.env.ADMIN_EMAIL || 'admin@kitten-paradise.local',
        hashedPassword,
        'admin'
      ]);
      console.log('🐱 Default admin user created');
    }

    // Load default services if table is empty
    const servicesCount = await pool.query('SELECT COUNT(*) FROM services');
    if (servicesCount.rows[0].count === '0') {
      await loadDefaultServices();
    }

    console.log('🗄️ Database initialized successfully');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
};

// Load default services from JSON config
const loadDefaultServices = async () => {
  try {
    const configPath = path.join(__dirname, 'services-config.json');
    if (fs.existsSync(configPath)) {
      const configData = fs.readFileSync(configPath, 'utf8');
      const config = JSON.parse(configData);
      
      for (const service of config.services) {
        await pool.query(`
          INSERT INTO services (service_id, name, description, url, port, icon, auth_type, category, enabled, health_check_type, health_check_endpoint)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          ON CONFLICT (service_id) DO NOTHING
        `, [
          service.id,
          service.name,
          service.description,
          service.url,
          service.port || null,
          service.icon,
          service.authType,
          service.category,
          service.enabled,
          service.healthCheck?.type || 'http',
          service.healthCheck?.endpoint || null
        ]);
      }
      console.log('🐾 Default services loaded');
    }
  } catch (error) {
    console.error('⚠️ Failed to load default services:', error);
  }
};

// Validation schemas
const loginSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  password: Joi.string().min(6).required()
});

const registerSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  email: Joi.string().email().optional(),
  password: Joi.string().min(8).pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\\$%\\^&\\*])')).required()
    .messages({
      'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character'
    })
});

// Helper functions
const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { 
      userId: user.id,
      username: user.username, 
      role: user.role 
    },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
  
  const refreshToken = jwt.sign(
    { userId: user.id, type: 'refresh' },
    REFRESH_SECRET,
    { expiresIn: '7d' }
  );
  
  return { accessToken, refreshToken };
};

const cleanupExpiredSessions = async () => {
  try {
    await pool.query('DELETE FROM user_sessions WHERE expires_at < NOW()');
  } catch (error) {
    console.error('Session cleanup failed:', error);
  }
};

// Authentication middleware
const authenticateToken = async (req, res, next) => {
  try {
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
    
    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }
    
    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Check if session exists and is active
    const sessionResult = await pool.query(`
      SELECT us.*, u.username, u.role, u.is_active 
      FROM user_sessions us 
      JOIN users u ON us.user_id = u.id 
      WHERE us.session_token = $1 AND us.expires_at > NOW() AND u.is_active = true
    `, [token]);
    
    if (sessionResult.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }
    
    // Update last activity
    await pool.query('UPDATE user_sessions SET last_activity = NOW() WHERE session_token = $1', [token]);
    
    req.user = {
      id: decoded.userId,
      username: decoded.username,
      role: decoded.role
    };
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Routes

// Login endpoint
app.post('/api/v1/auth/login', loginLimiter, async (req, res) => {
  try {
    const { error } = loginSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }
    
    const { username, password } = req.body;
    
    // Get user from database
    const userResult = await pool.query(`
      SELECT id, username, email, password_hash, role, is_active, last_login 
      FROM users 
      WHERE username = $1 AND is_active = true
    `, [username]);
    
    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const user = userResult.rows[0];
    
    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user);
    
    // Store session in database
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    await pool.query(`
      INSERT INTO user_sessions (user_id, session_token, refresh_token, expires_at, ip_address, user_agent)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [
      user.id,
      accessToken,
      refreshToken,
      expiresAt,
      req.ip,
      req.get('user-agent')
    ]);
    
    // Update last login
    await pool.query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);
    
    // Set HTTP-only cookie
    res.cookie('auth_token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    
    res.json({
      success: true,
      token: accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Token refresh endpoint
app.post('/api/v1/auth/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token required' });
    }
    
    // Verify refresh token
    const decoded = jwt.verify(refreshToken, REFRESH_SECRET);
    
    // Check if refresh token exists in database
    const sessionResult = await pool.query(`
      SELECT us.*, u.username, u.role, u.is_active 
      FROM user_sessions us 
      JOIN users u ON us.user_id = u.id 
      WHERE us.refresh_token = $1 AND us.expires_at > NOW() AND u.is_active = true
    `, [refreshToken]);
    
    if (sessionResult.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }
    
    const user = sessionResult.rows[0];
    
    // Generate new tokens
    const newTokens = generateTokens({
      id: user.user_id,
      username: user.username,
      role: user.role
    });
    
    // Update session with new tokens
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await pool.query(`
      UPDATE user_sessions 
      SET session_token = $1, refresh_token = $2, expires_at = $3, last_activity = NOW()
      WHERE refresh_token = $4
    `, [newTokens.accessToken, newTokens.refreshToken, expiresAt, refreshToken]);
    
    res.json({
      success: true,
      token: newTokens.accessToken,
      refreshToken: newTokens.refreshToken
    });
    
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({ error: 'Token refresh failed' });
  }
});

// Verify token endpoint
app.get('/api/v1/auth/verify', authenticateToken, (req, res) => {
  res.json({ 
    valid: true, 
    user: req.user 
  });
});

// Logout endpoint
app.post('/api/v1/auth/logout', async (req, res) => {
  try {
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
      await pool.query('DELETE FROM user_sessions WHERE session_token = $1', [token]);
    }
    
    res.clearCookie('auth_token');
    res.json({ success: true, message: 'Logged out successfully' });
    
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Logout failed' });
  }
});

// Get services list
app.get('/api/v1/services', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT service_id as id, name, description, url, port, icon, auth_type as "authType", 
             category, enabled, health_check_type, health_check_endpoint
      FROM services 
      WHERE enabled = true 
      ORDER BY category, name
    `);
    
    const services = result.rows.map(service => ({
      ...service,
      healthCheck: {
        type: service.health_check_type,
        endpoint: service.health_check_endpoint
      }
    }));
    
    res.json({ services });
  } catch (error) {
    console.error('Error fetching services:', error);
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

// Reload services from JSON config
app.post('/api/v1/services/reload', async (req, res) => {
  try {
    // Clear existing services
    await pool.query('DELETE FROM services');
    
    // Reload from config
    await loadDefaultServices();
    
    res.json({ message: 'Services reloaded successfully' });
  } catch (error) {
    console.error('Error reloading services:', error);
    res.status(500).json({ error: 'Failed to reload services' });
  }
});

// Admin routes
app.get('/api/v1/admin/services', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const result = await pool.query(`
      SELECT * FROM services ORDER BY category, name
    `);
    
    res.json({ services: result.rows });
  } catch (error) {
    console.error('Error fetching all services:', error);
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    database: 'connected'
  });
});

// Cleanup expired sessions every hour
setInterval(cleanupExpiredSessions, 60 * 60 * 1000);

// Initialize database and start server
initializeDatabase().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log('🌈🐱 Kitten Server Paradise Auth running on port', PORT);
    console.log('🔐 Using Supabase PostgreSQL database');
    console.log('✨ Ready to purr-tect your services!');
  });
});

export default app;