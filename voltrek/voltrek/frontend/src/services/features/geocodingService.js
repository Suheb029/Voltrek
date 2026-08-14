// src/services/features/geocodingService.js
// Service for geocoding any city name to coordinates using Nominatim API

const NOMINATIM_API = 'https://nominatim.openstreetmap.org';

/**
 * Geocode a city name to coordinates using Nominatim API
 * @param {string} cityName - Name of the city
 * @param {string} country - Country code (default: 'in' for India)
 * @returns {Promise<{lat: number, lng: number, name: string}|null}
 */
export async function geocodeCity(cityName, country = 'in') {
  try {
    if (!cityName || typeof cityName !== 'string') {
      return null;
    }

    const query = encodeURIComponent(cityName);
    const url = `${NOMINATIM_API}/search?q=${query}&format=json&limit=1&countrycodes=${country}`;
    
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error('Geocoding failed');
    }
    
    const data = await response.json();
    
    if (data && data.length > 0) {
      const result = data[0];
      return {
        lat: parseFloat(result.lat),
        lng: parseFloat(result.lon),
        name: result.display_name.split(',')[0].trim(),
        fullName: result.display_name
      };
    }
    
    return null;
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

/**
 * Reverse geocode coordinates to city name
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {Promise<{name: string, city: string, state: string}|null}
 */
export async function reverseGeocode(lat, lng) {
  try {
    const url = `${NOMINATIM_API}/reverse?lat=${lat}&lon=${lng}&format=json`;
    
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error('Reverse geocoding failed');
    }
    
    const data = await response.json();
    
    if (data && data.address) {
      return {
        name: data.address.city || data.address.town || data.address.village || 'Unknown',
        city: data.address.city || data.address.town || data.address.village || 'Unknown',
        state: data.address.state || 'Unknown',
        country: data.address.country || 'Unknown'
      };
    }
    
    return null;
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return null;
  }
}

/**
 * Search for cities/places with autocomplete
 * @param {string} query - Search query
 * @param {number} limit - Maximum results (default: 5)
 * @returns {Promise<Array<{name: string, lat: number, lng: number, type: string}>>}
 */
export async function searchCities(query, limit = 5) {
  try {
    if (!query || query.length < 2) {
      return [];
    }

    const encodedQuery = encodeURIComponent(query);
    const url = `${NOMINATIM_API}/search?q=${encodedQuery}&format=json&limit=${limit}&countrycodes=in&addressdetails=1`;
    
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error('City search failed');
    }
    
    const data = await response.json();
    
    const results = data.map(result => ({
      name: result.display_name.split(',')[0].trim(),
      fullName: result.display_name,
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      type: result.type,
      city: result.address?.city || result.address?.town || result.address?.village || result.display_name.split(',')[0].trim(),
      state: result.address?.state || ''
    }));
    
    // If API returns results, use them
    if (results.length > 0) {
      return results;
    }
    
    // Fallback: filter predefined cities based on query
    const queryLower = query.toLowerCase();
    const predefinedCities = [
      { name: 'Mumbai', lat: 19.0760, lng: 72.8777, state: 'Maharashtra' },
      { name: 'Delhi', lat: 28.7041, lng: 77.1025, state: 'Delhi' },
      { name: 'Bangalore', lat: 12.9716, lng: 77.5946, state: 'Karnataka' },
      { name: 'Chennai', lat: 13.0827, lng: 80.2707, state: 'Tamil Nadu' },
      { name: 'Kolkata', lat: 22.5726, lng: 88.3639, state: 'West Bengal' },
      { name: 'Pune', lat: 18.5204, lng: 73.8567, state: 'Maharashtra' },
      { name: 'Hyderabad', lat: 17.3850, lng: 78.4867, state: 'Telangana' },
      { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714, state: 'Gujarat' },
      { name: 'Jaipur', lat: 26.9124, lng: 75.7873, state: 'Rajasthan' },
      { name: 'Lucknow', lat: 26.8467, lng: 80.9462, state: 'Uttar Pradesh' },
      { name: 'Surat', lat: 21.1702, lng: 72.8311, state: 'Gujarat' },
      { name: 'Kanpur', lat: 26.4499, lng: 80.3319, state: 'Uttar Pradesh' },
      { name: 'Nagpur', lat: 21.1466, lng: 79.0889, state: 'Maharashtra' },
      { name: 'Indore', lat: 22.7196, lng: 75.8577, state: 'Madhya Pradesh' },
      { name: 'Bhopal', lat: 23.2599, lng: 77.4126, state: 'Madhya Pradesh' },
      { name: 'Visakhapatnam', lat: 17.6868, lng: 83.2185, state: 'Andhra Pradesh' },
      { name: 'Patna', lat: 25.5941, lng: 85.1376, state: 'Bihar' },
      { name: 'Vijayawada', lat: 16.5062, lng: 80.6480, state: 'Andhra Pradesh' },
      { name: 'Coimbatore', lat: 11.0168, lng: 76.9558, state: 'Tamil Nadu' },
      { name: 'Kochi', lat: 9.9312, lng: 76.2673, state: 'Kerala' },
      { name: 'Goa', lat: 15.2993, lng: 74.1240, state: 'Goa' },
      { name: 'Agra', lat: 27.1767, lng: 78.0081, state: 'Uttar Pradesh' },
      { name: 'Varanasi', lat: 25.3176, lng: 82.9739, state: 'Uttar Pradesh' },
      { name: 'Amritsar', lat: 31.6340, lng: 74.8723, state: 'Punjab' },
      { name: 'Shimla', lat: 31.1048, lng: 77.1734, state: 'Himachal Pradesh' },
      { name: 'Darjeeling', lat: 27.0410, lng: 88.2663, state: 'West Bengal' }
    ];
    
    return predefinedCities
      .filter(city => city.name.toLowerCase().includes(queryLower))
      .slice(0, limit);
  } catch (error) {
    console.error('City search error:', error);
    return [];
  }
}

