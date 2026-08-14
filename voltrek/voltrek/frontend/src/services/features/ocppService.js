// src/services/ocppService.js
// OCPP (Open Charge Point Protocol) Integration
// Note: OCPP typically requires WebSocket connection to charging stations
// This is a simulation/helper for OCPP concepts

/**
 * OCPP Protocol Versions
 */
export const OCPP_VERSIONS = {
  OCPP_1_5: "1.5",
  OCPP_1_6: "1.6",
  OCPP_2_0: "2.0",
  OCPP_2_0_1: "2.0.1"
};

/**
 * OCPP Charge Point Status
 */
export const CHARGE_POINT_STATUS = {
  AVAILABLE: "Available",
  PREPARING: "Preparing",
  CHARGING: "Charging",
  SUSPENDED_EV: "SuspendedEV",
  SUSPENDED_EVSE: "SuspendedEVSE",
  FINISHING: "Finishing",
  RESERVED: "Reserved",
  UNAVAILABLE: "Unavailable",
  FAULTED: "Faulted"
};

/**
 * OCPP Connector Status
 */
export const CONNECTOR_STATUS = {
  AVAILABLE: { status: "Available", color: "#4CAF50", description: "Ready to charge" },
  OCCUPIED: { status: "Occupied", color: "#FF9800", description: "Currently charging" },
  RESERVED: { status: "Reserved", color: "#2196F3", description: "Reserved for user" },
  UNAVAILABLE: { status: "Unavailable", color: "#F44336", description: "Out of service" },
  FAULTED: { status: "Faulted", color: "#9E9E9E", description: "Maintenance required" }
};

/**
 * OCPP Message Types
 */
export const OCPP_MESSAGES = {
  // Core Profile
  AUTHORIZE: "Authorize",
  BOOT_NOTIFICATION: "BootNotification",
  CHANGE_AVAILABILITY: "ChangeAvailability",
  CHANGE_CONFIGURATION: "ChangeConfiguration",
  CLEAR_CACHE: "ClearCache",
  DATA_TRANSFER: "DataTransfer",
  GET_CONFIGURATION: "GetConfiguration",
  HEARTBEAT: "Heartbeat",
  METER_VALUES: "MeterValues",
  REMOTE_START_TRANSACTION: "RemoteStartTransaction",
  REMOTE_STOP_TRANSACTION: "RemoteStopTransaction",
  RESET: "Reset",
  START_TRANSACTION: "StartTransaction",
  STATUS_NOTIFICATION: "StatusNotification",
  STOP_TRANSACTION: "StopTransaction",
  UNLOCK_CONNECTOR: "UnlockConnector",
  
  // Smart Charging Profile
  CLEAR_CHARGING_PROFILE: "ClearChargingProfile",
  GET_COMPOSITE_SCHEDULE: "GetCompositeSchedule",
  SET_CHARGING_PROFILE: "SetChargingProfile"
};

/**
 * Simulate OCPP Status Notification
 * In production, this would come from actual charging stations via WebSocket
 */
export function simulateStatusNotification(connectorId, status) {
  return {
    connectorId,
    status: status || CHARGE_POINT_STATUS.AVAILABLE,
    errorCode: "NoError",
    timestamp: new Date().toISOString(),
    info: null,
    vendorId: null,
    vendorErrorCode: null
  };
}

/**
 * Simulate OCPP Meter Values
 * Real-time energy consumption data
 */
export function simulateMeterValues(connectorId, transactionId) {
  return {
    connectorId,
    transactionId,
    meterValue: [
      {
        timestamp: new Date().toISOString(),
        sampledValue: [
          {
            value: Math.random() * 50 + 10, // kW
            context: "Sample.Periodic",
            format: "Raw",
            measurand: "Power.Active.Import",
            unit: "kW"
          },
          {
            value: Math.random() * 100, // kWh
            context: "Sample.Periodic",
            format: "Raw",
            measurand: "Energy.Active.Import.Register",
            unit: "kWh"
          },
          {
            value: Math.random() * 100 + 50, // %
            context: "Sample.Periodic",
            format: "Raw",
            measurand: "SoC",
            unit: "Percent"
          }
        ]
      }
    ]
  };
}

/**
 * Parse OCPP station data for display
 */
export function parseOCPPStationData(station) {
  const connectors = station.Connections || [];
  
  return {
    stationId: station.ID,
    name: station.AddressInfo?.Title || "Unknown Station",
    location: {
      lat: station.AddressInfo?.Latitude,
      lng: station.AddressInfo?.Longitude,
      address: station.AddressInfo?.AddressLine1
    },
    connectors: connectors.map((conn, idx) => ({
      connectorId: idx + 1,
      type: conn.ConnectionType?.Title || "Unknown",
      powerKW: conn.PowerKW || 0,
      status: getConnectorStatus(station.StatusTypeID),
      currentType: conn.CurrentType?.Title || "Unknown",
      voltage: conn.Voltage || 0,
      amperage: conn.Amps || 0
    })),
    operator: station.OperatorInfo?.Title || "Unknown",
    ocppVersion: OCPP_VERSIONS.OCPP_1_6, // Default assumption
    lastHeartbeat: new Date().toISOString()
  };
}

/**
 * Get connector status based on station status
 */
function getConnectorStatus(statusTypeId) {
  // Map Open Charge Map status to OCPP status
  const statusMap = {
    10: CONNECTOR_STATUS.AVAILABLE,    // Operational
    20: CONNECTOR_STATUS.OCCUPIED,     // Operational - Mixed
    30: CONNECTOR_STATUS.UNAVAILABLE,  // Temporarily Unavailable
    50: CONNECTOR_STATUS.AVAILABLE,    // Operational
    75: CONNECTOR_STATUS.OCCUPIED,     // Partly Operational
    100: CONNECTOR_STATUS.UNAVAILABLE, // Not Operational
    150: CONNECTOR_STATUS.UNAVAILABLE, // Planned For Future Date
    200: CONNECTOR_STATUS.FAULTED      // Removed (Decommissioned)
  };
  
  return statusMap[statusTypeId] || CONNECTOR_STATUS.UNAVAILABLE;
}

/**
 * Simulate Remote Start Transaction
 * In production, this would send OCPP command to charging station
 */
export async function remoteStartTransaction(stationId, connectorId, idTag) {
  console.log(`[OCPP] Remote Start Transaction:`, {
    stationId,
    connectorId,
    idTag,
    timestamp: new Date().toISOString()
  });
  
  // Simulate API call
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        transactionId: Math.floor(Math.random() * 100000),
        status: CHARGE_POINT_STATUS.PREPARING,
        message: "Charging session started successfully"
      });
    }, 1000);
  });
}

/**
 * Simulate Remote Stop Transaction
 */
export async function remoteStopTransaction(transactionId) {
  console.log(`[OCPP] Remote Stop Transaction:`, {
    transactionId,
    timestamp: new Date().toISOString()
  });
  
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        status: CHARGE_POINT_STATUS.FINISHING,
        message: "Charging session stopped successfully"
      });
    }, 1000);
  });
}

/**
 * Get real-time charging session info
 * This would typically come from OCPP WebSocket connection
 */
export function getChargingSessionInfo(transactionId) {
  return {
    transactionId,
    status: CHARGE_POINT_STATUS.CHARGING,
    startTime: new Date(Date.now() - 1800000).toISOString(), // 30 min ago
    energyDelivered: 15.5, // kWh
    currentPower: 22, // kW
    cost: 234.50, // INR
    estimatedTimeRemaining: 45, // minutes
    batteryLevel: 65 // %
  };
}

