// routes/stations.js
const express = require('express');
const router = express.Router();
const Station = require('../models/Station');
const Connector = require('../models/Connector');

// Get stations by location
router.get('/nearby', async (req, res) => {
  try {
    const { latitude, longitude, radius = 10 } = req.query;
    
    if (!latitude || !longitude) {
      return res.status(400).json({
        error: 'Latitude and longitude are required'
      });
    }

    const stations = await Station.findByLocation(
      parseFloat(latitude),
      parseFloat(longitude),
      parseFloat(radius)
    );

    // Get connectors for each station
    const stationsWithConnectors = await Promise.all(
      stations.map(async (station) => {
        const connectors = await Connector.findByStationId(station.id);
        const stats = await Connector.getStats(station.id);
        
        return {
          ...station,
          connectors,
          connector_stats: stats,
          amenities: typeof station.amenities === 'string' 
            ? JSON.parse(station.amenities) 
            : station.amenities
        };
      })
    );

    res.json({
      success: true,
      data: stationsWithConnectors,
      count: stationsWithConnectors.length
    });

  } catch (error) {
    console.error('Error fetching nearby stations:', error);
    res.status(500).json({
      error: 'Failed to fetch stations',
      message: error.message
    });
  }
});

// Get station by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const station = await Station.findById(id);
    
    if (!station) {
      return res.status(404).json({
        error: 'Station not found'
      });
    }

    const connectors = await Connector.findByStationId(id);
    const stats = await Connector.getStats(id);

    res.json({
      success: true,
      data: {
        ...station,
        connectors,
        connector_stats: stats,
        amenities: typeof station.amenities === 'string' 
          ? JSON.parse(station.amenities) 
          : station.amenities
      }
    });

  } catch (error) {
    console.error('Error fetching station:', error);
    res.status(500).json({
      error: 'Failed to fetch station',
      message: error.message
    });
  }
});

// Search stations
router.get('/search/:term', async (req, res) => {
  try {
    const { term } = req.params;
    const { latitude, longitude } = req.query;

    const stations = await Station.search(
      term,
      latitude ? parseFloat(latitude) : null,
      longitude ? parseFloat(longitude) : null
    );

    res.json({
      success: true,
      data: stations,
      count: stations.length
    });

  } catch (error) {
    console.error('Error searching stations:', error);
    res.status(500).json({
      error: 'Failed to search stations',
      message: error.message
    });
  }
});

// Update station status
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, available_connectors } = req.body;

    await Station.updateStatus(id, status, available_connectors);

    res.json({
      success: true,
      message: 'Station status updated successfully'
    });

  } catch (error) {
    console.error('Error updating station status:', error);
    res.status(500).json({
      error: 'Failed to update station status',
      message: error.message
    });
  }
});

// Create or update station (for data import)
router.post('/', async (req, res) => {
  try {
    const stationData = req.body;
    
    // Validate required fields
    if (!stationData.external_id || !stationData.name || !stationData.latitude || !stationData.longitude) {
      return res.status(400).json({
        error: 'Missing required fields: external_id, name, latitude, longitude'
      });
    }

    const result = await Station.upsert(stationData);

    res.json({
      success: true,
      message: 'Station created/updated successfully',
      data: result
    });

  } catch (error) {
    console.error('Error creating/updating station:', error);
    res.status(500).json({
      error: 'Failed to create/update station',
      message: error.message
    });
  }
});

module.exports = router;