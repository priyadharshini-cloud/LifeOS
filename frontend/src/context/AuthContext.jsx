import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  loginUser,
  loginWithGoogle as authenticateWithGoogle,
  registerUser,
  updateCurrentUser,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('lifeos_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('lifeos_token')));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let active = true;
    fetchCurrentUser()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem('lifeos_token');
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const saveSession = (data) => {
    localStorage.setItem('lifeos_token', data.token);
    setToken(data.token);
    setUser(data.user);
  };

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    saveSession(data);
    return data.user;
  };

  const loginWithGoogle = async (credential) => {
    const data = await authenticateWithGoogle(credential);
    saveSession(data);
    return data.user;
  };

  const register = async (details) => {
    const data = await registerUser(details);
    saveSession(data);
    return data.user;
  };

  const updateProfile = async (profile) => {
    const updatedUser = await updateCurrentUser(profile);
    setUser(updatedUser);
    return updatedUser;
  };

  const logout = () => {
    localStorage.removeItem('lifeos_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, loginWithGoogle, register, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
