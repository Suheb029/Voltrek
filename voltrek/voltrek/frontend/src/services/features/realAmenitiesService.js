// src/services/realAmenitiesService.js
// Real Google Places API integration for nearby amenities

const GOOGLE_PLACES_API_KEY = import.meta.env.VITE_GOOGLE_PLACES_API_KEY;

/**
 * Get real nearby amenities using Google Places API
 * @param {number} latitude - Station latitude
 * @param {number} longitude - Station longitude
 * @param {number} radius - Search radius in meters
 * @returns {Promise<Array>} Array of real nearby amenities
 */
export async function getRealNearbyAmenities(latitude, longitude, radius = 2000) {
  if (!GOOGLE_PLACES_API_KEY) {
    console.warn('Google Places API key not found. Using mock data.');
    return [];
  }

  try {
    const amenityTypes = [
      'restaurant',
      'hospital', 
      'atm',
      'supermarket',
      'convenience_store',
      'pharmacy',
      'bank',
      'gas_station',
      'lodging'
    ];

    const allAmenities = [];

    // Fetch for each amenity type
    for (const type of amenityTypes) {
      const places = await fetchGooglePlaces(latitude, longitude, radius, type);
      allAmenities.push(...places);
    }

    // Remove duplicates and sort by distance
    const uniqueAmenities = removeDuplicates(allAmenities);
    return uniqueAmenities.sort((a, b) => a.distance - b.distance);

  } catch (error) {
    console.error('Error fetching real amenities:', error);
    return [];
  }
}

/**
 * Fetch places from Google Places API
 */
async function fetchGooglePlaces(latitude, longitude, radius, type) {
  const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?` +
    `location=${latitude},${longitude}&` +
    `radius=${radius}&` +
    `type=${type}&` +
    `key=${GOOGLE_PLACES_API_KEY}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK') {
      console.error('Google Places API error:', data.status);
      return [];
    }

    return data.results.map(place => ({
      id: place.place_id,
      name: place.name,
      category: getCategoryFromType(type),
      distance: calculateRealDistance(latitude, longitude, place.geometry.location.lat, place.geometry.location.lng),
      walkingTime: Math.ceil(calculateRealDistance(latitude, longitude, place.geometry.location.lat, place.geometry.location.lng) / 80),
      address: place.vicinity,
      rating: place.rating || 0,
      isOpen: place.opening_hours?.open_now,
      placeId: place.place_id,
      photoReference: place.photos?.[0]?.photo_reference,
      priceLevel: place.price_level
    }));

  } catch (error) {
    console.error(`Error fetching ${type} places:`, error);
    return [];
  }
}

/**
 * Calculate real distance between coordinates
 */
function calculateRealDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000; // Earth's radius in meters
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
 * Remove duplicate places
 */
function removeDuplicates(amenities) {
  const seen = new Set();
  return amenities.filter(amenity => {
    const key = `${amenity.name}_${amenity.address}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

/**
 * Map Google Places types to our categories
 */
function getCategoryFromType(type) {
  const categoryMap = {
    'restaurant': { id: 'restaurants', name: 'Restaurants', icon: '🍽️' },
    'hospital': { id: 'hospitals', name: 'Hospitals', icon: '🏥' },
    'atm': { id: 'atms', name: 'ATMs', icon: '🏧' },
    'supermarket': { id: 'supermarkets', name: 'Supermarkets', icon: '🛒' },
    'convenience_store': { id: 'convenience', name: 'Convenience Stores', icon: '🏪' },
    'pharmacy': { id: 'pharmacies', name: 'Pharmacies', icon: '💊' },
    'bank': { id: 'banks', name: 'Banks', icon: '🏦' },
    'gas_station': { id: 'fuel', name: 'Fuel Stations', icon: '⛽' },
    'lodging': { id: 'hotels', name: 'Hotels', icon: '🏨' }
  };

  return categoryMap[type] || { id: 'other', name: 'Other', icon: '📍' };
}
