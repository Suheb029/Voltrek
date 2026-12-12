// routes/stations.js
const express = require('express');
const router = express.Router();
const Station = require('../models/Station');
const { authenticateToken } = require('./auth');
const { requireRole } = require('../middleware/rbac');
const Connector = require('../models/Connector');
const { executeQuery } = require('../config/database');
const { importIndiaStations } = require('../services/indiaStationImportService');

// Get India-wide stations with filters & pagination
router.get('/india', async (req, res) => {
  try {
    const { state, city, search, limit = 200, offset = 0 } = req.query;
    const conditions = [];
    const params = [];

    if (state) {
      conditions.push('(state = ? OR state_province = ?)');
      params.push(state, state);
    }
    if (city) {
      conditions.push('(city = ? OR town = ?)');
      params.push(city, city);
    }
    if (search) {
      const pat = `%${search}%`;
      conditions.push('(name LIKE ? OR town LIKE ? OR state_province LIKE ? OR postcode LIKE ?)');
      params.push(pat, pat, pat, pat);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 200, 1), 5000);
    const safeOffset = Math.max(parseInt(offset, 10) || 0, 0);

    const stations = await executeQuery(
      `SELECT * FROM stations ${whereClause} ORDER BY id DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`,
      params
    );

    res.json({ success: true, data: stations, count: stations.length });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch India stations', message: error.message });
  }
});

// India-wide charging infrastructure analytics (real DB counts)
router.get('/analytics', async (req, res) => {
  try {
    const [totals] = await executeQuery(`
      SELECT
        COUNT(*) AS totalStations,
        SUM(CASE WHEN status = 'operational' THEN 1 ELSE 0 END) AS operationalStations,
        COALESCE(SUM(total_connectors), 0) AS totalConnectors,
        COALESCE(SUM(CASE WHEN available_connectors IS NOT NULL THEN available_connectors ELSE 0 END), 0) AS liveAvailableConnectors,
        SUM(CASE WHEN available_connectors IS NULL THEN 1 ELSE 0 END) AS unknownLiveStatusStations
      FROM stations
    `);

    const byState = await executeQuery(`
      SELECT COALESCE(state, state_province, 'Unknown') AS state, COUNT(*) AS count
      FROM stations
      GROUP BY COALESCE(state, state_province, 'Unknown')
      ORDER BY count DESC
      LIMIT 36
    `);

    const bySource = await executeQuery(`
      SELECT COALESCE(source, 'manual') AS source, COUNT(*) AS count
      FROM stations
      GROUP BY COALESCE(source, 'manual')
    `);

    res.json({
      success: true,
      analytics: {
        totalStations: totals?.totalStations || 0,
        operationalStations: totals?.operationalStations || 0,
        totalConnectors: totals?.totalConnectors || 0,
        liveAvailableConnectors: totals?.liveAvailableConnectors || 0,
        byState,
        bySource
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch station analytics', message: error.message });
  }
});

// Admin-only India station import (supports dryRun)
router.post('/import', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { source = 'openchargemap', maxResults = 500, dryRun = false } = req.body || {};
    const summary = await importIndiaStations({ source, maxResults, dryRun });
    res.json({ success: true, summary });
  } catch (error) {
    res.status(500).json({ error: 'Station import failed', message: error.message });
  }
});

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

    if (!stations || stations.length === 0) {
      return res.json({
        success: true,
        data: [],
        count: 0
      });
    }

    // Batch-fetch all connectors for the returned stations to avoid N+1 queries
    const stationIds = stations.map((s) => s.id);
    const placeholders = stationIds.map(() => '?').join(', ');
    const allConnectors = await executeQuery(
      `SELECT * FROM connectors WHERE station_id IN (${placeholders}) ORDER BY connector_number, id`,
      stationIds
    );

    const connectorsByStation = new Map();
    for (const conn of allConnectors) {
      if (!connectorsByStation.has(conn.station_id)) {
        connectorsByStation.set(conn.station_id, []);
      }
      connectorsByStation.get(conn.station_id).push(conn);
    }

    const stationsWithConnectors = stations.map((station) => {
      const connectors = connectorsByStation.get(station.id) || [];
      const stats = {
        total: connectors.length,
        available: connectors.filter((c) => c.status === 'available').length,
        occupied: connectors.filter((c) => c.status === 'occupied').length,
        out_of_order: connectors.filter((c) => c.status === 'out_of_order').length,
        max_power: connectors.reduce((max, c) => Math.max(max, Number(c.power_kw) || 0), 0)
      };

      return {
        ...station,
        connectors,
        connector_stats: stats,
        amenities: typeof station.amenities === 'string'
          ? JSON.parse(station.amenities)
          : station.amenities
      };
    });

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
router.patch('/:id/status', authenticateToken, async (req, res) => {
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
router.post('/', authenticateToken, async (req, res) => {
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