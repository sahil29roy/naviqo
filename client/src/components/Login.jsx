import React, { useState } from 'react';
import { LogIn, Key, Mail, ShieldAlert, Truck } from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:8000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Authentication failed');
      }

      onLoginSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message || 'Unable to connect to Auth Gateway');
    } finally {
      setLoading(false);
    }
  };

  const selectSeedAccount = (accEmail, accPass) => {
    setEmail(accEmail);
    setPassword(accPass);
    setError('');
  };

  return (
    <div className="login-page">
      <div className="glass-panel login-card">
        <div className="login-logo">
          <span className="brand-icon">🚚</span>
          <h2>Naviqo</h2>
          <p>Logistics & Telemetry Control Portal</p>
        </div>

        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1rem',
            background: 'var(--danger-glow)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-sm)',
            color: '#f87171',
            fontSize: '0.85rem',
            marginBottom: '1.5rem'
          }}>
            <ShieldAlert size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-dim)' }} />
              <input
                type="email"
                className="form-input"
                style={{ paddingLeft: '2.5rem' }}
                placeholder="dispatcher@naviqo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Access Password</label>
            <div style={{ position: 'relative' }}>
              <Key size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-dim)' }} />
              <input
                type="password"
                className="form-input"
                style={{ paddingLeft: '2.5rem' }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1.5rem' }} disabled={loading}>
            <LogIn size={18} />
            {loading ? 'Authenticating...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div style={{ marginTop: '2rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase', display: 'block', marginBottom: '0.75rem', letterSpacing: '0.05em' }}>
            Seed Profiles (Click to fill)
          </span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <button
              onClick={() => selectSeedAccount('admin@naviqo.com', 'password123')}
              className="btn btn-secondary"
              style={{ justifyContent: 'flex-start', fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}
            >
              <span>💼</span>
              <span style={{ flex: 1, textAlign: 'left' }}>Alex Chen <strong style={{ color: 'var(--primary)' }}>(Admin)</strong></span>
            </button>
            <button
              onClick={() => selectSeedAccount('driver1@naviqo.com', 'password123')}
              className="btn btn-secondary"
              style={{ justifyContent: 'flex-start', fontSize: '0.8rem', padding: '0.4rem 0.75rem' }}
            >
              <Truck size={14} style={{ color: 'var(--secondary)' }} />
              <span style={{ flex: 1, textAlign: 'left' }}>Marcus Vance <strong style={{ color: 'var(--secondary)' }}>(Driver A)</strong></span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
