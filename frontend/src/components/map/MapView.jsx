// src/shared/MapView.jsx
import { useEffect, useState, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";
import { Button } from "@mui/material";
import { getEnrichedStationData } from "../../services/api/evDataService";
import { fetchAllIndiaStations } from "../../services/api/openChargeMap";
import StationDetailsModal from "../station/StationDetailsModal";
import "leaflet/dist/leaflet.css";
import "./MapView.css";

// Create clustered marker icons with station counts
function createClusterIcon(count, color = '#8B4513', textColor = 'white') {
  const size = count > 100 ? 60 : count > 50 ? 50 : count > 10 ? 40 : 30;
  
  return new L.DivIcon({
    html: `<div class="cluster-marker" style="
             background: ${color}; 
             color: ${textColor};
             width: ${size}px;
             height: ${size}px;
             border-radius: 50%;
             display: flex;
             align-items: center;
             justify-content: center;
             font-weight: bold;
             font-size: ${size > 40 ? '16px' : '14px'};
             border: 3px solid white;
             box-shadow: 0 2px 8px rgba(0,0,0,0.3);
           ">
             ${count}
           </div>`,
    className: 'custom-cluster-marker',
    iconSize: [size, size],
    iconAnchor: [size/2, size/2],
    popupAnchor: [0, -size/2]
  });
}

// Strategic clustering algorithm for better distribution
function createStrategicClusters(stations) {
  const clusters = {};
  
  stations.forEach(station => {
    const state = station.AddressInfo?.StateOrProvince || 'Unknown';
    const city = station.AddressInfo?.Town || station.AddressInfo?.Title || 'Unknown';
    const lat = station.AddressInfo?.Latitude;
    const lng = station.AddressInfo?.Longitude;
    
    if (!lat || !lng) return;
    
    // Strategic regional grouping based on your image
    let clusterKey = state;
    
    // Major metropolitan areas get their own clusters
    const metroAreas = {
      'Mumbai': ['Mumbai', 'Thane', 'Navi Mumbai', 'Kalyan'],
      'Delhi': ['Delhi', 'New Delhi', 'Gurgaon', 'Noida', 'Faridabad'],
      'Bangalore': ['Bangalore', 'Bengaluru', 'Electronic City'],
      'Chennai': ['Chennai', 'Madras'],
      'Hyderabad': ['Hyderabad', 'Secunderabad'],
      'Pune': ['Pune', 'Pimpri-Chinchwad'],
      'Kolkata': ['Kolkata', 'Calcutta', 'Howrah'],
      'Ahmedabad': ['Ahmedabad', 'Gandhinagar'],
      'Jaipur': ['Jaipur'],
      'Surat': ['Surat'],
      'Kochi': ['Kochi', 'Cochin', 'Ernakulam'],
      'Coimbatore': ['Coimbatore'],
      'Indore': ['Indore'],
      'Bhopal': ['Bhopal'],
      'Nagpur': ['Nagpur'],
      'Lucknow': ['Lucknow'],
      'Kanpur': ['Kanpur'],
      'Visakhapatnam': ['Visakhapatnam', 'Vizag']
    };
    
    // Check if station belongs to a metro area
    let metroMatch = null;
    for (const [metro, cities] of Object.entries(metroAreas)) {
      if (cities.some(metroCity => 
        city.toLowerCase().includes(metroCity.toLowerCase()) ||
        station.AddressInfo?.Title?.toLowerCase().includes(metroCity.toLowerCase())
      )) {
        metroMatch = metro;
        break;
      }
    }
    
    if (metroMatch) {
      clusterKey = metroMatch;
    }
    
    // Initialize cluster if it doesn't exist
    if (!clusters[clusterKey]) {
      clusters[clusterKey] = {
        name: clusterKey,
        stations: [],
        totalLat: 0,
        totalLng: 0,
        count: 0
      };
    }
    
    // Add station to cluster
    clusters[clusterKey].stations.push(station);
    clusters[clusterKey].totalLat += lat;
    clusters[clusterKey].totalLng += lng;
    clusters[clusterKey].count++;
  });
  
  // Calculate cluster centers and return
  return Object.values(clusters)
    .filter(cluster => cluster.count > 0)
    .map(cluster => ({
      ...cluster,
      lat: cluster.totalLat / cluster.count,
      lng: cluster.totalLng / cluster.count
    }));
}

export default function MapView({ 
  center = [22.9734, 78.6569], 
  zoom = 5, 
  stations: externalStations,
  onStationsUpdate,
  selectedStation
}) {
  const [allStations, setAllStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [internalSelectedStation, setInternalSelectedStation] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const mapRef = useRef();
  
  // Use external selectedStation if provided, otherwise use internal
  const activeSelectedStation = selectedStation || internalSelectedStation;

  // Use external stations if provided and not empty, otherwise use internal state
  const stations = (externalStations && externalStations.length > 0) ? externalStations : allStations;

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

function mapDbStationToView(row) {
  const lat = Number(row.latitude);
  const lng = Number(row.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const available = row.available_connectors;
  return {
    ID: row.id,
    AddressInfo: {
      Title: row.name,
      AddressLine1: row.address_line1 || '',
      Town: row.city || row.town || '',
      StateOrProvince: row.state || row.state_province || '',
      Postcode: row.postcode || '',
      Latitude: lat,
      Longitude: lng
    },
    OperatorInfo: { Title: row.operator_name || 'Unknown Operator' },
    StatusType: {
      Title: available === null || available === undefined ? 'Status unavailable' : available > 0 ? 'Available' : 'Occupied',
      IsOperational: row.status !== 'offline'
    },
    NumberOfPoints: row.total_connectors || 0,
    available_connectors: available,
    ocpp: {
      connectors: [
        {
          status: {
            status: available === null || available === undefined ? 'Unknown' : available > 0 ? 'Available' : 'Occupied'
          }
        }
      ]
    }
  };
}

  useEffect(() => {
    // Always fetch initially, parent will handle filtering
    if (allStations.length > 0) return;

    let mounted = true;
    setLoading(true);

    fetch(`${API_BASE}/stations/india?limit=5000`)
      .then((res) => {
        if (!res.ok) throw new Error(`Backend stations API error: ${res.status}`);
        return res.json();
      })
      .then((payload) => {
        if (!mounted) return;
        const filtered = (payload?.data || []).map(mapDbStationToView).filter(Boolean);
        console.log(`MapView loaded ${filtered.length} stations from MySQL backend`);
        setAllStations(filtered);
        setLoading(false);
        if (typeof onStationsUpdate === "function") onStationsUpdate(filtered);
      })
      .catch((err) => {
        console.error("Failed to fetch India stations from backend:", err);
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [center]);

  // Update map bounds when stations change
  useEffect(() => {
    if (mapRef.current && stations.length > 0) {
      try {
        const bounds = L.latLngBounds(
          stations.map((s) => [s.AddressInfo.Latitude, s.AddressInfo.Longitude])
        );
        mapRef.current.fitBounds(bounds, { padding: [80, 80], maxZoom: 10 });
      } catch (e) {
        // ignore
      }
    }
  }, [stations]);

  // Update map center when center prop changes
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(center, 12);
    }
  }, [center]);

  const handleStationClick = (station) => {
    setInternalSelectedStation(station);
    setModalOpen(true);
  };

  // Create smaller, more balanced individual station markers
  function iconFor(station) {
    const status = station.ocpp?.connectors[0]?.status?.status;
    const connectors = station.Connections?.length || 0;
    const isSelected = activeSelectedStation && activeSelectedStation.ID === station.ID;
    
    // Simplified color scheme for individual stations
    let backgroundColor = '#4CAF50'; // Green (default)
    let textColor = 'white';
    let borderColor = 'white';
    let size = 26;
    
    // Simple availability-based coloring
    if (status === 'Available') {
      backgroundColor = '#4CAF50'; // Green for available
    } else if (status === 'Occupied') {
      backgroundColor = '#FFC107'; // Yellow for occupied
      textColor = '#333';
    } else {
      backgroundColor = '#9E9E9E'; // Gray for unavailable
    }
    
    // Highlight selected station
    if (isSelected) {
      borderColor = '#2196F3';
      size = 32;
      backgroundColor = '#2196F3';
      textColor = 'white';
    }
    
    return new L.DivIcon({
      html: `<div class="small-station-marker ${isSelected ? 'selected' : ''}" style="
               background: ${backgroundColor}; 
               color: ${textColor};
               width: ${size}px;
               height: ${size}px;
               border-radius: 50%;
               display: flex;
               align-items: center;
               justify-content: center;
               font-weight: 600;
               font-size: ${isSelected ? '13px' : '11px'};
               border: 3px solid ${borderColor};
               box-shadow: 0 ${isSelected ? '3px 8px' : '1px 4px'} rgba(0,0,0,${isSelected ? '0.35' : '0.25'});
               font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
               transform: ${isSelected ? 'scale(1.1)' : 'scale(1)'};
               transition: all 0.2s ease;
             ">
               ${isSelected ? '★' : '1'}
             </div>`,
      className: `small-station-container ${isSelected ? 'selected' : ''}`,
      iconSize: [size, size],
      iconAnchor: [size/2, size/2],
      popupAnchor: [0, -size/2]
    });
  }

  return (
    <>
      <div style={{ height: "100%", width: "100%" }}>
        <MapContainer
          center={center}
          zoom={zoom}
          style={{ height: "100%", width: "100%" }}
          whenCreated={(map) => (mapRef.current = map)}
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Custom cluster styling with numbers */}
          <MarkerClusterGroup
            chunkedLoading
            showCoverageOnHover={false}
            maxClusterRadius={50}
            spiderfyOnMaxZoom={true}
            disableClusteringAtZoom={9}
            iconCreateFunction={(cluster) => {
              const childCount = cluster.getChildCount();
              const markers = cluster.getAllChildMarkers();
              
              // Calculate availability percentage
              let availableCount = 0;
              markers.forEach(marker => {
                const station = marker.options.stationData;
                if (station?.ocpp?.connectors[0]?.status?.status === 'Available') {
                  availableCount++;
                }
              });
              
              const availabilityPercent = (availableCount / childCount) * 100;
              
              // Better color scheme with more balanced distribution
              let backgroundColor, textColor;
              
              if (childCount <= 5) {
                // Very small: Green
                backgroundColor = '#4CAF50';
                textColor = 'white';
              } else if (childCount <= 15) {
                // Small: Light Green
                backgroundColor = '#8BC34A';
                textColor = 'white';
              } else if (childCount <= 30) {
                // Medium: Yellow/Amber
                backgroundColor = '#FFC107';
                textColor = '#333';
              } else if (childCount <= 60) {
                // Large: Orange
                backgroundColor = '#FF9800';
                textColor = 'white';
              } else if (childCount <= 100) {
                // Very Large: Deep Orange
                backgroundColor = '#FF5722';
                textColor = 'white';
              } else {
                // Massive: Red-Orange (but smaller size)
                backgroundColor = '#E53935';
                textColor = 'white';
              }
              
              // Much smaller and more consistent sizing
              const size = childCount >= 100 ? 50 : 
                          childCount >= 60 ? 45 : 
                          childCount >= 30 ? 42 : 
                          childCount >= 15 ? 38 : 
                          childCount >= 5 ? 35 : 32;
              
              // Consistent font sizing
              const fontSize = size >= 45 ? 14 : 
                              size >= 38 ? 13 : 12;
              
              return L.divIcon({
                html: `<div class="balanced-cluster-marker" style="
                         width: ${size}px; 
                         height: ${size}px;
                         font-size: ${fontSize}px;
                         background: ${backgroundColor};
                         color: ${textColor};
                         border-radius: 50%;
                         display: flex;
                         align-items: center;
                         justify-content: center;
                         font-weight: 600;
                         border: 2px solid white;
                         box-shadow: 0 2px 6px rgba(0,0,0,0.25);
                         font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                       ">
                         ${childCount}
                       </div>`,
                className: 'balanced-cluster-container',
                iconSize: L.point(size, size, true)
              });
            }}
          >
            {loading && null}
            {stations.map((s) => {
              const lat = s.AddressInfo.Latitude;
              const lng = s.AddressInfo.Longitude;
              const connectorCount = s.connectors?.length || 0;
              const ocppStatus = s.ocpp?.connectors[0]?.status?.status || "Unknown";
              
              return (
                <Marker 
                  key={s.ID} 
                  position={[lat, lng]} 
                  icon={iconFor(s)}
                  stationData={s}
                >
                  <Popup>
                    <div style={{ minWidth: 220 }}>
                      <strong style={{ fontSize: 15 }}>{s.AddressInfo.Title}</strong>
                      <div style={{ fontSize: 12, color: "#666", marginTop: 6 }}>
                        {s.AddressInfo.AddressLine1 || ""} <br />
                        {s.AddressInfo.Town || s.AddressInfo.Country?.Title || ""}
                      </div>
                      
                      <div style={{ marginTop: 10, fontSize: 13 }}>
                        <b>Connectors:</b> {connectorCount}
                      </div>
                      
                      <div style={{ marginTop: 6, fontSize: 12 }}>
                        <b>Status:</b> <span style={{ 
                          color: ocppStatus === 'Available' ? '#4CAF50' : '#FF9800',
                          fontWeight: 600
                        }}>
                          {ocppStatus}
                        </span>
                      </div>
                      
                      {s.standards?.supportedConnectors?.length > 0 && (
                        <div style={{ marginTop: 6, fontSize: 11, color: "#666" }}>
                          <b>Standards:</b> {s.standards.supportedConnectors.map(c => c.id).join(', ')}
                        </div>
                      )}
                      
                      <Button
                        variant="contained"
                        size="small"
                        fullWidth
                        sx={{ mt: 1.5, textTransform: 'none', fontSize: 12 }}
                        onClick={() => handleStationClick(s)}
                      >
                        View Details
                      </Button>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MarkerClusterGroup>
        </MapContainer>
      </div>

      {/* Station Details Modal */}
      <StationDetailsModal
        station={internalSelectedStation}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}

