import React, { createContext, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = 'success', autoDismiss = true) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    
    if (autoDismiss) {
      // Auto dismiss after 4 seconds
      setTimeout(() => {
        removeToast(id);
      }, 4000);
    }
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <NotificationContext.Provider value={{ showToast }}>
      {children}
      
      {/* Toast Container */}
      <div style={{
        position: 'fixed',
        top: 24,
        right: 24,
        zIndex: 999999,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        pointerEvents: 'none'
      }}>
        {toasts.map((toast) => {
          let bg = 'rgba(15, 23, 42, 0.9)';
          let border = '1px solid rgba(255, 255, 255, 0.1)';
          let iconColor = 'var(--primary)';
          let Icon = Info;

          if (toast.type === 'success') {
            bg = 'rgba(6, 78, 59, 0.95)';
            border = '1px solid var(--success)';
            iconColor = '#34d399';
            Icon = CheckCircle2;
          } else if (toast.type === 'error') {
            bg = 'rgba(127, 29, 29, 0.95)';
            border = '1px solid var(--danger)';
            iconColor = '#f87171';
            Icon = AlertCircle;
          }

          return (
            <div
              key={toast.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '14px 20px',
                borderRadius: '12px',
                backgroundColor: bg,
                backdropFilter: 'blur(8px)',
                border: border,
                color: 'white',
                minWidth: '280px',
                maxWidth: '400px',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -2px rgba(0, 0, 0, 0.3)',
                pointerEvents: 'auto',
                animation: 'slideIn 0.3s ease forwards',
                fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
              }}
            >
              <Icon size={20} style={{ color: iconColor, flexShrink: 0 }} />
              <div style={{ fontSize: '0.85rem', fontWeight: 600, flex: 1 }}>{toast.message}</div>
              <button
                onClick={() => removeToast(toast.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'rgba(255, 255, 255, 0.6)',
                  cursor: 'pointer',
                  padding: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'color 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.color = 'white'}
                onMouseOut={(e) => e.currentTarget.style.color = 'rgba(255, 255, 255, 0.6)'}
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
      
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(120%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};
