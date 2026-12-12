process.env.JWT_SECRET = 'test-jwt-secret-for-jest';
process.env.NODE_ENV = 'test';

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../config/database', () => ({
  executeQuery: jest.fn(),
  testConnection: jest.fn().mockResolvedValue(true)
}));

jest.mock('../models/User', () => ({
  findByEmail: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  verifyPassword: jest.fn(),
  updateProfile: jest.fn()
}));

jest.mock('../models/Station', () => ({
  findByLocation: jest.fn(),
  findById: jest.fn(),
  search: jest.fn(),
  updateStatus: jest.fn(),
  upsert: jest.fn()
}));

jest.mock('../models/Connector', () => ({
  findByStationId: jest.fn(),
  getStats: jest.fn()
}));

jest.mock('../models/SavedRoute', () => ({
  saveRoute: jest.fn(),
  getSavedRoutes: jest.fn(),
  getSavedRoute: jest.fn(),
  deleteSavedRoute: jest.fn(),
  updateRouteName: jest.fn()
}));

const { executeQuery } = require('../config/database');
const User = require('../models/User');
const Station = require('../models/Station');
const SavedRoute = require('../models/SavedRoute');
const { router: authRoutes } = require('../routes/auth');
const stationRoutes = require('../routes/stations');
const routeRoutes = require('../routes/routes');

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/stations', stationRoutes);
app.use('/api/routes', routeRoutes);

const authToken = jwt.sign({ userId: 1, email: 'test@voltrek.io' }, process.env.JWT_SECRET, {
  expiresIn: '1h'
});

