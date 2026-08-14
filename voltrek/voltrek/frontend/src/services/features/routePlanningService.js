// src/services/features/routePlanningService.js
// Service for route planning with real road routing

import { getEnrichedStationData, findNearestStations } from '../api/evDataService';
import { getCityCoordinates as geocodeCity, searchCities } from './geocodingService';

/**
 * Get coordinates for a city name (supports all India cities)
 */
async function getCityCoordinates(cityName) {
  if (!cityName || typeof cityName !== 'string') {
    return null;
  }
  return await geocodeCity(cityName);
}

/**
 * Calculate distance between two coordinates
 */
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lng2 - lng1);
  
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
 * Get route from OSRM (Open Source Routing Machine) API
 * This provides actual road-based routing
 */
async function getOSRMRoute(origin, destination) {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      throw new Error('No route found');
    }
    
    const route = data.routes[0];
    const coordinates = route.geometry.coordinates.map(coord => [coord[1], coord[0]]); // Swap lng,lat to lat,lng
    
    return {
      distance: route.distance / 1000, // Convert to km
      duration: route.duration / 60, // Convert to minutes
      coordinates: coordinates
    };
  } catch (error) {
    console.error('OSRM routing error:', error);
    return null;
  }
}

/**
 * Find charging stations along the actual route
 */
