// src/services/amenitiesService.js
// Service for fetching nearby amenities around charging stations

import { AMENITY_CATEGORIES } from '../data/amenities';

/**
 * Cache for amenity data to improve performance
 */
const amenityCache = new Map();
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

/**
 * Get nearby amenities for a charging station location
 * @param {number} latitude - Station latitude
 * @param {number} longitude - Station longitude
 * @param {number} radius - Search radius in meters (default: 2000)
 * @returns {Promise<Array>} Array of nearby amenities
 */
export async function getNearbyAmenities(latitude, longitude, radius = 2000) {
  const cacheKey = `${latitude},${longitude},${radius}`;
  
  // Check cache first
  const cached = amenityCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    console.log('Returning cached amenities');
    return cached.data;
  }

  try {
    console.log(`Fetching amenities near ${latitude}, ${longitude} within ${radius}m`);
    
    // Fetch amenities for all categories
    const allAmenities = [];
    const categoryPromises = Object.values(AMENITY_CATEGORIES).map(category =>
      getAmenitiesByCategory(latitude, longitude, category, radius)
    );

    const categoryResults = await Promise.allSettled(categoryPromises);
    
    categoryResults.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        allAmenities.push(...result.value);
      } else {
        console.error(`Failed to fetch amenities for category ${Object.keys(AMENITY_CATEGORIES)[index]}:`, result.reason);
      }
    });

    // Sort by distance
    const sortedAmenities = allAmenities.sort((a, b) => a.distance - b.distance);

    // Cache the results
    amenityCache.set(cacheKey, {
      data: sortedAmenities,
      timestamp: Date.now()
    });

    console.log(`Found ${sortedAmenities.length} total amenities`);
    return sortedAmenities;

  } catch (error) {
    console.error('Error fetching nearby amenities:', error);
    return [];
  }
}

/**
 * Get amenities by specific category
 * @param {number} latitude - Station latitude
 * @param {number} longitude - Station longitude
 * @param {Object} category - Amenity category object
 * @param {number} radius - Search radius in meters
 * @returns {Promise<Array>} Array of amenities for the category
 */
export async function getAmenitiesByCategory(latitude, longitude, category, radius = 2000) {
  try {
    // For now, we'll simulate the Google Places API
    // In production, you would integrate with Google Places API or similar service
    const mockAmenities = await simulateNearbyPlaces(latitude, longitude, category, radius);
    
    return mockAmenities.map(place => ({
      id: place.place_id || `${category.id}_${Math.random().toString(36).substr(2, 9)}`,
      name: place.name,
      category: category,
      distance: place.distance,
      walkingTime: Math.ceil(place.distance / 80), // Assume 80m/min walking speed
      address: place.vicinity || place.formatted_address,
      rating: place.rating,
      isOpen: place.opening_hours?.open_now,
      placeId: place.place_id
    }));

  } catch (error) {
    console.error(`Error fetching ${category.name} amenities:`, error);
    return [];
  }
}

/**
 * Simulate Google Places API response
 * In production, replace this with actual Google Places API calls
 */
async function simulateNearbyPlaces(latitude, longitude, category, radius) {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 200));

  const mockPlaces = [];
  const numPlaces = Math.floor(Math.random() * 8) + 2; // 2-10 places

  for (let i = 0; i < numPlaces; i++) {
    // Generate random location within radius
    const angle = Math.random() * 2 * Math.PI;
    const distance = Math.random() * radius;
    const deltaLat = (distance * Math.cos(angle)) / 111000; // Rough conversion
    const deltaLng = (distance * Math.sin(angle)) / (111000 * Math.cos(latitude * Math.PI / 180));

    const placeLat = latitude + deltaLat;
    const placeLng = longitude + deltaLng;
    const actualDistance = calculateDistance(latitude, longitude, placeLat, placeLng) * 1000; // Convert to meters

    mockPlaces.push({
      place_id: `mock_${category.id}_${i}`,
      name: generateMockPlaceName(category),
      vicinity: generateMockAddress(),
      rating: Math.round((Math.random() * 2 + 3) * 10) / 10, // 3.0-5.0 rating
      distance: Math.round(actualDistance),
      geometry: {
        location: {
          lat: placeLat,
          lng: placeLng
        }
      },
      opening_hours: {
        open_now: Math.random() > 0.2 // 80% chance of being open
      },
      types: category.searchTypes
    });
  }

  return mockPlaces;
}

/**
 * Generate mock place names based on category
 */
function generateMockPlaceName(category) {
  const names = {
    restaurants: ['Spice Garden', 'Royal Dine', 'Food Court Express', 'Tasty Bites', 'Highway Dhaba', 'Quick Meal'],
    hospitals: ['City Hospital', 'Care Medical Center', 'Health Plus Clinic', 'Emergency Care', 'Family Clinic'],
    atms: ['SBI ATM', 'HDFC Bank ATM', 'ICICI ATM', 'Axis Bank ATM', 'PNB ATM', 'Canara Bank ATM'],
    supermarkets: ['Big Bazaar', 'Reliance Fresh', 'More Supermarket', 'Spencer\'s', 'Local Mart'],
    convenience: ['24/7 Store', 'Quick Shop', 'Convenience Plus', 'Easy Mart', 'Corner Store'],
    pharmacies: ['Apollo Pharmacy', 'MedPlus', 'Wellness Pharmacy', 'Care Pharmacy', 'Health Store'],
    banks: ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Punjab National Bank']
  };

  const categoryNames = names[category.id] || ['Generic Place'];
  return categoryNames[Math.floor(Math.random() * categoryNames.length)];
}

/**
 * Generate mock address
 */
function generateMockAddress() {
  const areas = ['MG Road', 'Main Street', 'Commercial Complex', 'City Center', 'Highway Plaza', 'Market Area'];
  const area = areas[Math.floor(Math.random() * areas.length)];
  return `${area}, Near Charging Station`;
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

/**
 * Get amenities grouped by category
 * @param {Array} amenities - Array of amenity objects
 * @returns {Object} Amenities grouped by category
 */
export function groupAmenitiesByCategory(amenities) {
  const grouped = {};
  
  Object.keys(AMENITY_CATEGORIES).forEach(categoryKey => {
    grouped[categoryKey] = [];
  });

  amenities.forEach(amenity => {
    const categoryKey = amenity.category.id.toUpperCase();
    if (grouped[categoryKey]) {
      grouped[categoryKey].push(amenity);
    }
  });

  // Remove empty categories
  Object.keys(grouped).forEach(key => {
    if (grouped[key].length === 0) {
      delete grouped[key];
    }
  });

  return grouped;
}

/**
 * Clear amenity cache (useful for testing or manual refresh)
 */
export function clearAmenityCache() {
  amenityCache.clear();
  console.log('Amenity cache cleared');
}
