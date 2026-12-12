// src/pages/navigation/Navigation.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  IconButton,
  Tooltip as MuiTooltip
} from '@mui/material';
import {
  Navigation as NavigationIcon,
  ArrowBack as ArrowBackIcon,
  Close as CloseIcon,
  MyLocation as MyLocationIcon,
  EvStation as EvStationIcon,
  BatteryChargingFull as BatteryIcon,
  AccessTime as TimeIcon,
  DirectionsCar as DirectionsCarIcon,
  Search as SearchIcon,
  Tune as TuneIcon,
  FavoriteBorder as FavoriteBorderIcon,
  Share as ShareIcon,
  InfoOutlined as InfoIcon,
  Straight as StraightIcon,
  TurnRight as TurnRightIcon,
  TurnLeft as TurnLeftIcon,
  UTurnLeft as UTurnLeftIcon,
  RoundaboutRight as RoundaboutIcon,
  ArrowForward as ArrowForwardIcon
} from '@mui/icons-material';
import NavigationMap from '../../components/navigation/NavigationMap';
import './Navigation.css';

// Interpolate coordinates between stops to make a curvy road path
const interpolateCoords = (start, end, steps = 25) => {
  const coords = [];
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    const lat = start[0] + (end[0] - start[0]) * t;
    const lng = start[1] + (end[1] - start[1]) * t;
    
    // Add small wave to look like actual highway curves
    const wave = Math.sin(t * Math.PI * 2) * 0.04;
    coords.push([lat + wave, lng - wave * 0.3]);
  }
  return coords;
};

// Default Route Data matching the target screenshot
const BASTI = [26.81, 82.76];
const PRAYAGRAJ = [25.4358, 81.8463];
const JABALPUR = [23.1686, 79.9339];
const BHOPAL = [23.2599, 77.4126];
const INDORE = [22.7196, 75.8577];
const DHULE = [20.9042, 74.7749];
const NASHIK = [19.9975, 73.7898];
const WADALA = [19.0269, 72.8553];

const defaultRouteCoordinates = [
  ...interpolateCoords(BASTI, PRAYAGRAJ, 20),
  ...interpolateCoords(PRAYAGRAJ, JABALPUR, 20),
  ...interpolateCoords(JABALPUR, BHOPAL, 20),
  ...interpolateCoords(BHOPAL, INDORE, 20),
  ...interpolateCoords(INDORE, DHULE, 20),
  ...interpolateCoords(DHULE, NASHIK, 20),
  ...interpolateCoords(NASHIK, WADALA, 20)
];

