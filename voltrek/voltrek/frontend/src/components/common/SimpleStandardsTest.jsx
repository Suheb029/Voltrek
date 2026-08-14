import { IEC_CONNECTOR_TYPES } from '../../services/data/chargingStandards';

const SimpleStandardsTest = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h2>🔌 Simple Standards Test</h2>
      <p>Testing IEC connector types:</p>
      
      {Object.entries(IEC_CONNECTOR_TYPES).map(([key, connector]) => (
        <div key={key} style={{ 
          border: '1px solid #ccc', 
          margin: '10px 0', 
          padding: '10px',
          borderRadius: '5px'
        }}>
          <h4>{connector.name}</h4>
          <p>Standard: {connector.standard}</p>
          <p>Region: {connector.region}</p>
          <p>Max Power: {connector.maxPower}</p>
        </div>
      ))}
    </div>
  );
};

export default SimpleStandardsTest;

