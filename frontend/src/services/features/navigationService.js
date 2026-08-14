// src/services/navigationService.js
// Service for handling navigation to charging stations

/**
 * Navigate to a charging station using device's default navigation app
 * @param {Object} station - Enhanced station object
 * @returns {Promise<boolean>} Success status
 */
export async function navigateToStation(station) {
  try {
    const { latitude, longitude, address, name } = station.location;
    
    if (!latitude || !longitude) {
      throw new Error('Station coordinates are required for navigation');
    }

    console.log(`Navigating to station: ${name || station.name}`);
    
    const navigationUrl = generateNavigationUrl(latitude, longitude, address, name || station.name);
    
    // Try to open navigation URL
    const success = await openNavigationUrl(navigationUrl);
    
    if (success) {
      console.log('Navigation opened successfully');
      return true;
    } else {
      throw new Error('Failed to open navigation app');
    }

  } catch (error) {
    console.error('Navigation error:', error);
    throw error;
  }
}

/**
 * Generate navigation URL based on platform and available apps
 * @param {number} latitude - Destination latitude
 * @param {number} longitude - Destination longitude
 * @param {string} address - Optional address
 * @param {string} name - Optional place name
 * @returns {string} Navigation URL
 */
export function generateNavigationUrl(latitude, longitude, address, name) {
  const coords = `${latitude},${longitude}`;
  const query = encodeURIComponent(address || name || `${latitude},${longitude}`);
  
  // Detect platform and generate appropriate URL
  const userAgent = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(userAgent);
  const isAndroid = /Android/.test(userAgent);
  
  if (isIOS) {
    // iOS - Try Apple Maps first, fallback to Google Maps
    return `maps://maps.apple.com/?daddr=${coords}&q=${query}`;
  } else if (isAndroid) {
    // Android - Use Google Maps intent
    return `google.navigation:q=${coords}`;
  } else {
    // Desktop/Web - Use Google Maps web interface
    return `https://www.google.com/maps/dir/?api=1&destination=${coords}&destination_place_id=${query}`;
  }
}

/**
 * Open navigation URL with fallback options
 * @param {string} primaryUrl - Primary navigation URL
 * @returns {Promise<boolean>} Success status
 */
async function openNavigationUrl(primaryUrl) {
  try {
    // Try to open the primary URL
    window.open(primaryUrl, '_system');
    
    // For web browsers, we can't reliably detect if the app opened
    // So we'll assume success and provide fallback options
    return true;
    
  } catch (error) {
    console.error('Failed to open primary navigation URL:', error);
    
    // Try fallback URLs
    const fallbackUrls = generateFallbackUrls(primaryUrl);
    
    for (const fallbackUrl of fallbackUrls) {
      try {
        window.open(fallbackUrl, '_system');
        return true;
      } catch (fallbackError) {
        console.error('Fallback navigation failed:', fallbackError);
      }
    }
    
    return false;
  }
}

/**
 * Generate fallback navigation URLs
 * @param {string} primaryUrl - Primary URL that failed
 * @returns {Array<string>} Array of fallback URLs
 */
function generateFallbackUrls(primaryUrl) {
  // Extract coordinates from primary URL
  const coordsMatch = primaryUrl.match(/(-?\d+\.?\d*),(-?\d+\.?\d*)/);
  
  if (!coordsMatch) {
    return [];
  }
  
  const [, lat, lng] = coordsMatch;
  const coords = `${lat},${lng}`;
  
  return [
    // Google Maps web (universal fallback)
    `https://www.google.com/maps/dir/?api=1&destination=${coords}`,
    
    // Waze web
    `https://waze.com/ul?ll=${coords}&navigate=yes`,
    
    // Apple Maps web (if available)
    `https://maps.apple.com/?daddr=${coords}`,
    
    // Generic geo URL
    `geo:${coords}?q=${coords}`
  ];
}