const defaultRoutePlan = {
  origin: { name: 'Basti', lat: BASTI[0], lng: BASTI[1] },
  destination: { name: 'Wadala, Mumbai', lat: WADALA[0], lng: WADALA[1] },
  totalDistance: '1529.1 km',
  totalTime: '18h 23m',
  chargingStops: 6,
  totalDistanceKm: 1529.1,
  totalTimeMinutes: 1103,
  route: {
    coordinates: defaultRouteCoordinates
  },
  stops: [
    {
      id: 1,
      name: 'Prayagraj Charging Station',
      location: 'Prayagraj, Uttar Pradesh',
      distance: '195 km',
      chargingTime: '25 min',
      lat: PRAYAGRAJ[0],
      lng: PRAYAGRAJ[1],
      power: 120,
      connectorsCount: 4,
      cost: '₹18.50',
      rating: 4.5,
      arrivalBattery: '35%',
      departureBattery: '80%',
      timeLabel: '2h 45m • 195 km',
      batteryLabel: '80% → 35%'
    },
    {
      id: 2,
      name: 'Jabalpur Charging Station',
      location: 'Jabalpur, Madhya Pradesh',
      distance: '475 km',
      chargingTime: '30 min',
      lat: JABALPUR[0],
      lng: JABALPUR[1],
      power: 150,
      connectorsCount: 6,
      cost: '₹17.00',
      rating: 4.2,
      arrivalBattery: '30%',
      departureBattery: '80%',
      timeLabel: '3h 15m • 280 km',
      batteryLabel: '80% → 30%'
    },
    {
      id: 3,
      name: 'Bhopal Charging Station',
      location: 'Bhopal, Madhya Pradesh',
      distance: '685 km',
      chargingTime: '25 min',
      lat: BHOPAL[0],
      lng: BHOPAL[1],
      power: 120,
      connectorsCount: 4,
      cost: '₹16.50',
      rating: 4.0,
      arrivalBattery: '40%',
      departureBattery: '80%',
      timeLabel: '2h 30m • 210 km',
      batteryLabel: '80% → 40%'
    },
    {
      id: 4,
      name: 'Indore Charging Station',
      location: 'Indore, Madhya Pradesh',
      distance: '865 km',
      chargingTime: '20 min',
      lat: INDORE[0],
      lng: INDORE[1],
      power: 240,
      connectorsCount: 8,
      cost: '₹19.00',
      rating: 4.6,
      arrivalBattery: '45%',
      departureBattery: '80%',
      timeLabel: '2h 15m • 180 km',
      batteryLabel: '80% → 45%'
    },
    {
      id: 5,
      name: 'Dhule Charging Station',
      location: 'Dhule, Maharashtra',
      distance: '1065 km',
      chargingTime: '25 min',
      lat: DHULE[0],
      lng: DHULE[1],
      power: 120,
      connectorsCount: 4,
      cost: '₹16.00',
      rating: 4.1,
      arrivalBattery: '35%',
      departureBattery: '80%',
      timeLabel: '2h 45m • 200 km',
      batteryLabel: '80% → 35%'
    },
    {
      id: 6,
      name: 'Nashik Charging Station',
      location: 'Nashik, Maharashtra',
      distance: '1225 km',
      chargingTime: '30 min',
      lat: NASHIK[0],
      lng: NASHIK[1],
      power: 150,
      connectorsCount: 6,
      cost: '₹17.50',
      rating: 4.3,
      arrivalBattery: '30%',
      departureBattery: '80%',
      timeLabel: '2h 15m • 160 km',
      batteryLabel: '80% → 30%'
    }
  ]
};

// Generate simulated step-by-step directions list
const generateInstructionsList = (routePlan) => {
  const steps = [];
  const { origin, destination, stops } = routePlan;

  // Step 1: Start
  steps.push({
    id: 0,
    type: 'start',
    title: `Start from ${origin?.name || 'Origin'}`,
    subtitle: 'Head southeast on NH28',
    distance: '0.0 km',
    duration: '',
    lat: origin?.lat,
    lng: origin?.lng
  });

  // Interleave continue driving steps and charging stop steps
  stops?.forEach((stop, index) => {
    // Determine driving duration
    let duration = '2h 30m';
    if (stop.timeLabel) {
      duration = stop.timeLabel.split(' • ')[0];
    } else if (stop.chargingTime) {
      duration = stop.chargingTime;
    }

    const cleanName = (stop.name || 'Charging Station').replace(' Charging Station', '');

    // Continue step
    steps.push({
      id: index * 2 + 1,
      type: 'continue',
      title: `Continue on NH${28 + index * 2}`,
      subtitle: `towards ${cleanName}`,
      distance: stop.distance || '150 km',
      duration: duration,
      lat: stop.lat,
      lng: stop.lng
    });

    // Charging Stop step
    steps.push({
      id: index * 2 + 2,
      type: 'charge',
      title: 'Charging Stop',
      subtitle: stop.name || 'Charging Station',
      detail: `Charge for ${stop.chargingTime || '30 min'}`,
      batteryLabel: stop.batteryLabel || '80% → 30%',
      distance: stop.distance || '150 km',
      lat: stop.lat,
      lng: stop.lng
    });
  });

  // Final step: Arrival
  steps.push({
    id: (stops?.length || 0) * 2 + 1,
    type: 'end',
    title: `Arrive at ${destination?.name || 'Destination'}`,
    subtitle: 'Destination reached successfully',
    distance: routePlan.totalDistance || '1500 km',
    duration: routePlan.totalTime || '18h',
    lat: destination?.lat,
    lng: destination?.lng
  });

  return steps;
};

