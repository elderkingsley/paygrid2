import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from './index';
import {
  setCredentials,
  logout as logoutAction,
  selectCurrentUser,
  selectIsAuthenticated,
} from '@/features/auth/authSlice';
import { useLogoutMutation } from '@/api/authApi';
import type { User } from '@/types';

export const useAuth = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const [logoutApi] = useLogoutMutation();

  const login = useCallback(
    (userData: User, token: string) => {
      dispatch(setCredentials({ user: userData, token }));
    },
    [dispatch]
  );

  const logout = useCallback(async () => {
    try {
      await logoutApi().unwrap();
    } catch {
      // Ignore errors - log out locally anyway
    }
    dispatch(logoutAction());
    navigate('/login');
  }, [dispatch, logoutApi, navigate]);

  const hasPermission = useCallback(
    (permission: string) => {
      if (!user) return false;
      return user.permissions?.includes(permission) || user.is_owner;
    },
    [user]
  );

  const hasRole = useCallback(
    (role: string) => {
      if (!user) return false;
      return user.roles?.some((r) => r.name === role) || user.is_owner;
    },
    [user]
  );

  const hasAnyPermission = useCallback(
    (permissions: string[]) => {
      if (!user) return false;
      if (user.is_owner) return true;
      return permissions.some((p) => user.permissions?.includes(p));
    },
    [user]
  );

  const hasAnyRole = useCallback(
    (roles: string[]) => {
      if (!user) return false;
      if (user.is_owner) return true;
      return roles.some((role) => user.roles?.some((r) => r.name === role));
    },
    [user]
  );

  return {
    user,
    isAuthenticated,
    login,
    logout,
    hasPermission,
    hasRole,
    hasAnyPermission,
    hasAnyRole,
  };
};
