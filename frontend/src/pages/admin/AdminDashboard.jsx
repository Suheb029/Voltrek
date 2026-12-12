import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Grid,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import Navbar from '../../components/common/Navbar';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

function getAuthHeaders() {
  const token = localStorage.getItem('voltrek_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export default function AdminDashboard() {
  const [tab, setTab] = useState(0);
  const [metrics, setMetrics] = useState(null);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [mRes, rRes, uRes, lRes] = await Promise.all([
        fetch(`${API_BASE}/admin/metrics`, { headers: getAuthHeaders() }),
        fetch(`${API_BASE}/admin/reports?status=pending`, { headers: getAuthHeaders() }),
        fetch(`${API_BASE}/admin/users`, { headers: getAuthHeaders() }),
        fetch(`${API_BASE}/admin/audit-logs`, { headers: getAuthHeaders() })
      ]);

      if (!mRes.ok) {
        const errBody = await mRes.json().catch(() => ({}));
        throw new Error(errBody.error || 'Access denied or failed to load admin dashboard');
      }

      const [mData, rData, uData, lData] = await Promise.all([
        mRes.json(),
        rRes.ok ? rRes.json() : { reports: [] },
        uRes.ok ? uRes.json() : { users: [] },
        lRes.ok ? lRes.json() : { logs: [] }
      ]);

      setMetrics(mData.metrics || {});
      setReports(rData.reports || []);
      setUsers(uData.users || []);
      setLogs(lData.logs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleReviewReport = async (reportId, status) => {
    try {
      const res = await fetch(`${API_BASE}/admin/reports/${reportId}/review`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error('Failed to update report');
      setActionMessage(`Report #${reportId} marked as ${status}`);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc' }}>
      <Navbar />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Admin & Operator Dashboard
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {actionMessage && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setActionMessage('')}>
            {actionMessage}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            {metrics && (
              <Grid container spacing={2} sx={{ mb: 3 }}>
                {[
                  { label: 'Total Users', value: metrics.totalUsers },
                  { label: 'Stations', value: metrics.totalStations },
                  { label: 'Total Reports', value: metrics.totalReports },
                  { label: 'Pending Reports', value: metrics.pendingReports },
                  { label: 'Reviews', value: metrics.totalReviews }
                ].map((item) => (
                  <Grid item xs={6} sm={4} md={2.4} key={item.label}>
                    <Card>
                      <CardContent>
                        <Typography variant="body2" color="text.secondary">
                          {item.label}
                        </Typography>
                        <Typography variant="h4" fontWeight={700}>
                          {item.value ?? 0}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}

            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
              <Tab label={`Pending Reports (${reports.length})`} />
              <Tab label={`Users (${users.length})`} />
              <Tab label={`Audit Logs (${logs.length})`} />
            </Tabs>

            {tab === 0 && (
              <Card>
                <CardContent>
                  {reports.length === 0 ? (
                    <Typography color="text.secondary">No pending reports.</Typography>
                  ) : (
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>ID</TableCell>
                          <TableCell>Station</TableCell>
                          <TableCell>Type</TableCell>
                          <TableCell>Description</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {reports.map((r) => (
                          <TableRow key={r.id}>
                            <TableCell>{r.id}</TableCell>
                            <TableCell>{r.station_name || r.station_id}</TableCell>
                            <TableCell>
                              <Chip label={r.report_type} size="small" />
                            </TableCell>
                            <TableCell>{r.description || '-'}</TableCell>
                            <TableCell>
                              <Button size="small" color="success" onClick={() => handleReviewReport(r.id, 'approved')}>
                                Approve
                              </Button>
                              <Button size="small" color="error" onClick={() => handleReviewReport(r.id, 'rejected')}>
                                Reject
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            )}

            {tab === 1 && (
              <Card>
                <CardContent>
                  {users.length === 0 ? (
                    <Typography color="text.secondary">No users found.</Typography>
                  ) : (
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>ID</TableCell>
                          <TableCell>Email</TableCell>
                          <TableCell>Role</TableCell>
                          <TableCell>Status</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {users.map((u) => (
                          <TableRow key={u.id}>
                            <TableCell>{u.id}</TableCell>
                            <TableCell>{u.email}</TableCell>
                            <TableCell>{u.role || 'user'}</TableCell>
                            <TableCell>{u.status || 'active'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            )}

            {tab === 2 && (
              <Card>
                <CardContent>
                  {logs.length === 0 ? (
                    <Typography color="text.secondary">No audit logs recorded yet.</Typography>
                  ) : (
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Action</TableCell>
                          <TableCell>Actor</TableCell>
                          <TableCell>Target</TableCell>
                          <TableCell>Time</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {logs.map((l) => (
                          <TableRow key={l.id}>
                            <TableCell>{l.action}</TableCell>
                            <TableCell>{l.actor_email || l.actor_user_id}</TableCell>
                            <TableCell>{`${l.target_type}:${l.target_id || ''}`}</TableCell>
                            <TableCell>{new Date(l.created_at).toLocaleString()}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            )}
          </>
        )}
      </Container>
    </Box>
  );
}