// Nearby charging stations default database (for Left Panel)
const nearbyStationsDb = [
  {
    id: 1,
    name: 'ChargeZone Charging Station',
    distance: '1.2 km',
    subtitle: '1.2 km from route',
    type: 'DC Fast • CCS2',
    cost: '₹18.50 / kWh',
    rating: 4.5,
    status: 'Open',
    power: 120,
    timing: '24/7'
  },
  {
    id: 2,
    name: 'Tata Power EZ Charge',
    distance: '2.5 km',
    subtitle: '2.5 km from route',
    type: 'DC Fast • CCS2',
    cost: '₹17.00 / kWh',
    rating: 4.2,
    status: 'Open',
    power: 60,
    timing: '24/7'
  },
  {
    id: 3,
    name: 'Static Charging Station',
    distance: '3.1 km',
    subtitle: '3.1 km from route',
    type: 'DC Fast • CCS2',
    cost: '₹16.50 / kWh',
    rating: 4.0,
    status: 'Open',
    power: 150,
    timing: '24/7'
  },
  {
    id: 4,
    name: 'Ather Grid AC Point',
    distance: '4.8 km',
    subtitle: '4.8 km from route',
    type: 'AC • Type 2',
    cost: '₹12.00 / kWh',
    rating: 4.1,
    status: 'Open',
    power: 22,
    timing: '24/7'
  },
  {
    id: 5,
    name: 'Voltrek Supercharger Spot',
    distance: '5.2 km',
    subtitle: '5.2 km from route',
    type: 'DC Ultra Fast • CCS2',
    cost: '₹21.00 / kWh',
    rating: 4.8,
    status: 'Open',
    power: 240,
    timing: '24/7'
  }
];

