import React, { useState, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  InputAdornment,
  Switch,
  FormControlLabel,
  List,
  ListItem,
  ListItemText,
  Chip,
  IconButton,
  Collapse,
  Divider
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocationIcon from '@mui/icons-material/LocationOn';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import BoltIcon from '@mui/icons-material/ElectricBolt';

export function StationFilter({ 
  stations = [], 
  onStationSelect, 
  onFilterChange,
  className 
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [fastChargingOnly, setFastChargingOnly] = useState(false);
  const [expanded, setExpanded] = useState(true);

  const filteredStations = useMemo(() => {
    let filtered = stations;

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

    if (fastChargingOnly) {
      filtered = filtered.filter(station => {
        const connections = station.Connections || [];
        return connections.some(conn => 
          conn.PowerKW && conn.PowerKW >= 50
        );
      });
    }

    return filtered;
  }, [stations, searchTerm, fastChargingOnly]);

  React.useEffect(() => {
    if (onFilterChange) {
      onFilterChange(filteredStations);
    }
  }, [filteredStations, onFilterChange]);

  const handleStationClick = (station) => {
    if (onStationSelect) {
      onStationSelect(station);
    }
  };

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

  return (
    <Paper 
      elevation={3} 
      className={className}
      sx={{ 
        width: 400, 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column',
        borderRadius: 2
      }}
    >
      <Box sx={{ p: 2, borderBottom: '1px solid #e0e0e0' }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          Filter Stations
        </Typography>
        
        <TextField
          fullWidth
          placeholder="Search stations..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: '#666' }} />
                </InputAdornment>
              ),
            }
          }}
          sx={{ mb: 2 }}
        />

        <FormControlLabel
          control={
            <Switch
              checked={fastChargingOnly}
              onChange={(e) => setFastChargingOnly(e.target.checked)}
              color="primary"
            />
          }
          label="Fast Charging Only"
          sx={{ mb: 1 }}
        />
      </Box>

      <Box 
        sx={{ 
          p: 2, 
          borderBottom: '1px solid #e0e0e0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer'
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Charging Stations ({filteredStations.length})
        </Typography>
        <IconButton size="small">
          {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        </IconButton>
      </Box>

      <Collapse in={expanded}>
        <Box sx={{ flex: 1, overflow: 'auto' }}>
          {filteredStations.length === 0 ? (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography color="text.secondary">
                No stations found matching your criteria
              </Typography>
            </Box>
          ) : (
            <List sx={{ p: 0 }}>
              {filteredStations.map((station, index) => {
                const status = getStationStatus(station);
                const connectorCount = getConnectorCount(station);
                const address = getStationAddress(station);
                
                return (
                  <React.Fragment key={station.ID || index}>
                    <ListItem
                      onClick={() => handleStationClick(station)}
                      sx={{ 
                        py: 2,
                        cursor: 'pointer',
                        '&:hover': { bgcolor: '#f5f5f5' }
                      }}
                    >
                      <Box sx={{ mr: 2 }}>
                        <BoltIcon 
                          sx={{ 
                            color: status === 'Available' ? '#4CAF50' : 
                                   status === 'Occupied' ? '#FFC107' : '#9E9E9E',
                            fontSize: 20
                          }} 
                        />
                      </Box>
                      
                      <ListItemText
                        primary={
                          <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                            {station.AddressInfo?.Title || 'Unnamed Station'}
                          </Typography>
                        }
                        secondary={
                          <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
                              <LocationIcon sx={{ fontSize: 14, color: '#666', mr: 0.5 }} />
                              <Typography variant="caption" color="text.secondary">
                                {address}
                              </Typography>
                            </Box>
                          </Box>
                        }
                      />
                      
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
                        <Chip
                          label={`${connectorCount}/${connectorCount}`}
                          size="small"
                          sx={{ 
                            fontSize: 11,
                            height: 20,
                            bgcolor: '#f0f0f0',
                            color: '#333'
                          }}
                        />
                        <Typography 
                          variant="caption" 
                          sx={{ 
                            color: status === 'Available' ? '#4CAF50' : 
                                   status === 'Occupied' ? '#FFC107' : '#9E9E9E',
                            fontWeight: 600,
                            fontSize: 10
                          }}
                        >
                          AC
                        </Typography>
                      </Box>
                    </ListItem>
                    {index < filteredStations.length - 1 && <Divider />}
                  </React.Fragment>
                );
              })}
            </List>
          )}
        </Box>
      </Collapse>
    </Paper>
  );
}

export default StationFilter;
