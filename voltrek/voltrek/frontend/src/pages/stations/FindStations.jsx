import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  InputAdornment,
  Switch,
  FormControlLabel,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Paper,
  IconButton,
  Divider
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocationIcon from '@mui/icons-material/LocationOn';
import BoltIcon from '@mui/icons-material/ElectricBolt';
import DirectionsIcon from '@mui/icons-material/Directions';
import InfoIcon from '@mui/icons-material/Info';
import FilterListIcon from '@mui/icons-material/FilterList';
import { useNavigate } from 'react-router-dom';
import { getEnrichedStationData } from '../../services/api/evDataService';
import Navbar from '../../components/common/Navbar';

export default function FindStations() {
  const [stations, setStations] = useState([]);
  const [filteredStations, setFilteredStations] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [fastChargingOnly, setFastChargingOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Load stations on component mount
  useEffect(() => {
    setLoading(true);
    getEnrichedStationData({ 
      lat: 22.9734, 
      lon: 78.6569, 
      distance: 3000,
      maxresults: 5000 
    })
      .then((data) => {
        const filtered = (data || []).filter(
          (s) => s?.AddressInfo?.Latitude && s?.AddressInfo?.Longitude
        );
        setStations(filtered);
        setFilteredStations(filtered);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch stations:", err);
        setLoading(false);
      });
  }, []);

  // Filter stations based on search and fast charging toggle
  useEffect(() => {
    let filtered = stations;

    // Search filter
    if (searchTerm.trim()) {
      const search = searchTerm.toLowerCase();
      filtered = filtered.filter(station => {
        const title = station.AddressInfo?.Title || '';
        const town = station.AddressInfo?.Town || '';
        const address = station.AddressInfo?.AddressLine1 || '';
        const state = station.AddressInfo?.StateOrProvince || '';
        
        return title.toLowerCase().includes(search) ||
               town.toLowerCase().includes(search) ||
               address.toLowerCase().includes(search) ||
               state.toLowerCase().includes(search);
      });
    }

    // Fast charging filter
    if (fastChargingOnly) {
      filtered = filtered.filter(station => {
        const connections = station.Connections || [];
        return connections.some(conn => 
          conn.PowerKW && conn.PowerKW >= 50
        );
      });
    }

    setFilteredStations(filtered);
  }, [stations, searchTerm, fastChargingOnly]);

  const getStationStatus = (station) => {
    const status = station.ocpp?.connectors?.[0]?.status?.status;
    return status || 'Unknown';
  };

  const getConnectorCount = (station) => {
    return station.Connections?.length || 0;
  };

  const getStationAddress = (station) => {
    const addr = station.AddressInfo;
    if (!addr) return 'Address not available';
    
    const parts = [
      addr.AddressLine1,
      addr.Town,
      addr.StateOrProvince,
      addr.Postcode
    ].filter(Boolean);
    
    return parts.join(', ');
  };

  const handleViewOnMap = (station) => {
    // Navigate to map with station coordinates
    navigate('/map', { 
      state: { 
        center: [station.AddressInfo.Latitude, station.AddressInfo.Longitude],
        selectedStation: station
      }
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Available': return '#4CAF50';
      case 'Occupied': return '#FFC107';
      default: return '#9E9E9E';
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5' }}>
      <Navbar />
      
      <Container maxWidth="lg" sx={{ py: 4, mt: 8 }}>
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            Find Charging Stations
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Discover EV charging stations across India with real-time availability
          </Typography>
        </Box>

        {/* Search and Filter Section */}
        <Paper elevation={2} sx={{ p: 3, mb: 4, borderRadius: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <FilterListIcon sx={{ color: '#2196F3' }} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Filter Stations
            </Typography>
          </Box>
          
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={8}>
              <TextField
                fullWidth
                placeholder="Search by station name, location, or address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#666' }} />
                    </InputAdornment>
                  ),
                }}
                sx={{ 
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2
                  }
                }}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <FormControlLabel
                control={
                  <Switch
                    checked={fastChargingOnly}
                    onChange={(e) => setFastChargingOnly(e.target.checked)}
                    color="primary"
                  />
                }
                label="Fast Charging Only (50kW+)"
              />
            </Grid>
          </Grid>
        </Paper>

        {/* Results Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Charging Stations ({filteredStations.length})
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {loading ? 'Loading...' : `Showing ${filteredStations.length} of ${stations.length} stations`}
          </Typography>
        </Box>

        {/* Station Cards Grid */}
        {loading ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="text.secondary">
              Loading stations...
            </Typography>
          </Box>
        ) : filteredStations.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
              No stations found
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Try adjusting your search criteria or filters
            </Typography>
          </Box>
        ) : (
          <Grid container spacing={3}>
            {filteredStations.map((station, index) => {
              const status = getStationStatus(station);
              const connectorCount = getConnectorCount(station);
              const address = getStationAddress(station);
              const statusColor = getStatusColor(status);
              
              return (
                <Grid item xs={12} sm={6} lg={4} key={station.ID || index}>
                  <Card 
                    elevation={2} 
                    sx={{ 
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      borderRadius: 2,
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        elevation: 4,
                        transform: 'translateY(-2px)'
                      }
                    }}
                  >
                    <CardContent sx={{ flex: 1 }}>
                      {/* Station Header */}
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="h6" sx={{ fontWeight: 600, fontSize: 16, mb: 0.5 }}>
                            {station.AddressInfo?.Title || 'Unnamed Station'}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <LocationIcon sx={{ fontSize: 14, color: '#666' }} />
                            <Typography variant="caption" color="text.secondary" sx={{ fontSize: 12 }}>
                              {address}
                            </Typography>
                          </Box>
                        </Box>
                        <BoltIcon sx={{ color: statusColor, fontSize: 24 }} />
                      </Box>

                      <Divider sx={{ my: 2 }} />

                      {/* Station Details */}
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                        <Box>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            Connectors
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {connectorCount} Available
                          </Typography>
                        </Box>
                        <Box sx={{ textAlign: 'right' }}>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            Status
                          </Typography>
                          <Chip
                            label={status}
                            size="small"
                            sx={{
                              bgcolor: statusColor,
                              color: status === 'Occupied' ? '#333' : 'white',
                              fontWeight: 600,
                              fontSize: 11
                            }}
                          />
                        </Box>
                      </Box>

                      {/* Connector Types */}
                      {station.Connections && station.Connections.length > 0 && (
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                            Connector Types
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                            {station.Connections.slice(0, 3).map((conn, idx) => (
                              <Chip
                                key={idx}
                                label={conn.ConnectionType?.Title || 'AC'}
                                size="small"
                                variant="outlined"
                                sx={{ fontSize: 10, height: 20 }}
                              />
                            ))}
                            {station.Connections.length > 3 && (
                              <Chip
                                label={`+${station.Connections.length - 3} more`}
                                size="small"
                                variant="outlined"
                                sx={{ fontSize: 10, height: 20 }}
                              />
                            )}
                          </Box>
                        </Box>
                      )}
                    </CardContent>

                    <CardActions sx={{ p: 2, pt: 0 }}>
                      <Button
                        fullWidth
                        variant="contained"
                        startIcon={<DirectionsIcon />}
                        onClick={() => handleViewOnMap(station)}
                        sx={{
                          bgcolor: '#2196F3',
                          textTransform: 'none',
                          fontWeight: 600,
                          borderRadius: 2,
                          '&:hover': { bgcolor: '#1976D2' }
                        }}
                      >
                        View on Map
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Container>
    </Box>
  );
}