export default function Navigation() {
  const navigate = useNavigate();
  const location = useLocation();
  const stepContainerRef = useRef(null);

  // States
  const [routePlan, setRoutePlan] = useState(defaultRoutePlan);

  // Fetch real OSRM road geometry whenever origin/destination are present and coordinates are interpolated/sparse
  useEffect(() => {
    const origin = routePlan?.origin;
    const dest = routePlan?.destination;
    if (!origin?.lat || !origin?.lng || !dest?.lat || !dest?.lng) return;
    if ((routePlan?.route?.coordinates?.length || 0) > 200) return;

    let active = true;
    fetch(
      `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || data?.code !== 'Ok' || !data?.routes?.[0]?.geometry?.coordinates) return;
        const roadCoords = data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        setRoutePlan((prev) => ({
          ...prev,
          route: { ...(prev.route || {}), coordinates: roadCoords }
        }));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [routePlan?.origin?.lat, routePlan?.origin?.lng, routePlan?.destination?.lat, routePlan?.destination?.lng]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isCharging, setIsCharging] = useState(false);
  const [batteryLevel, setBatteryLevel] = useState(80);
  const [estRange, setEstRange] = useState(320);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All'); // All, Fast, Ultra Fast, AC
  const [mapCenter, setMapCenter] = useState(null);

  // Load routePlan from state/localStorage
  useEffect(() => {
    let routeData = location.state?.routePlan;
    if (!routeData) {
      const stored = localStorage.getItem('currentRoute');
      if (stored) {
        try {
          routeData = JSON.parse(stored);
        } catch (e) {
          console.error(e);
        }
      }
    }
    if (routeData) {
      // Merge route coordinates and stops if it's dynamic
      setRoutePlan({
        ...defaultRoutePlan,
        ...routeData,
        origin: routeData.origin || defaultRoutePlan.origin,
        destination: routeData.destination || defaultRoutePlan.destination,
        totalDistance: routeData.totalDistance || defaultRoutePlan.totalDistance,
        totalTime: routeData.totalTime || defaultRoutePlan.totalTime,
        chargingStops: routeData.stops?.length || defaultRoutePlan.chargingStops,
        stops: routeData.stops || defaultRoutePlan.stops
      });
    }
  }, [location.state]);

  const instructions = generateInstructionsList(routePlan);

  // Auto-scroll active directions step into view
  useEffect(() => {
    if (stepContainerRef.current) {
      const activeElement = stepContainerRef.current.querySelector('.direction-item-card.active');
      if (activeElement) {
        activeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, [currentStep]);

  // Set map center on active instruction step coordinate
  useEffect(() => {
    const step = instructions[currentStep];
    if (step && step.lat && step.lng) {
      const zoomLevel = isNavigating 
        ? (step.type === 'charge' || step.type === 'start' || step.type === 'end' ? 16 : 17)
        : (step.type === 'charge' || step.type === 'start' || step.type === 'end' ? 14 : 12);
      setMapCenter({
        lat: step.lat,
        lng: step.lng,
        zoom: zoomLevel
      });
    }
  }, [currentStep, isNavigating]);



  const handleNextStep = () => {
    if (currentStep < instructions.length - 1) {
      const nextIdx = currentStep + 1;
      const nextStepObj = instructions[nextIdx];

      if (nextStepObj.type === 'charge') {
        // Trigger charging simulation
        setCurrentStep(nextIdx);
        setIsCharging(true);
        let chargeTick = 0;
        const currentBattery = batteryLevel;
        const targetBattery = 80;
        const ticks = 10;
        const chargeInterval = setInterval(() => {
          chargeTick += 1;
          setBatteryLevel(Math.min(targetBattery, Math.round(currentBattery + ((targetBattery - currentBattery) * (chargeTick / ticks)))));
          setEstRange(Math.min(320, Math.round(120 + ((320 - 120) * (chargeTick / ticks)))));

          if (chargeTick >= ticks) {
            clearInterval(chargeInterval);
            setIsCharging(false);
          }
        }, 150);
      } else {
        // Normal driving step
        setCurrentStep(nextIdx);
        // Decrease battery linearly with random minor fluctuations
        setBatteryLevel(prev => Math.max(18, prev - Math.floor(Math.random() * 6 + 5)));
        setEstRange(prev => Math.max(70, prev - Math.floor(Math.random() * 25 + 20)));
      }
    } else {
      // Reached Wadala (End)
      setIsNavigating(false);
      setBatteryLevel(20);
      setEstRange(80);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
      // Safety reset
      setBatteryLevel(60);
      setEstRange(240);
    }
  };

  const startNavigationSim = () => {
    setIsNavigating(true);
    setCurrentStep(0);
    setBatteryLevel(80);
    setEstRange(320);
    setIsCharging(false);
  };

  const stopNavigationSim = () => {
    setIsNavigating(false);
    setIsCharging(false);
  };

  const handleExit = () => {
    stopNavigationSim();
    navigate(-1);
  };

  // Filtering nearby stations based on search and selected power chip
  const filteredNearbyStations = nearbyStationsDb.filter(station => {
    // Search query filter
    const matchesSearch = station.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          station.type.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;

    // Chip filter
    if (activeFilter === 'All') return true;
    if (activeFilter === 'Fast') return station.power >= 50 && station.power < 150;
    if (activeFilter === 'Ultra Fast') return station.power >= 150;
    if (activeFilter === 'AC') return station.type.includes('AC') || station.power < 50;

    return true;
  });

  // Icon selector helper
  const getTurnIcon = (type, title) => {
    if (type === 'start') return <MyLocationIcon className="step-icon-svg start-icon" />;
    if (type === 'end') return <NavigationIcon className="step-icon-svg end-icon" style={{ transform: 'rotate(180deg)' }} />;
    if (type === 'charge') return <EvStationIcon className="step-icon-svg charge-icon" />;
    
    // Choose turn icon based on instruction title
    const lower = title.toLowerCase();
    if (lower.includes('u-turn')) return <UTurnLeftIcon className="step-icon-svg continue-icon" />;
    if (lower.includes('left')) return <TurnLeftIcon className="step-icon-svg continue-icon" />;
    if (lower.includes('right')) return <TurnRightIcon className="step-icon-svg continue-icon" />;
    if (lower.includes('roundabout')) return <RoundaboutIcon className="step-icon-svg continue-icon" />;
    return <StraightIcon className="step-icon-svg continue-icon" />;
  };

  return (
    <div className="nav-dashboard-layout">
      {/* 1. TOP HEADER BAR */}
      <header className="nav-dashboard-header">
        <div className="header-left">
          <IconButton onClick={handleExit} className="header-circle-btn">
            <ArrowBackIcon fontSize="small" />
          </IconButton>
          <div className="header-trip-info">
            <h2 className="route-name">
              {routePlan.origin.name} &rarr; {routePlan.destination.name}
            </h2>
            <p className="route-metrics">
              {routePlan.totalDistance} &bull; {routePlan.totalTime} &bull; {routePlan.chargingStops} stops
            </p>
          </div>
        </div>

        <div className="header-center">
          <div className="search-bar-container">
            <SearchIcon className="search-icon" fontSize="small" />
            <input
              type="text"
              placeholder="Search charging stations, places..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>
        </div>

        <div className="header-right">
          <button className="header-btn outline-btn">
            <TuneIcon fontSize="small" /> Filter
          </button>
          <button className="header-btn outline-btn">
            <FavoriteBorderIcon fontSize="small" /> Saved
          </button>
          <button className="header-btn outline-btn">
            <ShareIcon fontSize="small" /> Share
          </button>
          <button className="header-btn text-btn" onClick={() => navigate('/plan')}>
            Edit Route
          </button>
          <button className="header-btn green-btn" onClick={() => navigate('/map')}>
            View Map
          </button>
          <IconButton onClick={handleExit} className="header-circle-btn">
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>
      </header>

      {/* 2. MIDDLE CONTENT SPLIT */}
      <main className="nav-dashboard-body">
        {/* LEFT PANEL */}
        <aside className="nav-left-panel">
          {/* Trip Overview */}
          <section className="trip-overview-sec">
            <h3 className="section-title">Trip Overview</h3>
            <div className="metric-cards-grid">
              <div className="metric-card">
                <span className="metric-val">{routePlan.totalDistance}</span>
                <span className="metric-lbl">Total Distance</span>
              </div>
              <div className="metric-card">
                <span className="metric-val">{routePlan.totalTime}</span>
                <span className="metric-lbl">Total Time</span>
              </div>
              <div className="metric-card">
                <span className="metric-val">{routePlan.chargingStops}</span>
                <span className="metric-lbl">Charging Stops</span>
              </div>
            </div>
          </section>

          {/* Nearby Charging Stations */}
          <section className="nearby-stations-sec">
            <h3 className="section-title">Nearby Charging Stations</h3>
            
            {/* Filter tags */}
            <div className="filter-chips-row">
              <button
                className={`filter-chip ${activeFilter === 'All' ? 'active' : ''}`}
                onClick={() => setActiveFilter('All')}
              >
                All
              </button>
              <button
                className={`filter-chip ${activeFilter === 'Fast' ? 'active' : ''}`}
                onClick={() => setActiveFilter('Fast')}
              >
                ⚡ Fast
              </button>
              <button
                className={`filter-chip ${activeFilter === 'Ultra Fast' ? 'active' : ''}`}
                onClick={() => setActiveFilter('Ultra Fast')}
              >
                ⚡⚡ Ultra Fast
              </button>
              <button
                className={`filter-chip ${activeFilter === 'AC' ? 'active' : ''}`}
                onClick={() => setActiveFilter('AC')}
              >
                🔌 AC
              </button>
            </div>

            {/* Stations Cards List */}
            <div className="stations-cards-list">
              {filteredNearbyStations.slice(0, 3).map((station, index) => (
                <div className="station-card-item" key={station.id}>
                  <div className="station-card-left">
                    <div className="station-card-index">{index + 1}</div>
                  </div>
                  <div className="station-card-middle">
                    <h4 className="station-card-title">{station.name}</h4>
                    <p className="station-card-route-dist">{station.subtitle}</p>
                    <div className="station-card-details">
                      <span className="spec-tag">{station.type}</span>
                      <span className="spec-cost">{station.cost}</span>
                      <span className="spec-rating">★ {station.rating.toFixed(1)}</span>
                      <span className="spec-status open">Open</span>
                    </div>
                  </div>
                  <div className="station-card-right">
                    <span className="station-card-distance">{station.distance}</span>
                    <span className="station-card-timing">⏱ 24/7</span>
                  </div>
                </div>
              ))}

              {filteredNearbyStations.length === 0 && (
                <p className="no-stations-found">No stations match the selected filter.</p>
              )}
            </div>

            <button className="view-all-stations-btn">
              View All Nearby Stations
            </button>
          </section>
        </aside>

        {/* CENTER MAP PANEL */}
        <section className="nav-center-map-container">
          <NavigationMap
            userLocation={isNavigating && !isCharging && instructions[currentStep] ? [instructions[currentStep].lat, instructions[currentStep].lng] : null}
            destination={[routePlan.destination.lat, routePlan.destination.lng]}
            routeCoordinates={routePlan.route?.coordinates}
            chargingStations={routePlan.stops}
            currentChargingStop={instructions[currentStep]?.type === 'charge' ? routePlan.stops?.findIndex(s => s.lat === instructions[currentStep]?.lat) : -1}
            animateTo={mapCenter}
            routePlan={routePlan}
            isNavigating={isNavigating}
            currentStep={currentStep}
            instructions={instructions}
          />

          {/* START NAVIGATION FLOATING BUTTON */}
          <div className="start-nav-floating-btn-container">
            {!isNavigating ? (
              <button onClick={startNavigationSim} className="start-navigation-green-btn">
                <NavigationIcon fontSize="small" style={{ transform: 'rotate(45deg)' }} /> START NAVIGATION
              </button>
            ) : (
              <button onClick={stopNavigationSim} className="stop-navigation-red-btn">
                ■ STOP NAVIGATION
              </button>
            )}
          </div>

          {/* FLOATING MAP LEGEND */}
          <div className="map-legend-floating-card">
            <div className="legend-item">
              <span className="legend-indicator route-indicator"></span>
              Your Route
            </div>
            <div className="legend-item">
              <span className="legend-indicator dot-indicator green-dot">⚡</span>
              Charging Station
            </div>
            <div className="legend-item">
              <span className="legend-indicator dot-indicator yellow-dot">⚡</span>
              Fast Charger
            </div>
            <div className="legend-item">
              <span className="legend-indicator dot-indicator purple-dot">⚡</span>
              Ultra Fast Charger
            </div>
            <div className="legend-item">
              <span className="legend-indicator pin-indicator red-pin">📍</span>
              Destination
            </div>
          </div>
        </section>

        {/* RIGHT PANEL */}
        <aside className="nav-right-panel">
          <div className="right-panel-header">
            <h3 className="section-title">Turn-by-Turn Navigation</h3>
            <p className="right-panel-subtitle">
              {routePlan.totalDistance} &bull; {routePlan.totalTime} &bull; {routePlan.chargingStops} stops
            </p>
          </div>

          {/* Scrollable directions steps list */}
          <div className="directions-steps-container" ref={stepContainerRef}>
            {instructions.map((step, index) => {
              const isActive = index === currentStep;

              if (step.type === 'charge') {
                return (
                  <div
                    key={step.id}
                    className={`direction-item-card charging-stop-card ${isActive ? 'active' : ''}`}
                    onClick={() => setCurrentStep(index)}
                  >
                    <div className="card-indicator-dot"></div>
                    <div className="card-left-icon">
                      <div className="charge-icon-circle">
                        <EvStationIcon fontSize="small" />
                      </div>
                    </div>
                    <div className="card-middle">
                      <h4 className="card-title green-text">Charging Stop</h4>
                      <p className="card-station-name">{step.subtitle}</p>
                      <p className="card-charge-duration">{step.detail}</p>
                      <p className="card-battery-flow">{step.batteryLabel}</p>
                    </div>
                    <div className="card-right">
                      <span className="card-dist">{step.distance}</span>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={step.id}
                  className={`direction-item-card ${isActive ? 'active' : ''}`}
                  onClick={() => setCurrentStep(index)}
                >
                  <div className="card-indicator-dot"></div>
                  <div className="card-left-icon">
                    {getTurnIcon(step.type, step.title)}
                  </div>
                  <div className="card-middle">
                    <h4 className="card-title">{step.title}</h4>
                    <p className="card-subtitle">{step.subtitle}</p>
                  </div>
                  <div className="card-right">
                    <span className="card-dist">{step.distance}</span>
                    {step.duration && <span className="card-time">{step.duration}</span>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Continue Navigation button */}
          <div className="continue-nav-btn-wrapper">
            {!isNavigating ? (
              <button onClick={startNavigationSim} className="continue-navigation-blue-btn">
                Start Navigation
              </button>
            ) : (
              <button onClick={handleNextStep} disabled={isCharging} className="continue-navigation-blue-btn">
                {isCharging ? 'Charging Vehicle...' : 'Continue Navigation'}
              </button>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}