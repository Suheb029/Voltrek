import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Avatar,
  Grid,
  Alert,
  CircularProgress,
  Divider,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Chip
} from '@mui/material';
import {
  Person,
  Email,
  Phone,
  DirectionsCar,
  BatteryChargingFull,
  Edit,
  Save,
  Cancel,
  Navigation,
  Delete,
  PlayArrow
} from '@mui/icons-material';
import Navbar from '../../components/common/Navbar';
import apiService from '../../services/api/apiService';
import { getSavedRoutes, deleteSavedRoute } from '../../services/features/routeService';


const Profile = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [profile, setProfile] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    vehicle_model: '',
    vehicle_range: '',
    preferred_connector_types: []
  });

  const [editedProfile, setEditedProfile] = useState({});
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [loadingRoutes, setLoadingRoutes] = useState(false);

  const connectorTypes = [
    'Type 1 (J1772)',
    'Type 2 (Mennekes)',
    'CCS1',
    'CCS2',
    'CHAdeMO',
    'Tesla Supercharger',
    'GB/T'
  ];

  useEffect(() => {
    // Check if user is authenticated
    if (!apiService.isAuthenticated()) {
      navigate('/login');
      return;
    }
    
    fetchProfile();
    fetchSavedRoutes();
  }, [navigate]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await apiService.getProfile();
      
      if (response.success) {
        setProfile(response.data);
        setEditedProfile(response.data);
      } else {
        setError('Failed to load profile');
      }
    } catch (error) {
      console.error('Profile fetch error:', error);
      setError(error.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setEditing(true);
    setEditedProfile({ ...profile });
    setError('');
    setSuccess('');
  };

  const handleCancel = () => {
    setEditing(false);
    setEditedProfile({ ...profile });
    setError('');
    setSuccess('');
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      
      const response = await apiService.updateProfile(editedProfile);
      
      if (response.success) {
        setProfile({ ...editedProfile });
        setEditing(false);
        setSuccess('Profile updated successfully!');
      } else {
        setError('Failed to update profile');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      setError(error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field, value) => {
    setEditedProfile(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleConnectorTypeChange = (event) => {
    const value = event.target.value;
    setEditedProfile(prev => ({
      ...prev,
      preferred_connector_types: typeof value === 'string' ? value.split(',') : value
    }));
  };

  // Fetch saved routes
  const fetchSavedRoutes = async () => {
    try {
      setLoadingRoutes(true);
      const token = localStorage.getItem('voltrek_token');
      console.log('Fetching saved routes, token:', token ? 'exists' : 'missing');
      if (token) {
        const routes = await getSavedRoutes(token);
        console.log('Fetched routes:', routes);
        setSavedRoutes(routes);
      } else {
        console.log('No token found, user not logged in');
      }
    } catch (error) {
      console.error('Error fetching saved routes:', error);
      setSavedRoutes([]);
    } finally {
      setLoadingRoutes(false);
    }
  };

  // Delete saved route
  const handleDeleteRoute = async (routeId) => {
    if (!window.confirm('Are you sure you want to delete this route?')) {
      return;
    }

    try {
      const token = localStorage.getItem('voltrek_token');
      await deleteSavedRoute(routeId, token);
      setSavedRoutes(prev => prev.filter(route => route._id !== routeId));
    } catch (error) {
      console.error('Error deleting route:', error);
      alert('Failed to delete route. Please try again.');
    }
  };

  // Load route for navigation
  const handleLoadRoute = (route) => {
    if (window.confirm(`Load route: ${route.name}?`)) {
      localStorage.setItem('currentRoute', JSON.stringify(route));
      navigate('/navigation', { state: { routePlan: route } });
    }
  };

  const getInitials = () => {
    const firstName = profile.first_name || '';
    const lastName = profile.last_name || '';
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <Container maxWidth="md" sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress />
        </Container>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          {/* Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
            <Avatar
              sx={{
                width: 80,
                height: 80,
                bgcolor: '#2196F3',
                fontSize: '2rem',
                mr: 3
              }}
            >
              {getInitials()}
            </Avatar>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" gutterBottom>
                {profile.first_name} {profile.last_name}
              </Typography>
              <Typography variant="body1" color="text.secondary">
                {profile.email}
              </Typography>
            </Box>
            {!editing ? (
              <Button
                variant="contained"
                startIcon={<Edit />}
                onClick={handleEdit}
                sx={{ ml: 2 }}
              >
                Edit Profile
              </Button>
            ) : (
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  variant="contained"
                  startIcon={<Save />}
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save'}
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Cancel />}
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </Box>
            )}
          </Box>

          <Divider sx={{ mb: 3 }} />

          {/* Alerts */}
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}
          
          {success && (
            <Alert severity="success" sx={{ mb: 3 }}>
              {success}
            </Alert>
          )}

          {/* Profile Form */}
          <Grid container spacing={3}>
            {/* Personal Information */}
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Person /> Personal Information
              </Typography>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="First Name"
                value={editing ? editedProfile.first_name || '' : profile.first_name || ''}
                onChange={(e) => handleInputChange('first_name', e.target.value)}
                disabled={!editing}
                variant={editing ? "outlined" : "filled"}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Last Name"
                value={editing ? editedProfile.last_name || '' : profile.last_name || ''}
                onChange={(e) => handleInputChange('last_name', e.target.value)}
                disabled={!editing}
                variant={editing ? "outlined" : "filled"}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email"
                value={profile.email || ''}
                disabled={true}
                variant="filled"
                InputProps={{
                  startAdornment: <Email sx={{ mr: 1, color: 'text.secondary' }} />
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Phone"
                value={editing ? editedProfile.phone || '' : profile.phone || ''}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                disabled={!editing}
                variant={editing ? "outlined" : "filled"}
                InputProps={{
                  startAdornment: <Phone sx={{ mr: 1, color: 'text.secondary' }} />
                }}
              />
            </Grid>

            {/* Vehicle Information */}
            <Grid item xs={12} sx={{ mt: 2 }}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <DirectionsCar /> Vehicle Information
              </Typography>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Vehicle Model"
                value={editing ? editedProfile.vehicle_model || '' : profile.vehicle_model || ''}
                onChange={(e) => handleInputChange('vehicle_model', e.target.value)}
                disabled={!editing}
                variant={editing ? "outlined" : "filled"}
                placeholder="e.g., Tesla Model 3, Nissan Leaf"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Vehicle Range (km)"
                type="number"
                value={editing ? editedProfile.vehicle_range || '' : profile.vehicle_range || ''}
                onChange={(e) => handleInputChange('vehicle_range', e.target.value)}
                disabled={!editing}
                variant={editing ? "outlined" : "filled"}
                InputProps={{
                  startAdornment: <BatteryChargingFull sx={{ mr: 1, color: 'text.secondary' }} />
                }}
              />
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth disabled={!editing}>
                <InputLabel>Preferred Connector Types</InputLabel>
                <Select
                  multiple
                  value={editing ? editedProfile.preferred_connector_types || [] : profile.preferred_connector_types || []}
                  onChange={handleConnectorTypeChange}
                  variant={editing ? "outlined" : "filled"}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size="small" />
                      ))}
                    </Box>
                  )}
                >
                  {connectorTypes.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          {/* Saved Routes Section */}
          <Grid item xs={12} sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Navigation /> Saved Routes
            </Typography>
          </Grid>

          <Grid item xs={12}>
            {loadingRoutes ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : savedRoutes.length > 0 ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {savedRoutes.map((route) => (
                  <Paper
                    key={route._id}
                    sx={{
                      p: 2,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      border: '1px solid #e0e0e0',
                      '&:hover': {
                        borderColor: '#2196F3',
                        boxShadow: '0 2px 8px rgba(33, 150, 243, 0.2)'
                      }
                    }}
                  >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
                        {route.name}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                        <Typography variant="caption" color="text.secondary">
                          📍 {route.total_distance}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          ⏱️ {route.total_time}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                        Saved: {new Date(route.created_at).toLocaleDateString()}
                      </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<PlayArrow />}
                        onClick={() => handleLoadRoute(route)}
                        sx={{
                          bgcolor: '#4CAF50',
                          '&:hover': { bgcolor: '#45a049' }
                        }}
                      >
                        Navigate
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        startIcon={<Delete />}
                        onClick={() => handleDeleteRoute(route._id)}
                      >
                        Delete
                      </Button>
                    </Box>
                  </Paper>
                ))}
              </Box>
            ) : (
              <Paper sx={{
                p: 4,
                textAlign: 'center',
                bgcolor: '#f8f9fa',
                border: '2px dashed #e0e0e0'
              }}>
                <Navigation sx={{ fontSize: 48, color: '#ccc', mb: 2 }} />
                <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
                  No saved routes yet
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Plan a route and save it to see it here
                </Typography>
              </Paper>
            )}
          </Grid>

          {/* Account Actions */}
          <Divider sx={{ my: 4 }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Member since: {new Date(profile.created_at).toLocaleDateString()}
            </Typography>
            <Button
              variant="outlined"
              color="error"
              onClick={() => {
                apiService.logout();
                navigate('/login');
              }}
            >
              Logout
            </Button>
          </Box>
        </Paper>
      </Container>
    </>
  );
};

export default Profile;
