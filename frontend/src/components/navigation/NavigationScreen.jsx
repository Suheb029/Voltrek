// src/components/navigation/NavigationScreen.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, IconButton, Chip, LinearProgress, Fab } from '@mui/material';
import {
  Close as CloseIcon,
  Navigation as NavigationIcon,
  EvStation as EvStationIcon,
  BatteryChargingFull as BatteryIcon,
  AccessTime as TimeIcon,
  Straight as StraightIcon,
  TurnRight as TurnRightIcon,
  TurnLeft as TurnLeftIcon,
  UTurnLeft as UTurnLeftIcon,
  RoundaboutRight as RoundaboutIcon
} from '@mui/icons-material';
import NavigationMap from './NavigationMap';
import BottomSheet from './BottomSheet';

export default function NavigationScreen({
  routePlan,
  onExit
}) {
  const [isNavigating, setIsNavigating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [distanceToNext, setDistanceToNext] = useState(0);
  const [isBottomSheetExpanded, setIsBottomSheetExpanded] = useState(false);
  const [batteryLevel, setBatteryLevel] = useState(75);
  const [userLocation, setUserLocation] = useState(null);
  const [shouldAnimateMap, setShouldAnimateMap] = useState(false);
  const watchIdRef = useRef(null);
  const mapRef = useRef(null);

  // Initialize navigation
  useEffect(() => {
    if (routePlan) {
      console.log('Navigation started:', routePlan.totalDistance, routePlan.totalTime);
    }
  }, [routePlan]);

  // Generate instructions from route
  const instructions = routePlan ? generateInstructions(routePlan) : [];
  const currentInstruction = instructions[currentStep] || instructions[0];

  // Simulate distance countdown
  useEffect(() => {
    if (isNavigating && currentInstruction) {
      const interval = setInterval(() => {
        setDistanceToNext(prev => {
          if (prev <= 0.1) {
            if (currentStep < instructions.length - 1) {
              setCurrentStep(prev => prev + 1);
            } else {
              setIsNavigating(false);
              return 0;
            }
          }
          return Math.max(0, prev - 0.05);
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isNavigating, currentStep, currentInstruction, instructions.length]);

  // Start GPS tracking
  const startNavigation = () => {
    if (navigator.geolocation) {
      setIsNavigating(true);
      setCurrentStep(0);
      setDistanceToNext(1.0);
      setShouldAnimateMap(false); // Reset first
      setTimeout(() => setShouldAnimateMap(true), 100); // Then set to true after a tick

      // Get initial position
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => console.error('Geolocation error:', error),
        { enableHighAccuracy: true }
      );

      // Watch position
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => console.error('Geolocation error:', error),
        {
          enableHighAccuracy: true,
          distanceFilter: 10,
          timeout: 5000
        }
      );

      // Start navigation
      console.log('Navigation started');
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  // Stop navigation
  const stopNavigation = () => {
    setIsNavigating(false);
    setShouldAnimateMap(false); // Reset animation flag
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    onExit && onExit();
  };

  // Next/Previous instruction
  const nextStep = () => {
    if (currentStep < instructions.length - 1) {
      setCurrentStep(prev => prev + 1);
      setDistanceToNext(1.0);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
      setDistanceToNext(1.0);
    }
  };

  // Get turn icon
  const getTurnIcon = (instruction) => {
    const lower = instruction.instruction.toLowerCase();
    if (lower.includes('left') && lower.includes('u-turn')) return <UTurnLeftIcon />;
    if (lower.includes('right') && lower.includes('u-turn')) return <UTurnLeftIcon sx={{ transform: 'scaleX(-1)' }} />;
    if (lower.includes('left')) return <TurnLeftIcon />;
    if (lower.includes('right')) return <TurnRightIcon />;
    if (lower.includes('roundabout')) return <RoundaboutIcon />;
    if (lower.includes('straight') || lower.includes('continue')) return <StraightIcon />;
    return <NavigationIcon />;
  };

  // Calculate ETA
  const eta = routePlan?.totalTime || '0 min';

  // Get current charging stop
  let currentChargingStop = null;
  let currentChargingStopIndex = -1;
  
  try {
    const currentChargingStopInstruction = instructions
      .filter(i => i.type === 'charging_stop')
      .find(i => instructions.indexOf(i) === currentStep) ||
      instructions
        .filter(i => i.type === 'charging_stop')
        [0];
    
    // Get the actual station data for the current charging stop
    currentChargingStop = currentChargingStopInstruction?.stationData || null;
    currentChargingStopIndex = currentChargingStop ? (routePlan.stops?.findIndex(s => s.id === currentChargingStop.id) ?? -1) : -1;
  } catch (err) {
    console.error('Error getting current charging stop:', err);
  }

  if (!routePlan) {
    return (
      <Box sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#f5f5f5' }}>
        <Typography variant="h6" color="text.secondary">
          No route available
        </Typography>
      </Box>
    );
  }
  
  // Wrap the rest in try-catch to catch any rendering errors
  let navigationUI;
  try {
    navigationUI = (
      <>
        {/* Full Screen Map */}
        <Box sx={{ position: 'absolute', inset: 0 }}>
          <NavigationMap
            userLocation={userLocation}
            destination={routePlan.destination ? [routePlan.destination.lat, routePlan.destination.lng] : null}
            routeCoordinates={routePlan.route?.coordinates}
            chargingStations={routePlan.stops?.map((stop, idx) => ({
              lat: stop.AddressInfo?.Latitude || stop.lat,
              lng: stop.AddressInfo?.Longitude || stop.lng,
              name: stop.name,
              power: stop.power || 50,
              connectors: stop.connectors || 4,
              distance: parseFloat(stop.distance) || 0
            }))}
            currentChargingStop={currentChargingStopIndex}
            animateTo={shouldAnimateMap && routePlan.origin ? {
              lat: routePlan.origin.lat,
              lng: routePlan.origin.lng,
              zoom: 16
            } : null}
          />
        </Box>

        {/* Top Bar - Exit Button */}
        <Box
          sx={{
            position: 'absolute',
            top: 16,
            left: 16,
            right: 16,
            zIndex: 1300,
            display: 'flex',
            justifyContent: 'space-between'
          }}
        >
          <IconButton
            onClick={onExit}
            sx={{
              bgcolor: 'white',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              '&:hover': { bgcolor: '#f5f5f5' }
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* Current Instruction Card - Bottom Sheet Style */}
        {isNavigating && (
          <Box
            sx={{
              position: 'absolute',
              bottom: 280,
              left: 16,
              right: 16,
              bgcolor: 'white',
              borderRadius: 3,
              boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
              p: 2.5,
              zIndex: 1300
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box
                sx={{
                  width: 64,
                  height: 64,
                  borderRadius: '50%',
                  bgcolor: '#E8F5E9',
                  color: '#4CAF50',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                {getTurnIcon(currentInstruction)}
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                  {distanceToNext.toFixed(1)} km to next
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.3 }}>
                  {currentInstruction?.instruction || 'Ready to navigate'}
                </Typography>
                {currentInstruction?.type === 'charging_stop' && (
                  <Chip
                    icon={<BatteryIcon />}
                    label={`Charging: ${currentInstruction.duration} min`}
                    size="small"
                    sx={{ bgcolor: '#FFF3E0', color: '#FF9800', mt: 1 }}
                  />
                )}
              </Box>
            </Box>

            {/* Progress Bar */}
            <LinearProgress
              variant="determinate"
              value={(currentStep / (instructions.length - 1)) * 100}
              sx={{ 
                mt: 2, 
                height: 3, 
                borderRadius: 2,
                bgcolor: '#f0f0f0',
                '& .MuiLinearProgress-bar': {
                  bgcolor: '#4CAF50'
                }
              }}
            />
          </Box>
        )}

        {/* Navigation Controls */}
        {!isNavigating ? (
          <Box
            sx={{
              position: 'absolute',
              bottom: 32,
              left: 16,
              right: 16,
              zIndex: 1300
            }}
          >
            <Button
              fullWidth
              variant="contained"
              size="large"
              startIcon={<NavigationIcon />}
              onClick={startNavigation}
              sx={{
                bgcolor: '#4CAF50',
                color: 'white',
                py: 1.5,
                fontSize: 16,
                fontWeight: 600,
                borderRadius: 2,
                boxShadow: '0 4px 12px rgba(76, 175, 80, 0.4)',
                '&:hover': { 
                  bgcolor: '#45a049',
                  boxShadow: '0 6px 16px rgba(76, 175, 80, 0.5)'
                }
              }}
            >
              Start Navigation
            </Button>
          </Box>
        ) : (
          <Box
            sx={{
              position: 'absolute',
              bottom: 32,
              left: 16,
              right: 16,
              zIndex: 1300
            }}
          >
            <Button
              fullWidth
              variant="contained"
              onClick={stopNavigation}
              sx={{
                bgcolor: '#f44336',
                color: 'white',
                py: 1.5,
                fontSize: 16,
                fontWeight: 600,
                borderRadius: 2,
                '&:hover': { bgcolor: '#d32f2f' }
              }}
            >
              ■ Stop Navigation
            </Button>
          </Box>
        )}

        {/* Bottom Sheet */}
        <BottomSheet
          isExpanded={isBottomSheetExpanded}
          onToggle={() => setIsBottomSheetExpanded(!isBottomSheetExpanded)}
          currentChargingStop={currentChargingStop}
          batteryLevel={batteryLevel}
          remainingRange={calculateRemainingRange(routePlan, currentStep)}
          arrivalBattery={calculateArrivalBattery(batteryLevel, routePlan, currentStep)}
          eta={eta}
          chargingDuration={currentChargingStop?.chargingTime || '30 min'}
          nearbyAmenities={[]}
          onAmenityClick={() => {}}
        />
      </>
    );
  } catch (err) {
    console.error('Error rendering navigation UI:', err);
    return (
      <Box sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#f5f5f5', p: 2 }}>
        <Typography variant="h6" color="error">
          Error: {err.message}
        </Typography>
      </Box>
    );
  }
  
  return (
    <Box sx={{ height: '100vh', width: '100vw', position: 'relative', overflow: 'hidden' }}>
      {navigationUI}
    </Box>
  );
}

// Generate navigation instructions
function generateInstructions(routePlan) {
  if (!routePlan) return [];

  const instructions = [];
  const { origin, destination, stops } = routePlan;

  instructions.push({
    type: 'start',
    instruction: `Start from ${origin.name || 'origin'}`,
    distance: 0,
    duration: 0
  });

  stops?.forEach((stop, index) => {
    instructions.push({
      type: 'charging_stop',
      instruction: `Charging stop ${index + 1}: ${stop.name}`,
      distance: parseFloat(stop.distance) || 0,
      duration: parseFloat(stop.chargingTime) || 30,
      stationName: stop.name,
      stationData: stop
    });
  });

  instructions.push({
    type: 'end',
    instruction: `Arrive at ${destination.name || 'destination'}`,
    distance: 0,
    duration: 0
  });

  return instructions;
}

// Calculate remaining range
function calculateRemainingRange(routePlan, currentStep) {
  if (!routePlan?.totalDistanceKm) return 0;
  const totalDistance = parseFloat(routePlan.totalDistanceKm);
  const progress = currentStep / Math.max(1, routePlan.stops?.length || 1);
  return Math.max(0, Math.round(totalDistance * (1 - progress)));
}

// Calculate arrival battery
function calculateArrivalBattery(currentBattery, routePlan, currentStep) {
  if (!routePlan?.stops) return currentBattery;
  
  const stopsCompleted = currentStep;
  const batteryPerStop = 60; // Charge 60% per stop
  
  return Math.min(100, currentBattery + (stopsCompleted * batteryPerStop));
}