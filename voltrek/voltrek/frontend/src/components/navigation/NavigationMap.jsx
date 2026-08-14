// src/components/navigation/NavigationMap.jsx
import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Custom icons to match the dashboard aesthetics
const createUserLocationIcon = (isNavigating = false, bearing = 0) => {
  if (isNavigating) {
    return L.divIcon({
      html: `
        <div style="
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          filter: drop-shadow(0px 3px 5px rgba(0,0,0,0.45));
        ">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="transform: rotate(${bearing}deg); transition: transform 0.4s ease-out;">
            <path d="M12 2L4.5 20.29L5.21 21L12 18L18.79 21L19.5 20.29L12 2Z" fill="#2196F3" stroke="white" stroke-width="2" stroke-linejoin="round"/>
          </svg>
        </div>
      `,
      className: 'user-location-marker-3d',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });
  }

  return L.divIcon({
    html: `
      <div style="
        width: 22px;
        height: 22px;
        background: #2196F3;
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="width: 8px; height: 8px; background: white; border-radius: 50%;"></div>
      </div>
    `,
    className: 'user-location-marker',
    iconSize: [22, 22],
    iconAnchor: [11, 11]
  });
};

const createOriginIcon = () => {
  return L.divIcon({
    html: `
      <div style="
        width: 30px;
        height: 30px;
        background: #2196F3;
        border: 2px solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 8px rgba(0,0,0,0.35);
        color: white;
        font-size: 16px;
        font-weight: bold;
        line-height: 26px;
        text-align: center;
      ">★</div>
    `,
    className: 'origin-marker',
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });
};

const createDestinationIcon = () => {
  return L.divIcon({
    html: `
      <div style="
        width: 30px;
        height: 30px;
        background: #f44336;
        border: 2px solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 8px rgba(0,0,0,0.35);
        color: white;
        font-size: 16px;
        line-height: 26px;
        text-align: center;
      ">📍</div>
    `,
    className: 'destination-marker',
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });
};

const createChargingStationIcon = (isActive = false) => {
  return L.divIcon({
    html: `
      <div style="
        width: 30px;
        height: 30px;
        background: ${isActive ? '#FF9800' : '#4CAF50'};
        border: 2px solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 8px rgba(0,0,0,0.35);
        color: white;
        font-size: 14px;
        font-weight: bold;
        transition: all 0.3s ease;
        transform: ${isActive ? 'scale(1.2)' : 'scale(1)'};
      ">⚡</div>
    `,
    className: 'charging-station-marker',
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });
};

// Helper to calculate bearing between two coordinates (in degrees)
const calculateBearing = (startLat, startLng, endLat, endLng) => {
  if (!startLat || !startLng || !endLat || !endLng) return 0;
  
  const startLatRad = (startLat * Math.PI) / 180;
  const startLngRad = (startLng * Math.PI) / 180;
  const endLatRad = (endLat * Math.PI) / 180;
  const endLngRad = (endLng * Math.PI) / 180;

  const dLng = endLngRad - startLngRad;

  const y = Math.sin(dLng) * Math.cos(endLatRad);
  const x =
    Math.cos(startLatRad) * Math.sin(endLatRad) -
    Math.sin(startLatRad) * Math.cos(endLatRad) * Math.cos(dLng);

  let bearing = (Math.atan2(y, x) * 180) / Math.PI;
  return (bearing + 360) % 360;
};

