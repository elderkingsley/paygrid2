import { useCallback } from 'react';
import { useAppDispatch } from './index';
import { addNotification, removeNotification } from '@/features/ui/uiSlice';

export const useNotification = () => {
  const dispatch = useAppDispatch();

  const showNotification = useCallback(
    (
      type: 'success' | 'error' | 'warning' | 'info',
      message: string,
      duration = 5000
    ) => {
      dispatch(addNotification({ type, message, duration }));
    },
    [dispatch]
  );

  const hideNotification = useCallback(
    (id: string) => {
      dispatch(removeNotification(id));
    },
    [dispatch]
  );

  const success = useCallback(
    (message: string, duration?: number) => {
      showNotification('success', message, duration);
    },
    [showNotification]
  );

  const error = useCallback(
    (message: string, duration?: number) => {
      showNotification('error', message, duration);
    },
    [showNotification]
  );

  const warning = useCallback(
    (message: string, duration?: number) => {
      showNotification('warning', message, duration);
    },
    [showNotification]
  );

  const info = useCallback(
    (message: string, duration?: number) => {
      showNotification('info', message, duration);
    },
    [showNotification]
  );

  return {
    showNotification,
    hideNotification,
    success,
    error,
    warning,
    info,
  };
};