/**
 * Get available navigation apps on the device
 * Note: This is limited in web browsers due to security restrictions
 * @returns {Promise<Array>} Array of available navigation apps
 */
export async function getAvailableNavigationApps() {
  const apps = [];
  
  // We can only detect some apps based on user agent and platform
  const userAgent = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(userAgent);
  const isAndroid = /Android/.test(userAgent);
  
  if (isIOS) {
    apps.push(
      { name: 'Apple Maps', scheme: 'maps://', available: true },
      { name: 'Google Maps', scheme: 'comgooglemaps://', available: false }, // Can't detect
      { name: 'Waze', scheme: 'waze://', available: false }
    );
  } else if (isAndroid) {
    apps.push(
      { name: 'Google Maps', scheme: 'google.navigation:', available: true },
      { name: 'Waze', scheme: 'waze://', available: false }
    );
  } else {
    apps.push(
      { name: 'Google Maps Web', scheme: 'https://maps.google.com', available: true },
      { name: 'Waze Web', scheme: 'https://waze.com', available: true }
    );
  }
  
  return apps;
}

/**
 * Show navigation options to user when direct navigation fails
 * @param {number} latitude - Destination latitude
 * @param {number} longitude - Destination longitude
 * @param {string} address - Optional address
 * @param {string} name - Optional place name
 * @returns {Object} Navigation options for user selection
 */
export function getNavigationOptions(latitude, longitude, address, name) {
  const coords = `${latitude},${longitude}`;
  const query = encodeURIComponent(address || name || coords);
  
  return {
    googleMaps: {
      name: 'Google Maps',
      url: `https://www.google.com/maps/dir/?api=1&destination=${coords}`,
      icon: '🗺️'
    },
    appleMaps: {
      name: 'Apple Maps',
      url: `https://maps.apple.com/?daddr=${coords}&q=${query}`,
      icon: '🍎'
    },
    waze: {
      name: 'Waze',
      url: `https://waze.com/ul?ll=${coords}&navigate=yes`,
      icon: '🚗'
    },
    copyCoordinates: {
      name: 'Copy Coordinates',
      value: coords,
      icon: '📋'
    },
    copyAddress: {
      name: 'Copy Address',
      value: address || `${latitude}, ${longitude}`,
      icon: '📍'
    }
  };
}

/**
 * Copy text to clipboard
 * @param {string} text - Text to copy
 * @returns {Promise<boolean>} Success status
 */
export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textArea);
      return success;
    }
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}

/**
 * Calculate estimated travel time to station
 * @param {number} fromLat - Origin latitude
 * @param {number} fromLng - Origin longitude
 * @param {number} toLat - Destination latitude
 * @param {number} toLng - Destination longitude
 * @param {string} mode - Travel mode ('driving', 'walking', 'transit')
 * @returns {Object} Estimated travel time and distance
 */
export function estimateTravelTime(fromLat, fromLng, toLat, toLng, mode = 'driving') {
  // Calculate straight-line distance
  const distance = calculateDistance(fromLat, fromLng, toLat, toLng);
  
  // Estimate travel time based on mode and distance
  let timeMinutes;
  let speedKmh;
  
  switch (mode) {
    case 'walking':
      speedKmh = 5; // 5 km/h walking speed
      break;
    case 'transit':
      speedKmh = 25; // Average public transit speed
      break;
    case 'driving':
    default:
      speedKmh = 40; // Average city driving speed
      break;
  }
  
  timeMinutes = Math.round((distance / speedKmh) * 60);
  
  return {
    distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
    distanceText: distance < 1 ? `${Math.round(distance * 1000)}m` : `${Math.round(distance * 10) / 10}km`,
    duration: timeMinutes,
    durationText: timeMinutes < 60 ? `${timeMinutes} min` : `${Math.floor(timeMinutes / 60)}h ${timeMinutes % 60}m`,
    mode
  };
}

/**
 * Calculate distance between two coordinates using Haversine formula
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

