import { AppBar, Badge, Box, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem, Toolbar, Tooltip, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Bell, GraduationCap, LogOut, Menu as MenuIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { AppAvatar } from '../components/ui/AppAvatar';
import { AppThemeToggle } from '../components/ui/AppThemeToggle';
import { navByRole, roleLabel } from '../config/nav';
import { logout } from '../features/auth/authSlice';
import { NotificationPanel } from '../features/notifications/NotificationPanel';
import { fetchNotifications } from '../features/notifications/notificationsSlice';

const WIDTH = 264;

export default function RoleLayout() {
  const user = useAppSelector((s) => s.auth.user)!;
  const unread = useAppSelector((s) => s.notifications.unread);
  const dispatch = useAppDispatch();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const [open, setOpen] = useState(false);
  const [bell, setBell] = useState<HTMLElement | null>(null);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const loc = useLocation();
  const items = navByRole[user.role];

  useEffect(() => {
    dispatch(fetchNotifications());
    const t = setInterval(() => dispatch(fetchNotifications()), 60000);
    return () => clearInterval(t);
  }, [dispatch]);
  useEffect(() => setOpen(false), [loc.pathname]);

  const nav = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, px: 2.5, height: 64 }}>
        <Box sx={{ width: 36, height: 36, borderRadius: 2.5, bgcolor: 'primary.main', color: 'primary.contrastText', display: 'grid', placeItems: 'center' }}><GraduationCap size={20} /></Box>
        <Box>
          <Typography sx={{ fontWeight: 800, lineHeight: 1.1 }}>Smart School</Typography>
          <Typography variant="caption" color="text.secondary">Connect · {roleLabel[user.role]}</Typography>
        </Box>
      </Box>
      <Divider />
      <List component="nav" aria-label="Main navigation" sx={{ px: 1.5, py: 1.5, flex: 1, overflowY: 'auto' }}>
        {items.map((it) => (
          <ListItemButton
            key={it.to}
            component={NavLink}
            to={it.to}
            sx={{ borderRadius: 3, mb: 0.5, minHeight: 46, '&.active': { bgcolor: (t) => `${t.palette.primary.main}22`, color: 'primary.main', fontWeight: 700 } }}
          >
            <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>{it.icon}</ListItemIcon>
            <ListItemText primary={it.label} primaryTypographyProps={{ fontWeight: 'inherit', fontSize: '0.95rem' }} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      {desktop ? (
        <Drawer variant="permanent" sx={{ width: WIDTH, flexShrink: 0, '& .MuiDrawer-paper': { width: WIDTH, borderRight: 1, borderColor: 'divider', bgcolor: 'background.paper' } }}>{nav}</Drawer>
      ) : (
        <Drawer open={open} onClose={() => setOpen(false)} ModalProps={{ keepMounted: true }} sx={{ '& .MuiDrawer-paper': { width: WIDTH, bgcolor: 'background.paper' } }}>{nav}</Drawer>
      )}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar position="sticky" color="inherit" elevation={0} sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
          <Toolbar sx={{ gap: 1 }}>
            {!desktop && <IconButton aria-label="Open menu" edge="start" onClick={() => setOpen(true)}><MenuIcon /></IconButton>}
            <Box sx={{ flex: 1 }} />
            <AppThemeToggle />
            <Tooltip title="Notifications">
              <IconButton aria-label={`Notifications, ${unread} unread`} onClick={(e) => setBell(e.currentTarget)}>
                <Badge badgeContent={unread} color="error" max={99}><Bell size={20} /></Badge>
              </IconButton>
            </Tooltip>
            <IconButton aria-label="Account menu" onClick={(e) => setMenu(e.currentTarget)}><AppAvatar name={user.name} size={34} /></IconButton>
          </Toolbar>
        </AppBar>
        <NotificationPanel anchor={bell} onClose={() => setBell(null)} />
        <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
          <Box sx={{ px: 2, py: 1 }}>
            <Typography sx={{ fontWeight: 700 }}>{user.name}</Typography>
            <Typography variant="caption" color="text.secondary">{roleLabel[user.role]} · {user.userId}</Typography>
          </Box>
          <Divider />
          <MenuItem onClick={() => dispatch(logout())}><LogOut size={16} style={{ marginRight: 10 }} /> Sign out</MenuItem>
        </Menu>
        <Box component="main" sx={{ p: { xs: 2, md: 4 }, width: '100%', maxWidth: 1280, mx: 'auto' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
