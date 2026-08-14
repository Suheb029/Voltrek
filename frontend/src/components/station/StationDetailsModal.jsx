// src/components/StationDetailsModal.jsx
import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Box,
  Typography,
  Chip,
  Divider,
  IconButton,
  Grid,
  Button,
  Alert,
  Snackbar,
  CircularProgress
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import EvStationIcon from '@mui/icons-material/EvStation';
import BoltIcon from '@mui/icons-material/Bolt';
import SpeedIcon from '@mui/icons-material/Speed';
import NavigationIcon from '@mui/icons-material/Navigation';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { getConnectorStyle } from '../../services/data/chargingStandards';
import AmenitiesDisplay from '../amenities/AmenitiesDisplay';
import RealTimeStatusDisplay from '../status/RealTimeStatusDisplay';
import { navigateToStation, copyToClipboard } from '../../services/features/navigationService';

export default function StationDetailsModal({ station, open, onClose }) {
  const [navigationLoading, setNavigationLoading] = useState(false);
  const [navigationError, setNavigationError] = useState(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [stationStatus, setStationStatus] = useState(null);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (open) {
      setNavigationError(null);
      setSnackbarOpen(false);
    }
  }, [open]);

  if (!station) return null;

  const connectors = station.connectors || [];
  const ocppData = station.ocpp || {};
  
  // Extract location data for amenities and navigation
  const stationLocation = {
    latitude: station.AddressInfo?.Latitude || station.latitude,
    longitude: station.AddressInfo?.Longitude || station.longitude,
    address: `${station.AddressInfo?.AddressLine1 || ''}, ${station.AddressInfo?.Town || ''}, ${station.AddressInfo?.StateOrProvince || ''}`.trim().replace(/^,\s*|,\s*$/g, ''),
    name: station.AddressInfo?.Title || station.name || 'Charging Station'
  };

  /**
   * Handle navigation to station
   */
  const handleNavigateToStation = async () => {
    try {
      setNavigationLoading(true);
      setNavigationError(null);

      // Create enhanced station object for navigation service
      const enhancedStation = {
        ...station,
        location: stationLocation
      };

      const success = await navigateToStation(enhancedStation);
      
      if (success) {
        setSnackbarMessage('Opening navigation app...');
        setSnackbarOpen(true);
      } else {
        throw new Error('Failed to open navigation app');
      }

    } catch (error) {
      console.error('Navigation failed:', error);
      setNavigationError(error.message);
      
      // Offer to copy coordinates as fallback
      try {
        const coordinates = `${stationLocation.latitude}, ${stationLocation.longitude}`;
        await copyToClipboard(coordinates);
        setSnackbarMessage('Navigation failed. Coordinates copied to clipboard.');
        setSnackbarOpen(true);
      } catch (copyError) {
        setNavigationError('Navigation failed and could not copy coordinates');
      }
    } finally {
      setNavigationLoading(false);
    }
  };

  /**
   * Handle station status updates from RealTimeStatusDisplay
   */
  const handleStatusUpdate = (status) => {
    setStationStatus(status);
  };

  /**
   * Handle amenities error
   */
  const handleAmenitiesError = (error) => {
    console.warn('Amenities loading error:', error);
    // Don't show error to user as amenities are supplementary
  };

  /**
   * Close snackbar
   */
  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="lg" 
      fullWidth
      PaperProps={{
        sx: {
          maxHeight: '90vh',
          height: 'auto',
          m: 2
        }
      }}
    >
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <EvStationIcon color="primary" />
          <Typography variant="h6">{stationLocation.name}</Typography>
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ 
        pb: 3, 
        maxHeight: 'calc(90vh - 120px)', 
        overflowY: 'auto',
        '&::-webkit-scrollbar': {
          width: '8px',
        },
        '&::-webkit-scrollbar-track': {
          background: '#f1f1f1',
          borderRadius: '4px',
        },
        '&::-webkit-scrollbar-thumb': {
          background: '#c1c1c1',
          borderRadius: '4px',
        },
        '&::-webkit-scrollbar-thumb:hover': {
          background: '#a8a8a8',
        }
      }}>
        {/* Location Info */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <LocationOnIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
            <Typography variant="body2" color="text.secondary">
              {stationLocation.address}
            </Typography>
          </Box>
          
          {station.AddressInfo?.Country?.Title && (
            <Typography variant="body2" color="text.secondary" sx={{ ml: 3 }}>
              {station.AddressInfo.Country.Title}
            </Typography>
          )}

          {/* Navigation Button */}
          <Box sx={{ mt: 2 }}>
            <Button
              variant="contained"
              startIcon={navigationLoading ? <CircularProgress size={16} color="inherit" /> : <NavigationIcon />}
              onClick={handleNavigateToStation}
              disabled={navigationLoading || !stationLocation.latitude || !stationLocation.longitude}
              sx={{ 
                bgcolor: '#4CAF50',
                '&:hover': { bgcolor: '#45a049' },
                textTransform: 'none',
                fontWeight: 600
              }}
            >
              {navigationLoading ? 'Opening Navigation...' : 'Navigate to Station'}
            </Button>
            
            {navigationError && (
              <Alert severity="error" sx={{ mt: 1 }}>
                {navigationError}
              </Alert>
            )}
          </Box>
        </Box>

        {/* Operator Info */}
        {station.OperatorInfo && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" gutterBottom>Operator</Typography>
            <Typography variant="body2">{station.OperatorInfo.Title}</Typography>
          </Box>
        )}

        <Divider sx={{ my: 3 }} />

        {/* Real-time Status Section */}
        {station.ID && (
          <Box sx={{ mb: 3 }}>
            <RealTimeStatusDisplay 
              stationId={station.ID}
              onStatusUpdate={handleStatusUpdate}
              autoRefresh={true}
            />
          </Box>
        )}

        <Divider sx={{ my: 3 }} />

        {/* OCPP Information */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <BoltIcon fontSize="small" color="primary" />
            OCPP Protocol Information
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
            <Chip label={`OCPP ${ocppData.ocppVersion || '1.6'}`} size="small" color="primary" variant="outlined" />
            <Chip label={`Station ID: ${station.ID}`} size="small" variant="outlined" />
            {stationStatus && (
              <Chip 
                label={`${stationStatus.availableConnectors}/${stationStatus.totalConnectors} Available`}
                size="small" 
                color={stationStatus.availableConnectors > 0 ? 'success' : 'warning'}
                variant="outlined"
              />
            )}
          </Box>
        </Box>

        <Divider sx={{ my: 3 }} />

        {/* Static Connectors Information (fallback when real-time data unavailable) */}
        {connectors.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <SpeedIcon fontSize="small" color="primary" />
              Connector Specifications ({connectors.length})
            </Typography>

            <Grid container spacing={2} sx={{ mt: 1 }}>
              {connectors.map((conn, idx) => {
                const iecStandard = conn.iecStandard;
                const style = iecStandard ? getConnectorStyle(iecStandard.id) : { color: '#757575' };
                const status = conn.realTimeStatus?.status;

                return (
                  <Grid item xs={12} sm={6} key={idx}>
                    <Box
                      sx={{
                        p: 2,
                        border: '1px solid #e0e0e0',
                        borderRadius: 2,
                        bgcolor: '#fafafa'
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="body2" fontWeight={600}>
                          Connector {idx + 1}
                        </Typography>
                        {status && (
                          <Chip
                            label={status.status}
                            size="small"
                            sx={{
                              bgcolor: status.color,
                              color: 'white',
                              fontSize: 11
                            }}
                          />
                        )}
                      </Box>

                      {/* IEC Standard */}
                      {iecStandard && (
                        <Box sx={{ mb: 1 }}>
                          <Typography variant="caption" color="text.secondary">
                            Standard
                          </Typography>
                          <Typography variant="body2" fontWeight={500} sx={{ color: style.color }}>
                            {iecStandard.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {iecStandard.standard}
                          </Typography>
                        </Box>
                      )}

                      {/* Connection Type */}
                      <Box sx={{ mb: 1 }}>
                        <Typography variant="caption" color="text.secondary">
                          Type
                        </Typography>
                        <Typography variant="body2">
                          {conn.ConnectionType?.Title || 'Unknown'}
                        </Typography>
                      </Box>

                      {/* Power */}
                      {conn.PowerKW && (
                        <Box sx={{ mb: 1 }}>
                          <Typography variant="caption" color="text.secondary">
                            Power
                          </Typography>
                          <Typography variant="body2" fontWeight={600}>
                            {conn.PowerKW} kW
                          </Typography>
                        </Box>
                      )}

                      {/* Charging Level */}
                      {conn.chargingLevel && (
                        <Box>
                          <Typography variant="caption" color="text.secondary">
                            Charging Level
                          </Typography>
                          <Typography variant="body2">
                            {conn.chargingLevel.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {conn.chargingLevel.chargingTime}
                          </Typography>
                        </Box>
                      )}

                      {/* Current Type */}
                      {conn.CurrentType && (
                        <Box sx={{ mt: 1 }}>
                          <Chip
                            label={conn.CurrentType.Title}
                            size="small"
                            variant="outlined"
                            sx={{ fontSize: 11 }}
                          />
                        </Box>
                      )}
                    </Box>
                  </Grid>
                );
              })}
            </Grid>
          </Box>
        )}

        <Divider sx={{ my: 3 }} />

        {/* Nearby Amenities Section */}
        {stationLocation.latitude && stationLocation.longitude && (
          <Box sx={{ mb: 3 }}>
            <AmenitiesDisplay 
              stationLocation={stationLocation}
              radius={2000}
              onError={handleAmenitiesError}
            />
          </Box>
        )}

        {/* Additional Info */}
        {station.UsageCost && (
          <Box sx={{ mt: 3, p: 2, bgcolor: '#e3f2fd', borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary">
              Usage Cost
            </Typography>
            <Typography variant="body2">{station.UsageCost}</Typography>
          </Box>
        )}

        {/* Snackbar for notifications */}
        <Snackbar
          open={snackbarOpen}
          autoHideDuration={4000}
          onClose={handleSnackbarClose}
          message={snackbarMessage}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        />
      </DialogContent>
    </Dialog>
  );
}

