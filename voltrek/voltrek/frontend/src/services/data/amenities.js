// src/types/amenities.js
// JavaScript constants and types for amenities and enhanced station data

export const AMENITY_CATEGORIES = {
  RESTAURANTS: {
    id: 'restaurants',
    name: 'Restaurants',
    icon: 'RestaurantIcon',
    color: '#FF6B35',
    searchTypes: ['restaurant', 'food', 'meal_takeaway']
  },
  HOSPITALS: {
    id: 'hospitals',
    name: 'Hospitals',
    icon: 'LocalHospitalIcon',
    color: '#E74C3C',
    searchTypes: ['hospital', 'doctor', 'pharmacy']
  },
  ATMS: {
    id: 'atms',
    name: 'ATMs',
    icon: 'AtmIcon',
    color: '#3498DB',
    searchTypes: ['atm', 'bank']
  },
  SUPERMARKETS: {
    id: 'supermarkets',
    name: 'Supermarkets',
    icon: 'ShoppingCartIcon',
    color: '#2ECC71',
    searchTypes: ['supermarket', 'grocery_or_supermarket', 'store']
  },
  CONVENIENCE: {
    id: 'convenience',
    name: 'Convenience',
    icon: 'StoreIcon',
    color: '#9B59B6',
    searchTypes: ['convenience_store', 'gas_station', 'store']
  },
  PHARMACIES: {
    id: 'pharmacies',
    name: 'Pharmacies',
    icon: 'LocalPharmacyIcon',
    color: '#1ABC9C',
    searchTypes: ['pharmacy', 'drugstore']
  },
  BANKS: {
    id: 'banks',
    name: 'Banks',
    icon: 'AccountBalanceIcon',
    color: '#F39C12',
    searchTypes: ['bank', 'finance']
  }
};

// Connector status types with visual styling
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
 * JSDoc type definitions for better IDE support
 */

/**
 * @typedef {Object} Location
 * @property {number} latitude
 * @property {number} longitude
 * @property {string} [address]
 * @property {string} [city]
 * @property {string} [state]
 * @property {string} [country]
 */

/**
 * @typedef {Object} Amenity
 * @property {string} id
 * @property {string} name
 * @property {Object} category
 * @property {number} distance - in meters
 * @property {number} [walkingTime] - in minutes
 * @property {string} [address]
 * @property {number} [rating]
 * @property {boolean} [isOpen]
 * @property {string} [placeId]
 */

/**
 * @typedef {Object} AmenityCategory
 * @property {string} id
 * @property {string} name
 * @property {string} icon
 * @property {string} color
 * @property {string[]} searchTypes
 */

/**
 * @typedef {Object} ConnectorStatus
 * @property {string} connectorId
 * @property {'Available'|'Occupied'|'Faulted'|'Unknown'|'Reserved'} status
 * @property {number} powerKW
 * @property {string} connectorType
 * @property {string} [estimatedAvailableTime]
 * @property {Date} [lastUpdated]
 */

/**
 * @typedef {Object} StationStatus
 * @property {number} totalConnectors
 * @property {number} availableConnectors
 * @property {Date} lastUpdated
 * @property {ConnectorStatus[]} connectorStatuses
 */

/**
 * @typedef {Object} EnhancedStation
 * @property {string} id
 * @property {string} name
 * @property {Location} location
 * @property {Object[]} connectors
 * @property {string} [operator]
 * @property {Amenity[]} [amenities]
 * @property {StationStatus} [realTimeStatus]
 * @property {string} [usageCost]
 * @property {string} [operatingHours]
 */

/**
 * @typedef {Object} AmenitiesSearchParams
 * @property {number} latitude
 * @property {number} longitude
 * @property {number} [radius] - in meters, default 2000
 * @property {string[]} [categories] - specific categories to search
 */

/**
 * @typedef {Object} NavigationParams
 * @property {number} latitude
 * @property {number} longitude
 * @property {string} [address]
 * @property {string} [name]
 */