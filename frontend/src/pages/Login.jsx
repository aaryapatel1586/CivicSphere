import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Building2, ShieldAlert, ArrowLeft, Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loadingState, setLoadingState] = useState(false);
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  // If already logged in, redirect to respective dashboard
  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(`/${user.role}-panel`);
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoadingState(true);

    const result = await login(username, password);
    setLoadingState(false);
    if (!result.success) {
      setError(result.error);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      backgroundColor: 'var(--bg-primary)',
      padding: 20
    }}>
      {/* Theme Toggle Floating */}
      <div style={{ position: 'absolute', top: 20, right: 20, display: 'flex', gap: 12 }}>
        <button onClick={() => navigate('/')} className="btn btn-secondary" style={{ padding: '8px 12px', fontSize: '0.85rem' }}>
          <ArrowLeft size={16} /> Back to Home
        </button>
        <button 
          onClick={toggleTheme} 
          className="btn btn-secondary" 
          style={{ padding: 8, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          {isDark ? <Sun size={18} style={{ color: 'var(--secondary)' }} /> : <Moon size={18} style={{ color: 'var(--primary)' }} />}
        </button>
      </div>

      <div className="glass-panel" style={{ 
        width: '100%', 
        maxWidth: 420, 
        padding: 40, 
        display: 'flex', 
        flexDirection: 'column', 
        gap: 24,
        border: '1px solid var(--border-color)'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center' }}>
          <div style={{ 
            background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))', 
            padding: 12, 
            borderRadius: 14,
            color: 'white',
            display: 'flex',
            alignItems: 'center'
          }}>
            <Building2 size={32} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>Welcome Back</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Log in to access your CivicSphere Portal</p>
          </div>
        </div>

        {error && (
          <div className="glass-panel animate-slide-up" style={{ 
            borderColor: 'var(--danger)', 
            background: 'var(--danger-bg)', 
            color: 'var(--danger)', 
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
            fontSize: '0.85rem'
          }}>
            <ShieldAlert size={18} style={{ marginTop: 2, flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Username</label>
            <input 
              type="text" 
              className="form-control"
              required 
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Password</label>
            <input 
              type="password" 
              className="form-control"
              required 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '12px 0', marginTop: 8 }}
            disabled={loadingState}
          >
            {loadingState ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          <span>Don't have an account? </span>
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>Sign Up Here</Link>
        </div>
      </div>
    </div>
  );
}
