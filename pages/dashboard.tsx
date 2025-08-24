import { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';

interface Service {
  id: string;
  name: string;
  description: string;
  url: string;
  port?: number;
  icon: string;
  status: 'online' | 'offline' | 'checking';
  authType: 'none' | 'inherit' | 'external';
  category: 'AI' | 'Media' | 'Storage' | 'Other';
}

export default function Dashboard() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
    loadServices();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('sd_auth_token');
      if (!token) {
        router.push('/');
        return;
      }

      const response = await fetch('/api/v1/auth/verify', {
        headers: { 'Authorization': `Bearer ${token}` },
        credentials: 'include'
      });

      if (!response.ok) {
        // Try to refresh token if available
        const refreshToken = localStorage.getItem('sd_refresh_token');
        if (refreshToken) {
          const refreshResponse = await fetch('/api/v1/auth/refresh', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
            credentials: 'include'
          });

          if (refreshResponse.ok) {
            const refreshData = await refreshResponse.json();
            localStorage.setItem('sd_auth_token', refreshData.token);
            localStorage.setItem('sd_refresh_token', refreshData.refreshToken);
            
            // Retry auth check
            const retryResponse = await fetch('/api/v1/auth/verify', {
              headers: { 'Authorization': `Bearer ${refreshData.token}` },
              credentials: 'include'
            });

            if (retryResponse.ok) {
              const data = await retryResponse.json();
              setUser(data.user);
              setLoading(false);
              return;
            }
          }
        }

        localStorage.removeItem('sd_auth_token');
        localStorage.removeItem('sd_refresh_token');
        router.push('/');
        return;
      }

      const data = await response.json();
      setUser(data.user);
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('sd_auth_token');
      localStorage.removeItem('sd_refresh_token');
      router.push('/');
    } finally {
      setLoading(false);
    }
  };

  const loadServices = async () => {
    try {
      const response = await fetch('/api/v1/services', {
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        const servicesWithStatus = data.services.map((service: any) => ({
          ...service,
          status: 'checking' as const
        }));
        setServices(servicesWithStatus);
        checkServiceHealth(servicesWithStatus);
      }
    } catch (error) {
      console.error('Failed to load services:', error);
    }
  };

  const checkServiceHealth = async (servicesToCheck = services) => {
    const updatedServices = [...servicesToCheck];
    
    for (let i = 0; i < updatedServices.length; i++) {
      const service = updatedServices[i];
      try {
        if (service.authType === 'inherit') {
          updatedServices[i].status = 'online';
        } else if (service.healthCheck && service.healthCheck.type === 'http') {
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            
            const response = await fetch(service.healthCheck.endpoint, {
              method: 'GET',
              mode: 'no-cors',
              signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            updatedServices[i].status = 'online';
          } catch (error) {
            updatedServices[i].status = 'offline';
          }
        } else {
          updatedServices[i].status = 'online';
        }
      } catch (error) {
        updatedServices[i].status = 'offline';
      }
    }
    
    setServices(updatedServices);
  };

  const handleServiceClick = (service: Service) => {
    const url = service.url.startsWith('http://') || service.url.startsWith('https://') 
      ? service.url 
      : window.location.origin + service.url;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/v1/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('sd_auth_token')}`
        }
      });
      localStorage.removeItem('sd_auth_token');
      localStorage.removeItem('sd_refresh_token');
      localStorage.removeItem('sd_remember_login');
      router.push('/');
    } catch (error) {
      console.error('Logout failed:', error);
      // Force logout locally even if API call fails
      localStorage.removeItem('sd_auth_token');
      localStorage.removeItem('sd_refresh_token');
      router.push('/');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return '#4ade80';
      case 'offline': return '#f87171';
      case 'checking': return '#fbbf24';
      default: return '#9ca3af';
    }
  };

  const getCategoryServices = (category: string) => {
    return services.filter(service => service.category === category);
  };

  const categories = ['AI', 'Storage', 'Media', 'Other'];

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      }}>
        <div style={{ color: 'white', fontSize: '18px' }}>Loading...</div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Yamanik's Home Server Vibes - Dashboard</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(45deg, #ff6b9d, #c44569, #f8b500, #f0932b, #6c5ce7, #a29bfe, #fd79a8, #e84393)',
        backgroundSize: '800% 800%',
        animation: 'rainbow 8s ease infinite',
        padding: '20px'
      }}>
        <style jsx>{`
          @keyframes rainbow {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
        `}</style>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          {/* Header */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(255, 240, 245, 0.95), rgba(255, 182, 193, 0.9), rgba(255, 192, 203, 0.95))',
            borderRadius: '25px',
            padding: '25px 35px',
            marginBottom: '30px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            boxShadow: '0 15px 40px rgba(255, 107, 157, 0.25), 0 5px 15px rgba(0, 0, 0, 0.1)',
            border: '2px solid rgba(255, 107, 157, 0.2)'
          }}>
            <div>
              <h1 style={{ margin: 0, color: '#e84393', fontSize: '28px', textShadow: '2px 2px 4px rgba(0,0,0,0.3)' }}>🌈 Yamanik's Kitten Server Paradise 🐱</h1>
              <p style={{ margin: '5px 0 0 0', color: '#fd79a8', fontWeight: 600 }}>
                Welcome back, {user?.username} 💖 Meow!
              </p>
            </div>
            <button
              onClick={handleLogout}
              style={{
                background: 'linear-gradient(45deg, #ff6b9d, #fd79a8)',
                color: 'white',
                border: 'none',
                borderRadius: '20px',
                padding: '12px 24px',
                cursor: 'pointer',
                fontWeight: 600,
                boxShadow: '0 4px 15px rgba(255, 107, 157, 0.4)',
                transition: 'transform 0.2s ease',
                fontSize: '14px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              🐾 Logout 🐾
            </button>
          </div>

          {/* Services Grid */}
          {categories.map(category => {
            const categoryServices = getCategoryServices(category);
            if (categoryServices.length === 0) return null;

            return (
              <div key={category} style={{ marginBottom: '40px' }}>
                <h2 style={{ 
                  color: '#fff', 
                  marginBottom: '20px', 
                  fontSize: '24px',
                  textAlign: 'center',
                  textShadow: '3px 3px 6px rgba(0,0,0,0.5)',
                  background: 'linear-gradient(45deg, #ff6b9d, #fd79a8, #a29bfe)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  fontWeight: 'bold'
                }}>
                  🌈 {category} Kitten Services 🐱
                </h2>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                  gap: '20px'
                }}>
                  {categoryServices.map(service => (
                    <div
                      key={service.id}
                      onClick={() => handleServiceClick(service)}
                      style={{
                        background: 'linear-gradient(135deg, rgba(255, 182, 193, 0.95), rgba(255, 192, 203, 0.9), rgba(255, 240, 245, 0.95))',
                        borderRadius: '25px',
                        padding: '30px',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        boxShadow: '0 15px 35px rgba(255, 107, 157, 0.3), 0 5px 15px rgba(0, 0, 0, 0.1)',
                        position: 'relative',
                        transform: 'scale(1)',
                        border: '2px solid rgba(255, 107, 157, 0.3)'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.05)';
                        e.currentTarget.style.boxShadow = '0 20px 50px rgba(255, 107, 157, 0.4), 0 10px 25px rgba(0, 0, 0, 0.15)';
                        e.currentTarget.style.background = 'linear-gradient(135deg, rgba(255, 107, 157, 0.95), rgba(253, 121, 168, 0.9), rgba(255, 182, 193, 0.95))';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                        e.currentTarget.style.boxShadow = '0 15px 35px rgba(255, 107, 157, 0.3), 0 5px 15px rgba(0, 0, 0, 0.1)';
                        e.currentTarget.style.background = 'linear-gradient(135deg, rgba(255, 182, 193, 0.95), rgba(255, 192, 203, 0.9), rgba(255, 240, 245, 0.95))';
                      }}
                    >
                      {/* Status indicator */}
                      <div style={{
                        position: 'absolute',
                        top: '15px',
                        right: '15px',
                        width: '16px',
                        height: '16px',
                        borderRadius: '50%',
                        background: getStatusColor(service.status),
                        boxShadow: `0 0 15px ${getStatusColor(service.status)}, 0 0 5px rgba(255, 107, 157, 0.3)`,
                        border: '2px solid rgba(255, 255, 255, 0.8)'
                      }} />
                      
                      <div style={{
                        fontSize: '48px',
                        marginBottom: '15px',
                        textAlign: 'center'
                      }}>
                        {service.icon}
                      </div>
                      
                      <h3 style={{
                        margin: '0 0 10px 0',
                        color: '#333',
                        textAlign: 'center',
                        fontSize: '20px'
                      }}>
                        {service.name}
                      </h3>
                      
                      <p style={{
                        margin: '0 0 15px 0',
                        color: '#666',
                        textAlign: 'center',
                        fontSize: '14px'
                      }}>
                        {service.description}
                      </p>

                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: '20px',
                        fontSize: '12px',
                        color: '#999'
                      }}>
                        <span>
                          {service.authType === 'inherit' ? '🔒 System Auth' : '🌐 External Auth'}
                        </span>
                        <span style={{ 
                          color: getStatusColor(service.status),
                          fontWeight: 600,
                          textTransform: 'capitalize'
                        }}>
                          {service.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Quick Stats */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(255, 240, 245, 0.95), rgba(255, 182, 193, 0.9), rgba(255, 192, 203, 0.95))',
            borderRadius: '25px',
            padding: '25px 35px',
            marginTop: '30px',
            boxShadow: '0 15px 40px rgba(255, 107, 157, 0.25), 0 5px 15px rgba(0, 0, 0, 0.1)',
            border: '2px solid rgba(255, 107, 157, 0.2)'
          }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '20px',
              textAlign: 'center'
            }}>
              <div>
                <h3 style={{ margin: 0, color: '#4ade80' }}>
                  {services.filter(s => s.status === 'online').length}
                </h3>
                <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: '14px' }}>Services Online</p>
              </div>
              <div>
                <h3 style={{ margin: 0, color: '#f87171' }}>
                  {services.filter(s => s.status === 'offline').length}
                </h3>
                <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: '14px' }}>Services Offline</p>
              </div>
              <div>
                <h3 style={{ margin: 0, color: '#667eea' }}>
                  {services.length}
                </h3>
                <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: '14px' }}>Total Services</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}