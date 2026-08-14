import React, { useState, useEffect } from 'react'
import { 
  AppBar, 
  Toolbar, 
  Typography, 
  Box, 
  Button, 
  Avatar, 
  Menu, 
  MenuItem, 
  ListItemIcon, 
  ListItemText,
  Divider
} from '@mui/material'
import { 
  Person, 
  Logout, 
  Settings 
} from '@mui/icons-material'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom'
import logo from '../../assets/logo192.png'
import apiService from '../../services/api/apiService'

export default function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [userInfo, setUserInfo] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const navItems = [
    { label: "Find Stations", path: "/find-stations" },
    { label: "Plan Route", path: "/plan" },
    { label: "Map", path: "/map" },
    { label: "Navigation", path: "/navigation" }
  ];

  useEffect(() => {
    const checkAuth = () => {
      const authenticated = apiService.isAuthenticated();
      setIsAuthenticated(authenticated);
      
      if (authenticated) {
        const info = apiService.getUserInfo();
        const storedName = localStorage.getItem('userName');
        setUserInfo({
          ...info,
          name: storedName || `${info?.email?.split('@')[0] || 'User'}`
        });
      }
    };

    checkAuth();
    // Check auth status on storage changes
    window.addEventListener('storage', checkAuth);
    return () => window.removeEventListener('storage', checkAuth);
  }, [pathname]);

  const handleAvatarClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleProfile = () => {
    handleMenuClose();
    navigate('/profile');
  };

  const handleLogout = () => {
    handleMenuClose();
    apiService.logout();
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    setIsAuthenticated(false);
    setUserInfo(null);
    navigate('/login');
  };

  const getInitials = () => {
    if (!userInfo?.name) return 'U';
    const names = userInfo.name.split(' ');
    if (names.length >= 2) {
      return `${names[0].charAt(0)}${names[1].charAt(0)}`.toUpperCase();
    }
    return userInfo.name.charAt(0).toUpperCase();
  };

  return (
    <AppBar
      position="static"
      color="transparent"
      elevation={0}
      sx={{ 
        bgcolor: 'white', 
        borderBottom: '1px solid #e0e0e0',
        zIndex: 1400
      }}
    >
      <Toolbar sx={{ px: 3, justifyContent: 'space-between' }}>
        {/* Left Logo - moved more right */}
        <Box 
          component={RouterLink}
          to={isAuthenticated ? "/map" : "/"}
          sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 1.5,
            textDecoration: 'none',
            color: 'inherit',
            ml: 4 // Move logo more right
          }}
        >
          <Box
            component="img"
            src={logo}
            alt="Voltrek Logo"
            sx={{ 
              height: 40,
              width: 'auto'
            }}
          />
          <Typography
            variant="h6"
            sx={{ 
              color: '#333', 
              fontWeight: 700,
              fontSize: 18
            }}
          >
            Voltrek
          </Typography>
        </Box>

        {/* Center Navigation - positioned in center */}
        {isAuthenticated && (
          <Box sx={{ 
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex', 
            gap: 1
          }}>
            {navItems.map((item) => (
              <Button
                key={item.path}
                component={RouterLink}
                to={item.path}
                variant={pathname === item.path ? "contained" : "text"}
                sx={{
                  textTransform: "none",
                  fontSize: "0.95rem",
                  px: 2.5,
                  py: 0.8,
                  borderRadius: "8px",
                  color: pathname === item.path ? "white" : "#666",
                  bgcolor: pathname === item.path ? "#2196F3" : "transparent",
                  fontWeight: 500,
                  ":hover": {
                    bgcolor: pathname === item.path ? "#1976D2" : "#f5f5f5"
                  }
                }}
              >
                {item.label}
              </Button>
            ))}
          </Box>
        )}

        {/* Right Avatar - moved more left */}
        {isAuthenticated ? (
          <>
            <Avatar 
              sx={{ 
                width: 36, 
                height: 36, 
                bgcolor: "#2196F3", 
                cursor: "pointer",
                fontSize: 14,
                mr: 6 // Move avatar more left
              }}
              onClick={handleAvatarClick}
            >
              {getInitials()}
            </Avatar>
            
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              onClick={handleMenuClose}
              PaperProps={{
                elevation: 3,
                sx: {
                  overflow: 'visible',
                  filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
                  mt: 1.5,
                  minWidth: 200,
                  '& .MuiAvatar-root': {
                    width: 32,
                    height: 32,
                    ml: -0.5,
                    mr: 1,
                  },
                  '&:before': {
                    content: '""',
                    display: 'block',
                    position: 'absolute',
                    top: 0,
                    right: 14,
                    width: 10,
                    height: 10,
                    bgcolor: 'background.paper',
                    transform: 'translateY(-50%) rotate(45deg)',
                    zIndex: 0,
                  },
                },
              }}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              <MenuItem sx={{ py: 1.5 }}>
                <Avatar sx={{ bgcolor: '#2196F3', mr: 2 }}>{getInitials()}</Avatar>
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {userInfo?.name || 'User'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {userInfo?.email || ''}
                  </Typography>
                </Box>
              </MenuItem>
              
              <Divider />
              
              <MenuItem onClick={handleProfile} sx={{ py: 1 }}>
                <ListItemIcon>
                  <Person fontSize="small" />
                </ListItemIcon>
                <ListItemText>Profile</ListItemText>
              </MenuItem>
              
              <MenuItem onClick={handleLogout} sx={{ py: 1 }}>
                <ListItemIcon>
                  <Logout fontSize="small" />
                </ListItemIcon>
                <ListItemText>Logout</ListItemText>
              </MenuItem>
            </Menu>
          </>
        ) : (
          <Box sx={{ mr: 6 }}>
            <Button
              component={RouterLink}
              to="/login"
              variant="outlined"
              sx={{ mr: 1 }}
            >
              Login
            </Button>
            <Button
              component={RouterLink}
              to="/register"
              variant="contained"
            >
              Register
            </Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  )
}

