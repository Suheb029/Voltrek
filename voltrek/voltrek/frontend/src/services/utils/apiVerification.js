// API Verification Utilities

/**
 * Verify Open Charge Map API Key
 */
export async function verifyOCMApiKey(apiKey) {
  const testUrl = `https://api.openchargemap.io/v3/poi/?output=json&countrycode=IN&maxresults=1&key=${apiKey}`;
  
  try {
    const response = await fetch(testUrl);
    const data = await response.json();
    
    if (response.ok && Array.isArray(data)) {
      return {
        valid: true,
        message: 'API Key is valid and working',
        statusCode: response.status,
        dataCount: data.length,
        sampleData: data[0] || null
      };
    } else {
      return {
        valid: false,
        message: `API returned error: ${response.status} ${response.statusText}`,
        statusCode: response.status,
        error: data
      };
    }
  } catch (error) {
    return {
      valid: false,
      message: `Network error: ${error.message}`,
      error: error.message
    };
  }
}

/**
 * Test API endpoint connectivity
 */
export async function testAPIConnectivity() {
  const endpoints = [
    {
      name: 'OCM Points of Interest',
      url: 'https://api.openchargemap.io/v3/poi/?output=json&countrycode=IN&maxresults=1',
      method: 'GET'
    },
    {
      name: 'OCM Reference Data',
      url: 'https://api.openchargemap.io/v3/referencedata/?output=json',
      method: 'GET'
    }
  ];

  const results = {};

  for (const endpoint of endpoints) {
    try {
      const startTime = Date.now();
      const response = await fetch(endpoint.url);
      const endTime = Date.now();
      
      results[endpoint.name] = {
        success: response.ok,
        status: response.status,
        statusText: response.statusText,
        responseTime: `${endTime - startTime}ms`,
        accessible: true
      };
    } catch (error) {
      results[endpoint.name] = {
        success: false,
        error: error.message,
        accessible: false
      };
    }
  }

  return results;
}

/**
 * Validate API response data structure
 */
export function validateStationData(stations) {
  if (!Array.isArray(stations)) {
    return {
      valid: false,
      message: 'Response is not an array',
      issues: ['Expected array of stations']
    };
  }

  const issues = [];
  const requiredFields = ['ID', 'AddressInfo'];
  const optionalFields = ['Connections', 'OperatorInfo', 'StatusTypeID'];

  stations.slice(0, 5).forEach((station, index) => {
    // Check required fields
    requiredFields.forEach(field => {
      if (!station[field]) {
        issues.push(`Station ${index}: Missing required field '${field}'`);
      }
    });

    // Check AddressInfo structure
    if (station.AddressInfo) {
      const addressFields = ['Title', 'Latitude', 'Longitude'];
      addressFields.forEach(field => {
        if (station.AddressInfo[field] === undefined || station.AddressInfo[field] === null) {
          issues.push(`Station ${index}: Missing AddressInfo.${field}`);
        }
      });
    }

    // Check Connections structure
    if (station.Connections && Array.isArray(station.Connections)) {
      station.Connections.forEach((conn, connIndex) => {
        if (!conn.ConnectionTypeID) {
          issues.push(`Station ${index}, Connection ${connIndex}: Missing ConnectionTypeID`);
        }
      });
    }
  });

  return {
    valid: issues.length === 0,
    message: issues.length === 0 ? 'Data structure is valid' : `Found ${issues.length} issues`,
    issues: issues.slice(0, 10), // Limit to first 10 issues
    totalStations: stations.length,
    sampledStations: Math.min(5, stations.length)
  };
}

/**
 * Get API usage statistics
 */
export function getAPIUsageStats(stations) {
  if (!Array.isArray(stations) || stations.length === 0) {
    return {
      totalStations: 0,
      withConnections: 0,
      withOperator: 0,
      withStatus: 0,
      connectionTypes: {},
      operators: {},
      countries: {}
    };
  }

  const stats = {
    totalStations: stations.length,
    withConnections: 0,
    withOperator: 0,
    withStatus: 0,
    connectionTypes: {},
    operators: {},
    countries: {}
  };

  stations.forEach(station => {
    // Count stations with connections
    if (station.Connections && station.Connections.length > 0) {
      stats.withConnections++;
      
      // Count connection types
      station.Connections.forEach(conn => {
        const type = conn.ConnectionType?.Title || 'Unknown';
        stats.connectionTypes[type] = (stats.connectionTypes[type] || 0) + 1;
      });
    }

    // Count stations with operator info
    if (station.OperatorInfo?.Title) {
      stats.withOperator++;
      const operator = station.OperatorInfo.Title;
      stats.operators[operator] = (stats.operators[operator] || 0) + 1;
    }

    // Count stations with status
    if (station.StatusTypeID) {
      stats.withStatus++;
    }

    // Count countries
    if (station.AddressInfo?.Country?.Title) {
      const country = station.AddressInfo.Country.Title;
      stats.countries[country] = (stats.countries[country] || 0) + 1;
    }
  });

  return stats;
}

/**
 * Generate API health report
 */
export async function generateAPIHealthReport() {
  const report = {
    timestamp: new Date().toISOString(),
    apiKey: {
      configured: !!process.env.REACT_APP_OCM_API_KEY || 'hardcoded',
      tested: false,
      valid: false
    },
    connectivity: {},
    dataQuality: {},
    performance: {}
  };

  // Test API key
  const apiKey = process.env.REACT_APP_OCM_API_KEY || 'dc6965aa-0952-401f-9d7b-5a473975fd03';
  const keyTest = await verifyOCMApiKey(apiKey);
  report.apiKey.tested = true;
  report.apiKey.valid = keyTest.valid;
  report.apiKey.message = keyTest.message;

  // Test connectivity
  report.connectivity = await testAPIConnectivity();

  // Test data quality (if API key is valid)
  if (keyTest.valid && keyTest.sampleData) {
    report.dataQuality = validateStationData([keyTest.sampleData]);
  }

  return report;
}