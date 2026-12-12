jest.mock('../config/database', () => ({
  executeQuery: jest.fn()
}));

const { executeQuery } = require('../config/database');
const { importIndiaStations } = require('../services/indiaStationImportService');

describe('India Station Importer Unit Tests', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv, OPENCHARGEMAP_API_KEY: 'test-ocm-key' };
    global.fetch = jest.fn();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  test('dryRun counts eligible, duplicate, and invalid records without inserting', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => [
        { ID: 1, AddressInfo: { Title: 'Station A', Latitude: 19.07, Longitude: 72.87 }, Connections: [{}] },
        { ID: 2, AddressInfo: { Title: 'Duplicate B', Latitude: 28.61, Longitude: 77.20 }, Connections: [] },
        { ID: 3, AddressInfo: { Title: 'Bad Coords', Latitude: 'invalid', Longitude: 77.20 } }
      ]
    });

    executeQuery
      .mockResolvedValueOnce([]) // ID 1 not found
      .mockResolvedValueOnce([{ id: 99 }]); // ID 2 already exists

    const summary = await importIndiaStations({ source: 'openchargemap', dryRun: true });
    expect(summary.dryRun).toBe(true);
    expect(summary.fetched).toBe(3);
    expect(summary.imported).toBe(1);
    expect(summary.duplicatesRejected).toBe(1);
    expect(summary.invalidSkipped).toBe(1);
    expect(executeQuery).toHaveBeenCalledTimes(2); // SELECT only, no INSERT
  });

  test('inserts available_connectors as NULL (unknown) when not dryRun', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => [
        { ID: 10, AddressInfo: { Title: 'Station C', Latitude: 12.97, Longitude: 77.59 }, Connections: [{}, {}] }
      ]
    });

    executeQuery
      .mockResolvedValueOnce([]) // not found
      .mockResolvedValueOnce({ insertId: 1 }); // insert

    const summary = await importIndiaStations({ source: 'openchargemap', dryRun: false });
    expect(summary.imported).toBe(1);
    const insertCall = executeQuery.mock.calls[1];
    expect(insertCall[1][14]).toBeNull(); // available_connectors === null
  });

  test('API failure throws without modifying existing database records', async () => {
    global.fetch.mockResolvedValue({ ok: false, status: 503 });

    await expect(importIndiaStations({ source: 'openchargemap', dryRun: false })).rejects.toThrow(
      'OpenChargeMap API error: 503'
    );
    expect(executeQuery).not.toHaveBeenCalled();
  });
});
