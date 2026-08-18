import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { 
  Building2, ArrowRight, Sun, Moon, ShieldCheck, ChevronRight,
  CreditCard, Wrench, Shield, Car, Bell, Sparkles, Info, Briefcase
} from 'lucide-react';

export default function Home() {
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handlePortalAccess = (targetRole) => {
    if (isAuthenticated) {
      if (user.role === targetRole) {
        navigate(`/${targetRole}-panel`);
      } else {
        alert(`Access Denied: You are logged in as a ${user.role}. Please log out first.`);
      }
    } else {
      navigate('/login', { state: { preferredRole: targetRole } });
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-primary)' }}>
      {/* Header */}
      <header className="glass-panel" style={{ 
        position: 'sticky', 
        top: 0, 
        zIndex: 50, 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        padding: '16px 40px',
        borderRadius: 0,
        borderWidth: '0 0 1px 0',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ 
            background: 'linear-gradient(135deg, var(--primary), var(--accent-violet))', 
            padding: 8, 
            borderRadius: 10,
            color: 'white',
            display: 'flex',
            alignItems: 'center'
          }}>
            <Building2 size={24} />
          </div>
          <span style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-heading)', background: 'linear-gradient(to right, var(--primary), var(--accent-violet))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            CivicSphere
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <button 
            onClick={toggleTheme} 
            className="btn btn-secondary" 
            style={{ padding: 8, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-color)' }}
            title="Toggle Dark/Light Mode"
          >
            {isDark ? <Sun size={20} style={{ color: 'var(--secondary)' }} /> : <Moon size={20} style={{ color: 'var(--primary)' }} />}
          </button>
          
          {isAuthenticated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Hi, {user.username} ({user.role})
              </span>
              <button 
                onClick={() => handlePortalAccess(user.role)} 
                className="btn btn-primary"
                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
              >
                Go to Portal <ArrowRight size={16} />
              </button>
              <button 
                onClick={logout} 
                className="btn btn-secondary"
                style={{ padding: '8px 16px', fontSize: '0.85rem' }}
              >
                Logout
              </button>
            </div>
          ) : (
            <button 
              onClick={() => navigate('/login')} 
              className="btn btn-primary"
              style={{ padding: '8px 20px', borderRadius: 'var(--radius-md)' }}
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 60, padding: '60px 40px', maxWidth: 1200, margin: '0 auto', width: '100%' }}>
        
        {/* Main Hero Area */}
        <main style={{ width: '100%' }}>
          <section style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 60, alignItems: 'center', width: '100%' }}>
            
            {/* Left Column: Heading and Portal Triggers */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }} className="animate-slide-up">
              <div className="badge badge-primary" style={{ alignSelf: 'flex-start' }}>
                Residential Hub
              </div>
              <h1 style={{ fontSize: '3rem', lineHeight: 1.15, fontWeight: 800, fontFamily: 'var(--font-heading)' }}>
                Residential Management <br/>
                <span style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  Simplified with AI
                </span>
              </h1>
              <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', maxWidth: 500, lineHeight: 1.6 }}>
                A professional digital platform connecting residents, security staff, and administrators. Seamlessly manage tickets, track visitors, and query society policies.
              </p>
              <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                <button 
                  onClick={() => handlePortalAccess('resident')}
                  className="btn btn-primary"
                  style={{ padding: '12px 24px', fontSize: '0.95rem', borderRadius: 'var(--radius-md)' }}
                >
                  Resident Portal
                </button>
                <button 
                  onClick={() => handlePortalAccess('worker')}
                  className="btn btn-secondary animate-hover"
                  style={{ padding: '12px 24px', fontSize: '0.95rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}
                >
                  Worker Portal
                </button>
                <button 
                  onClick={() => handlePortalAccess('security')}
                  className="btn btn-secondary"
                  style={{ padding: '12px 24px', fontSize: '0.95rem', borderRadius: 'var(--radius-md)' }}
                >
                  Security Gate
                </button>
              </div>
            </div>

            {/* Right Column: Terminal Status Card */}
            <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
              <div style={{
                width: 280,
                height: 280,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--primary-glow), var(--border-color))',
                filter: 'blur(40px)',
                position: 'absolute',
                zIndex: -1,
                top: '10%'
              }}></div>
              
              <div className="glass-panel" style={{ 
                padding: 32, 
                width: '100%', 
                maxWidth: 360, 
                display: 'flex', 
                flexDirection: 'column', 
                gap: 24, 
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-lg)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.01em' }}>Estate Terminal</span>
                  <span className="badge badge-success" style={{ fontSize: '0.65rem' }}>Online</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: 8 }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Gate Status</span>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>Secure</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: 8 }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>AI Notice Engine</span>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--primary)' }}>Active</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Database Nodes</span>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>Synced</span>
                  </div>
                </div>
                <button 
                  onClick={() => handlePortalAccess('admin')} 
                  className="btn btn-secondary" 
                  style={{ 
                    width: '100%', 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    padding: '12px 16px',
                    fontSize: '0.9rem',
                    fontWeight: 700
                  }}
                >
                  <span>Access Admin Panel</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </section>
        </main>

        {/* Project Overview Feature Section */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 32, marginTop: 20 }}>
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, fontFamily: 'var(--font-heading)', marginBottom: 8 }}>
              CivicSphere Overview
            </h2>
            <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto' }}>
              A concise directory of the core automated operations driving this society terminal.
            </p>
          </div>

          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', 
            gap: 20,
            width: '100%'
          }}>
            {/* Card 1: Maintenance Billing */}
            <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, border: '1px solid var(--border-color)' }}>
              <div style={{ color: 'var(--primary)', backgroundColor: 'var(--primary-glow)', padding: 10, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CreditCard size={22} />
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Maintenance Billing</h3>
            </div>

            {/* Card 2: AI Auto-Penalties */}
            <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, border: '1px solid var(--border-color)' }}>
              <div style={{ color: 'var(--primary)', backgroundColor: 'var(--primary-glow)', padding: 10, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Wrench size={22} />
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Smart Maintenance</h3>
            </div>

            {/* Card 3: Gate Security Logs */}
            <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, border: '1px solid var(--border-color)' }}>
              <div style={{ color: 'var(--primary)', backgroundColor: 'var(--primary-glow)', padding: 10, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Shield size={22} />
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Visitor Gate Logs</h3>
            </div>

            {/* Card 4: Vehicle Approvals */}
            <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, border: '1px solid var(--border-color)' }}>
              <div style={{ color: 'var(--primary)', backgroundColor: 'var(--primary-glow)', padding: 10, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Car size={22} />
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Vehicle Parking Flow</h3>
            </div>

            {/* Card 5: Priority Notice Board */}
            <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, border: '1px solid var(--border-color)' }}>
              <div style={{ color: 'var(--primary)', backgroundColor: 'var(--primary-glow)', padding: 10, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Info size={22} />
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Notice Board</h3>
            </div>

            {/* Card 6: Amenity Bookings */}
            <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, border: '1px solid var(--border-color)' }}>
              <div style={{ color: 'var(--primary)', backgroundColor: 'var(--primary-glow)', padding: 10, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Sparkles size={22} />
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Amenity Analytics</h3>
            </div>

            {/* Card 7: Emergency Broadcaster */}
            <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, border: '1px solid var(--border-color)' }}>
              <div style={{ color: 'var(--primary)', backgroundColor: 'var(--primary-glow)', padding: 10, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bell size={22} />
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Broadcaster Hub</h3>
            </div>

            {/* Card 8: Worker Workflows */}
            <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, border: '1px solid var(--border-color)' }}>
              <div style={{ color: 'var(--primary)', backgroundColor: 'var(--primary-glow)', padding: 10, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Briefcase size={22} />
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Staff Workflows</h3>
            </div>
          </div>
        </section>

      </div>

      {/* Footer */}
      <footer style={{ 
        borderTop: '1px solid var(--border-color)', 
        padding: '24px 40px', 
        textAlign: 'center', 
        backgroundColor: 'var(--bg-secondary)', 
        color: 'var(--text-secondary)',
        fontSize: '0.8rem'
      }}>
        <p>© 2026 CivicSphere Society Management.</p>
      </footer>
    </div>
  );
}
