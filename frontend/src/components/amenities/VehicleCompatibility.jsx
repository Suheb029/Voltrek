import { useState } from 'react';
import { IEC_CONNECTOR_TYPES, calculateChargingTime } from '../../services/data/chargingStandards';


const VehicleCompatibility = () => {
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [batteryCapacity, setBatteryCapacity] = useState(50);
  const [currentCharge, setCurrentCharge] = useState(20);
  const [targetCharge, setTargetCharge] = useState(80);

  // Popular EV models with their connector types
  const popularEVs = {
    'Tata Nexon EV': { connector: 'CCS2', battery: 30.2, range: 312 },
    'MG ZS EV': { connector: 'CCS2', battery: 44.5, range: 419 },
    'Hyundai Kona Electric': { connector: 'CCS2', battery: 39.2, range: 452 },
    'Mahindra eXUV300': { connector: 'CCS2', battery: 34.5, range: 375 },
    'BYD Atto 3': { connector: 'CCS2', battery: 60.48, range: 521 },
    'Tesla Model 3': { connector: 'CCS2', battery: 60, range: 491 },
    'BMW iX1': { connector: 'CCS2', battery: 64.7, range: 438 },
    'Volvo XC40 Recharge': { connector: 'CCS2', battery: 78, range: 418 }
  };

  const handleVehicleSelect = (vehicle) => {
    setSelectedVehicle(vehicle);
    setBatteryCapacity(popularEVs[vehicle].battery);
  };

  const getCompatibleStations = (connectorType) => {
    // This would filter actual stations based on connector type
    return `Stations with ${IEC_CONNECTOR_TYPES[connectorType]?.name} connectors`;
  };

  const calculateTime = (power) => {
    return calculateChargingTime(batteryCapacity, currentCharge, targetCharge, power);
  };

  return (
    <div className="vehicle-compatibility">
      <h3>🚗 Vehicle Compatibility Checker</h3>
      
      {/* Vehicle Selection */}
      <div className="vehicle-selection">
        <h4>Select Your Electric Vehicle:</h4>
        <div className="vehicle-grid">
          {Object.entries(popularEVs).map(([vehicle, specs]) => (
            <div 
              key={vehicle}
              className={`vehicle-card ${selectedVehicle === vehicle ? 'selected' : ''}`}
              onClick={() => handleVehicleSelect(vehicle)}
            >
              <h5>{vehicle}</h5>
              <div className="vehicle-specs">
                <span>🔋 {specs.battery} kWh</span>
                <span>📏 {specs.range} km</span>
                <span>🔌 {IEC_CONNECTOR_TYPES[specs.connector]?.name}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedVehicle && (
        <>
          {/* Charging Calculator */}
          <div className="charging-calculator">
            <h4>⚡ Charging Time Calculator</h4>
            
            <div className="calculator-inputs">
              <div className="input-group">
                <label>Battery Capacity (kWh):</label>
                <input 
                  type="number" 
                  value={batteryCapacity}
                  onChange={(e) => setBatteryCapacity(Number(e.target.value))}
                  min="10" 
                  max="200"
                />
              </div>
              
              <div className="input-group">
                <label>Current Charge (%):</label>
                <input 
                  type="range" 
                  value={currentCharge}
                  onChange={(e) => setCurrentCharge(Number(e.target.value))}
                  min="0" 
                  max="100"
                />
                <span>{currentCharge}%</span>
              </div>
              
              <div className="input-group">
                <label>Target Charge (%):</label>
                <input 
                  type="range" 
                  value={targetCharge}
                  onChange={(e) => setTargetCharge(Number(e.target.value))}
                  min="0" 
                  max="100"
                />
                <span>{targetCharge}%</span>
              </div>
            </div>

            {/* Charging Time Results */}
            <div className="charging-results">
              <h5>Estimated Charging Times:</h5>
              <div className="time-grid">
                <div className="time-card level1">
                  <h6>Level 1 (3.7 kW)</h6>
                  <span className="time">{Math.round(calculateTime(3.7) / 60)}h {calculateTime(3.7) % 60}m</span>
                  <small>Home charging</small>
                </div>
                
                <div className="time-card level2">
                  <h6>Level 2 (22 kW)</h6>
                  <span className="time">{Math.round(calculateTime(22) / 60)}h {calculateTime(22) % 60}m</span>
                  <small>Public AC</small>
                </div>
                
                <div className="time-card level3">
                  <h6>Level 3 (50 kW)</h6>
                  <span className="time">{calculateTime(50)}m</span>
                  <small>DC Fast</small>
                </div>
                
                <div className="time-card level3-ultra">
                  <h6>Ultra Fast (150 kW)</h6>
                  <span className="time">{calculateTime(150)}m</span>
                  <small>Ultra rapid</small>
                </div>
              </div>
            </div>
          </div>

          {/* Connector Compatibility */}
          <div className="connector-compatibility">
            <h4>🔌 Connector Compatibility</h4>
            <div className="compatibility-info">
              <div className="your-connector">
                <h5>Your Vehicle Uses:</h5>
                <div className="connector-display">
                  {IEC_CONNECTOR_TYPES[popularEVs[selectedVehicle].connector] && (
                    <div className="connector-details">
                      <span className="connector-name">
                        {IEC_CONNECTOR_TYPES[popularEVs[selectedVehicle].connector].name}
                      </span>
                      <span className="connector-standard">
                        {IEC_CONNECTOR_TYPES[popularEVs[selectedVehicle].connector].standard}
                      </span>
                      <span className="connector-power">
                        Max: {IEC_CONNECTOR_TYPES[popularEVs[selectedVehicle].connector].maxPower}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="compatible-stations">
                <h5>Compatible Charging Stations:</h5>
                <p>{getCompatibleStations(popularEVs[selectedVehicle].connector)}</p>
                <div className="compatibility-note">
                  <p>✅ Your {selectedVehicle} is compatible with most public charging stations in India</p>
                  <p>🔌 CCS2 is the standard connector for fast charging in India</p>
                  <p>⚡ You can also use Type 2 AC chargers with an adapter</p>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default VehicleCompatibility;

