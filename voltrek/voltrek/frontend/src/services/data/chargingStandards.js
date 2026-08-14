// src/services/chargingStandards.js
// IEC 62196 Electric Vehicle Charging Standards

/**
 * IEC 62196 Connector Types and Standards
 * Reference: International Electrotechnical Commission standards for EV charging
 */
export const IEC_CONNECTOR_TYPES = {
  TYPE1: {
    id: "TYPE1",
    name: "Type 1 (SAE J1772)",
    standard: "IEC 62196-2",
    region: "North America, Japan",
    maxPower: "7.4 kW",
    voltage: "120-240V AC",
    phases: "Single-phase",
    description: "5-pin connector, common in North America and Japan"
  },
  TYPE2: {
    id: "TYPE2",
    name: "Type 2 (Mennekes)",
    standard: "IEC 62196-2",
    region: "Europe, India",
    maxPower: "43 kW",
    voltage: "230-400V AC",
    phases: "Single/Three-phase",
    description: "7-pin connector, European standard, widely used in India"
  },
  TYPE3: {
    id: "TYPE3",
    name: "Type 3 (Scame)",
    standard: "IEC 62196-2",
    region: "Europe (limited)",
    maxPower: "22 kW",
    voltage: "230-400V AC",
    phases: "Single/Three-phase",
    description: "Rarely used, mostly in Italy and France"
  },
  CCS1: {
    id: "CCS1",
    name: "CCS Type 1 (Combo 1)",
    standard: "IEC 62196-3",
    region: "North America, South Korea",
    maxPower: "350 kW",
    voltage: "200-920V DC",
    phases: "DC Fast Charging",
    description: "Combined Charging System with Type 1 base"
  },
  CCS2: {
    id: "CCS2",
    name: "CCS Type 2 (Combo 2)",
    standard: "IEC 62196-3",
    region: "Europe, India",
    maxPower: "350 kW",
    voltage: "200-920V DC",
    phases: "DC Fast Charging",
    description: "Combined Charging System with Type 2 base, common in India"
  },
  CHADEMO: {
    id: "CHADEMO",
    name: "CHAdeMO",
    standard: "CHAdeMO Protocol",
    region: "Japan, Global",
    maxPower: "400 kW",
    voltage: "50-1000V DC",
    phases: "DC Fast Charging",
    description: "Japanese DC fast charging standard"
  },
  GB_T: {
    id: "GB_T",
    name: "GB/T",
    standard: "GB/T 20234",
    region: "China",
    maxPower: "237 kW",
    voltage: "200-750V DC",
    phases: "AC/DC",
    description: "Chinese national standard for EV charging"
  },
  TESLA: {
    id: "TESLA",
    name: "Tesla Supercharger",
    standard: "Proprietary",
    region: "Global",
    maxPower: "250 kW",
    voltage: "50-500V DC",
    phases: "DC Fast Charging",
    description: "Tesla proprietary connector (adapters available)"
  }
};

/**
 * Charging Power Levels
 */
export const CHARGING_LEVELS = {
  LEVEL1: {
    level: 1,
    name: "Level 1 (Slow)",
    power: "1.4-1.9 kW",
    voltage: "120V AC",
    current: "12-16A",
    chargingTime: "8-20 hours",
    use: "Home charging (standard outlet)"
  },
  LEVEL2: {
    level: 2,
    name: "Level 2 (Fast)",
    power: "3.7-22 kW",
    voltage: "208-240V AC",
    current: "16-80A",
    chargingTime: "3-8 hours",
    use: "Home/Public charging stations"
  },
  LEVEL3: {
    level: 3,
    name: "Level 3 (DC Fast Charging)",
    power: "50-350 kW",
    voltage: "200-920V DC",
    current: "Up to 500A",
    chargingTime: "20-60 minutes",
    use: "Highway/Public fast charging"
  }
};

/**
 * Map Open Charge Map connection types to IEC standards
 */
export function mapToIECStandard(connectionTypeId) {
  const mapping = {
    1: IEC_CONNECTOR_TYPES.TYPE1,      // Type 1 (J1772)
    25: IEC_CONNECTOR_TYPES.TYPE2,     // Type 2 (Socket Only)
    1036: IEC_CONNECTOR_TYPES.TYPE2,   // Type 2 (Tethered)
    32: IEC_CONNECTOR_TYPES.CCS1,      // CCS (Type 1)
    33: IEC_CONNECTOR_TYPES.CCS2,      // CCS (Type 2)
    2: IEC_CONNECTOR_TYPES.CHADEMO,    // CHAdeMO
    27: IEC_CONNECTOR_TYPES.TESLA,     // Tesla Supercharger
    // Add more mappings as needed
  };
  
  return mapping[connectionTypeId] || null;
}

/**
 * Get connector icon/color based on type
 */
export function getConnectorStyle(connectorType) {
  const styles = {
    TYPE1: { color: "#4CAF50", icon: "PlugIcon" },
    TYPE2: { color: "#2196F3", icon: "BoltIcon" },
    CCS1: { color: "#FF9800", icon: "ElectricCarIcon" },
    CCS2: { color: "#FF5722", icon: "ElectricCarIcon" },
    CHADEMO: { color: "#9C27B0", icon: "BatteryChargingFullIcon" },
    GB_T: { color: "#F44336", icon: "PlugIcon" },
    TESLA: { color: "#E91E63", icon: "ElectricCarIcon" }
  };
  
  return styles[connectorType] || { color: "#757575", icon: "🔌" };
}

/**
 * Calculate estimated charging time
 * @param {number} batteryCapacity - Battery capacity in kWh
 * @param {number} currentCharge - Current charge percentage (0-100)
 * @param {number} targetCharge - Target charge percentage (0-100)
 * @param {number} chargingPower - Charging power in kW
 * @returns {number} Estimated time in minutes
 */
export function calculateChargingTime(batteryCapacity, currentCharge, targetCharge, chargingPower) {
  const energyNeeded = (batteryCapacity * (targetCharge - currentCharge)) / 100;
  const timeInHours = energyNeeded / chargingPower;
  return Math.round(timeInHours * 60); // Convert to minutes
}

/**
 * Get charging recommendations based on vehicle and journey
 */
export function getChargingRecommendation(vehicleRange, journeyDistance, currentCharge) {
  const availableRange = (vehicleRange * currentCharge) / 100;
  const needsCharging = journeyDistance > availableRange * 0.8; // 80% buffer
  
  if (!needsCharging) {
    return {
      needsCharging: false,
      message: "Your current charge is sufficient for this journey"
    };
  }
  
  const requiredCharge = Math.ceil(((journeyDistance / vehicleRange) * 100) - currentCharge + 20);
  
  return {
    needsCharging: true,
    requiredCharge: Math.min(requiredCharge, 100),
    recommendedStops: Math.ceil(journeyDistance / (vehicleRange * 0.7)),
    message: `Charge to at least ${Math.min(requiredCharge, 100)}% for this journey`
  };
}
