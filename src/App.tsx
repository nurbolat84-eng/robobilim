/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import type { AuthUser, UserRole } from './types';
import { api, setAuthToken } from './api/client';
import { AuthPortalPage } from './pages/AuthPortalPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { StudentPage } from './pages/StudentPage';
import { TeacherPage } from './pages/TeacherPage';
import { AdminPage } from './pages/AdminPage';

function isAdminPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return normalized === '/admin';
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [lastRole, setLastRole] = useState<'student' | 'teacher'>('student');
  const [sessionPassword, setSessionPassword] = useState<string | null>(null);
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextPath: string, replace = false) => {
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState(null, '', nextPath);
      } else {
        window.history.pushState(null, '', nextPath);
      }
    }
    setPathname(nextPath);
  }, []);

  const handleAuthenticated = (
    token: string,
    authenticatedUser: AuthUser,
    initialPassword?: string,
  ) => {
    setAuthToken(token);
    setUser(authenticatedUser);
    if (authenticatedUser.role === 'student' || authenticatedUser.role === 'teacher') {
      setLastRole(authenticatedUser.role);
    }
    setSessionPassword(initialPassword ?? null);
    if (authenticatedUser.role === 'admin') {
      navigate('/admin', true);
    } else if (isAdminPath(pathname)) {
      navigate('/', true);
    }
  };

  const handleLogout = async () => {
    const wasAdmin = user?.role === 'admin';
    try {
      await api.logout();
    } catch {
      // Ignore network errors on logout and clear in-memory session immediately.
    }
    setAuthToken(null);
    setUser(null);
    setSessionPassword(null);
    if (wasAdmin) {
      navigate('/admin', true);
    }
  };

  if (!user) {
    if (isAdminPath(pathname)) {
      return (
        <AdminLoginPage
          onAuthenticated={handleAuthenticated}
          onBackToHome={() => navigate('/')}
        />
      );
    }
    return (
      <AuthPortalPage
        initialRole={lastRole}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (user.role === 'admin') {
    return (
      <AdminPage
        user={user}
        onUserUpdated={setUser}
        onLogout={handleLogout}
      />
    );
  }

  if (user.role === 'teacher') {
    return <TeacherPage user={user} onLogout={handleLogout} />;
  }

  return (
    <StudentPage
      user={user}
      onUserUpdated={setUser}
      onLogout={handleLogout}
      initialPassword={sessionPassword}
      onSessionPasswordChange={setSessionPassword}
    />
  );
}
