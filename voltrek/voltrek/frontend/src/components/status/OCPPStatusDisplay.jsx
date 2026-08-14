import { useState, useEffect } from 'react';
import { 
  CONNECTOR_STATUS, 
  OCPP_VERSIONS,
  simulateStatusNotification,
  simulateMeterValues,
  remoteStartTransaction,
  remoteStopTransaction,
  getChargingSessionInfo
} from '../../services/features/ocppService';


const OCPPStatusDisplay = ({ station }) => {
  const [connectorStatuses, setConnectorStatuses] = useState({});
  const [meterValues, setMeterValues] = useState({});
  const [chargingSession, setChargingSession] = useState(null);

  // Simulate real-time OCPP updates
  useEffect(() => {
    const interval = setInterval(() => {
      if (station?.ocpp?.connectors) {
        station.ocpp.connectors.forEach((connector, index) => {
          // Simulate status updates
          const statusUpdate = simulateStatusNotification(
            connector.connectorId,
            connector.status?.status
          );
          
          setConnectorStatuses(prev => ({
            ...prev,
            [connector.connectorId]: statusUpdate
          }));

          // Simulate meter values for charging connectors
          if (connector.status?.status === 'Occupied') {
            const meterData = simulateMeterValues(
              connector.connectorId,
              Math.floor(Math.random() * 10000)
            );
            
            setMeterValues(prev => ({
              ...prev,
              [connector.connectorId]: meterData
            }));
          }
        });
      }
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, [station]);

  const handleStartCharging = async (connectorId) => {
    try {
      const result = await remoteStartTransaction(
        station.ID,
        connectorId,
        'USER123' // Mock user ID tag
      );
      
      if (result.success) {
        setChargingSession({
          ...result,
          connectorId,
          startTime: new Date().toISOString()
        });
        alert('Charging started successfully!');
      }
    } catch (error) {
      alert('Failed to start charging: ' + error.message);
    }
  };

  const handleStopCharging = async () => {
    if (!chargingSession) return;
    
    try {
      const result = await remoteStopTransaction(chargingSession.transactionId);
      
      if (result.success) {
        setChargingSession(null);
        alert('Charging stopped successfully!');
      }
    } catch (error) {
      alert('Failed to stop charging: ' + error.message);
    }
  };

  const getStatusColor = (status) => {
    return CONNECTOR_STATUS[status]?.color || '#9E9E9E';
  };

  const getStatusDescription = (status) => {
    return CONNECTOR_STATUS[status]?.description || 'Unknown status';
  };

  if (!station?.ocpp) {
    return (
      <div className="ocpp-status-display">
        <h3>⚡ OCPP Status</h3>
        <p>No OCPP data available for this station</p>
      </div>
    );
  }

  return (
    <div className="ocpp-status-display">
      <div className="ocpp-header">
        <h3>⚡ OCPP Real-time Status</h3>
        <div className="ocpp-version">
          <span>Protocol: {station.ocpp.ocppVersion}</span>
          <span className="heartbeat">
            ❤️ Last: {new Date(station.ocpp.lastHeartbeat).toLocaleTimeString()}
          </span>
        </div>
      </div>

      {/* Station Info */}
      <div className="station-info">
        <h4>🏢 {station.ocpp.name}</h4>
        <p>📍 {station.ocpp.location.address}</p>
        <p>🏭 Operator: {station.ocpp.operator}</p>
      </div>

      {/* Connectors Status */}
      <div className="connectors-grid">
        {station.ocpp.connectors.map((connector) => {
          const currentStatus = connectorStatuses[connector.connectorId];
          const currentMeter = meterValues[connector.connectorId];
          
          return (
            <div key={connector.connectorId} className="connector-card">
              <div className="connector-header">
                <h5>🔌 Connector {connector.connectorId}</h5>
                <div 
                  className="status-indicator"
                  style={{ backgroundColor: getStatusColor(connector.status?.status) }}
                >
                  {connector.status?.status || 'Unknown'}
                </div>
              </div>

              <div className="connector-specs">
                <div className="spec-item">
                  <span>Type:</span>
                  <span>{connector.type}</span>
                </div>
                <div className="spec-item">
                  <span>Power:</span>
                  <span>{connector.powerKW} kW</span>
                </div>
                <div className="spec-item">
                  <span>Voltage:</span>
                  <span>{connector.voltage}V</span>
                </div>
                <div className="spec-item">
                  <span>Current:</span>
                  <span>{connector.currentType}</span>
                </div>
              </div>

              {/* Real-time Meter Values */}
              {currentMeter && (
                <div className="meter-values">
                  <h6>📊 Live Meter Data:</h6>
                  {currentMeter.meterValue[0].sampledValue.map((value, idx) => (
                    <div key={idx} className="meter-item">
                      <span>{value.measurand.replace(/\./g, ' ')}:</span>
                      <span>
                        {Math.round(value.value * 100) / 100} {value.unit}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Control Buttons */}
              <div className="connector-controls">
                {connector.status?.status === 'Available' && (
                  <button 
                    className="start-btn"
                    onClick={() => handleStartCharging(connector.connectorId)}
                  >
                    🚀 Start Charging
                  </button>
                )}
                
                {chargingSession?.connectorId === connector.connectorId && (
                  <button 
                    className="stop-btn"
                    onClick={handleStopCharging}
                  >
                    🛑 Stop Charging
                  </button>
                )}
              </div>

              <div className="status-description">
                <small>{getStatusDescription(connector.status?.status)}</small>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Charging Session */}
      {chargingSession && (
        <div className="charging-session">
          <h4>🔋 Active Charging Session</h4>
          <div className="session-info">
            <div className="session-item">
              <span>Transaction ID:</span>
              <span>{chargingSession.transactionId}</span>
            </div>
            <div className="session-item">
              <span>Connector:</span>
              <span>{chargingSession.connectorId}</span>
            </div>
            <div className="session-item">
              <span>Status:</span>
              <span>{chargingSession.status}</span>
            </div>
            <div className="session-item">
              <span>Started:</span>
              <span>{new Date(chargingSession.startTime).toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* OCPP Messages Log */}
      <div className="ocpp-messages">
        <h4>📡 Recent OCPP Messages</h4>
        <div className="messages-log">
          {Object.entries(connectorStatuses).map(([connectorId, status]) => (
            <div key={connectorId} className="message-item">
              <span className="timestamp">
                {new Date(status.timestamp).toLocaleTimeString()}
              </span>
              <span className="message">
                Connector {connectorId}: {status.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OCPPStatusDisplay;