export default function NavigationMap({
  userLocation,
  destination,
  routeCoordinates,
  chargingStations,
  currentChargingStop,
  onMapReady,
  animateTo,
  routePlan,
  isNavigating,
  currentStep,
  instructions
}) {
  const mapRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);
  const [userBearing, setUserBearing] = useState(0);

  const handleMapCreated = (map) => {
    mapRef.current = map;
    setMapReady(true);
    if (onMapReady) {
      onMapReady(map);
    }
  };

  // Calculate rotation (bearing) along travel path during navigation for the user chevron
  useEffect(() => {
    if (isNavigating && instructions && instructions.length > 0) {
      const currentStepObj = instructions[currentStep];
      if (currentStepObj) {
        let lat2 = null;
        let lng2 = null;

        // Search ahead to find the next coordinate that is different from current
        for (let i = currentStep + 1; i < instructions.length; i++) {
          const nextStep = instructions[i];
          if (nextStep && nextStep.lat && nextStep.lng && 
              (nextStep.lat !== currentStepObj.lat || nextStep.lng !== currentStepObj.lng)) {
            lat2 = nextStep.lat;
            lng2 = nextStep.lng;
            break;
          }
        }

        // Fallback to destination if no different intermediate steps found
        if (lat2 === null && destination) {
          lat2 = destination[0];
          lng2 = destination[1];
        }

        if (currentStepObj.lat && currentStepObj.lng && lat2 && lng2) {
          const bearing = calculateBearing(
            currentStepObj.lat,
            currentStepObj.lng,
            lat2,
            lng2
          );
          // Set bearing to rotate the user chevron to show travel direction on 2D map
          setUserBearing(bearing);
        }
      }
    } else {
      setUserBearing(0);
    }
  }, [isNavigating, currentStep, instructions, destination]);

  // Keep Leaflet map size in sync during the 2D <-> 3D transition
  useEffect(() => {
    if (mapReady && mapRef.current) {
      const intervals = [50, 100, 200, 450, 700, 1000, 1300];
      intervals.forEach(delay => {
        setTimeout(() => {
          if (mapRef.current) {
            mapRef.current.invalidateSize();
          }
        }, delay);
      });
    }
  }, [mapReady, isNavigating]);

  // Reset isInitialLoad when navigation is stopped, so it fits bounds again
  useEffect(() => {
    if (!isNavigating) {
      setIsInitialLoad(true);
    }
  }, [isNavigating]);

  // Animate map to specific location (only when explicitly triggered)
  const prevAnimateToRef = useRef(null);
  
  useEffect(() => {
    if (mapReady && mapRef.current && animateTo) {
      const prevAnimate = prevAnimateToRef.current;
      if (prevAnimate && 
          prevAnimate.lat === animateTo.lat && 
          prevAnimate.lng === animateTo.lng &&
          prevAnimate.zoom === animateTo.zoom) {
        return;
      }
      
      const { lat, lng, zoom = 16 } = animateTo;
      const timer = setTimeout(() => {
        // Use flyTo for super smooth cinematic zoom & pan transitions
        if (mapRef.current) {
          mapRef.current.flyTo([lat, lng], zoom, {
            animate: true,
            duration: 1.5,
            easeLinearity: 0.25
          });
        }
        prevAnimateToRef.current = animateTo;
      }, 250);
      
      return () => clearTimeout(timer);
    }
  }, [mapReady, animateTo]);

  // Fit map to show entire route
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  
  useEffect(() => {
    if (mapReady && mapRef.current && routeCoordinates && routeCoordinates.length > 0 && isInitialLoad && !isNavigating) {
      const timer = setTimeout(() => {
        try {
          const bounds = L.latLngBounds(routeCoordinates);
          
          if (userLocation) {
            bounds.extend(userLocation);
          }
          if (destination) {
            bounds.extend(destination);
          }
          
          mapRef.current.fitBounds(bounds, { padding: [80, 80], maxZoom: 15 });
          setIsInitialLoad(false);
        } catch (error) {
          console.error('Error fitting map bounds:', error);
        }
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [mapReady, routeCoordinates, userLocation, destination, isNavigating, isInitialLoad]);

  // Get Origin Coordinates from routeCoordinates or routePlan
  const originCoords = routePlan?.origin ? [routePlan.origin.lat, routePlan.origin.lng] : 
                       (routeCoordinates && routeCoordinates.length > 0 ? routeCoordinates[0] : null);

  return (
    <div 
      className={`map-3d-wrapper ${isNavigating ? 'navigation-3d-active' : ''}`}
      style={{
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        position: 'relative'
      }}
    >
      <MapContainer
        ref={handleMapCreated}
        center={userLocation || originCoords || [22.9734, 78.6569]}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Route Line */}
        {routeCoordinates && routeCoordinates.length > 1 && (
          <Polyline
            positions={routeCoordinates}
            color="#2196F3"
            weight={6}
            opacity={0.9}
            lineCap="round"
            lineJoin="round"
          />
        )}

        {/* User Location */}
        {userLocation && (
          <Marker
            position={userLocation}
            icon={createUserLocationIcon(isNavigating, userBearing)}
          >
            <Popup>Your Location</Popup>
          </Marker>
        )}

        {/* Origin Marker with Bubble */}
        {originCoords && (
          <Marker
            position={originCoords}
            icon={createOriginIcon()}
          >
            <Tooltip permanent={true} direction="top" className="custom-map-tooltip origin-tooltip">
              <div className="map-tooltip-content">
                <strong>{routePlan?.origin?.name || 'Origin'}</strong>
              </div>
            </Tooltip>
          </Marker>
        )}

        {/* Destination Marker with Bubble */}
        {destination && (
          <Marker
            position={destination}
            icon={createDestinationIcon()}
          >
            <Tooltip permanent={true} direction="top" className="custom-map-tooltip destination-tooltip">
              <div className="map-tooltip-content destination-content">
                <div className="tooltip-title">{routePlan?.destination?.name || 'Destination'}</div>
                <div className="tooltip-subtitle">{routePlan?.totalTime || '18h 23m'} • {routePlan?.totalDistance || '1529.1 km'}</div>
                <div className="tooltip-extra">🔋 20% (Est. Arrival)</div>
              </div>
            </Tooltip>
          </Marker>
        )}

        {/* Charging Station Markers with Bubbles */}
        {chargingStations && chargingStations.length > 0 && chargingStations.map((station, index) => {
          // Fallbacks for label metrics if not provided in the chargingStations array
          const defaultTimeLabels = [
            '2h 45m • 195 km',
            '3h 15m • 280 km',
            '2h 30m • 210 km',
            '2h 15m • 180 km',
            '2h 45m • 200 km',
            '2h 15m • 160 km'
          ];
          const defaultBatteryLabels = [
            '80% → 35%',
            '80% → 30%',
            '80% → 40%',
            '80% → 45%',
            '80% → 35%',
            '80% → 30%'
          ];
          
          const timeLabel = station.timeLabel || defaultTimeLabels[index % defaultTimeLabels.length];
          const batteryLabel = station.batteryLabel || defaultBatteryLabels[index % defaultBatteryLabels.length];
          const cleanName = station.name.replace(' Charging Station', '');

          return (
            <Marker
              key={index}
              position={[station.lat, station.lng]}
              icon={createChargingStationIcon(currentChargingStop === index)}
            >
              <Tooltip permanent={true} direction="top" className="custom-map-tooltip station-tooltip">
                <div className="map-tooltip-content">
                  <div className="tooltip-title">{cleanName}</div>
                  <div className="tooltip-subtitle">{timeLabel}</div>
                  <div className="tooltip-extra battery-flow">
                    <span className="battery-icon">🔋</span> {batteryLabel}
                  </div>
                </div>
              </Tooltip>
              <Popup>
                <div style={{ minWidth: 180 }}>
                  <strong>{station.name}</strong>
                  <div style={{ marginTop: 6, fontSize: 12 }}>
                    <div>⚡ Power: {station.power || 120} kW</div>
                    <div>🔌 Connectors: {station.connectorsCount || 4} available</div>
                    {station.cost && <div>💰 Cost: {station.cost} / kWh</div>}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* User location accuracy circle */}
        {userLocation && (
          <Circle
            center={userLocation}
            radius={100}
            pathOptions={{
              color: '#2196F3',
              fillColor: '#2196F3',
              fillOpacity: 0.2,
              weight: 1
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}