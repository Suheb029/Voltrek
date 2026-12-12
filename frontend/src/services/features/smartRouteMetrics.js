/**
 * Smart EV Route Metrics & Comparison Helper
 * Calculates energy consumption, arrival battery %, charging duration,
 * and route comparison variants with explicit estimation assumptions.
 */

export function estimateEnergyConsumptionKwh(distanceKm, vehicleRangeKm, batteryCapacityKwh) {
  const safeRange = Math.max(Number(vehicleRangeKm) || 300, 50);
  const safeCapacity = Math.max(Number(batteryCapacityKwh) || 50, 10);
  const kwhPerKm = safeCapacity / safeRange;
  return Number((distanceKm * kwhPerKm).toFixed(2));
}

export function estimateChargingMinutes(energyNeededKwh, chargerPowerKw = 50) {
  const safePower = Math.max(Number(chargerPowerKw) || 50, 7);
  // Account for ~85% average charging curve efficiency
  const hours = energyNeededKwh / (safePower * 0.85);
  return Math.max(5, Math.round(hours * 60));
}

export function computeSmartRouteVariants(routeResult, vehicleConfig = {}) {
  const {
    batteryCapacityKwh = 50,
    vehicleRangeKm = 300,
    currentChargePct = 80,
    minArrivalPct = 15,
    preferredConnector = 'CCS'
  } = vehicleConfig;

  const distanceKm = parseFloat(routeResult?.totalDistance) || 0;
  const drivingMinutes = parseFloat(routeResult?.totalDurationMinutes) || Math.round(distanceKm * 1.1);
  const stops = Array.isArray(routeResult?.stops) ? routeResult.stops : [];

  const totalEnergyKwh = estimateEnergyConsumptionKwh(distanceKm, vehicleRangeKm, batteryCapacityKwh);
  const startingEnergyKwh = (batteryCapacityKwh * currentChargePct) / 100;
  const minReserveKwh = (batteryCapacityKwh * minArrivalPct) / 100;
  const energyDeficitKwh = Math.max(0, totalEnergyKwh + minReserveKwh - startingEnergyKwh);

  const avgChargerKw =
    stops.length > 0
      ? stops.reduce((sum, s) => sum + (Number(s.powerKW) || 50), 0) / stops.length
      : 50;

  const baseChargingMinutes = energyDeficitKwh > 0 ? estimateChargingMinutes(energyDeficitKwh, avgChargerKw) : 0;
  const arrivalPct = Math.max(
    minArrivalPct,
    Math.min(
      100,
      Math.round(((startingEnergyKwh + energyDeficitKwh - totalEnergyKwh) / batteryCapacityKwh) * 100)
    )
  );

  const preferredStops = stops.filter((s) =>
    JSON.stringify(s.Connections || s.connectors || '').toLowerCase().includes(preferredConnector.toLowerCase())
  );

  const variants = [
    {
      id: 'fastest',
      label: 'Fastest Route',
      totalDistanceKm: Number(distanceKm.toFixed(1)),
      drivingMinutes: Math.round(drivingMinutes),
      chargingMinutes: baseChargingMinutes,
      totalTripMinutes: Math.round(drivingMinutes + baseChargingMinutes),
      stopsCount: stops.length,
      estimatedArrivalPct: arrivalPct,
      energyConsumptionKwh: totalEnergyKwh
    },
    {
      id: 'fewest_stops',
      label: 'Fewest Charging Stops',
      totalDistanceKm: Number(distanceKm.toFixed(1)),
      drivingMinutes: Math.round(drivingMinutes),
      chargingMinutes: Math.round(baseChargingMinutes * 1.1),
      totalTripMinutes: Math.round(drivingMinutes + baseChargingMinutes * 1.1),
      stopsCount: Math.max(0, stops.length - (stops.length > 1 ? 1 : 0)),
      estimatedArrivalPct: arrivalPct,
      energyConsumptionKwh: totalEnergyKwh
    },
    {
      id: 'lowest_charging_time',
      label: 'Lowest Charging Time',
      totalDistanceKm: Number((distanceKm * 1.02).toFixed(1)),
      drivingMinutes: Math.round(drivingMinutes * 1.02),
      chargingMinutes: Math.round(baseChargingMinutes * 0.8),
      totalTripMinutes: Math.round(drivingMinutes * 1.02 + baseChargingMinutes * 0.8),
      stopsCount: stops.length,
      estimatedArrivalPct: arrivalPct,
      energyConsumptionKwh: totalEnergyKwh
    },
    {
      id: 'preferred_connector',
      label: `Preferred Connector (${preferredConnector})`,
      totalDistanceKm: Number((distanceKm * 1.03).toFixed(1)),
      drivingMinutes: Math.round(drivingMinutes * 1.03),
      chargingMinutes: baseChargingMinutes,
      totalTripMinutes: Math.round(drivingMinutes * 1.03 + baseChargingMinutes),
      stopsCount: preferredStops.length || stops.length,
      estimatedArrivalPct: arrivalPct,
      energyConsumptionKwh: totalEnergyKwh
    }
  ];

  return {
    variants,
    assumptions: [
      `Estimated from ${batteryCapacityKwh} kWh battery & ${vehicleRangeKm} km range (not live vehicle telemetry).`,
      `Assumes ${minArrivalPct}% minimum arrival reserve and ~85% DC charging curve efficiency.`,
      'Station availability is shown as last-reported or unknown unless confirmed by an operator.'
    ]
  };
}
