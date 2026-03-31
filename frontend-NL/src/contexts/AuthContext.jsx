// frontend-NL/src/contexts/AuthContext.jsx
import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [creditBalance, setCreditBalance] = useState(0);
  const [authChecked, setAuthChecked] = useState(false);
  const [backendError, setBackendError] = useState(false);

  useEffect(() => {
    let isMounted = true;
    
    const checkAuth = async () => {
      try {
        // Check if we have a token in localStorage
        const token = localStorage.getItem('access_token');
        if (!token) {
          // No token, not logged in
          if (isMounted) {
            setAuthChecked(true);
            setIsLoggedIn(false);
          }
          return;
        }
        
        // Try to verify token with backend
        const res = await api.get('/api/auth/me');
        if (res.data.success && isMounted) {
          setUser(res.data.user);
          setIsLoggedIn(true);
          setCreditBalance(res.data.user.credit_balance || 0);
          setBackendError(false);
        } else {
          // Token invalid, clear it
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          setIsLoggedIn(false);
        }
      } catch (err) {
        console.log('Auth check failed:', err.message);
        // Clear invalid tokens
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setIsLoggedIn(false);
        
        if (err.code === 'ERR_NETWORK') {
          setBackendError(true);
        }
      } finally {
        if (isMounted) {
          setAuthChecked(true);
        }
      }
    };

    // Short timeout to prevent immediate loop
    const timer = setTimeout(() => {
      checkAuth();
    }, 100);
    
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, []);

  const login = useCallback((userData, accessToken, refreshToken) => {
    setUser(userData);
    setIsLoggedIn(true);
    setCreditBalance(userData.credit_balance || 0);
    setBackendError(false);
    
    // Store tokens
    if (accessToken) localStorage.setItem('access_token', accessToken);
    if (refreshToken) localStorage.setItem('refresh_token', refreshToken);
    
    if (accessToken) {
      api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
    }
    
    sessionStorage.setItem('user', JSON.stringify(userData));
    return true;
  }, []);

  const logout = useCallback(async () => {
  try {
    // Try to get token for backend logout
    const token = localStorage.getItem('access_token');
    if (token) {
      await api.post('/api/auth/logout', {}, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } else {
      // No token, just log that we're skipping backend call
      console.log('No token found, skipping backend logout');
    }
  } catch (err) {
    // Don't treat this as an error - just log it
    console.log('Backend logout failed, but clearing local data');
  } finally {
    // ALWAYS clear local data regardless of backend response
    setIsLoggedIn(false);
    setUser(null);
    setCreditBalance(0);
    
    // Clear all storage
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    sessionStorage.removeItem('user');
    delete api.defaults.headers.common['Authorization'];
    
    // Clear cookies
    document.cookie.split(';').forEach((c) => {
      document.cookie = c.replace(/^ +/, '').replace(/=.*/, '=;expires=' + new Date().toUTCString() + ';path=/');
    });
    
    window.location.href = '/';
  }
}, []);

  const updateUser = useCallback((userData) => {
    setUser(prev => ({ ...prev, ...userData }));
    sessionStorage.setItem('user', JSON.stringify({ ...user, ...userData }));
  }, [user]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/api/auth/me');
      if (res.data.success) {
        setUser(res.data.user);
        setCreditBalance(res.data.user.credit_balance || 0);
        sessionStorage.setItem('user', JSON.stringify(res.data.user));
      }
    } catch (err) {
      console.error('Failed to refresh user', err);
    }
  }, []);

  const updateCreditBalance = useCallback((newBalance) => {
    setCreditBalance(newBalance);
    setUser(prev => ({ ...prev, credit_balance: newBalance }));
  }, []);

  const needsProfile = useCallback(() => {
    return isLoggedIn && user && (
      !user.date_of_birth ||
      !user.occupation ||
      !user.state_of_origin ||
      !user.state_of_residence
    );
  }, [isLoggedIn, user]);

  const value = {
    isLoggedIn,
    user,
    creditBalance,
    setCreditBalance: updateCreditBalance,
    authChecked,
    backendError,
    login,
    logout,
    updateUser,
    refreshUser,
    needsProfile: needsProfile()
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};