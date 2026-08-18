import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

const API_URL = 'http://localhost:8000/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Check if token/user are passed in URL Query Params (Simulation / Split View Mode)
    const urlParams = new URLSearchParams(window.location.search);
    const paramToken = urlParams.get('token');
    const paramUser = urlParams.get('user');
    
    if (paramToken && paramUser) {
      sessionStorage.setItem('civicsphere-token', paramToken);
      sessionStorage.setItem('civicsphere-user', paramUser);
      setToken(paramToken);
      setUser(JSON.parse(paramUser));
      setLoading(false);
      return;
    }

    // 2. Load existing standard auth data
    const savedToken = sessionStorage.getItem('civicsphere-token');
    const savedUser = sessionStorage.getItem('civicsphere-user');
    
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);  const login = async (username, password) => {
    try {
      const response = await axios.post(`${API_URL}/auth/login/`, { username, password });
      const { token: userToken, user: userData } = response.data;
      
      // Save to both localStorage and sessionStorage
      sessionStorage.setItem('civicsphere-token', userToken);
      sessionStorage.setItem('civicsphere-user', JSON.stringify(userData));
      
      setToken(userToken);
      setUser(userData);
      return { success: true, user: userData };
    } catch (error) {
      const message = error.response?.data?.error || error.response?.data?.non_field_errors?.[0] || 'Login failed. Please check your credentials.';
      return { success: false, error: message };
    }
  };

  const register = async (userData) => {
    try {
      const response = await axios.post(`${API_URL}/auth/register/`, userData);
      return { 
        success: true, 
        message: response.data.message || 'Registration successful. Waiting for admin approval.' 
      };
    } catch (error) {
      let errorMessage = 'Registration failed.';
      if (error.response?.data) {
        const errors = error.response.data;
        if (typeof errors === 'object') {
          errorMessage = Object.entries(errors)
            .map(([key, val]) => `${key}: ${Array.isArray(val) ? val.join(' ') : val}`)
            .join(' | ');
        } else {
          errorMessage = errors;
        }
      }
      return { success: false, error: errorMessage };
    }
  };

  const logout = () => {
    sessionStorage.removeItem('civicsphere-token');
    sessionStorage.removeItem('civicsphere-user');
    setToken(null);
    setUser(null);
    window.location.href = '/';
  };
  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      isAuthenticated: !!token,
      login,
      register,
      logout,
      setUser
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
