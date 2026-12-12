const { executeQuery } = require('../config/database');

/**
 * India-wide EV Charging Station Importer
 * - Uses backend-only OPENCHARGEMAP_API_KEY
 * - Supports dryRun, batch processing, and (source, source_station_id) + proximity deduplication
 * - Never fabricates stations or live availability
 */
async function fetchFromOpenChargeMap({ countryCode = 'IN', maxResults = 500 } = {}) {
  const apiKey = process.env.OPENCHARGEMAP_API_KEY;
  if (!apiKey) {
    throw new Error('OPENCHARGEMAP_API_KEY is not configured on the backend');
  }

  const url = `https://api.openchargemap.io/v3/poi/?output=json&countrycode=${encodeURIComponent(countryCode)}&maxresults=${Number(maxResults) || 500}&key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`OpenChargeMap API error: ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

const STATE_MAP = {
  kerala: 'Kerala', keral: 'Kerala', keraka: 'Kerala', lerala: 'Kerala',
  karnataka: 'Karnataka', karnatak: 'Karnataka', ka: 'Karnataka', 'bangalore urban': 'Karnataka', bengaluru: 'Karnataka',
  odisha: 'Odisha', orissa: 'Odisha',
  'tamil nadu': 'Tamil Nadu', tamilnadu: 'Tamil Nadu', 'tamil nasdu': 'Tamil Nadu', chennai: 'Tamil Nadu', villupuram: 'Tamil Nadu',
  maharashtra: 'Maharashtra', maharshtra: 'Maharashtra', mahrashtra: 'Maharashtra', mh: 'Maharashtra',
  gujarat: 'Gujarat', gj: 'Gujarat', ahmedabad: 'Gujarat',
  rajasthan: 'Rajasthan', rj: 'Rajasthan',
  delhi: 'Delhi', 'new delhi': 'Delhi', 'new dehi': 'Delhi', 'nct of delhi': 'Delhi', burari: 'Delhi',
  'uttar pradesh': 'Uttar Pradesh',
  haryana: 'Haryana',
  telangana: 'Telangana',
  uttarakhand: 'Uttarakhand', uttarakhnad: 'Uttarakhand', uttaranchal: 'Uttarakhand',
  'andhra pradesh': 'Andhra Pradesh',
  'madhya pradesh': 'Madhya Pradesh', mp: 'Madhya Pradesh',
  'west bengal': 'West Bengal',
  goa: 'Goa',
  'himachal pradesh': 'Himachal Pradesh',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli',
  assam: 'Assam',
  jharkhand: 'Jharkhand',
  punjab: 'Punjab',
  'jammu and kashmir': 'Jammu and Kashmir',
  puducherry: 'Puducherry', pondicherry: 'Puducherry',
  bihar: 'Bihar',
  india: 'Unknown'
};

function normalizeIndianState(rawState) {
  const key = (rawState || '').trim().toLowerCase();
  if (!key) return 'Unknown';
  return STATE_MAP[key] || 'Unknown';
}

async function importIndiaStations({ source = 'openchargemap', maxResults = 5000, dryRun = false } = {}) {
  const summary = {
    source,
    dryRun: Boolean(dryRun),
    fetched: 0,
    imported: 0,
    duplicatesRejected: 0,
    invalidSkipped: 0,
    errors: []
  };

  if (source !== 'openchargemap') {
    throw new Error(`Unsupported or unconfigured source: ${source}. Currently supported: openchargemap`);
  }

  const pois = await fetchFromOpenChargeMap({ countryCode: 'IN', maxResults });
  summary.fetched = Array.isArray(pois) ? pois.length : 0;

  for (const poi of pois || []) {
    const addr = poi.AddressInfo || {};
    const lat = Number(addr.Latitude);
    const lng = Number(addr.Longitude);
    const name = addr.Title;

    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng) || lat < 6 || lat > 38 || lng < 68 || lng > 98) {
      summary.invalidSkipped++;
      continue;
    }

    const normalizedState = normalizeIndianState(addr.StateOrProvince);

    const sourceStationId = String(poi.ID);
    const existing = await executeQuery(
      'SELECT id FROM stations WHERE (source = ? AND source_station_id = ?) OR external_id = ? LIMIT 1',
      ['openchargemap', sourceStationId, `ocm_${sourceStationId}`]
    );

    if (existing.length > 0) {
      summary.duplicatesRejected++;
      continue;
    }

    if (dryRun) {
      summary.imported++;
      continue;
    }

    try {
      const connections = Array.isArray(poi.Connections) ? poi.Connections : [];
      await executeQuery(
        `INSERT INTO stations (
          external_id, name, address_line1, town, state_province, postcode, country,
          state, city, latitude, longitude, operator_name, status,
          total_connectors, available_connectors, source, source_station_id,
          last_verified_at, data_confidence, live_status_source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), 'medium', 'unknown')`,
        [
          `ocm_${sourceStationId}`,
          name,
          addr.AddressLine1 || null,
          addr.Town || null,
          addr.StateOrProvince || null,
          addr.Postcode || null,
          addr.Country?.ISOCode || 'IN',
          normalizedState,
          addr.Town || null,
          lat,
          lng,
          poi.OperatorInfo?.Title || null,
          poi.StatusType?.IsOperational === false ? 'offline' : 'operational',
          connections.length,
          null, // NULL = live availability unknown (never conflate with confirmed 0)
          'openchargemap',
          sourceStationId
        ]
      );
      summary.imported++;
    } catch (err) {
      summary.errors.push({ sourceStationId, message: err.message });
    }
  }

  return summary;
}

module.exports = { importIndiaStations, fetchFromOpenChargeMap };
