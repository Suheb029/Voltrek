// src/components/RealTimeStatusDisplay.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Chip,
  Grid,
  Card,
  CardContent,
  LinearProgress,
  IconButton,
  Tooltip,
  Alert,
  Skeleton,
  Divider
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import BoltIcon from '@mui/icons-material/Bolt';
import SpeedIcon from '@mui/icons-material/Speed';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ErrorIcon from '@mui/icons-material/Error';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import {
  getStationStatus,
  subscribeToStatusUpdates,
  getConnectorStatusStyle,
  calculateAvailabilityPercentage,
  hasAvailableConnectors,
  getNextAvailableConnector,
  clearStatusCache
} from '../../services/features/realTimeStatusService';

/**
 * Enhanced RealTimeStatusDisplay Component
 * Shows real-time charging connector availability with visual indicators
 */
export default function RealTimeStatusDisplay({ 
  stationId, 
  onStatusUpdate = null,
  autoRefresh = true,
  refreshInterval = 30000 // 30 seconds
}) {
  const [stationStatus, setStationStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  /**
   * Fetch station status
   */
  const fetchStationStatus = useCallback(async () => {
    if (!stationId) return;

    try {
      setLoading(true);
      setError(null);

      console.log('Fetching real-time status for station:', stationId);
      
      const status = await getStationStatus(stationId);
      setStationStatus(status);
      setLastUpdated(new Date());

      // Call status update callback if provided
      if (onStatusUpdate) {
        onStatusUpdate(status);
      }

    } catch (err) {
      console.error('Error fetching station status:', err);
      setError(err.message || 'Failed to load real-time status');
    } finally {
      setLoading(false);
    }
  }, [stationId, onStatusUpdate]);

  /**
   * Handle manual refresh
   */
  const handleRefresh = () => {
    clearStatusCache();
    setRetryCount(prev => prev + 1);
    fetchStationStatus();
  };

  /**
   * Handle retry on error
   */
  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    fetchStationStatus();
  };

  // Initial fetch
  useEffect(() => {
    fetchStationStatus();
  }, [fetchStationStatus]);

  // Auto-refresh subscription
  useEffect(() => {
    if (!autoRefresh || !stationId) return;

    const unsubscribe = subscribeToStatusUpdates(stationId, (status) => {
      setStationStatus(status);
      setLastUpdated(new Date());
      
      if (onStatusUpdate) {
        onStatusUpdate(status);
      }
    });

    return unsubscribe;
  }, [stationId, autoRefresh, onStatusUpdate]);

  /**
   * Format time since last update
   */
  const formatTimeSince = (date) => {
    if (!date) return '';
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  /**
   * Get availability summary
   */
  const getAvailabilitySummary = () => {
    if (!stationStatus) return null;
    
    const percentage = calculateAvailabilityPercentage(stationStatus);
    const available = hasAvailableConnectors(stationStatus);
    
    return {
      percentage,
      available,
      text: available ? 'Available' : 'All Occupied',
      color: available ? '#4CAF50' : '#FF9800'
    };
  };

  // Show loading state
  if (loading && !stationStatus) {
    return (
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#333', display: 'flex', alignItems: 'center', gap: 1 }}>
            <BoltIcon color="primary" />
            Real-time Availability
          </Typography>
        </Box>
        
        {/* Loading skeletons */}
        <Box sx={{ mb: 2 }}>
          <Skeleton variant="rectangular" height={60} sx={{ borderRadius: 2, mb: 1 }} />
          <Grid container spacing={2}>
            {[...Array(2)].map((_, i) => (
              <Grid item xs={12} sm={6} key={i}>
                <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 2 }} />
              </Grid>
            ))}
          </Grid>
        </Box>
      </Box>
    );
  }

  // Show error state
  if (error) {
    return (
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#333', display: 'flex', alignItems: 'center', gap: 1 }}>
            <BoltIcon color="primary" />
            Real-time Availability
          </Typography>
          <IconButton onClick={handleRetry} size="small" title="Retry">
            <RefreshIcon />
          </IconButton>
        </Box>
        
        <Alert 
          severity="error" 
          action={
            <IconButton onClick={handleRetry} size="small" color="inherit">
              <RefreshIcon />
            </IconButton>
          }
          sx={{ mb: 2 }}
        >
          {error}
          {retryCount > 0 && ` (Attempt ${retryCount + 1})`}
        </Alert>
      </Box>
    );
  }

  if (!stationStatus) {
    return (
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 600, color: '#333', display: 'flex', alignItems: 'center', gap: 1 }}>
          <BoltIcon color="primary" />
          Real-time Availability
        </Typography>
        <Alert severity="info" sx={{ mt: 2 }}>
          No real-time data available for this station.
        </Alert>
      </Box>
    );
  }

  const availabilitySummary = getAvailabilitySummary();
  const nextAvailable = getNextAvailableConnector(stationStatus);

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, color: '#333', display: 'flex', alignItems: 'center', gap: 1 }}>
          <BoltIcon color="primary" />
          Real-time Availability
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {lastUpdated && (
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
              Updated {formatTimeSince(lastUpdated)}
            </Typography>
          )}
          <IconButton onClick={handleRefresh} size="small" title="Refresh">
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* Availability Summary */}
      <Card elevation={0} sx={{ mb: 2, border: '1px solid #e0e0e0', borderRadius: 2 }}>
        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#333' }}>
              Station Availability
            </Typography>
            <Chip
              label={availabilitySummary.text}
              size="small"
              sx={{
                bgcolor: availabilitySummary.color + '15',
                color: availabilitySummary.color,
                fontWeight: 600,
                fontSize: '0.75rem'
              }}
            />
          </Box>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
            <Typography variant="body2" color="text.secondary" sx={{ minWidth: 'fit-content' }}>
              {stationStatus.availableConnectors} of {stationStatus.totalConnectors} available
            </Typography>
            <LinearProgress
              variant="determinate"
              value={availabilitySummary.percentage}
              sx={{
                flex: 1,
                height: 6,
                borderRadius: 3,
                bgcolor: '#f0f0f0',
                '& .MuiLinearProgress-bar': {
                  bgcolor: availabilitySummary.color,
                  borderRadius: 3
                }
              }}
            />
            <Typography variant="body2" sx={{ fontWeight: 600, color: availabilitySummary.color, minWidth: 'fit-content' }}>
              {availabilitySummary.percentage}%
            </Typography>
          </Box>

          {nextAvailable && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CheckCircleIcon sx={{ fontSize: 16, color: '#4CAF50' }} />
              <Typography variant="caption" color="text.secondary">
                Next available: Connector {nextAvailable.connectorId} ({nextAvailable.powerKW} kW)
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Connectors Grid */}
      <Grid container spacing={2}>
        {stationStatus.connectorStatuses.map((connector) => {
          const statusStyle = getConnectorStatusStyle(connector.status);
          
          return (
            <Grid item xs={12} sm={6} key={connector.connectorId}>
              <Card 
                elevation={0} 
                sx={{ 
                  border: '1px solid #e0e0e0', 
                  borderRadius: 2,
                  '&:hover': { boxShadow: 2 }
                }}
              >
                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                  {/* Connector Header */}
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#333', display: 'flex', alignItems: 'center', gap: 1 }}>
                      <SpeedIcon sx={{ fontSize: 18 }} />
                      Connector {connector.connectorId}
                    </Typography>
                    <Chip
                      label={statusStyle.status}
                      size="small"
                      sx={{
                        bgcolor: statusStyle.color,
                        color: 'white',
                        fontWeight: 600,
                        fontSize: '0.7rem',
                        height: 24
                      }}
                    />
                  </Box>

                  {/* Connector Details */}
                  <Box sx={{ mb: 1.5 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="caption" color="text.secondary">
                        Power Rating
                      </Typography>
                      <Typography variant="caption" sx={{ fontWeight: 600, color: '#333' }}>
                        {connector.powerKW} kW
                      </Typography>
                    </Box>
                    
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="caption" color="text.secondary">
                        Connector Type
                      </Typography>
                      <Typography variant="caption" sx={{ fontWeight: 600, color: '#333' }}>
                        {connector.connectorType}
                      </Typography>
                    </Box>

                    {connector.estimatedAvailableTime && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="caption" color="text.secondary">
                          Est. Available
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <AccessTimeIcon sx={{ fontSize: 12, color: '#FF9800' }} />
                          <Typography variant="caption" sx={{ fontWeight: 600, color: '#FF9800' }}>
                            {connector.estimatedAvailableTime}
                          </Typography>
                        </Box>
                      </Box>
                    )}
                  </Box>

                  <Divider sx={{ mb: 1.5 }} />

                  {/* Status Description */}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {connector.status === 'available' ? (
                      <CheckCircleIcon sx={{ fontSize: 16, color: '#4CAF50' }} />
                    ) : connector.status === 'faulted' ? (
                      <ErrorIcon sx={{ fontSize: 16, color: '#F44336' }} />
                    ) : (
                      <BoltIcon sx={{ fontSize: 16, color: '#FF9800' }} />
                    )}
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                      {statusStyle.description}
                    </Typography>
                  </Box>

                  {connector.lastUpdated && (
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', mt: 0.5, display: 'block' }}>
                      Last updated: {formatTimeSince(new Date(connector.lastUpdated))}
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {/* Footer Info */}
      <Box sx={{ mt: 2, p: 1, bgcolor: '#f8f9fa', borderRadius: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
          Real-time data updates every {Math.floor(refreshInterval / 1000)} seconds • 
          Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : 'Never'}
        </Typography>
      </Box>
    </Box>
  );
}
