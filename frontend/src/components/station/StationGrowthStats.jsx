import { useState, useEffect } from 'react';
import { fetchChargingStations, fetchAllIndiaStations } from '../../services/api/openChargeMap';
import { getStationStatistics } from '../../services/api/evDataService';


const StationGrowthStats = () => {
  const [currentStats, setCurrentStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Historical data (your previous project)
  const historicalData = {
    year: 2022,
    totalStations: 715,
    description: "Your previous project data"
  };

  useEffect(() => {
    fetchCurrentStats();
  }, []);

  const fetchCurrentStats = async () => {
    try {
      setLoading(true);
      
      // Fetch ALL stations from India (no location restrictions)
      const stations = await fetchAllIndiaStations();

      if (stations && stations.length > 0) {
        const stats = getStationStatistics(stations);
        
        setCurrentStats({
          totalStations: stations.length,
          availableStations: stats.available,
          occupiedStations: stats.occupied,
          unavailableStations: stats.unavailable,
          totalConnectors: stats.totalConnectors,
          averagePower: stats.averagePower,
          byConnectorType: stats.byConnectorType,
          byChargingLevel: stats.byChargingLevel,
          lastUpdated: new Date().toISOString()
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateGrowth = () => {
    if (!currentStats) return null;
    
    const growth = currentStats.totalStations - historicalData.totalStations;
    const growthPercentage = ((growth / historicalData.totalStations) * 100).toFixed(1);
    const yearsElapsed = new Date().getFullYear() - historicalData.year;
    const annualGrowthRate = (growthPercentage / yearsElapsed).toFixed(1);
    
    return {
      absolute: growth,
      percentage: growthPercentage,
      yearsElapsed,
      annualGrowthRate,
      stationsPerYear: Math.round(growth / yearsElapsed)
    };
  };

  const growth = calculateGrowth();

  if (loading) {
    return (
      <div className="station-growth-stats loading">
        <div className="loading-spinner">⏳</div>
        <p>Fetching latest charging station data from across India...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="station-growth-stats error">
        <h3>❌ Error Loading Stats</h3>
        <p>{error}</p>
        <button onClick={fetchCurrentStats} className="retry-btn">
          🔄 Retry
        </button>
      </div>
    );
  }

  return (
    <div className="station-growth-stats">
      <div className="stats-header">
        <h2>📈 India EV Charging Network Growth</h2>
        <p>Tracking the explosive growth of EV infrastructure in India</p>
      </div>

      {/* Growth Comparison */}
      <div className="growth-comparison">
        <div className="historical-card">
          <div className="card-header">
            <h3>🕐 Your Previous Project ({historicalData.year})</h3>
          </div>
          <div className="stat-number historical">
            {historicalData.totalStations.toLocaleString()}
          </div>
          <div className="stat-label">Total Stations</div>
        </div>

        <div className="growth-arrow">
          <div className="arrow">➡️</div>
          {growth && (
            <div className="growth-details">
              <div className="growth-number">+{growth.absolute}</div>
              <div className="growth-percentage">+{growth.percentage}%</div>
              <div className="growth-period">{growth.yearsElapsed} years</div>
            </div>
          )}
        </div>

        <div className="current-card">
          <div className="card-header">
            <h3>🚀 Current Status (2024)</h3>
          </div>
          <div className="stat-number current">
            {currentStats?.totalStations.toLocaleString()}
          </div>
          <div className="stat-label">Total Stations</div>
        </div>
      </div>

      {/* Growth Metrics */}
      {growth && (
        <div className="growth-metrics">
          <h3>📊 Growth Analysis</h3>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-icon">📈</div>
              <div className="metric-value">{growth.percentage}%</div>
              <div className="metric-label">Total Growth</div>
            </div>
            
            <div className="metric-card">
              <div className="metric-icon">📅</div>
              <div className="metric-value">{growth.annualGrowthRate}%</div>
              <div className="metric-label">Annual Growth Rate</div>
            </div>
            
            <div className="metric-card">
              <div className="metric-icon">🏗️</div>
              <div className="metric-value">{growth.stationsPerYear}</div>
              <div className="metric-label">Stations Added/Year</div>
            </div>
            
            <div className="metric-card">
              <div className="metric-icon">⚡</div>
              <div className="metric-value">{currentStats?.totalConnectors}</div>
              <div className="metric-label">Total Connectors</div>
            </div>
          </div>
        </div>
      )}

      {/* Current Network Status */}
      <div className="current-status">
        <h3>🔌 Current Network Status</h3>
        <div className="status-grid">
          <div className="status-card available">
            <div className="status-number">{currentStats?.availableStations || 0}</div>
            <div className="status-label">Available Stations</div>
            <div className="status-icon">🟢</div>
          </div>
          
          <div className="status-card occupied">
            <div className="status-number">{currentStats?.occupiedStations || 0}</div>
            <div className="status-label">Occupied Stations</div>
            <div className="status-icon">🟡</div>
          </div>
          
          <div className="status-card unavailable">
            <div className="status-number">{currentStats?.unavailableStations || 0}</div>
            <div className="status-label">Unavailable Stations</div>
            <div className="status-icon">🔴</div>
          </div>
          
          <div className="status-card power">
            <div className="status-number">{currentStats?.averagePower || 0} kW</div>
            <div className="status-label">Average Power</div>
            <div className="status-icon">⚡</div>
          </div>
        </div>
      </div>

      {/* Connector Types Distribution */}
      {currentStats?.byConnectorType && Object.keys(currentStats.byConnectorType).length > 0 && (
        <div className="connector-distribution">
          <h3>🔌 Connector Types Distribution</h3>
          <div className="connector-grid">
            {Object.entries(currentStats.byConnectorType)
              .sort(([,a], [,b]) => b - a)
              .slice(0, 6)
              .map(([type, count]) => (
                <div key={type} className="connector-item">
                  <div className="connector-count">{count}</div>
                  <div className="connector-type">{type}</div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Key Insights */}
      <div className="key-insights">
        <h3>💡 Key Insights</h3>
        <div className="insights-list">
          <div className="insight-item">
            <span className="insight-icon">🚀</span>
            <span>India's EV charging network has grown by <strong>{growth?.percentage}%</strong> since your last project!</span>
          </div>
          
          <div className="insight-item">
            <span className="insight-icon">📈</span>
            <span>An average of <strong>{growth?.stationsPerYear} new stations</strong> are added every year</span>
          </div>
          
          <div className="insight-item">
            <span className="insight-icon">⚡</span>
            <span>Total of <strong>{currentStats?.totalConnectors} connectors</strong> available across India</span>
          </div>
          
          <div className="insight-item">
            <span className="insight-icon">🌍</span>
            <span>Average charging power is <strong>{currentStats?.averagePower} kW</strong> per connector</span>
          </div>
        </div>
      </div>

      <div className="last-updated">
        <small>Last updated: {new Date(currentStats?.lastUpdated).toLocaleString()}</small>
      </div>
    </div>
  );
};

export default StationGrowthStats;
