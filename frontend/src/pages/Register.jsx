import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Building2, CheckCircle2, AlertCircle, ArrowLeft, Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Register() {
  const [role, setRole] = useState('resident');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [flat, setFlat] = useState('');
  const [familyMembers, setFamilyMembers] = useState(1);
  const [shiftType, setShiftType] = useState('day');
  const [workerClass, setWorkerClass] = useState('regular');
  const [workerCategory, setWorkerCategory] = useState('cleaning');
  
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    const userData = {
      username,
      email,
      password,
      role,
      phone_number: phone,
      flat_number: role === 'resident' ? flat : '',
      family_members: role === 'resident' ? parseInt(familyMembers) : 1,
      shift_type: role === 'security' ? shiftType : 'day',
      category: role === 'worker' ? workerCategory : 'cleaning'
    };

    const result = await register(userData);
    setLoading(false);

    if (result.success) {
      setSuccessMsg(result.message);
      // Clear form
      setUsername('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setPhone('');
      setFlat('');
      setFamilyMembers(1);
    } else {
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
      padding: '40px 20px'
    }}>
      {/* Header Floating */}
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
        maxWidth: 480, 
        padding: 40, 
        display: 'flex', 
        flexDirection: 'column', 
        gap: 24,
        border: '1px solid var(--border-color)',
        marginTop: 20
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
            <h2 style={{ fontSize: '1.8rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>Join CivicSphere</h2>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Create your residential or staff profile</p>
          </div>
        </div>

        {error && (
          <div className="glass-panel animate-slide-up" style={{ 
            borderColor: 'var(--danger)', 
            background: 'var(--danger-bg)', 
            color: 'var(--danger)', 
            padding: '12px 16px',
            display: 'flex',
            gap: 12,
            fontSize: '0.85rem'
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="glass-panel animate-slide-up" style={{ 
            borderColor: 'var(--success)', 
            background: 'var(--success-bg)', 
            color: 'var(--success)', 
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            fontSize: '0.9rem'
          }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', fontWeight: 700 }}>
              <CheckCircle2 size={24} />
              <span style={{ fontSize: '1.1rem' }}>Registration Submitted!</span>
            </div>
            <p style={{ fontSize: '0.85rem', lineHeight: '1.4', color: 'var(--text-secondary)' }}>
              Your profile has been created successfully. To ensure community safety, your account must be reviewed by the society administrator. 
              <strong> Please wait until the admin approves your request.</strong> An automated email confirmation will be sent to your registered email address once approved.
            </p>
            <button onClick={() => navigate('/')} className="btn btn-primary animate-hover" style={{ padding: '10px 16px', alignSelf: 'flex-start', fontSize: '0.8rem', fontWeight: 700 }}>
              Return to Home
            </button>
          </div>
        )}

        {!successMsg && (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Role Toggle Tabs */}
            <div>
              <label className="form-label">Register As</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, backgroundColor: 'var(--bg-tertiary)', padding: 4, borderRadius: 'var(--radius-md)' }}>
                <button
                  type="button"
                  onClick={() => setRole('resident')}
                  style={{
                    padding: '8px 0',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    borderRadius: 8,
                    backgroundColor: role === 'resident' ? 'var(--bg-secondary)' : 'transparent',
                    color: role === 'resident' ? 'var(--primary)' : 'var(--text-secondary)',
                    boxShadow: role === 'resident' ? 'var(--shadow-sm)' : 'none',
                    transition: 'all 0.2s'
                  }}
                >
                  Resident
                </button>
                <button
                  type="button"
                  onClick={() => setRole('security')}
                  style={{
                    padding: '8px 0',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    borderRadius: 8,
                    backgroundColor: role === 'security' ? 'var(--bg-secondary)' : 'transparent',
                    color: role === 'security' ? 'var(--primary)' : 'var(--text-secondary)',
                    boxShadow: role === 'security' ? 'var(--shadow-sm)' : 'none',
                    transition: 'all 0.2s'
                  }}
                >
                  Security Guard
                </button>
                <button
                  type="button"
                  onClick={() => setRole('worker')}
                  style={{
                    padding: '8px 0',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    borderRadius: 8,
                    backgroundColor: role === 'worker' ? 'var(--bg-secondary)' : 'transparent',
                    color: role === 'worker' ? 'var(--primary)' : 'var(--text-secondary)',
                    boxShadow: role === 'worker' ? 'var(--shadow-sm)' : 'none',
                    transition: 'all 0.2s'
                  }}
                >
                  Worker
                </button>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Username</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="e.g. johndoe"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-control"
                required
                placeholder="e.g. john@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="Phone number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              {role === 'resident' && (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Flat / Unit Number</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    placeholder="e.g. A-102"
                    value={flat}
                    onChange={(e) => setFlat(e.target.value)}
                  />
                </div>
              )}

              {role === 'security' && (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Duty Shift</label>
                  <select
                    className="form-control"
                    required
                    value={shiftType}
                    onChange={(e) => setShiftType(e.target.value)}
                  >
                    <option value="day">Day Shift</option>
                    <option value="night">Night Shift</option>
                  </select>
                </div>
              )}

              {role === 'worker' && (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Worker Class</label>
                  <select
                    className="form-control"
                    required
                    value={workerClass}
                    onChange={(e) => {
                      const wClass = e.target.value;
                      setWorkerClass(wClass);
                      if (wClass === 'regular') {
                        setWorkerCategory('cleaning');
                      } else {
                        setWorkerCategory('plumbing');
                      }
                    }}
                  >
                    <option value="regular">Regular Staff</option>
                    <option value="technical">Technical Support</option>
                  </select>
                </div>
              )}
            </div>

            {role === 'worker' && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Work Specialty / Category</label>
                <select
                  className="form-control"
                  required
                  value={workerCategory}
                  onChange={(e) => setWorkerCategory(e.target.value)}
                >
                  {workerClass === 'regular' ? (
                    <>
                      <option value="cleaning">Cleaner</option>
                      <option value="gardening">Gardener</option>
                    </>
                  ) : (
                    <>
                      <option value="plumbing">Plumber</option>
                      <option value="electricity">Electrician</option>
                      <option value="carpenter">Carpenter</option>
                    </>
                  )}
                </select>
              </div>
            )}

            {role === 'resident' && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Number of Family Members</label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  className="form-control"
                  required
                  placeholder="e.g. 4"
                  value={familyMembers}
                  onChange={(e) => setFamilyMembers(e.target.value)}
                />
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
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

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Confirm Password</label>
                <input
                  type="password"
                  className="form-control"
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px 0', marginTop: 8 }}
              disabled={loading}
            >
              {loading ? 'Creating Profile...' : 'Submit Registration'}
            </button>
          </form>
        )}

        {!successMsg && (
          <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            <span>Already have an account? </span>
            <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>Log In Here</Link>
          </div>
        )}
      </div>
    </div>
  );
}
