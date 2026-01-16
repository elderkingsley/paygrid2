import { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { Box, Toolbar, Snackbar, Alert } from '@mui/material';
import { useAuth, useAppSelector, useAppDispatch } from '@/hooks';
import { selectNotifications, removeNotification } from '@/features/ui/uiSlice';
import Header from './Header';
import Sidebar from './Sidebar';

const drawerWidth = 260;

export default function AppLayout() {
  const { isAuthenticated } = useAuth();
  const dispatch = useAppDispatch();
  const notifications = useAppSelector(selectNotifications);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleCloseNotification = (id: string) => {
    dispatch(removeNotification(id));
  };

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Header onMenuClick={handleDrawerToggle} />
      <Sidebar open={mobileOpen} onClose={handleDrawerToggle} />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          bgcolor: 'background.default',
          minHeight: '100vh',
        }}
      >
        <Toolbar />
        <Outlet />
      </Box>

      {/* Notification Snackbars */}
      {notifications.map((notification, index) => (
        <Snackbar
          key={notification.id}
          open={true}
          autoHideDuration={notification.duration || 5000}
          onClose={() => handleCloseNotification(notification.id)}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          sx={{ mt: index * 8 }}
        >
          <Alert
            onClose={() => handleCloseNotification(notification.id)}
            severity={notification.type}
            variant="filled"
            sx={{ width: '100%' }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      ))}
    </Box>
  );
}
