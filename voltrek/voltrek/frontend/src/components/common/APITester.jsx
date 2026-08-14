import { useState, useEffect } from 'react';
import { 
  fetchChargingStations, 
  fetchStationDetails, 
  fetchConnectionTypes,
  fetchChargingLevels 
} from '../../services/api/openChargeMap';
import { getEnrichedStationData } from '../../services/api/evDataService';


const APITester = () => {
  const [testResults, setTestResults] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiKey, setApiKey] = useState('dc6965aa-0952-401f-9d7b-5a473975fd03');

  // Test parameters
  const testParams = {
    lat: 28.6139, // New Delhi
    lon: 77.2090,
    distance: 50,
    maxresults: 10,
    countrycode: 'IN'
  };

  const runAPITest = async (testName, apiFunction, params = null) => {
    setTestResults(prev => ({
      ...prev,
      [testName]: { status: 'testing', data: null, error: null, timing: null }
    }));

    const startTime = Date.now();
    
    try {
      const result = await apiFunction(params);
      const endTime = Date.now();
      const timing = endTime - startTime;

      setTestResults(prev => ({
        ...prev,
        [testName]: {
          status: 'success',
          data: result,
          error: null,
          timing: `${timing}ms`,
          count: Array.isArray(result) ? result.length : 1
        }
      }));
    } catch (error) {
      const endTime = Date.now();
      const timing = endTime - startTime;

      setTestResults(prev => ({
        ...prev,
        [testName]: {
          status: 'error',
          data: null,
          error: error.message,
          timing: `${timing}ms`,
          count: 0
        }
      }));
    }
  };

  const runAllTests = async () => {
    setLoading(true);
    setTestResults({});

    // Test 1: Basic charging stations fetch
    await runAPITest('Basic Stations Fetch', fetchChargingStations, testParams);

    // Test 2: Connection types
    await runAPITest('Connection Types', fetchConnectionTypes);

    // Test 3: Charging levels
    await runAPITest('Charging Levels', fetchChargingLevels);

    // Test 4: Enriched station data (combines all services)
    await runAPITest('Enriched Station Data', getEnrichedStationData, testParams);

    // Test 5: Specific station details (if we have stations)
    const basicStations = await fetchChargingStations(testParams).catch(() => []);
    if (basicStations.length > 0) {
      await runAPITest('Station Details', fetchStationDetails, basicStations[0].ID);
    }

    setLoading(false);
  };

  const testAPIKey = async () => {
    setLoading(true);
    
    // Test with current API key
    const testUrl = `https://api.openchargemap.io/v3/poi/?output=json&countrycode=IN&maxresults=1&key=${apiKey}`;
    
    try {
      const response = await fetch(testUrl);
      const data = await response.json();
      
      if (response.ok && Array.isArray(data)) {
        setTestResults(prev => ({
          ...prev,
          'API Key Test': {
            status: 'success',
            data: { message: 'API Key is valid and working', sampleData: data[0] },
            error: null,
            timing: 'N/A',
            count: data.length
          }
        }));
      } else {
        throw new Error(`API returned: ${response.status} ${response.statusText}`);
      }
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        'API Key Test': {
          status: 'error',
          data: null,
          error: error.message,
          timing: 'N/A',
          count: 0
        }
      }));
    }
    
    setLoading(false);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'testing': return '⏳';
      default: return '⚪';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return '#10b981';
      case 'error': return '#ef4444';
      case 'testing': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  return (
    <div className="api-tester">
      <div className="tester-header">
        <h2>🔍 API Testing & Verification</h2>
        <p>Test all APIs, keys, and data fetching functionality</p>
      </div>

      {/* API Key Configuration */}
      <div className="api-key-section">
        <h3>🔑 API Key Configuration</h3>
        <div className="key-input-group">
          <label>Open Charge Map API Key:</label>
          <input
            type="text"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Enter your OCM API key"
            className="key-input"
          />
          <button onClick={testAPIKey} disabled={loading} className="test-key-btn">
            Test Key
          </button>
        </div>
      </div>

      {/* Test Parameters */}
      <div className="test-params">
        <h3>📍 Test Parameters</h3>
        <div className="params-grid">
          <div className="param-item">
            <span>Location:</span>
            <span>New Delhi, India ({testParams.lat}, {testParams.lon})</span>
          </div>
          <div className="param-item">
            <span>Radius:</span>
            <span>{testParams.distance} km</span>
          </div>
          <div className="param-item">
            <span>Max Results:</span>
            <span>{testParams.maxresults}</span>
          </div>
          <div className="param-item">
            <span>Country:</span>
            <span>{testParams.countrycode}</span>
          </div>
        </div>
      </div>

      {/* Test Controls */}
      <div className="test-controls">
        <button 
          onClick={runAllTests} 
          disabled={loading}
          className="run-tests-btn"
        >
          {loading ? '⏳ Running Tests...' : '🚀 Run All API Tests'}
        </button>
      </div>

      {/* Test Results */}
      <div className="test-results">
        <h3>📊 Test Results</h3>
        
        {Object.keys(testResults).length === 0 && !loading && (
          <div className="no-results">
            <p>Click "Run All API Tests" to start testing</p>
          </div>
        )}

        {Object.entries(testResults).map(([testName, result]) => (
          <div 
            key={testName} 
            className="test-result-card"
            style={{ borderColor: getStatusColor(result.status) }}
          >
            <div className="result-header">
              <h4>
                {getStatusIcon(result.status)} {testName}
              </h4>
              <div className="result-meta">
                <span className="timing">{result.timing}</span>
                {result.count !== undefined && (
                  <span className="count">{result.count} items</span>
                )}
              </div>
            </div>

            {result.status === 'success' && (
              <div className="success-details">
                <p className="success-message">✅ Test passed successfully!</p>
                
                {/* Show sample data */}
                {result.data && (
                  <details className="data-preview">
                    <summary>View Sample Data</summary>
                    <pre className="data-content">
                      {JSON.stringify(
                        Array.isArray(result.data) 
                          ? result.data.slice(0, 2) // Show first 2 items
                          : result.data,
                        null,
                        2
                      )}
                    </pre>
                  </details>
                )}
              </div>
            )}

            {result.status === 'error' && (
              <div className="error-details">
                <p className="error-message">❌ Test failed</p>
                <p className="error-text">{result.error}</p>
                
                {/* Troubleshooting suggestions */}
                <div className="troubleshooting">
                  <h5>💡 Troubleshooting:</h5>
                  <ul>
                    <li>Check your internet connection</li>
                    <li>Verify the API key is correct</li>
                    <li>Check if the API endpoint is accessible</li>
                    <li>Try with different test parameters</li>
                  </ul>
                </div>
              </div>
            )}

            {result.status === 'testing' && (
              <div className="testing-details">
                <p>⏳ Test in progress...</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* API Documentation */}
      <div className="api-docs">
        <h3>📚 API Information</h3>
        
        <div className="api-info-grid">
          <div className="api-info-card">
            <h4>🔌 Open Charge Map API</h4>
            <div className="api-details">
              <p><strong>Base URL:</strong> https://api.openchargemap.io/v3/</p>
              <p><strong>Documentation:</strong> <a href="https://openchargemap.org/site/develop/api" target="_blank" rel="noopener noreferrer">OCM API Docs</a></p>
              <p><strong>Rate Limits:</strong> Free tier with reasonable limits</p>
              <p><strong>Authentication:</strong> API Key required</p>
            </div>
          </div>

          <div className="api-info-card">
            <h4>⚡ OCPP Integration</h4>
            <div className="api-details">
              <p><strong>Protocol:</strong> Open Charge Point Protocol</p>
              <p><strong>Versions:</strong> 1.5, 1.6, 2.0, 2.0.1</p>
              <p><strong>Type:</strong> Simulation (WebSocket in production)</p>
              <p><strong>Features:</strong> Real-time status, remote control</p>
            </div>
          </div>

          <div className="api-info-card">
            <h4>🔧 IEC Standards</h4>
            <div className="api-details">
              <p><strong>Standard:</strong> IEC 62196 (EV Charging)</p>
              <p><strong>Connectors:</strong> Type 1, Type 2, CCS, CHAdeMO</p>
              <p><strong>Type:</strong> Static data (no API calls)</p>
              <p><strong>Coverage:</strong> Global charging standards</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default APITester;
