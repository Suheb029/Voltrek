// src/services/realTimeStatusService.js
// Service for fetching real-time charging station status

/**
 * Cache for real-time status data
 */
const statusCache = new Map();
const CACHE_DURATION = 2 * 60 * 1000; // 2 minutes for real-time data

/**
 * Connector status types with visual styling
 */
export const CONNECTOR_STATUS_TYPES = {
  AVAILABLE: { 
    status: 'Available', 
    color: '#4CAF50', 
    description: 'Ready to charge',
    priority: 1
  },
  OCCUPIED: { 
    status: 'Occupied', 
    color: '#FF9800', 
    description: 'Currently charging',
    priority: 2
  },
  RESERVED: { 
    status: 'Reserved', 
    color: '#2196F3', 
    description: 'Reserved for user',
    priority: 3
  },
  FAULTED: { 
    status: 'Faulted', 
    color: '#F44336', 
    description: 'Maintenance required',
    priority: 4
  },
  UNKNOWN: { 
    status: 'Unknown', 
    color: '#9E9E9E', 
    description: 'Status unavailable',
    priority: 5
  }
};

/**
 * Get real-time status for a charging station
 * @param {string} stationId - Station ID
 * @returns {Promise<Object>} Station status object
 */
export async function getStationStatus(stationId) {
  const cacheKey = `station_${stationId}`;
  
  // Check cache first
  const cached = statusCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    console.log(`Returning cached status for station ${stationId}`);
    return cached.data;
  }

  try {
    console.log(`Fetching real-time status for station ${stationId}`);
    
    // Simulate API call to OCPP backend or station management system
    const stationStatus = await simulateStationStatusAPI(stationId);
    
    // Cache the results
    statusCache.set(cacheKey, {
      data: stationStatus,
      timestamp: Date.now()
    });

    return stationStatus;

  } catch (error) {
    console.error(`Error fetching status for station ${stationId}:`, error);
    
    // Return fallback status
    return {
      stationId,
      totalConnectors: 2,
      availableConnectors: 0,
      lastUpdated: new Date(),
      connectorStatuses: [],
      error: 'Unable to fetch real-time status'
    };
  }
}

/**
 * Get status for a specific connector
 * @param {string} stationId - Station ID
 * @param {string} connectorId - Connector ID
 * @returns {Promise<Object>} Connector status object
 */
export async function getConnectorStatus(stationId, connectorId) {
  try {
    const stationStatus = await getStationStatus(stationId);
    const connectorStatus = stationStatus.connectorStatuses.find(
      conn => conn.connectorId === connectorId
    );

    return connectorStatus || {
      connectorId,
      status: 'Unknown',
      powerKW: 0,
      connectorType: 'Unknown',
      lastUpdated: new Date()
    };

  } catch (error) {
    console.error(`Error fetching connector ${connectorId} status:`, error);
    return {
      connectorId,
      status: 'Unknown',
      powerKW: 0,
      connectorType: 'Unknown',
      error: 'Unable to fetch connector status'
    };
  }
}

/**
 * Subscribe to real-time status updates
 * In production, this would use WebSocket connection to OCPP backend
 * @param {string} stationId - Station ID
 * @param {Function} callback - Callback function for status updates
 * @returns {Function} Unsubscribe function
 */
export function subscribeToStatusUpdates(stationId, callback) {
  console.log(`Subscribing to status updates for station ${stationId}`);
  
  // Simulate real-time updates every 30 seconds
  const interval = setInterval(async () => {
    try {
      // Clear cache to force fresh data
      statusCache.delete(`station_${stationId}`);
      const status = await getStationStatus(stationId);
      callback(status);
    } catch (error) {
      console.error('Error in status update subscription:', error);
    }
  }, 30000);

  // Return unsubscribe function
  return () => {
    console.log(`Unsubscribing from status updates for station ${stationId}`);
    clearInterval(interval);
  };
}

/**
 * Simulate station status API response
 * In production, this would call actual OCPP backend or station management API
 */
