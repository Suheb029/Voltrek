
import OCPPStatusDisplay from '../../components/status/OCPPStatusDisplay';
import APITester from '../../components/common/APITester';
import StationGrowthStats from '../../components/station/StationGrowthStats';
import { parseOCPPStationData } from '../../services/features/ocppService';

const TestStandards = () => {
  // Mock station data with OCPP integration
  const mockStation = {
    ID: 12345,
    AddressInfo: {
      Title: "Voltrek Demo Station",
      Latitude: 28.6139,
      Longitude: 77.2090,
      AddressLine1: "Connaught Place, New Delhi"
    },
    Connections: [
      {
        ConnectionTypeID: 33, // CCS2
        ConnectionType: { Title: "CCS2" },
        PowerKW: 50,
        CurrentType: { Title: "DC" },
        Voltage: 400,
        Amps: 125
      },
      {
        ConnectionTypeID: 25, // Type 2
        ConnectionType: { Title: "Type 2" },
        PowerKW: 22,
        CurrentType: { Title: "AC" },
        Voltage: 400,
        Amps: 32
      }
    ],
    StatusTypeID: 10, // Operational
    OperatorInfo: {
      Title: "Voltrek Charging Network"
    }
  };

  // Parse station data with OCPP
  const stationWithOCPP = {
    ...mockStation,
    ocpp: parseOCPPStationData(mockStation)
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      <h1>🔍 EV Charging Network Analysis</h1>
      <p>Comprehensive analysis of India's growing EV charging infrastructure</p>
      
      {/* Growth Statistics Section */}
      <StationGrowthStats />
      
      {/* API Testing Section */}
      <div style={{ marginTop: '40px' }}>
        <APITester />
      </div>
      
      {/* OCPP Demo Section */}
      <div style={{ marginTop: '40px' }}>
        <h2>⚡ OCPP Integration Demo</h2>
        <p>Real-time charging station monitoring using Open Charge Point Protocol</p>
        
        <OCPPStatusDisplay station={stationWithOCPP} />
        
        <div style={{ marginTop: '30px', padding: '20px', background: '#f8fafc', borderRadius: '8px' }}>
          <h3>🔧 OCPP Features Demonstrated:</h3>
          <ul>
            <li>✅ Real-time connector status monitoring</li>
            <li>✅ Live meter values (power, energy, battery %)</li>
            <li>✅ Remote start/stop charging transactions</li>
            <li>✅ OCPP message logging</li>
            <li>✅ Multi-connector support</li>
            <li>✅ Status notifications</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default TestStandards;