describe('Voltrek Backend API Tests (Isolated)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Auth Endpoints', () => {
    test('POST /api/auth/register - rejects missing fields', async () => {
      const res = await request(app).post('/api/auth/register').send({ email: 'a@b.com' });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/Missing required fields/i);
    });

    test('POST /api/auth/register - creates user and returns token', async () => {
      User.findByEmail.mockResolvedValue(null);
      User.create.mockResolvedValue(42);

      const res = await request(app).post('/api/auth/register').send({
        email: 'new@voltrek.io',
        password: 'password123',
        first_name: 'Ada',
        last_name: 'Lovelace'
      });

      expect(res.status).toBe(201);
      expect(res.body.data.token).toBeDefined();
      expect(res.body.data.userId).toBe(42);
    });

    test('POST /api/auth/login - returns token on valid credentials', async () => {
      User.findByEmail.mockResolvedValue({
        id: 1,
        email: 'test@voltrek.io',
        password: 'hashed-password',
        first_name: 'Test',
        last_name: 'User'
      });
      User.verifyPassword.mockResolvedValue(true);

      const res = await request(app).post('/api/auth/login').send({
        email: 'test@voltrek.io',
        password: 'password123'
      });

      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeDefined();
    });

    test('GET /api/auth/profile - rejects unauthorized request', async () => {
      const res = await request(app).get('/api/auth/profile');
      expect(res.status).toBe(401);
    });

    test('GET /api/auth/profile - returns profile for authenticated user', async () => {
      User.findById.mockResolvedValue({
        id: 1,
        email: 'test@voltrek.io',
        first_name: 'Test',
        last_name: 'User',
        password: 'secret'
      });

      const res = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe('test@voltrek.io');
      expect(res.body.data.password).toBeUndefined();
    });
  });

  describe('Station Endpoints', () => {
    test('GET /api/stations/nearby - requires latitude and longitude', async () => {
      const res = await request(app).get('/api/stations/nearby');
      expect(res.status).toBe(400);
    });

    test('GET /api/stations/nearby - batches connectors and handles stations without connectors', async () => {
      Station.findByLocation.mockResolvedValue([
        { id: 10, name: 'Station A', amenities: '["wifi"]' },
        { id: 11, name: 'Station B', amenities: null }
      ]);
      executeQuery.mockResolvedValue([
        { id: 100, station_id: 10, status: 'available', power_kw: 50 }
      ]);

      const res = await request(app).get('/api/stations/nearby?latitude=19.07&longitude=72.87');
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(2);
      expect(res.body.data[0].connectors).toHaveLength(1);
      expect(res.body.data[1].connectors).toHaveLength(0);
      expect(executeQuery).toHaveBeenCalledTimes(1);
    });

    test('GET /api/stations/search/:term - returns matching stations', async () => {
      Station.search.mockResolvedValue([{ id: 10, name: 'Mumbai Hub' }]);
      const res = await request(app).get('/api/stations/search/Mumbai');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });

    test('PATCH /api/stations/:id/status - rejects unauthenticated request', async () => {
      const res = await request(app)
        .patch('/api/stations/10/status')
        .send({ status: 'offline' });
      expect(res.status).toBe(401);
    });

    test('GET /api/stations/nearby - handles database failure gracefully', async () => {
      Station.findByLocation.mockRejectedValue(new Error('DB connection lost'));
      const res = await request(app).get('/api/stations/nearby?latitude=19.07&longitude=72.87');
      expect(res.status).toBe(500);
      expect(res.body.error).toBe('Failed to fetch stations');
    });

    test('GET /api/stations/india - returns filtered India stations', async () => {
      executeQuery.mockResolvedValue([{ id: 1, name: 'Delhi Hub', state: 'Delhi' }]);
      const res = await request(app).get('/api/stations/india?state=Delhi');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
    });

    test('GET /api/stations/analytics - returns real DB analytics', async () => {
      executeQuery
        .mockResolvedValueOnce([{ totalStations: 10, operationalStations: 9, totalConnectors: 25, liveAvailableConnectors: 0 }])
        .mockResolvedValueOnce([{ state: 'Maharashtra', count: 6 }])
        .mockResolvedValueOnce([{ source: 'openchargemap', count: 10 }]);

      const res = await request(app).get('/api/stations/analytics');
      expect(res.status).toBe(200);
      expect(res.body.analytics.totalStations).toBe(10);
      expect(res.body.analytics.byState).toHaveLength(1);
    });

    test('POST /api/stations/import - rejects non-admin user', async () => {
      const res = await request(app)
        .post('/api/stations/import')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ dryRun: true });
      expect(res.status).toBe(403);
    });
  });

  describe('Saved Route Endpoints', () => {
    test('POST /api/routes/save - saves route with stops and vehicle data', async () => {
      SavedRoute.saveRoute.mockResolvedValue({ id: 7, name: 'Home to Work' });

      const res = await request(app)
        .post('/api/routes/save')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Home to Work',
          origin: { name: 'A', lat: 19.0, lng: 72.8 },
          destination: { name: 'B', lat: 19.2, lng: 73.0 },
          stops: [{ name: 'Fast Charger 1' }],
          vehicleModel: 'Tata Nexon EV',
          vehicleRange: 300,
          currentCharge: 80,
          totalDistance: '45 km',
          totalTime: '1h 10m'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(SavedRoute.saveRoute).toHaveBeenCalledWith(
        expect.objectContaining({
          vehicleModel: 'Tata Nexon EV',
          vehicleRange: 300,
          currentCharge: 80
        })
      );
    });

    test('GET /api/routes/saved - retrieves saved routes', async () => {
      SavedRoute.getSavedRoutes.mockResolvedValue([{ id: 7, name: 'Home to Work' }]);
      const res = await request(app)
        .get('/api/routes/saved')
        .set('Authorization', `Bearer ${authToken}`);
      expect(res.status).toBe(200);
      expect(res.body.routes).toHaveLength(1);
    });

    test('DELETE /api/routes/saved/:id - deletes saved route', async () => {
      SavedRoute.deleteSavedRoute.mockResolvedValue(true);
      const res = await request(app)
        .delete('/api/routes/saved/7')
        .set('Authorization', `Bearer ${authToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