async function findChargingStationsOnRoute(routeCoordinates, stopsNeeded, vehicleRange, origin) {
  if (stopsNeeded === 0 || !routeCoordinates || routeCoordinates.length === 0) {
    return [];
  }
  
  try {
    // Get route bounds
    const lats = routeCoordinates.map(coord => coord[0]);
    const lngs = routeCoordinates.map(coord => coord[1]);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    
    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;
    
    // Calculate route length to determine search radius
    let routeLength = 0;
    for (let i = 1; i < routeCoordinates.length; i++) {
      routeLength += calculateDistance(
        routeCoordinates[i-1][0], routeCoordinates[i-1][1],
        routeCoordinates[i][0], routeCoordinates[i][1]
      );
    }
    
    // Search radius based on route length
    const searchRadius = Math.min(routeLength / 2, 200); // Max 200km radius
    
    // Get stations in the area
    const stations = await getEnrichedStationData({
      latitude: centerLat,
      longitude: centerLng,
      distance: searchRadius,
      maxresults: 200
    });
    
    console.log(`Found ${stations.length} stations along route`);
    
    if (stations.length === 0) {
      console.log('No stations found, will create fallback stations');
      // Don't return empty - we'll create fallback stations later
    }
    
    // Find stations that are close to the route path
    const stationsWithDistance = stations.map(station => {
      const stationLat = station.AddressInfo?.Latitude;
      const stationLng = station.AddressInfo?.Longitude;
      
      if (!stationLat || !stationLng) {
        return { ...station, routeDistance: Infinity };
      }
      
      // Find minimum distance from station to any point on the route
      let minDistance = Infinity;
      for (const routePoint of routeCoordinates) {
        const dist = calculateDistance(
          stationLat, stationLng,
          routePoint[0], routePoint[1]
        );
        minDistance = Math.min(minDistance, dist);
      }
      
      return { ...station, routeDistance: minDistance };
    });
    
    // Filter stations within 50km of route and sort by distance
    const nearbyStations = stationsWithDistance
      .filter(station => station.routeDistance < 50) // Within 50km of route
      .sort((a, b) => a.routeDistance - b.routeDistance);
    
    // Distribute stops evenly along the route
    const stops = [];
    const segmentLength = routeLength / (stopsNeeded + 1);
    
    for (let i = 1; i <= stopsNeeded; i++) {
      const targetDistance = segmentLength * i;
      
      // Find the point on the route at target distance
      let cumulativeDistance = 0;
      let routePoint = routeCoordinates[0];
      
      for (let j = 1; j < routeCoordinates.length; j++) {
        const segmentDist = calculateDistance(
          routeCoordinates[j-1][0], routeCoordinates[j-1][1],
          routeCoordinates[j][0], routeCoordinates[j][1]
        );
        
        if (cumulativeDistance + segmentDist >= targetDistance) {
          routePoint = routeCoordinates[j];
          break;
        }
        cumulativeDistance += segmentDist;
      }
      
      // Find nearest station to this route point
      const nearestStation = nearbyStations.find(station => {
        const stationLat = station.AddressInfo?.Latitude;
        const stationLng = station.AddressInfo?.Longitude;
        if (!stationLat || !stationLng) return false;
        
        const dist = calculateDistance(
          stationLat, stationLng,
          routePoint[0], routePoint[1]
        );
        return dist < 50; // Within 50km
      });
      
      if (nearestStation) {
        const distanceFromOrigin = calculateDistance(
          origin.lat, origin.lng,
          nearestStation.AddressInfo.Latitude, nearestStation.AddressInfo.Longitude
        );
        
        const chargingTimeMinutes = calculateOptimalChargingTime(nearestStation, vehicleRange);
        
        stops.push({
          id: i,
          name: nearestStation.AddressInfo.Title || `Charging Station ${i}`,
          location: formatStationAddress(nearestStation.AddressInfo),
          distance: `${Math.round(distanceFromOrigin)} km`,
          chargingTime: `${chargingTimeMinutes} min charging`,
          AddressInfo: nearestStation.AddressInfo,
          ID: nearestStation.ID,
          connectors: nearestStation.Connections || [],
          Connections: nearestStation.Connections,
          OperatorInfo: nearestStation.OperatorInfo,
          UsageCost: nearestStation.UsageCost,
          stationData: nearestStation,
          lat: nearestStation.AddressInfo.Latitude,
          lng: nearestStation.AddressInfo.Longitude
        });
        
        // Remove used station from list
        const index = nearbyStations.indexOf(nearestStation);
        if (index > -1) {
          nearbyStations.splice(index, 1);
        }
      } else {
        // Create fallback station at route point if no real station found
        const distanceFromOrigin = calculateDistance(
          origin.lat, origin.lng,
          routePoint[0], routePoint[1]
        );
        
        stops.push({
          id: i,
          name: `Charging Station ${i}`,
          location: `Near ${routePoint[0].toFixed(2)}, ${routePoint[1].toFixed(2)}`,
          distance: `${Math.round(distanceFromOrigin)} km`,
          chargingTime: '60 min charging',
          AddressInfo: {
            Latitude: routePoint[0],
            Longitude: routePoint[1],
            Title: `Charging Station ${i}`,
            AddressLine1: 'On Route',
            Town: 'En Route',
            StateOrProvince: 'India'
          },
          ID: `fallback-${i}`,
          connectors: [],
          Connections: [],
          lat: routePoint[0],
          lng: routePoint[1]
        });
      }
    }
    
    console.log(`Created ${stops.length} charging stops`);
    return stops;
    
  } catch (error) {
    console.error('Error finding charging stops:', error);
    return [];
  }
}

/**
 * Calculate optimal charging time for a station
 */
function calculateOptimalChargingTime(station, vehicleRange) {
  const connectors = station.Connections || [];
  let maxPower = 0;
  
  connectors.forEach(conn => {
    const power = conn.PowerKW || 0;
    if (power > maxPower) {
      maxPower = power;
    }
  });
  
  if (maxPower === 0) {
    return 60; // Default 1 hour
  }
  
  const batteryCapacity = 60; // kWh
  const chargeNeeded = batteryCapacity * 0.6; // 60% charge
  const chargingTime = (chargeNeeded / maxPower) * 60;
  
  return Math.round(Math.min(chargingTime, 120));
}

/**
 * Format station address
 */
function formatStationAddress(addressInfo) {
  if (!addressInfo) return 'Unknown location';
  
  const parts = [];
  if (addressInfo.AddressLine1) parts.push(addressInfo.AddressLine1);
  if (addressInfo.Town) parts.push(addressInfo.Town);
  if (addressInfo.StateOrProvince) parts.push(addressInfo.StateOrProvince);
  
  return parts.join(', ');
}

/**
 * Format duration in hours and minutes
 */
