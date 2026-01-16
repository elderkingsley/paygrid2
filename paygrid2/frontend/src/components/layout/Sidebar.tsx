import { useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Divider,
  Collapse,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Receipt as ExpenseIcon,
  CheckCircle as ApprovalIcon,
  AccountBalance as BankingIcon,
  Payment as DisbursementIcon,
  AccountTree as AccountingIcon,
  Assessment as ReportIcon,
  Settings as SettingsIcon,
  People as UsersIcon,
  Business as DepartmentIcon,
  Store as VendorIcon,
  ExpandLess,
  ExpandMore,
} from '@mui/icons-material';
import { useState } from 'react';
import { useAuth } from '@/hooks';

const drawerWidth = 260;

interface NavItem {
  title: string;
  path?: string;
  icon: React.ReactNode;
  permission?: string;
  children?: NavItem[];
}

const navItems: NavItem[] = [
  {
    title: 'Dashboard',
    path: '/dashboard',
    icon: <DashboardIcon />,
  },
  {
    title: 'Expenses',
    path: '/expenses',
    icon: <ExpenseIcon />,
    permission: 'view expenses',
  },
  {
    title: 'Approvals',
    path: '/approvals',
    icon: <ApprovalIcon />,
    permission: 'approve expenses',
  },
  {
    title: 'Disbursements',
    path: '/disbursements',
    icon: <DisbursementIcon />,
    permission: 'process disbursements',
  },
  {
    title: 'Banking',
    path: '/banking',
    icon: <BankingIcon />,
    permission: 'view banking',
  },
  {
    title: 'Accounting',
    icon: <AccountingIcon />,
    permission: 'view accounting',
    children: [
      { title: 'Chart of Accounts', path: '/accounting/accounts', icon: <AccountingIcon /> },
      { title: 'Journal Entries', path: '/accounting/journal-entries', icon: <AccountingIcon /> },
      { title: 'Fiscal Periods', path: '/accounting/fiscal-periods', icon: <AccountingIcon /> },
    ],
  },
  {
    title: 'Reports',
    icon: <ReportIcon />,
    permission: 'view reports',
    children: [
      { title: 'Trial Balance', path: '/reports/trial-balance', icon: <ReportIcon /> },
      { title: 'Income Statement', path: '/reports/income-statement', icon: <ReportIcon /> },
      { title: 'Balance Sheet', path: '/reports/balance-sheet', icon: <ReportIcon /> },
      { title: 'Expense Summary', path: '/reports/expense-summary', icon: <ReportIcon /> },
    ],
  },
  {
    title: 'Settings',
    icon: <SettingsIcon />,
    permission: 'manage settings',
    children: [
      { title: 'Organization', path: '/settings/organization', icon: <SettingsIcon /> },
      { title: 'Users', path: '/settings/users', icon: <UsersIcon />, permission: 'manage users' },
      { title: 'Departments', path: '/settings/departments', icon: <DepartmentIcon /> },
      { title: 'Vendors', path: '/settings/vendors', icon: <VendorIcon /> },
      { title: 'Workflows', path: '/settings/workflows', icon: <SettingsIcon /> },
    ],
  },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { hasPermission, user } = useAuth();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  const toggleExpanded = (title: string) => {
    setExpandedItems((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    );
  };

  const isActive = (path?: string) => {
    if (!path) return false;
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const canViewItem = (item: NavItem): boolean => {
    if (!item.permission) return true;
    return user?.is_owner || hasPermission(item.permission);
  };

  const handleNavigation = (path?: string) => {
    if (path) {
      navigate(path);
      if (window.innerWidth < 900) {
        onClose();
      }
    }
  };

  const renderNavItem = (item: NavItem, depth = 0) => {
    if (!canViewItem(item)) return null;

    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.title);
    const active = isActive(item.path);

    return (
      <Box key={item.title}>
        <ListItem disablePadding>
          <ListItemButton
            onClick={() => {
              if (hasChildren) {
                toggleExpanded(item.title);
              } else {
                handleNavigation(item.path);
              }
            }}
            selected={active && !hasChildren}
            sx={{
              pl: 2 + depth * 2,
              borderRadius: 1,
              mx: 1,
              mb: 0.5,
              '&.Mui-selected': {
                bgcolor: 'primary.main',
                color: 'white',
                '&:hover': {
                  bgcolor: 'primary.dark',
                },
                '& .MuiListItemIcon-root': {
                  color: 'white',
                },
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.title} />
            {hasChildren && (isExpanded ? <ExpandLess /> : <ExpandMore />)}
          </ListItemButton>
        </ListItem>

        {hasChildren && (
          <Collapse in={isExpanded} timeout="auto" unmountOnExit>
            <List disablePadding>
              {item.children?.map((child) => renderNavItem(child, depth + 1))}
            </List>
          </Collapse>
        )}
      </Box>
    );
  };

  const drawerContent = (
    <>
      <Toolbar sx={{ px: 2 }}>
        <Typography variant="h5" fontWeight="bold" color="primary">
          PayGrid
        </Typography>
      </Toolbar>
      <Divider />
      <Box sx={{ overflow: 'auto', py: 1, flexGrow: 1 }}>
        <List>{navItems.map((item) => renderNavItem(item))}</List>
      </Box>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Typography variant="caption" color="text.secondary" display="block">
          {user?.organization?.name}
        </Typography>
        <Typography variant="caption" color="text.disabled">
          v1.0.0
        </Typography>
      </Box>
    </>
  );

  return (
    <>
      {/* Mobile drawer */}
      <Drawer
        variant="temporary"
        open={open}
        onClose={onClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: drawerWidth,
          },
        }}
      >
        {drawerContent}
      </Drawer>

      {/* Desktop drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: drawerWidth,
            borderRight: '1px solid',
            borderColor: 'divider',
          },
        }}
        open
      >
        {drawerContent}
      </Drawer>
    </>
  );
}
