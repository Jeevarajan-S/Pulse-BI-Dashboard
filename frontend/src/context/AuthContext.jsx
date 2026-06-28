import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { loginRequest, getMeRequest } from '../services/endpoints';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const bootstrap = useCallback(async () => {
    const token = localStorage.getItem('bi_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await getMeRequest();
      setUser(data.data);
    } catch (err) {
      localStorage.removeItem('bi_token');
      localStorage.removeItem('bi_user');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const login = async (email, password) => {
    const { data } = await loginRequest(email, password);
    const { token, user: loggedInUser } = data.data;
    localStorage.setItem('bi_token', token);
    localStorage.setItem('bi_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  };

  const logout = () => {
    localStorage.removeItem('bi_token');
    localStorage.removeItem('bi_user');
    setUser(null);
  };

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAdmin, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
