# 🌈 Kitten Server Paradise 🐱

A colorful, rainbow-themed home server dashboard with adorable kitten aesthetics! This project provides a unified authentication system for managing multiple self-hosted services with a delightfully cute interface.

> Transform your boring server management into a magical kitten wonderland! 🐾✨

## 🎯 Motivation

This project was born out of a practical need for **home server management**. When you're running multiple self-hosted services (Stable Diffusion, Immich, Plex, Jellyfin, etc.), you often face these challenges:

- 🔐 **Authentication chaos** - Every service has its own login system
- 🖥️ **Scattered interfaces** - Jumping between different UIs and ports
- 📊 **No central overview** - Hard to see which services are running
- 🔗 **Bookmark mess** - Managing dozens of localhost URLs

**Kitten Server Paradise solves this by:**
- Providing **unified authentication** for all your home server services
- Creating a **single, beautiful dashboard** to access everything
- Adding **health monitoring** so you know what's running
- Making server management **delightful** instead of tedious

**Technical considerations:**
- Uses **Supabase PostgreSQL** for reliable, cloud-hosted database with **IPv4 compatibility** for home server environments
- Designed for home networks where IPv6 might not be fully supported
- **Cost-effective**: Runs on Supabase's free tier for most home server setups (up to 500MB database, 2GB bandwidth)

**💰 Running Costs:**
- **Free tier**: $0/month (perfect for home servers with moderate usage)
- **Pro tier**: $25/month (only needed for heavy usage: >500MB DB or >2GB bandwidth)
- Your home server hardware and electricity are your main costs - this dashboard adds virtually nothing! 

Why make it cute? Because if you're going to look at a dashboard every day, it might as well spark joy! 🌈

## ✨ Features

- 🐱 **Kitten-themed UI** with rainbow animations
- 🌈 **Dynamic rainbow backgrounds** that shift colors
- 🏠 **Multi-service management** - Add any home server service
- 🔐 **Unified authentication** - One login for all services  
- 💖 **Pink & pastel color scheme** throughout
- 🎨 **Configurable services** via JSON configuration
- 🏥 **Health monitoring** for all services
- 📱 **Responsive design** that works on all devices
- 👁️ **Show/hide password toggle** on login form
- 🗂️ **New tab navigation** - Services open in new tabs

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ (installed via NVM recommended)
- pnpm (preferred package manager)
- Supabase account (free tier works great!)
- nginx (for production deployment with SSL)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/kitten-server-paradise.git
   cd kitten-server-paradise
   ```

2. **Install dependencies**
   ```bash
   # Frontend
   pnpm install
   
   # Backend
   cd server
   pnpm install
   cd ..
   ```

3. **Set up Supabase Database**
   - Create a new project at [supabase.com](https://supabase.com)
   - Go to Settings → Database
   - Copy your connection string

4. **Configure environment**
   
   **Frontend configuration:**
   ```bash
   cp .env.example .env.local
   ```
   
   **Backend configuration:**
   ```bash
   cp server/.env.example server/.env
   ```
   
   Edit `server/.env` with your settings:
   ```env
   # Supabase Database
   DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres
   
   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-256-bits
   REFRESH_SECRET=your-super-secret-refresh-key-256-bits
   
   # Admin User (Change immediately)
   ADMIN_USERNAME=your-admin-username
   ADMIN_PASSWORD=your-secure-password-with-special-chars
   ADMIN_EMAIL=admin@your-domain.com
   
   # Server Configuration
   AUTH_PORT=3001
   NODE_ENV=development
   CORS_ORIGINS=http://localhost:3000,http://localhost:7860
   ```
   
   The frontend `.env.local` is optional and mainly used for custom API URLs or development settings.

5. **Start the servers**
   ```bash
   # Start authentication server (in one terminal)
   cd server && pnpm start
   
   # Start frontend (in another terminal) 
   pnpm dev
   ```

6. **Access your dashboard**
   - Open http://localhost:3000
   - Login with your admin credentials
   - Enjoy your kitten paradise! 🎉

## 🐾 Adding Services

Services are configured in `server/services-config.json`. Here's an example:

```json
{
  "services": [
    {
      "id": "my-service",
      "name": "My Awesome Service",
      "description": "Does awesome things",
      "url": "http://localhost:8080",
      "port": 8080,
      "icon": "🐱‍💻",
      "authType": "external",
      "category": "Other",
      "enabled": true,
      "healthCheck": {
        "type": "http",
        "endpoint": "http://localhost:8080/health"
      }
    }
  ]
}
```

### Service Configuration Options

- **authType**: 
  - `inherit` - Use system authentication
  - `external` - Service has its own auth
- **category**: `AI`, `Storage`, `Media`, `Other`
- **healthCheck**: 
  - `inherit` - Always shows online
  - `http` - Pings the endpoint URL

## 🎨 Customization

### Colors & Theme
The rainbow and pink theme can be customized in the React components. Look for:
- Rainbow gradients in `background` styles
- Pink color variables (`#ff6b9d`, `#fd79a8`, `#e84393`)
- Animation keyframes for rainbow effects

### Service Icons
Update the `icon` field in your service configuration with any emoji:
- 🐱‍🎨 (Artist Cat) 
- 🐱‍💻 (Tech Cat)
- 🐱‍🎭 (Theater Cat)
- 😽 (Kissing Cat)
- 🐱‍👤 (Ninja Cat)

## 🔧 Development

