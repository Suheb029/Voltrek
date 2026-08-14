import React from 'react';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import InfoIcon from '@mui/icons-material/Info';
import NearMeIcon from '@mui/icons-material/NearMe';
import NavigationIcon from '@mui/icons-material/Navigation';
import EvStationIcon from '@mui/icons-material/EvStation';


export default function StationDetails({ station, onBack }) {
  if (!station) return null;

  return (
    <div className="station-details-page">
      {/* Header */}
      <div className="station-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowBackIcon fontSize="small" />
          <span>Back</span>
        </button>
        <div className="status-badge available">
          Available ●
        </div>
      </div>

      {/* Station Title */}
      <h1 className="station-title">{station.name}</h1>

      {/* Address */}
      <div className="station-address">
        <LocationOnIcon fontSize="small" />
        <span>{station.location}</span>
      </div>

      {/* Stats Cards */}
      <div className="stats-container">
        <div className="stat-card">
          <div className="stat-label">TOTAL CONNECTORS</div>
          <div className="stat-value blue">
            {station.connectors?.length || 4}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">AVAILABLE</div>
          <div className="stat-value purple">2</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-container">
        <button className="tab active">
          <InfoIcon fontSize="small" />
          <span>INFO</span>
        </button>
        <button className="tab">
          <NearMeIcon fontSize="small" />
          <span>NEARBY</span>
        </button>
      </div>

      {/* Connectors List */}
      <div className="connectors-list">
        <div className="connector-card">
          <div className="connector-icon">
            <EvStationIcon />
          </div>
          <div className="connector-details">
            <div className="connector-type">DC - Unknown</div>
            <div className="connector-power">240 kW • Fast Charging</div>
          </div>
        </div>
        
        <div className="connector-card">
          <div className="connector-icon">
            <EvStationIcon />
          </div>
          <div className="connector-details">
            <div className="connector-type">DC - Unknown</div>
            <div className="connector-power">240 kW • Fast Charging</div>
          </div>
        </div>
      </div>

      {/* Navigate Button */}
      <button className="navigate-btn">
        <NavigationIcon fontSize="small" />
        <span>NAVIGATE TO STATION</span>
      </button>
    </div>
  );
}
