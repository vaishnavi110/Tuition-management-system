import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import axios from 'axios';

// Configure global Axios request interceptor to always attach current token
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('tuition_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => {
    const saved = localStorage.getItem('tuition_token');
    if (saved) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${saved}`;
    }
    return saved || null;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const skipNextProfileFetchRef = useRef(false);

  // Set default auth header for axios
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      if (skipNextProfileFetchRef.current) {
        skipNextProfileFetchRef.current = false;
        setLoading(false);
        return;
      }
      fetchUserProfile();
    } else {
      skipNextProfileFetchRef.current = false;
      delete axios.defaults.headers.common['Authorization'];
      setUser(null);
      setLoading(false);
    }
  }, [token]);

  // Verify and fetch profile on refresh
  const fetchUserProfile = async () => {
    try {
      const res = await axios.get('/api/auth/me');
      setUser(res.data.user);
    } catch (err) {
      console.warn('Session expired or invalid, logging out.');
      logout();
    } finally {
      setLoading(false);
    }
  };

  /** Store a freshly returned auth session and avoid a redundant /api/auth/me round-trip. */
  const applyAuthSession = (receivedToken, receivedUser) => {
    localStorage.setItem('tuition_token', receivedToken);
    axios.defaults.headers.common['Authorization'] = `Bearer ${receivedToken}`;
    skipNextProfileFetchRef.current = true;
    setToken(receivedToken);
    setUser(receivedUser);
  };

  // Real registration
  const registerUser = async (formData) => {
    setError(null);
    try {
      const res = await axios.post('/api/auth/register', formData);
      const { token: receivedToken, user: receivedUser } = res.data;
      applyAuthSession(receivedToken, receivedUser);
      return receivedUser;
    } catch (err) {
      const message = err.response?.data?.error || 'Registration failed. Please try again.';
      setError(message);
      throw new Error(message);
    }
  };

  // Real login with credentials
  const login = async (emailOrPhone, password) => {
    setError(null);
    try {
      const res = await axios.post('/api/auth/login', { emailOrPhone, password });
      const { token: receivedToken, user: receivedUser } = res.data;
      applyAuthSession(receivedToken, receivedUser);
      return receivedUser;
    } catch (err) {
      const message = err.response?.data?.error || 'Login failed. Please check your credentials.';
      setError(message);
      throw new Error(message);
    }
  };

  // Update profile
  const updateProfile = async (profileData) => {
    setError(null);
    try {
      const res = await axios.put('/api/auth/profile', profileData);
      setUser(res.data.user);
      return res.data.user;
    } catch (err) {
      const message = err.response?.data?.error || 'Failed to update profile.';
      setError(message);
      throw new Error(message);
    }
  };

  // 1-Click Fast Login (enabled strictly when VITE_ENABLE_DEMO_MODE=true)
  const quickLogin = async (role) => {
    if (import.meta.env.VITE_ENABLE_DEMO_MODE !== 'true') {
      throw new Error('Demo quick login is disabled.');
    }
    const res = await axios.get('/api/auth/demo-users');
    const demoList = res.data?.demoAccounts || [];
    const target = demoList.find((acc) => acc.role === role);
    if (!target) {
      throw new Error('Demo account not available.');
    }
    return await login(target.email, target.password);
  };

  // Sign in / verify Google OAuth ID token
  const loginWithGoogle = async (credential) => {
    setError(null);
    try {
      const res = await axios.post('/api/auth/google', { credential });
      if (res.data?.status === 'LOGGED_IN') {
        const { token: receivedToken, user: receivedUser } = res.data;
        applyAuthSession(receivedToken, receivedUser);
      }
      return res.data;
    } catch (err) {
      const message = err.response?.data?.error || 'Google Sign-In failed. Please try again.';
      setError(message);
      throw new Error(message);
    }
  };

  // Request 6-digit password reset OTP
  const requestPasswordReset = async (emailOrPhone) => {
    try {
      const res = await axios.post('/api/auth/forgot-password', { emailOrPhone });
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.error || 'Failed to send password reset code.');
    }
  };

  // Verify OTP and set new password
  const confirmPasswordReset = async ({ emailOrPhone, otp, newPassword }) => {
    try {
      const res = await axios.post('/api/auth/reset-password', { emailOrPhone, otp, newPassword });
      return res.data;
    } catch (err) {
      throw new Error(err.response?.data?.error || 'Failed to reset password.');
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem('tuition_token');
    delete axios.defaults.headers.common['Authorization'];
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      role: user?.role, 
      login, 
      loginWithGoogle,
      requestPasswordReset,
      confirmPasswordReset,
      registerUser, 
      updateProfile, 
      quickLogin, 
      logout, 
      loading, 
      error, 
      setError 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