```bash
# Frontend development
pnpm dev

# Backend development  
cd server && pnpm start

# Build for production
pnpm build
pnpm start
```

## 🚀 Production Deployment

### Setting up systemd Services

For production deployment, you can run both frontend and backend as systemd services:

1. **Copy service files to systemd directory**
   ```bash
   sudo cp kitten-server-backend.service /etc/systemd/system/
   sudo cp kitten-server-frontend.service /etc/systemd/system/
   ```

2. **Enable and start services**
   ```bash
   # Reload systemd configuration
   sudo systemctl daemon-reload
   
   # Enable services to start on boot
   sudo systemctl enable kitten-server-backend
   sudo systemctl enable kitten-server-frontend
   
   # Start the services
   sudo systemctl start kitten-server-backend
   sudo systemctl start kitten-server-frontend
   ```

3. **Check service status**
   ```bash
   sudo systemctl status kitten-server-backend
   sudo systemctl status kitten-server-frontend
   ```

4. **View service logs**
   ```bash
   sudo journalctl -u kitten-server-backend -f
   sudo journalctl -u kitten-server-frontend -f
   ```

### Service Management Commands

```bash
# Stop services
sudo systemctl stop kitten-server-backend kitten-server-frontend

# Restart services
sudo systemctl restart kitten-server-backend kitten-server-frontend

# Disable services (won't start on boot)
sudo systemctl disable kitten-server-backend kitten-server-frontend
```

### nginx Configuration

For SSL and domain routing, configure nginx to proxy to your services:

- Frontend (Next.js): Port 3000
- Backend (Auth API): Port 3001
- Static files (`/_next/*`): Should be publicly accessible (no auth required)

Sample nginx location blocks:
```nginx
# API endpoints
location /api/v1/ {
    proxy_pass http://localhost:3001;
    # ... proxy headers
}

# Static Next.js files (no auth required)
location /_next/ {
    proxy_pass http://localhost:3000;
    # ... proxy headers
}

# Main application
location / {
    proxy_pass http://localhost:3000;
    # ... proxy headers
}
```

## 🏗️ Architecture

- **Frontend**: Next.js with TypeScript, rainbow CSS animations
- **Backend**: Express.js with JWT authentication + refresh tokens
- **Database**: Supabase PostgreSQL (cloud-hosted, scalable)
- **Authentication**: Secure JWT + refresh token system with bcrypt password hashing
- **Health Checks**: Configurable per-service monitoring
- **Security**: Rate limiting, helmet security headers, input validation

## 🎯 Pre-configured Services

The dashboard comes with several popular services ready to enable:

- **Stable Diffusion WebUI** (AI image generation)
- **Immich** (Photo management)  
- **Plex** (Media server)
- **Jellyfin** (Open source media server)
- **Portainer** (Docker management)

## 🗄️ Database Schema

The application uses **Supabase PostgreSQL** with three main tables:

### Users Table
Stores user account information and authentication data:

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'user',
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Key Features:**
- Auto-incrementing ID as primary key
- Unique username and email constraints
- Bcrypt password hashing (12 rounds)
- Role-based access (admin/user)
- Active/inactive user status
- Audit timestamps for login tracking

### Services Table
Manages the dashboard services configuration:

```sql
CREATE TABLE services (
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
);
```

**Key Features:**
- Unique service_id for internal referencing
- Configurable authentication types (inherit/external)
- Service categorization (AI, Storage, Media, Other)
- Health monitoring configuration
- Enable/disable functionality
- Audit timestamps

### User Sessions Table
Manages JWT token sessions and authentication state:

```sql
CREATE TABLE user_sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  session_token VARCHAR(500) UNIQUE NOT NULL,
  refresh_token VARCHAR(500) UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ip_address INET,
  user_agent TEXT
);
```

**Key Features:**
- Foreign key relationship with users table
- Secure token storage (JWT + refresh tokens)
- Session expiration tracking
- Activity monitoring with IP and user agent
- Automatic cleanup of expired sessions
- Cascade delete when user is removed

### Data Relationships
- **users** ↔ **user_sessions**: One-to-many (one user can have multiple active sessions)
- **services**: Independent table, no foreign key relationships (global service catalog)

### Automatic Setup
- Database tables are created automatically on first startup
- Default admin user is created from environment variables
- Services are loaded from `services-config.json` if table is empty
- Expired sessions are automatically cleaned up every hour

## 🔒 Security

- **Password Security**: Bcrypt hashing with 12 rounds
- **Token Security**: JWT + refresh token system with secure secrets
- **Rate Limiting**: Login attempt protection (5 attempts per 15 minutes)
- **Session Management**: Database-stored sessions with automatic cleanup
- **Headers Security**: Helmet middleware for security headers
- **Input Validation**: Joi schema validation for all inputs
- **Database Security**: Parameterized queries prevent SQL injection
- **Environment Variables**: All sensitive data in environment variables
- **CORS Configuration**: Configurable allowed origins

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes (keep it cute! 🐱)
4. Test thoroughly
5. Submit a pull request

## 📝 License

MIT License - Feel free to use this for your own kitten paradise!

## 👥 Authors

- **reshdesu** - Original concept, design, and development 🐱‍💻
- **Claude (Anthropic AI)** - Development assistance and code optimization 🤖

## 💖 Acknowledgments

- All the adorable kitten emojis 🐱
- Rainbow gradients that make everything better 🌈
- The concept that servers should be cute AND functional ✨

---

Made with 💖 and lots of 🌈 by reshdesu and Claude - turning server management into a kitten paradise!