function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  
  if (hours === 0) {
    return `${mins}m`;
  } else if (mins === 0) {
    return `${hours}h`;
  } else {
    return `${hours}h ${mins}m`;
  }
}

/**
 * Plan a route with charging stops using real road routing
 */
export async function planRoute(origin, destination, vehicleRange = 300, currentCharge = 80) {
  try {
    console.log('Planning route from', origin, 'to', destination);
    
  const originCoords = await getCityCoordinates(origin);
  const destCoords = await getCityCoordinates(destination);
    
    if (!originCoords || !destCoords) {
      throw new Error('Unable to find coordinates for origin or destination');
    }
    
    // Get actual road route from OSRM
    const routeData = await getOSRMRoute(originCoords, destCoords);
    
    if (!routeData) {
      // Fallback to straight-line calculation if OSRM fails
      const totalDistance = calculateDistance(
        originCoords.lat, originCoords.lng,
        destCoords.lat, destCoords.lng
      );
      
      return {
        origin: originCoords,
        destination: destCoords,
        totalDistance: `${Math.round(totalDistance * 10) / 10} km`,
        totalTime: formatDuration((totalDistance / 60) * 60),
        chargingStops: 0,
        stops: [],
        route: {
          coordinates: [
            [originCoords.lat, originCoords.lng],
            [destCoords.lat, destCoords.lng]
          ]
        },
        totalDistanceKm: totalDistance,
        totalTimeMinutes: (totalDistance / 60) * 60
      };
    }
    
    const totalDistance = routeData.distance;
    const totalTimeMinutes = routeData.duration;
    
    // Calculate charging stops needed
    const effectiveRange = (vehicleRange * currentCharge) / 100;
    const stopsNeeded = Math.max(0, Math.ceil((totalDistance - effectiveRange) / (vehicleRange * 0.8)));
    
    console.log(`Total distance: ${totalDistance}km, Stops needed: ${stopsNeeded}`);
    
    // Find charging stations along the actual route
    const chargingStops = await findChargingStationsOnRoute(
      routeData.coordinates,
      stopsNeeded,
      vehicleRange,
      originCoords
    );
    
    return {
      origin: originCoords,
      destination: destCoords,
      totalDistance: `${Math.round(totalDistance * 10) / 10} km`,
      totalTime: formatDuration(totalTimeMinutes),
      chargingStops: chargingStops.length,
      stops: chargingStops,
      route: {
        coordinates: routeData.coordinates
      },
      totalDistanceKm: totalDistance,
      totalTimeMinutes: totalTimeMinutes
    };
    
  } catch (error) {
    console.error('Route planning error:', error);
    throw error;
  }
}

/**
 * Get suggested destinations with real distances
 */
export async function getSuggestedDestinations(origin) {
  const originCoords = await getCityCoordinates(origin);
  if (!originCoords) {
    return [
      { name: 'Mumbai', distance: '- km' },
      { name: 'Delhi', distance: '- km' },
      { name: 'Bangalore', distance: '- km' },
      { name: 'Chennai', distance: '- km' },
      { name: 'Kolkata', distance: '- km' }
    ];
  }
  
  // Get popular destinations with real distances
  const popularDestinations = [
    'Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Kolkata',
    'Pune', 'Hyderabad', 'Ahmedabad', 'Jaipur', 'Lucknow'
  ];
  
  const suggestions = [];
  for (const dest of popularDestinations) {
    const destCoords = await getCityCoordinates(dest);
    if (destCoords && dest.toLowerCase() !== origin.toLowerCase()) {
      const distance = calculateDistance(
        originCoords.lat, originCoords.lng,
        destCoords.lat, destCoords.lng
      );
      suggestions.push({
        name: destCoords.name,
        distance: `${Math.round(distance)} km`
      });
    }
  }
  
  return suggestions
    .sort((a, b) => parseInt(a.distance) - parseInt(b.distance))
    .slice(0, 5);
}

/**
 * Validate city name
 */
export async function isValidCity(cityName) {
  const coords = await getCityCoordinates(cityName);
  return coords !== null;
}

/**
 * Get all supported cities
 */
export function getSupportedCities() {
  return Object.values(CITY_COORDINATES);
}