const express = require('express');
const router = express.Router();
const { authenticateToken } = require('./auth');
const {
  saveRoute,
  getSavedRoutes,
  getSavedRoute,
  deleteSavedRoute,
  updateRouteName
} = require('../models/SavedRoute');

// Save a route
router.post('/save', authenticateToken, async (req, res) => {
  try {
    console.log('=== SAVE ROUTE REQUEST ===');
    console.log('User ID:', req.user.userId);
    console.log('Request body:', req.body);
    
    const {
      name,
      origin,
      destination,
      stops,
      totalDistance,
      totalTime,
      vehicleModel,
      vehicleRange,
      currentCharge,
      route
    } = req.body;
    const userId = req.user.userId;

    const routeData = {
      userId,
      name: name || `${origin?.name || 'Origin'} → ${destination?.name || 'Destination'}`,
      origin,
      destination,
      stops,
      totalDistance,
      totalTime,
      vehicleModel,
      vehicleRange,
      currentCharge,
      route
    };

    console.log('Saving route data:', routeData);
    const savedRoute = await saveRoute(routeData);
    console.log('Route saved successfully:', savedRoute);
    
    res.status(201).json({
      success: true,
      message: 'Route saved successfully',
      route: savedRoute
    });
  } catch (error) {
    console.error('Save route error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save route',
      error: error.message
    });
  }
});

// Get all saved routes for user
router.get('/saved', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    console.log('Fetching saved routes for user:', userId);
    const routes = await getSavedRoutes(userId);
    console.log('Found routes:', routes.length, routes);
    
    res.json({
      success: true,
      routes
    });
  } catch (error) {
    console.error('Get saved routes error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch saved routes',
      error: error.message
    });
  }
});

// Get single saved route
router.get('/saved/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const route = await getSavedRoute(req.params.id, userId);

    if (!route) {
      return res.status(404).json({
        success: false,
        message: 'Route not found'
      });
    }

    res.json({
      success: true,
      route
    });
  } catch (error) {
    console.error('Get route error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch route',
      error: error.message
    });
  }
});

// Delete saved route
router.delete('/saved/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const deleted = await deleteSavedRoute(req.params.id, userId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Route not found'
      });
    }

    res.json({
      success: true,
      message: 'Route deleted successfully'
    });
  } catch (error) {
    console.error('Delete route error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete route',
      error: error.message
    });
  }
});

// Update saved route name
router.put('/saved/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { name } = req.body;

    const updated = await updateRouteName(req.params.id, userId, name);

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Route not found'
      });
    }

    res.json({
      success: true,
      message: 'Route updated successfully'
    });
  } catch (error) {
    console.error('Update route error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update route',
      error: error.message
    });
  }
});

module.exports = router;