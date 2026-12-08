import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider } from './context/AuthContext';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import DashboardPage from './pages/DashboardPage';

export default function App() {
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

  const routerContent = (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Home Page */}
          <Route path="/" element={<HomePage />} />

          {/* Dedicated Sign In Page */}
          <Route path="/login" element={<LoginPage />} />

          {/* Forgot Password / OTP Reset Page */}
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Public Role-Based Registration Page */}
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Role-Based Dashboard & Profiles */}
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );

  if (googleClientId) {
    return (
      <GoogleOAuthProvider clientId={googleClientId}>
        {routerContent}
      </GoogleOAuthProvider>
    );
  }

  return routerContent;
}
