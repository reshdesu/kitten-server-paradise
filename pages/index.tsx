import { useState } from 'react';
import Head from 'next/head';

export default function SimpleLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
        credentials: 'include'
      });

      const data = await response.json();

      if (response.ok) {
        // Store tokens in localStorage  
        localStorage.setItem('sd_auth_token', data.token);
        localStorage.setItem('sd_refresh_token', data.refreshToken);
        localStorage.setItem('sd_remember_login', 'true');
        
        // Redirect to Dashboard
        window.location.href = '/dashboard';
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Authentication service unavailable');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Yamanik's Home Server Vibes - Login</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: 'linear-gradient(45deg, #ff6b9d, #c44569, #f8b500, #f0932b, #6c5ce7, #a29bfe, #fd79a8, #e84393)',
        backgroundSize: '800% 800%',
        animation: 'rainbow 8s ease infinite',
        fontFamily: 'Arial, sans-serif'
      }}>
        <style jsx>{`
          @keyframes rainbow {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
        `}</style>
        <div style={{
          background: 'linear-gradient(135deg, rgba(255, 240, 245, 0.95), rgba(255, 182, 193, 0.9), rgba(255, 192, 203, 0.95))',
          borderRadius: '30px',
          padding: '45px',
          boxShadow: '0 25px 50px rgba(255, 107, 157, 0.3), 0 10px 25px rgba(0, 0, 0, 0.1)',
          width: '100%',
          maxWidth: '420px',
          border: '3px solid rgba(255, 107, 157, 0.2)'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <h1 style={{ color: '#e84393', margin: '0 0 15px 0', fontSize: '26px', textShadow: '2px 2px 4px rgba(0,0,0,0.2)' }}>🌈 Yamanik's Kitten Server Paradise 🐱</h1>
            <p style={{ color: '#fd79a8', margin: 0, fontWeight: 600 }}>Please sign in to continue 💖 Purr!</p>
          </div>

          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: '#e84393', fontWeight: 600 }}>
                🐾 Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username 🐾"
                disabled={loading}
                required
                style={{
                  width: '100%',
                  padding: '14px 18px',
                  border: '2px solid rgba(255, 107, 157, 0.3)',
                  borderRadius: '15px',
                  fontSize: '16px',
                  background: 'rgba(255, 240, 245, 0.8)',
                  boxSizing: 'border-box',
                  transition: 'all 0.3s ease'
                }}
                onFocus={(e) => {
                  e.currentTarget.style.border = '2px solid #ff6b9d';
                  e.currentTarget.style.boxShadow = '0 0 10px rgba(255, 107, 157, 0.3)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.border = '2px solid rgba(255, 107, 157, 0.3)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: '#e84393', fontWeight: 600 }}>
                🔐 Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password 🔐"
                  disabled={loading}
                  required
                  style={{
                    width: '100%',
                    padding: '14px 50px 14px 18px',
                    border: '2px solid rgba(255, 107, 157, 0.3)',
                    borderRadius: '15px',
                    fontSize: '16px',
                    background: 'rgba(255, 240, 245, 0.8)',
                    boxSizing: 'border-box',
                    transition: 'all 0.3s ease'
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.border = '2px solid #ff6b9d';
                    e.currentTarget.style.boxShadow = '0 0 10px rgba(255, 107, 157, 0.3)';
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.border = '2px solid rgba(255, 107, 157, 0.3)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '15px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '18px',
                    color: '#e84393',
                    padding: '5px',
                    borderRadius: '50%',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 107, 157, 0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'none';
                  }}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            {error && (
              <div style={{
                background: '#fee',
                border: '1px solid #fcc',
                color: '#c33',
                padding: '12px',
                borderRadius: '8px',
                margin: '15px 0',
                fontSize: '14px',
                textAlign: 'center'
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !username.trim() || !password.trim()}
              style={{
                width: '100%',
                padding: '15px 30px',
                border: 'none',
                borderRadius: '20px',
                fontSize: '17px',
                fontWeight: 700,
                background: loading ? 'rgba(255, 107, 157, 0.5)' : 'linear-gradient(135deg, #ff6b9d, #fd79a8, #e84393)',
                color: 'white',
                cursor: loading ? 'not-allowed' : 'pointer',
                marginTop: '15px',
                boxShadow: '0 8px 20px rgba(255, 107, 157, 0.3)',
                transition: 'all 0.3s ease',
                textShadow: '1px 1px 2px rgba(0,0,0,0.3)'
              }}
              onMouseEnter={(e) => {
                if (!loading && username.trim() && password.trim()) {
                  e.currentTarget.style.transform = 'scale(1.02)';
                  e.currentTarget.style.boxShadow = '0 10px 25px rgba(255, 107, 157, 0.4)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(255, 107, 157, 0.3)';
              }}
            >
              {loading ? '🐾 Signing in... 🐾' : '🌈 Sign In 🐱'}
            </button>
          </form>

          <div style={{
            marginTop: '30px',
            paddingTop: '20px',
            borderTop: '1px solid #e1e5e9',
            textAlign: 'center'
          }}>
            <p style={{ margin: '0 0 10px 0', fontSize: '12px', color: '#fd79a8', fontWeight: 600 }}>
              Your magical kitten server kingdom 🏰✨
            </p>
          </div>
        </div>
      </div>
    </>
  );
}