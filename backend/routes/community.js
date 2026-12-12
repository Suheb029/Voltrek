const express = require('express');
const fs = require('fs');
const router = express.Router();
const { authenticateToken } = require('./auth');
const { upload, validateMagicBytes } = require('../middleware/upload');
const StationReport = require('../models/StationReport');
const StationReview = require('../models/StationReview');

// Submit station report (authenticated, optional photo)
router.post('/stations/:stationId/reports', authenticateToken, upload.single('photo'), async (req, res) => {
  try {
    const stationId = parseInt(req.params.stationId, 10);
    const { reportType, description, connectorId } = req.body;
    if (!stationId || !reportType) {
      return res.status(400).json({ error: 'Valid stationId and reportType are required' });
    }

    let photoUrl = null;
    if (req.file) {
      if (!validateMagicBytes(req.file.path)) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: 'Invalid image file content' });
      }
      photoUrl = `/uploads/${req.file.filename}`;
    }

    const report = await StationReport.create({
      stationId,
      userId: req.user.userId,
      connectorId: connectorId ? parseInt(connectorId, 10) : null,
      reportType,
      description,
      photoUrl
    });

    res.status(201).json({ success: true, report });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit report', message: error.message });
  }
});

// Get fresh reports for a station
router.get('/stations/:stationId/reports', async (req, res) => {
  try {
    const stationId = parseInt(req.params.stationId, 10);
    const reports = await StationReport.getByStation(stationId);
    res.json({ success: true, reports });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch reports', message: error.message });
  }
});

// Create station review (authenticated, 1 per user per station)
router.post('/stations/:stationId/reviews', authenticateToken, async (req, res) => {
  try {
    const stationId = parseInt(req.params.stationId, 10);
    const rating = parseInt(req.body.rating, 10);
    if (!stationId || !rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Valid stationId and rating (1-5) are required' });
    }

    const review = await StationReview.createReview({
      stationId,
      userId: req.user.userId,
      rating,
      reliabilityRating: req.body.reliabilityRating,
      speedRating: req.body.speedRating,
      accessibilityRating: req.body.accessibilityRating,
      locationRating: req.body.locationRating,
      cleanlinessRating: req.body.cleanlinessRating,
      comment: req.body.comment
    });

    res.status(201).json({ success: true, review });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'You have already reviewed this station' });
    }
    res.status(500).json({ error: 'Failed to submit review', message: error.message });
  }
});

// Update own review
router.put('/reviews/:reviewId', authenticateToken, async (req, res) => {
  try {
    const reviewId = parseInt(req.params.reviewId, 10);
    const rating = parseInt(req.body.rating, 10);
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating (1-5) is required' });
    }
    const updated = await StationReview.updateReview(reviewId, req.user.userId, {
      rating,
      comment: req.body.comment
    });
    if (!updated) {
      return res.status(404).json({ error: 'Review not found or not owned by user' });
    }
    res.json({ success: true, message: 'Review updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update review', message: error.message });
  }
});

// Delete own review
router.delete('/reviews/:reviewId', authenticateToken, async (req, res) => {
  try {
    const reviewId = parseInt(req.params.reviewId, 10);
    const deleted = await StationReview.deleteReview(reviewId, req.user.userId);
    if (!deleted) {
      return res.status(404).json({ error: 'Review not found or not owned by user' });
    }
    res.json({ success: true, message: 'Review deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete review', message: error.message });
  }
});

// Get reviews for a station
router.get('/stations/:stationId/reviews', async (req, res) => {
  try {
    const stationId = parseInt(req.params.stationId, 10);
    const reviews = await StationReview.getByStation(stationId);
    res.json({ success: true, reviews });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch reviews', message: error.message });
  }
});

// Create check-in
router.post('/stations/:stationId/checkins', authenticateToken, async (req, res) => {
  try {
    const stationId = parseInt(req.params.stationId, 10);
    const checkin = await StationReview.createCheckin({
      stationId,
      userId: req.user.userId,
      experience: req.body.experience,
      durationMinutes: req.body.durationMinutes,
      energyKwh: req.body.energyKwh
    });
    res.status(201).json({ success: true, checkin });
  } catch (error) {
    res.status(500).json({ error: 'Failed to check in', message: error.message });
  }
});

// Get check-ins for a station
router.get('/stations/:stationId/checkins', async (req, res) => {
  try {
    const stationId = parseInt(req.params.stationId, 10);
    const checkins = await StationReview.getCheckinsByStation(stationId);
    res.json({ success: true, checkins });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch check-ins', message: error.message });
  }
});

module.exports = router;
