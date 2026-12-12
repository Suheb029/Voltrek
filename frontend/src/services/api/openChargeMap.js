// src/services/openChargeMap.js

const API_KEY = import.meta.env.VITE_OPENCHARGEMAP_API_KEY;

function getApiKey() {
  if (!API_KEY) {
    throw new Error(
      'OpenChargeMap API key is missing. Set VITE_OPENCHARGEMAP_API_KEY in frontend/.env.'
    );
  }
  return API_KEY;
}

/**
 * Fetch charging stations from Open Charge Map API
 * @param {Object} params - Query parameters
 * @param {number} params.lat - Latitude
 * @param {number} params.lon - Longitude
 * @param {number} params.distance - Search radius in KM
 * @param {number} params.maxresults - Maximum results to return
 * @param {string} params.countrycode - Country code (e.g., 'IN')
 * @returns {Promise<Array>} Array of charging stations
 */
export async function fetchChargingStations(params = {}) {
  const {
    lat = 22.9734,
    lon = 78.6569,
    distance = 2000,
    maxresults = 5000,
    countrycode = "IN"
  } = params;

  const apiKey = getApiKey();
  const url = `
    https://api.openchargemap.io/v3/poi/?output=json
    &countrycode=${countrycode}
    &maxresults=${maxresults}
    &latitude=${lat}
    &longitude=${lon}
    &distance=${distance}
    &distanceunit=KM
    &compact=true
    &verbose=false
    &key=${API_KEY}
  `.replace(/\s+/g, "");

  try {
    console.log('Fetching from OCM API:', url);
    const res = await fetch(url);
    if (!res.ok) {
      console.error(`OCM API error: ${res.status} ${res.statusText}`);
      throw new Error(`OCM API error: ${res.status}`);
    }
    const data = await res.json();
    console.log(`OCM API returned ${data.length} stations`);
    return data;
  } catch (error) {
    console.error("Error fetching from Open Charge Map:", error);
    return [];
  }
}

/**
 * Fetch detailed information about a specific charging station
 * @param {string} stationId - Station ID
 * @returns {Promise<Object>} Station details
 */
export async function fetchStationDetails(stationId) {
  const url = `https://api.openchargemap.io/v3/poi/?output=json&chargepointid=${stationId}&key=${API_KEY}`;
  
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`OCM API error: ${res.status}`);
    const data = await res.json();
    return data[0] || null;
  } catch (error) {
    console.error("Error fetching station details:", error);
    return null;
  }
}

/**
 * Get connection types (charging standards)
 * @returns {Promise<Array>} List of connection types
 */
export async function fetchConnectionTypes() {
  const url = `https://api.openchargemap.io/v3/referencedata/?output=json`;
  
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`OCM API error: ${res.status}`);
    const data = await res.json();
    return data.ConnectionTypes || [];
  } catch (error) {
    console.error("Error fetching connection types:", error);
    return [];
  }
}

/**
 * Get charging levels (power output standards)
 * @returns {Promise<Array>} List of charging levels
 */
export async function fetchChargingLevels() {
  const url = `https://api.openchargemap.io/v3/referencedata/?output=json`;
  
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`OCM API error: ${res.status}`);
    const data = await res.json();
    return data.ChargerTypes || [];
  } catch (error) {
    console.error("Error fetching charging levels:", error);
    return [];
  }
}

/**
 * Fetch ALL charging stations from India (no location restrictions)
 * @returns {Promise<Array>} Array of all charging stations in India
 */
export async function fetchAllIndiaStations() {
  const url = `https://api.openchargemap.io/v3/poi/?output=json&countrycode=IN&maxresults=5000&compact=true&verbose=false&key=${API_KEY}`;
  
  try {
    console.log('Fetching ALL India stations from OCM API');
    const res = await fetch(url);
    if (!res.ok) {
      console.error(`OCM API error: ${res.status} ${res.statusText}`);
      throw new Error(`OCM API error: ${res.status}`);
    }
    const data = await res.json();
    console.log(`OCM API returned ${data.length} total stations from India`);
    return data;
  } catch (error) {
    console.error("Error fetching all India stations:", error);
    return [];
  }
}
