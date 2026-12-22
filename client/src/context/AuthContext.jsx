import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sessionMessage, setSessionMessage] = useState('');

  useEffect(() => {
    checkAuth();

    const handleSessionInvalidated = (e) => {
      localStorage.removeItem('telc_token');
      setUser(null);
      setSessionMessage(e?.detail || 'Ihre Sitzung wurde beendet, da sich dieses Konto auf einem anderen Gerät angemeldet hat.');
    };

    window.addEventListener('telc-session-invalidated', handleSessionInvalidated);
    return () => window.removeEventListener('telc-session-invalidated', handleSessionInvalidated);
  }, []);

  useEffect(() => {
    if (!user) return;
    const verifyActiveSession = () => {
      if (document.visibilityState === 'hidden') return;
      checkAuth();
    };
    const interval = setInterval(verifyActiveSession, 30000);
    window.addEventListener('focus', verifyActiveSession);
    document.addEventListener('visibilitychange', verifyActiveSession);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', verifyActiveSession);
      document.removeEventListener('visibilitychange', verifyActiveSession);
    };
  }, [user?.id]);

  async function checkAuth() {
    const token = localStorage.getItem('telc_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const data = await api.getMe();
      if (localStorage.getItem('telc_token') !== token) return;
      if (data.user?.role !== 'admin' && data.user?.status !== 'active') {
        localStorage.removeItem('telc_token');
        setUser(null);
      } else {
        setUser(data.user);
      }
    } catch (err) {
      if (localStorage.getItem('telc_token') !== token) return;
      // Only log out on explicit auth rejections (401/403). Keep active test session intact
      // across transient network drops, Render restarts/redeploys, or 5xx responses.
      if (err?.status === 401 || err?.status === 403) {
        console.warn('Session expired or invalid token:', err);
        localStorage.removeItem('telc_token');
        setUser(null);
      } else {
        console.warn('Temporary error verifying session (keeping session active):', err?.message || err);
      }
    } finally {
      setLoading(false);
    }
  }

  async function login(email, password) {
    setError(null);
    setSessionMessage('');
    try {
      const data = await api.login(email, password);
      localStorage.setItem('telc_token', data.token);
      setUser(data.user);
      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  async function register(userData) {
    setError(null);
    try {
      const data = await api.register(userData);
      // Account created with status pending; requires admin activation before login
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }

  function logout() {
    api.logout().catch(() => {});
    localStorage.removeItem('telc_token');
    setSessionMessage('');
    setUser(null);
  }

  const value = {
    user,
    loading,
    error,
    sessionMessage,
    clearSessionMessage: () => setSessionMessage(''),
    login,
    register,
    logout,
    refreshUser: checkAuth
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