/**
 * Get coordinates for a city with fallback to predefined cities
 * @param {string} cityName - Name of the city
 * @returns {Promise<{lat: number, lng: number, name: string}|null}
 */
export async function getCityCoordinates(cityName) {
  // First try geocoding
  const geocoded = await geocodeCity(cityName);
  
  if (geocoded) {
    return geocoded;
  }
  
  // Fallback to predefined cities
  const predefinedCities = {
    mumbai: { lat: 19.0760, lng: 72.8777, name: 'Mumbai' },
    delhi: { lat: 28.7041, lng: 77.1025, name: 'Delhi' },
    bangalore: { lat: 12.9716, lng: 77.5946, name: 'Bangalore' },
    chennai: { lat: 13.0827, lng: 80.2707, name: 'Chennai' },
    kolkata: { lat: 22.5726, lng: 88.3639, name: 'Kolkata' },
    pune: { lat: 18.5204, lng: 73.8567, name: 'Pune' },
    hyderabad: { lat: 17.3850, lng: 78.4867, name: 'Hyderabad' },
    ahmedabad: { lat: 23.0225, lng: 72.5714, name: 'Ahmedabad' },
    jaipur: { lat: 26.9124, lng: 75.7873, name: 'Jaipur' },
    lucknow: { lat: 26.8467, lng: 80.9462, name: 'Lucknow' },
    surat: { lat: 21.1702, lng: 72.8311, name: 'Surat' },
    kanpur: { lat: 26.4499, lng: 80.3319, name: 'Kanpur' },
    nagpur: { lat: 21.1466, lng: 79.0889, name: 'Nagpur' },
    indore: { lat: 22.7196, lng: 75.8577, name: 'Indore' },
    bhopal: { lat: 23.2599, lng: 77.4126, name: 'Bhopal' },
    visakhapatnam: { lat: 17.6868, lng: 83.2185, name: 'Visakhapatnam' },
    patna: { lat: 25.5941, lng: 85.1376, name: 'Patna' },
    vijayawada: { lat: 16.5062, lng: 80.6480, name: 'Vijayawada' },
    coimbatore: { lat: 11.0168, lng: 76.9558, name: 'Coimbatore' },
    kochi: { lat: 9.9312, lng: 76.2673, name: 'Kochi' },
    goa: { lat: 15.2993, lng: 74.1240, name: 'Goa' },
    agra: { lat: 27.1767, lng: 78.0081, name: 'Agra' },
    varanasi: { lat: 25.3176, lng: 82.9739, name: 'Varanasi' },
    amritsar: { lat: 31.6340, lng: 74.8723, name: 'Amritsar' },
    shimla: { lat: 31.1048, lng: 77.1734, name: 'Shimla' },
    darjeeling: { lat: 27.0410, lng: 88.2663, name: 'Darjeeling' }
  };
  
  const normalizedName = cityName.toLowerCase().trim();
  return predefinedCities[normalizedName] || null;
}

/**
 * Validate if a city name exists
 * @param {string} cityName - Name of the city
 * @returns {Promise<boolean>}
 */
export async function isValidCity(cityName) {
  const coords = await getCityCoordinates(cityName);
  return coords !== null;
}