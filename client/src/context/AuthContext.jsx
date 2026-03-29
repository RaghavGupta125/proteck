import { createContext, useState, useEffect } from 'react';
import api from '../api/axios';
import Cookies from 'js-cookie';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if user is logged in
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = Cookies.get('accessToken');
        if (token) {
          const { data } = await api.get('/auth/me');
          setUser(data.data.user);
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        Cookies.remove('accessToken');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    Cookies.set('accessToken', data.data.accessToken, { secure: true, sameSite: 'lax' });
    setUser(data.data.user);
    return data.data.user;
  };

  const register = async (userData) => {
    const { data } = await api.post('/auth/register', userData);
    Cookies.set('accessToken', data.data.accessToken, { secure: true, sameSite: 'lax' });
    setUser(data.data.user);
    return data.data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout error', error);
    } finally {
      Cookies.remove('accessToken');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, setUser, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
