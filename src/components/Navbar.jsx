import { AppBar, Toolbar, Typography, Button, Box } from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ErrorBoundary from './ErrorBoundary';

const Navbar = () => {
  const { currentUser, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  // Don't show navbar on login page
  if (location.pathname === '/login') return null;

  return (
    <ErrorBoundary>
      <AppBar position="static">
        <Toolbar>
          <Typography 
            variant="h6" 
            component="div" 
            sx={{ 
              flexGrow: 1, 
              cursor: 'pointer',
              '&:hover': { textDecoration: 'underline' }
            }}
            onClick={() => navigate(isAdmin ? '/admin-dashboard' : '/user-dashboard')}
          >
            Raut Estates
          </Typography>
          {currentUser && (
            <Box>
              {isAdmin && (
                <Button 
                  color="inherit" 
                  onClick={() => navigate('/admin-dashboard')}
                >
                  Admin Dashboard
                </Button>
              )}
              <Button 
                color="inherit" 
                onClick={() => navigate(isAdmin ? '/admin-dashboard' : '/user-dashboard')}
              >
                {isAdmin ? 'View Dashboard' : 'My Dashboard'}
              </Button>
              <Button 
                color="inherit" 
                onClick={handleLogout}
                sx={{ ml: 1 }}
              >
                Logout
              </Button>
            </Box>
          )}
        </Toolbar>
      </AppBar>
    </ErrorBoundary>
  );
};

export default Navbar;
