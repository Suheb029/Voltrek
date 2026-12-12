const express = require('express');
const router = express.Router();
const { authenticateToken } = require('./auth');
const { requireRole } = require('../middleware/rbac');
const { executeQuery } = require('../config/database');
const StationReport = require('../models/StationReport');
const AdminAuditLog = require('../models/AdminAuditLog');

// Dashboard metrics (admin & operator)
router.get('/metrics', authenticateToken, requireRole('admin', 'operator'), async (req, res) => {
  try {
    const [[usersRow]] = await Promise.all([executeQuery('SELECT COUNT(*) AS total FROM users')]);
    const [stationsRow] = await executeQuery('SELECT COUNT(*) AS total FROM stations');
    const [reportsRow] = await executeQuery('SELECT COUNT(*) AS total FROM station_reports');
    const [pendingRow] = await executeQuery("SELECT COUNT(*) AS total FROM station_reports WHERE status = 'pending'");
    const [reviewsRow] = await executeQuery('SELECT COUNT(*) AS total FROM station_reviews');

    res.json({
      success: true,
      metrics: {
        totalUsers: usersRow?.total || 0,
        totalStations: stationsRow?.total || 0,
        totalReports: reportsRow?.total || 0,
        pendingReports: pendingRow?.total || 0,
        totalReviews: reviewsRow?.total || 0
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load metrics', message: error.message });
  }
});

// Report queue (admin & operator)
router.get('/reports', authenticateToken, requireRole('admin', 'operator'), async (req, res) => {
  try {
    const status = req.query.status || 'pending';
    const reports = await StationReport.getQueue(status);
    res.json({ success: true, reports });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load reports', message: error.message });
  }
});

// Review a report (admin & operator)
router.patch('/reports/:reportId/review', authenticateToken, requireRole('admin', 'operator'), async (req, res) => {
  try {
    const reportId = parseInt(req.params.reportId, 10);
    const { status, resolutionNotes } = req.body;
    if (!['under_review', 'approved', 'rejected', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Invalid report status' });
    }

    const updated = await StationReport.review(reportId, {
      status,
      resolutionNotes,
      reviewedBy: req.user.userId
    });

    await AdminAuditLog.log({
      actorUserId: req.user.userId,
      action: 'REPORT_REVIEWED',
      targetType: 'station_report',
      targetId: reportId,
      details: { status, resolutionNotes },
      ipAddress: req.ip
    });

    res.json({ success: true, report: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to review report', message: error.message });
  }
});

// List/search users (admin only)
router.get('/users', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const search = req.query.search ? `%${req.query.search}%` : '%';
    const users = await executeQuery(
      `SELECT id, email, first_name, last_name, role, status, created_at
       FROM users
       WHERE email LIKE ? OR first_name LIKE ? OR last_name LIKE ?
       ORDER BY created_at DESC
       LIMIT 50`,
      [search, search, search]
    );
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load users', message: error.message });
  }
});

// Update user role (admin only, prevents self-change)
router.patch('/users/:userId/role', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const targetUserId = parseInt(req.params.userId, 10);
    const { role } = req.body;
    if (!['user', 'operator', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    if (targetUserId === req.user.userId) {
      return res.status(400).json({ error: 'Admins cannot change their own role' });
    }

    await executeQuery('UPDATE users SET role = ? WHERE id = ?', [role, targetUserId]);
    await AdminAuditLog.log({
      actorUserId: req.user.userId,
      action: 'USER_ROLE_CHANGED',
      targetType: 'user',
      targetId: targetUserId,
      details: { role },
      ipAddress: req.ip
    });

    res.json({ success: true, message: 'User role updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user role', message: error.message });
  }
});

// Suspend or reactivate user (admin only)
router.patch('/users/:userId/status', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const targetUserId = parseInt(req.params.userId, 10);
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    if (targetUserId === req.user.userId) {
      return res.status(400).json({ error: 'Admins cannot suspend themselves' });
    }

    await executeQuery('UPDATE users SET status = ? WHERE id = ?', [status, targetUserId]);
    await AdminAuditLog.log({
      actorUserId: req.user.userId,
      action: 'USER_STATUS_CHANGED',
      targetType: 'user',
      targetId: targetUserId,
      details: { status },
      ipAddress: req.ip
    });

    res.json({ success: true, message: 'User status updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user status', message: error.message });
  }
});

// Audit logs (admin only)
router.get('/audit-logs', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const logs = await AdminAuditLog.getRecent(50);
    res.json({ success: true, logs });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load audit logs', message: error.message });
  }
});

module.exports = router;
