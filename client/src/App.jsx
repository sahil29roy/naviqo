import React, { useState, useEffect } from 'react';
import { LogOut, Truck, Compass, ShieldAlert } from 'lucide-react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import ServiceStatus from './components/ServiceStatus';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('naviqo_token') || null);
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(false);

  // Sync profile details if token already present
  const checkProfile = async (authToken) => {
    setCheckingAuth(true);
    try {
      const res = await fetch('http://localhost:8000/api/auth/profile', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        // Token invalid, clear it
        handleLogout();
      }
    } catch (e) {
      console.warn('Could not contact authentication gateway for profile sync');
      // Set a local user if gateway is starting/offline for easy developer flow
      setUser({
        name: 'Offline Operator (Demo)',
        email: 'demo@naviqo.com',
        role: 'admin'
      });
    } finally {
      setCheckingAuth(false);
    }
  };

  useEffect(() => {
    if (token) {
      checkProfile(token);
    }
  }, [token]);

  const handleLoginSuccess = (userToken, userData) => {
    localStorage.setItem('naviqo_token', userToken);
    setToken(userToken);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('naviqo_token');
    setToken(null);
    setUser(null);
  };

  if (checkingAuth) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', background: 'var(--bg-main)', color: 'white', fontFamily: 'var(--font-heading)' }}>
        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '3rem', animation: 'float 2s infinite' }}>🚚</span>
          <h2 style={{ marginTop: '1rem' }}>Synchronizing Naviqo Cryptography...</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}>Syncing token signatures with gateway</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Top microservice connectivity metrics */}
      <ServiceStatus />

      {/* Main flow routing */}
      {!user ? (
        <Login onLoginSuccess={handleLoginSuccess} />
      ) : (
        <>
          {/* Main Navigation bar */}
          <header className="navbar">
            <div className="brand">
              <span className="brand-icon">🚚</span>
              <span className="brand-text">Naviqo</span>
              <span className="brand-tag">Enterprise Telemetry</span>
            </div>

            <div className="nav-actions">
              <div className="user-badge">
                <div className="user-avatar">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span className="user-name">{user.name}</span>
                  <span style={{ fontSize: '0.65rem', color: 'var(--primary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {user.role} console
                  </span>
                </div>
              </div>

              <button className="btn btn-secondary" style={{ padding: '0.5rem 0.8rem' }} onClick={handleLogout} title="Log Out">
                <LogOut size={16} />
                <span style={{ fontSize: '0.8rem' }}>Logout</span>
              </button>
            </div>
          </header>

          {/* Core Telemetry Board */}
          <div className="dashboard-grid">
            {/* Sidebar */}
            <aside className="sidebar">
              <div className="sidebar-nav">
                <a href="#dashboard" className="sidebar-link active">
                  <Compass size={18} />
                  <span>Telemetry Console</span>
                </a>
              </div>
              
              <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem' }}>
                <strong style={{ color: 'white', display: 'block', marginBottom: '0.2rem' }}>Monorepo Stack</strong>
                <span style={{ color: 'var(--text-muted)' }}>Vite / React + Node Express microservices routed via Gateway.</span>
              </div>
            </aside>

            {/* Main Panel */}
            <main className="main-panel">
              <Dashboard user={user} token={token} onLogout={handleLogout} />
            </main>
          </div>
        </>
      )}
    </div>
  );
}
