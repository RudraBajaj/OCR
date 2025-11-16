import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Avatar,
  Chip,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Upload as UploadIcon,
  Search as SearchIcon,
  Logout as LogoutIcon,
  Description as DocumentIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <AppBar 
      position="static" 
      sx={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
      }}
    >
      <Toolbar sx={{ py: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
          <DocumentIcon sx={{ mr: 1.5, fontSize: 28 }} />
          <Typography 
            variant="h6" 
            component={Link}
            to={user ? "/dashboard" : "/login"}
            sx={{ 
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: 'white', 
              textDecoration: 'none',
              '&:hover': {
                opacity: 0.9,
              },
            }}
          >
            Document OCR
          </Typography>
        </Box>
        {user && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button 
              color="inherit" 
              component={Link} 
              to="/dashboard"
              startIcon={<DashboardIcon />}
              sx={{ 
                fontWeight: 500,
                '&:hover': { 
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                },
              }}
            >
              Dashboard
            </Button>
            <Button 
              color="inherit" 
              component={Link} 
              to="/upload"
              startIcon={<UploadIcon />}
              sx={{ 
                fontWeight: 500,
                '&:hover': { 
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                },
              }}
            >
              Upload
            </Button>
            <Button 
              color="inherit" 
              component={Link} 
              to="/search"
              startIcon={<SearchIcon />}
              sx={{ 
                fontWeight: 500,
                '&:hover': { 
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                },
              }}
            >
              Search
            </Button>
            <Chip
              avatar={
                <Avatar sx={{ bgcolor: 'rgba(255, 255, 255, 0.2)', color: 'white' }}>
                  {user.username?.charAt(0).toUpperCase()}
                </Avatar>
              }
              label={user.username}
              sx={{ 
                ml: 2,
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                color: 'white',
                fontWeight: 500,
              }}
            />
            <Button 
              color="inherit" 
              onClick={handleLogout}
              startIcon={<LogoutIcon />}
              sx={{ 
                ml: 1,
                fontWeight: 500,
                '&:hover': { 
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                },
              }}
            >
              Logout
            </Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;

