import React from 'react';
import { IEC_CONNECTOR_TYPES, CHARGING_LEVELS } from '../../services/data/chargingStandards';


const IECStandardsDisplay = ({ station }) => {
  const getConnectorIcon = (type) => {
    const icons = {
      TYPE1: '🔌',
      TYPE2: '⚡',
      CCS1: '⚡⚡',
      CCS2: '🔋',
      CHADEMO: '🔋',
      TESLA: '🚗'
    };
    return icons[type] || '🔌';
  };

  const getConnectorColor = (type) => {
    const colors = {
      TYPE1: '#4CAF50',
      TYPE2: '#2196F3', 
      CCS1: '#FF9800',
      CCS2: '#FF5722',
      CHADEMO: '#9C27B0',
      TESLA: '#E91E63'
    };
    return colors[type] || '#757575';
  };

  return (
    <div className="iec-standards-display">
      <h3>🔌 IEC 62196 Charging Standards</h3>
      
      {/* Station Connectors */}
      <div className="station-connectors">
        <h4>Available Connectors:</h4>
        {station?.connectors?.map((connector, index) => {
          const iecStandard = connector.iecStandard;
          if (!iecStandard) return null;
          
          return (
            <div 
              key={index} 
              className="connector-card"
              style={{ borderColor: getConnectorColor(iecStandard.id) }}
            >
              <div className="connector-header">
                <span className="connector-icon">
                  {getConnectorIcon(iecStandard.id)}
                </span>
                <h5>{iecStandard.name}</h5>
              </div>
              
              <div className="connector-details">
                <p><strong>Standard:</strong> {iecStandard.standard}</p>
                <p><strong>Power:</strong> {iecStandard.maxPower}</p>
                <p><strong>Voltage:</strong> {iecStandard.voltage}</p>
                <p><strong>Region:</strong> {iecStandard.region}</p>
                <p><strong>Type:</strong> {iecStandard.phases}</p>
              </div>
              
              <div className="connector-description">
                <p>{iecStandard.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charging Levels */}
      <div className="charging-levels">
        <h4>⚡ Charging Power Levels:</h4>
        {Object.values(CHARGING_LEVELS).map((level) => (
          <div key={level.level} className="level-card">
            <h5>Level {level.level} - {level.name}</h5>
            <div className="level-specs">
              <span>Power: {level.power}</span>
              <span>Voltage: {level.voltage}</span>
              <span>Time: {level.chargingTime}</span>
            </div>
            <p>{level.use}</p>
          </div>
        ))}
      </div>

      {/* Compatibility Check */}
      <div className="compatibility-section">
        <h4>🔍 Vehicle Compatibility</h4>
        <div className="compatibility-grid">
          {Object.values(IEC_CONNECTOR_TYPES).map((connector) => (
            <div 
              key={connector.id} 
              className="compatibility-item"
              style={{ backgroundColor: getConnectorColor(connector.id) + '20' }}
            >
              <span className="compatibility-icon">
                {getConnectorIcon(connector.id)}
              </span>
              <div className="compatibility-info">
                <strong>{connector.name}</strong>
                <small>{connector.region}</small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default IECStandardsDisplay;