async function simulateStationStatusAPI(stationId) {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));

  // Simulate occasional API failures (5% chance)
  if (Math.random() < 0.05) {
    throw new Error('Simulated API failure');
  }

  // Generate realistic connector count (2-4 connectors typical)
  const totalConnectors = Math.floor(Math.random() * 3) + 2;
  const connectorStatuses = [];
  let availableCount = 0;

  for (let i = 1; i <= totalConnectors; i++) {
    const status = generateRandomConnectorStatus(i);
    connectorStatuses.push(status);
    
    if (status.status === 'Available') {
      availableCount++;
    }
  }

  return {
    stationId,
    totalConnectors,
    availableConnectors: availableCount,
    lastUpdated: new Date(),
    connectorStatuses
  };
}

/**
 * Generate random but realistic connector status
 */
function generateRandomConnectorStatus(connectorId) {
  const statusTypes = Object.keys(CONNECTOR_STATUS_TYPES);
  const weights = [0.4, 0.3, 0.1, 0.1, 0.1]; // Available, Occupied, Reserved, Faulted, Unknown
  
  let randomValue = Math.random();
  let selectedStatus = 'UNKNOWN';
  
  for (let i = 0; i < weights.length; i++) {
    if (randomValue < weights[i]) {
      selectedStatus = statusTypes[i];
      break;
    }
    randomValue -= weights[i];
  }

  const powerOptions = [7, 11, 22, 50, 150]; // Common power ratings in kW
  const connectorTypes = ['Type 2', 'CCS', 'CHAdeMO', 'Type 1'];

  const status = {
    connectorId: connectorId.toString(),
    status: selectedStatus.toLowerCase().replace('_', ''),
    powerKW: powerOptions[Math.floor(Math.random() * powerOptions.length)],
    connectorType: connectorTypes[Math.floor(Math.random() * connectorTypes.length)],
    lastUpdated: new Date()
  };

  // Add estimated available time for occupied connectors
  if (status.status === 'occupied') {
    const minutes = Math.floor(Math.random() * 60) + 15; // 15-75 minutes
    status.estimatedAvailableTime = `${minutes} min`;
  }

  return status;
}

/**
 * Get connector status with visual styling
 * @param {string} status - Status string
 * @returns {Object} Status object with color and description
 */
export function getConnectorStatusStyle(status) {
  const normalizedStatus = status.toUpperCase();
  return CONNECTOR_STATUS_TYPES[normalizedStatus] || CONNECTOR_STATUS_TYPES.UNKNOWN;
}

/**
 * Calculate station availability percentage
 * @param {Object} stationStatus - Station status object
 * @returns {number} Availability percentage (0-100)
 */
export function calculateAvailabilityPercentage(stationStatus) {
  if (!stationStatus || stationStatus.totalConnectors === 0) {
    return 0;
  }
  
  return Math.round((stationStatus.availableConnectors / stationStatus.totalConnectors) * 100);
}

/**
 * Check if station has any available connectors
 * @param {Object} stationStatus - Station status object
 * @returns {boolean} True if station has available connectors
 */
export function hasAvailableConnectors(stationStatus) {
  return stationStatus && stationStatus.availableConnectors > 0;
}

/**
 * Get next available connector
 * @param {Object} stationStatus - Station status object
 * @returns {Object|null} Next available connector or null
 */
export function getNextAvailableConnector(stationStatus) {
  if (!stationStatus || !stationStatus.connectorStatuses) {
    return null;
  }

  return stationStatus.connectorStatuses.find(
    connector => connector.status === 'available'
  ) || null;
}

/**
 * Clear status cache (useful for testing or manual refresh)
 */
export function clearStatusCache() {
  statusCache.clear();
  console.log('Status cache cleared');
}

/**
 * Retry failed status requests with exponential backoff
 * @param {Function} apiCall - API call function
 * @param {number} maxRetries - Maximum number of retries
 * @returns {Promise} API call result
 */
export async function retryStatusRequest(apiCall, maxRetries = 3) {
  let lastError;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await apiCall();
    } catch (error) {
      lastError = error;
      
      if (attempt === maxRetries) {
        throw error;
      }
      
      // Exponential backoff: 1s, 2s, 4s
      const delay = Math.pow(2, attempt - 1) * 1000;
      console.log(`Status request failed (attempt ${attempt}), retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
}
