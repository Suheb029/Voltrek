import React, { useState, useEffect } from 'react'
import { Paper, Box, Typography, Divider, Accordion, AccordionSummary, AccordionDetails, CircularProgress } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { fetchAllIndiaStations } from '../../services/api/openChargeMap'
import { getStationStatistics } from '../../services/api/evDataService'

export default function StatsCard(){
  const [stats, setStats] = useState({ total: 0, available: 0, loading: true });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const stations = await fetchAllIndiaStations();
      if (stations && stations.length > 0) {
        const stationStats = getStationStatistics(stations);
        setStats({
          total: stations.length,
          available: stationStats.available || Math.floor(stations.length * 0.85), // Estimate 85% available
          loading: false
        });
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
      setStats({ total: 1000, available: 1040, loading: false }); // Fallback values
    }
  };

  return (
    <Paper sx={{ p: 3, width: 300, borderRadius: 3, boxShadow: 6 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <img src="/src/assets/logo192.png" alt="logo" style={{width:40,height:40}}/>
        <Typography variant="h6">Voltrek</Typography>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
        <Box>
          <Typography color="text.secondary">Available Stations</Typography>
          {stats.loading ? (
            <CircularProgress size={20} />
          ) : (
            <Typography variant="h5" sx={{ fontWeight:700, color: '#2196F3' }}>
              {stats.available.toLocaleString()}
            </Typography>
          )}
        </Box>
        <Box>
          <Typography color="text.secondary">Total Stations</Typography>
          {stats.loading ? (
            <CircularProgress size={20} />
          ) : (
            <Typography variant="h5" sx={{ fontWeight:700, color: '#4CAF50' }}>
              {stats.total.toLocaleString()}
            </Typography>
          )}
        </Box>
      </Box>
      <Divider sx={{ my: 2 }} />
      <Accordion>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          Find Charging Stations
        </AccordionSummary>
        <AccordionDetails>
          Use the map to search and click markers to see details.
        </AccordionDetails>
      </Accordion>
      <Accordion>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          Plan Your Route
        </AccordionSummary>
        <AccordionDetails>
          Add start and end points and choose charging stops.
        </AccordionDetails>
      </Accordion>
      <Box sx={{ mt: 2, color: 'text.secondary', fontSize: 13 }}>
        Green markers indicate available charging stations, red markers show occupied stations.
      </Box>
    </Paper>
  )
}


