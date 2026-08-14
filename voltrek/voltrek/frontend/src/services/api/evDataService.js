// src/services/evDataService.js
// Unified EV Data Service - Combines all data sources

import { fetchChargingStations, fetchStationDetails, fetchConnectionTypes } from './openChargeMap';
import { parseOCPPStationData, getChargingSessionInfo } from '../features/ocppService';
import { IEC_CONNECTOR_TYPES, CHARGING_LEVELS, mapToIECStandard } from '../data/chargingStandards';

/**
 * Get enriched station data with all standards and protocols
 */
export async function getEnrichedStationData(params) {
  try {
    console.log('getEnrichedStationData called with params:', params);
    
    // Fetch from Open Charge Map
    const stations = await fetchChargingStations(params);
    console.log('Raw stations from API:', stations.length);
    
    if (!stations || stations.length === 0) {
      console.warn('No stations returned from API');
      return [];
    }
    
    // Enrich with OCPP and IEC standards
    const enrichedStations = stations.map(station => {
      try {
        const ocppData = parseOCPPStationData(station);
        
        return {
          ...station,
          ocpp: ocppData,
          connectors: (station.Connections || []).map(conn => ({
            ...conn,
            iecStandard: mapToIECStandard(conn.ConnectionTypeID),
            chargingLevel: getChargingLevel(conn.PowerKW),
            realTimeStatus: ocppData.connectors.find(c => c.type === conn.ConnectionType?.Title)
          })),
          standards: {
            ocppVersion: ocppData.ocppVersion,
            supportedConnectors: getUniqueConnectorTypes(station.Connections)
          }
        };
      } catch (err) {
        console.error('Error enriching station:', station.ID, err);
        return station; // Return original station if enrichment fails
      }
    });
    
    console.log('Enriched stations:', enrichedStations.length);
    return enrichedStations;
  } catch (error) {
    console.error('Error in getEnrichedStationData:', error);
    return [];
  }
}

/**
 * Get charging level based on power
 */
function getChargingLevel(powerKW) {
  if (!powerKW) return CHARGING_LEVELS.LEVEL1;
  if (powerKW < 7) return CHARGING_LEVELS.LEVEL1;
  if (powerKW < 50) return CHARGING_LEVELS.LEVEL2;
  return CHARGING_LEVELS.LEVEL3;
}

/**
 * Get unique connector types from connections
 */
function getUniqueConnectorTypes(connections) {
  if (!connections) return [];
  
  const types = new Set();
  connections.forEach(conn => {
    const iecStandard = mapToIECStandard(conn.ConnectionTypeID);
    if (iecStandard) {
      types.add(iecStandard.id);
    }
  });
  
  return Array.from(types).map(id => IEC_CONNECTOR_TYPES[id]);
}

/**
 * Filter stations by connector type
 */
export function filterByConnectorType(stations, connectorType) {
  return stations.filter(station => {
    return station.connectors?.some(conn => 
      conn.iecStandard?.id === connectorType
    );
  });
}

/**
 * Filter stations by charging level
 */
export function filterByChargingLevel(stations, level) {
  return stations.filter(station => {
    return station.connectors?.some(conn => 
      conn.chargingLevel?.level === level
    );
  });
}

/**
 * Get station statistics
 */
export function getStationStatistics(stations) {
  const stats = {
    total: stations.length,
    available: 0,
    occupied: 0,
    unavailable: 0,
    byConnectorType: {},
    byChargingLevel: {
      level1: 0,
      level2: 0,
      level3: 0
    },
    totalConnectors: 0,
    averagePower: 0
  };
  
  let totalPower = 0;
  
  stations.forEach(station => {
    // Count by status
    const status = station.ocpp?.connectors[0]?.status?.status;
    if (status === 'Available') stats.available++;
    else if (status === 'Occupied') stats.occupied++;
    else stats.unavailable++;
    
    // Count connectors
    const connectors = station.connectors || [];
    stats.totalConnectors += connectors.length;
    
    connectors.forEach(conn => {
      // By connector type
      const type = conn.iecStandard?.id;
      if (type) {
        stats.byConnectorType[type] = (stats.byConnectorType[type] || 0) + 1;
      }
      
      // By charging level
      const level = conn.chargingLevel?.level;
      if (level === 1) stats.byChargingLevel.level1++;
      else if (level === 2) stats.byChargingLevel.level2++;
      else if (level === 3) stats.byChargingLevel.level3++;
      
      // Power calculation
      if (conn.PowerKW) totalPower += conn.PowerKW;
    });
  });
  
  stats.averagePower = stats.totalConnectors > 0 
    ? Math.round(totalPower / stats.totalConnectors) 
    : 0;
  
  return stats;
}

/**
 * Find nearest stations with specific connector type
 */
export function findNearestStations(stations, userLat, userLng, connectorType = null, limit = 10) {
  const stationsWithDistance = stations.map(station => {
    const distance = calculateDistance(
      userLat,
      userLng,
      station.AddressInfo?.Latitude,
      station.AddressInfo?.Longitude
    );
    
    return { ...station, distance };
  });
  
  let filtered = stationsWithDistance;
  
  if (connectorType) {
    filtered = filterByConnectorType(filtered, connectorType);
  }
  
  return filtered
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit);
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees) {
  return degrees * (Math.PI / 180);
}

/**
 * Get charging cost estimate
 */
export function estimateChargingCost(energyKWh, pricePerKWh = 8) {
  // Default price: ₹8 per kWh (average in India)
  return {
    energy: energyKWh,
    cost: Math.round(energyKWh * pricePerKWh * 100) / 100,
    currency: 'INR',
    pricePerKWh
  };
}
