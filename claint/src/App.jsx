/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { authService } from './services/authService';
import { AuthLayout } from './components/AuthLayout';
import { AppLayout } from './components/AppLayout';
import { RegisterView } from './components/RegisterView';
import { EmailVerifyView } from './components/EmailVerifyView';
import { LoginView } from './components/LoginView';
import { ForgotPasswordView } from './components/ForgotPasswordView';
import { ResetPasswordView } from './components/ResetPasswordView';
import { TodoView } from './components/TodoView';
import { CategoriesView } from './components/CategoriesView';

function AppRoutes() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(() => authService.getCurrentUser());

  useEffect(() => {
    const existingUser = authService.getCurrentUser();
    if (existingUser) {
      setCurrentUser(existingUser);
    }
  }, []);

  const handleAuthSuccess = (user) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
    navigate('/login');
  };

  return (
    <Routes>
      {/* Entry route */}
      <Route
        path="/"
        element={<Navigate to={currentUser ? '/todos' : '/register'} replace />}
      />

      {/* Public Auth Pages */}
      <Route
        path="/register"
        element={
          <AuthLayout>
            <RegisterView onGoogleSuccess={handleAuthSuccess} />
          </AuthLayout>
        }
      />

      <Route
        path="/verify-email/:token"
        element={
          <AuthLayout>
            <EmailVerifyView />
          </AuthLayout>
        }
      />

      <Route
        path="/login"
        element={
          <AuthLayout>
            <LoginView onLoginSuccess={handleAuthSuccess} />
          </AuthLayout>
        }
      />

      <Route
        path="/forgot-password"
        element={
          <AuthLayout>
            <ForgotPasswordView />
          </AuthLayout>
        }
      />

      <Route
        path="/reset-password"
        element={
          <AuthLayout>
            <ResetPasswordView />
          </AuthLayout>
        }
      />

      {/* Protected Workspace Pages */}
      <Route
        path="/todos"
        element={
          currentUser ? (
            <AppLayout currentUser={currentUser} onLogout={handleLogout}>
              <TodoView currentUser={currentUser} />
            </AppLayout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route
        path="/categories"
        element={
          currentUser ? (
            <AppLayout currentUser={currentUser} onLogout={handleLogout}>
              <CategoriesView />
            </AppLayout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Fallback */}
      <Route
        path="*"
        element={<Navigate to={currentUser ? '/todos' : '/register'} replace />}
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
