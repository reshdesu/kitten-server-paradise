# 🧪 Testing Your Supabase Authentication

## Step 1: Configure your .env file

```bash
# Copy the example
cp .env.example .env
```

Then edit `.env` with your actual values:

```env
# Authentication Configuration
ADMIN_USERNAME=admin
ADMIN_PASSWORD=MySecurePassword123!
ADMIN_EMAIL=admin@yourdomain.com
JWT_SECRET=your-256-bit-secret-key-here-make-it-super-long-and-random
REFRESH_SECRET=your-256-bit-refresh-secret-different-from-jwt-secret

# Supabase Database Configuration
DATABASE_URL=postgresql://postgres.YOUR-PROJECT-REF:YOUR-PASSWORD@aws-0-us-west-1.pooler.supabase.com:6543/postgres

# Server Configuration  
AUTH_PORT=3001
WEBUI_URL=http://localhost:7860
NODE_ENV=development

# CORS Origins (comma-separated)
CORS_ORIGINS=http://localhost:3000,http://localhost:7860

# Frontend Configuration
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## Step 2: Find Your Supabase Connection String

1. Go to [supabase.com](https://supabase.com) → Your Project
2. Click **Settings** (gear icon) → **Database**
3. Scroll down to **Connection string**
4. Copy the **URI** format (not the other formats)
5. Replace `[YOUR-PASSWORD]` with your actual database password

Example connection string format:
```
postgresql://postgres.abcdefghijk:RealPassword123@aws-0-us-west-1.pooler.supabase.com:6543/postgres
```

## Step 3: Test the Setup

### Option A: Quick Test Script

Create a test file to verify database connection:

```bash
# In the server directory
cd server
node -e "
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ Database connection failed:', err.message);
  } else {
    console.log('✅ Database connected successfully!');
    console.log('🕐 Server time:', res.rows[0].now);
  }
  process.exit();
});
"
```

### Option B: Full Server Test

```bash
# Install dependencies
cd server
npm install

# Start the server
npm start
```

If successful, you should see:
```
🗄️ Database initialized successfully
🐱 Default admin user created
🐾 Default services loaded
🌈🐱 Kitten Server Paradise Auth running on port 3001
🔐 Using Supabase PostgreSQL database
✨ Ready to purr-tect your services!
```

### Option C: API Testing

Test the endpoints manually:

1. **Health Check:**
   ```bash
   curl http://localhost:3001/health
   ```

2. **Login Test:**
   ```bash
   curl -X POST http://localhost:3001/api/v1/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"admin","password":"MySecurePassword123!"}'
   ```

3. **Services Test:**
   ```bash
   curl http://localhost:3001/api/v1/services
   ```

## Step 4: Test the Frontend

```bash
# In the main directory
npm install
npm run dev
```

Then visit: http://localhost:3000

## Troubleshooting

### Common Issues:

1. **"Connection refused"**
   - Check your DATABASE_URL format
   - Verify Supabase project is running
   - Check if you're using the right password

2. **"Password authentication failed"**
   - Double-check your database password
   - Make sure there are no extra spaces in .env file

3. **"Too many connections"**
   - You might be using the direct connection instead of pooler
   - Use the pooler URL (contains "pooler.supabase.com")

4. **"relation does not exist"**
   - Tables will be created automatically on first run
   - Check server logs for table creation messages

### Debug Mode:

Add this to your .env for more detailed logs:
```env
NODE_ENV=development
DEBUG=*
```

## Expected Database Tables

After successful startup, check your Supabase dashboard. You should see these tables:
- `users` (with your admin user)
- `services` (with default services)  
- `user_sessions` (empty initially)