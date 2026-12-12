// src/pages/MapPage.jsx
import { useState, useEffect } from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  IconButton,
  LinearProgress,
  Chip
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import RoomIcon from "@mui/icons-material/Room";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import BoltIcon from "@mui/icons-material/Bolt";
import MyLocationIcon from "@mui/icons-material/MyLocation";
import NavigationIcon from "@mui/icons-material/Navigation";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CloseIcon from "@mui/icons-material/Close";
import EvStationIcon from "@mui/icons-material/EvStation";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import MapView from "../../components/map/MapView";
import Navbar from "../../components/common/Navbar";
import NavigationScreen from "../../components/navigation/NavigationScreen";
import { useNavigate, useLocation } from "react-router-dom";

export default function MapPage() {
  const [stations, setStations] = useState([]);
  const [filteredStations, setFilteredStations] = useState([]);
  const [mapCenter, setMapCenter] = useState([22.9734, 78.6569]);
  const [selectedStation, setSelectedStation] = useState(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [distanceToNext, setDistanceToNext] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  const [routePlan, setRoutePlan] = useState(null);

  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
    fetch(`${apiBase}/stations/analytics`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.analytics) setAnalytics(d.analytics);
      })
      .catch(() => {});
  }, []);

  // Calculate stats from backend analytics first, fallback to loaded stations
  const availableCount = analytics?.liveAvailableConnectors ?? (stations.filter((s) => {
    const status = s.ocpp?.connectors[0]?.status?.status;
    return status === 'Available';
  }).length || 0);
  const totalCount = analytics?.totalStations ?? (stations.length || 0);

  useEffect(() => {
    // Check if we have location data from route planning
    if (location.state?.destination) {
      const { lat, lng } = location.state.destination;
      setMapCenter([lat, lng]);
    }
    
    // Check if we have route data for navigation
    if (location.state?.routePlan) {
      setRoutePlan(location.state.routePlan);
      setIsNavigating(true);
      setCurrentStep(0);
      setDistanceToNext(1.0);
    }
  }, [location.state]);

  const handleStationsUpdate = (newStations) => {
    setStations(newStations);
    setFilteredStations(newStations);
  };

  const handleFilterChange = (filtered) => {
    setFilteredStations(filtered);
  };

  // Get user location
  const handleUseMyLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setMapCenter([latitude, longitude]);
        },
        (error) => {
          console.error("Error getting location:", error);
        }
      );
    } else {
      alert("Geolocation is not supported by your browser.");
    }
  };

  const stopNavigation = () => {
    setIsNavigating(false);
    setCurrentStep(0);
    setDistanceToNext(0);
    setRoutePlan(null);
    // Clear location state
    navigate('/map', { replace: true });
  };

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

  // Navigation instructions (only used when not using NavigationScreen)
  const instructions = routePlan ? generateNavigationInstructions(routePlan) : [];
  const currentInstruction = instructions[currentStep] || instructions[0];

  // Simulate distance countdown during navigation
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

  return (
    <div>
      <Navbar />
      <Box sx={{ height: "calc(100vh - 64px)", position: "relative", overflow: "hidden" }}>
        {/* Full Screen Map */}
        <Box sx={{ position: "absolute", inset: 0 }}>
          <MapView
            center={mapCenter}
            stations={stations}
            onStationsUpdate={handleStationsUpdate}
            selectedStation={selectedStation}
          />
        </Box>

        {/* Left Hero Section */}
        <Box sx={{
          position: "absolute",
          left: 60,
          top: 100,
          zIndex: 1300,
          maxWidth: 500,
          color: "white"
        }}>
          {/* Badge */}
          <Box sx={{
            bgcolor: "rgba(33, 150, 243, 0.9)",
            color: "white",
            px: 2,
            py: 0.5,
            borderRadius: 5,
            display: "inline-flex",
            alignItems: "center",
            gap: 0.5,
            fontSize: 12,
            fontWeight: 600,
            mb: 2
          }}>
            <BoltIcon sx={{ fontSize: 14 }} />
            The Future of EV Charging in India
          </Box>

          {/* Main Heading */}
          <Typography
            variant="h2"
            sx={{
              fontWeight: 800,
              fontSize: { xs: 28, md: 42 },
              lineHeight: 1.1,
              mb: 2,
              color: "#000",
              textShadow: "none"
            }}
          >
            Powering Your EV
            <br />
            Journey Across{" "}
            <Box component="span" sx={{ color: "#4FC3F7" }}>
              India
            </Box>
          </Typography>

          {/* Subtitle */}
          <Typography
            variant="h6"
            sx={{
              fontWeight: 400,
              mb: 3,
              lineHeight: 1.4,
              color: "#333",
              textShadow: "none"
            }}
          >
            Discover and navigate to EV charging stations with real-time availability.<br />
            Plan smarter with confidence and charge with convenience.
          </Typography>

          {/* Action Buttons */}
          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            <Button
              variant="contained"
              startIcon={<SearchIcon />}
              onClick={() => navigate('/find-stations')}
              sx={{
                bgcolor: "#2196F3",
                color: "white",
                px: 3,
                py: 1.2,
                borderRadius: 2,
                fontWeight: 600,
                fontSize: 16,
                textTransform: "none",
                boxShadow: "0 4px 12px rgba(33, 150, 243, 0.4)",
                ":hover": {
                  bgcolor: "#1976D2",
                  transform: "translateY(-2px)",
                  boxShadow: "0 6px 16px rgba(33, 150, 243, 0.5)"
                }
              }}
            >
              Find Stations
            </Button>
            <Button
              variant="outlined"
              startIcon={<RoomIcon />}
              onClick={() => navigate('/plan')}
              sx={{
                borderColor: "white",
                color: "white",
                px: 3,
                py: 1.2,
                borderRadius: 2,
                fontWeight: 600,
                fontSize: 16,
                textTransform: "none",
                ":hover": {
                  bgcolor: "rgba(255,255,255,0.1)",
                  borderColor: "white",
                  transform: "translateY(-2px)"
                }
              }}
            >
              Plan Route
            </Button>
          </Box>
        </Box>

        {/* Use NavigationScreen if we have a route plan */}
        {isNavigating && routePlan ? (
          <NavigationScreen
            routePlan={routePlan}
            onExit={stopNavigation}
          />
        ) : !isNavigating ? (
          <Box sx={{
            position: "absolute",
            right: 60,
            top: 100,
            zIndex: 1300
          }}>
            <Paper elevation={8} sx={{ p: 3, borderRadius: 3, minWidth: 280 }}>
              {/* Header */}
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 3,
                    bgcolor: "#E3F2FD",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <InfoOutlinedIcon sx={{ color: "#2196F3", fontSize: 24 }} />
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 700, color: "#333" }}>
                  Station Status
                </Typography>
              </Box>

              {/* Stats */}
              <Box sx={{ display: "flex", flexDirection: "column", gap: 3, mb: 4 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Typography variant="h6" sx={{ color: "#666", fontWeight: 500 }}>Available</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, color: "#4CAF50" }}>
                    {availableCount}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Typography variant="h6" sx={{ color: "#666", fontWeight: 500 }}>Total Stations</Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, color: "#333" }}>
                    {totalCount}
                  </Typography>
                </Box>
              </Box>

              {/* Quick Actions */}
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <Button
                  fullWidth
                  startIcon={<RoomIcon />}
                  onClick={() => navigate('/plan')}
                  sx={{
                    justifyContent: "flex-start",
                    textTransform: "none",
                    color: "#666",
                    py: 1.5,
                    fontSize: 16,
                    fontWeight: 500,
                    ":hover": { bgcolor: "#f5f5f5" }
                  }}
                >
                  Plan a Route
                </Button>
                <Button
                  fullWidth
                  startIcon={<MyLocationIcon />}
                  onClick={handleUseMyLocation}
                  sx={{
                    justifyContent: "flex-start",
                    textTransform: "none",
                    color: "#666",
                    py: 1.5,
                    fontSize: 16,
                    fontWeight: 500,
                    ":hover": { bgcolor: "#f5f5f5" }
                  }}
                >
                  Use My Location
                </Button>
              </Box>
            </Paper>
          </Box>
        ) : null}
      </Box>
    </div>
  );
}

// Generate navigation instructions from route
function generateNavigationInstructions(routePlan) {
  if (!routePlan) return [];

  const instructions = [];
  const { origin, destination, stops } = routePlan;

  instructions.push({
    type: "start",
    instruction: `Start from ${origin.name || "origin"}`,
    distance: 0,
    duration: 0,
    icon: <MyLocationIcon />
  });

  stops?.forEach((stop, index) => {
    instructions.push({
      type: "charging_stop",
      instruction: `Charging stop ${index + 1}: ${stop.name}`,
      distance: parseFloat(stop.distance) || 0,
      duration: parseFloat(stop.chargingTime) || 30,
      icon: <EvStationIcon />
    });
  });

  instructions.push({
    type: "end",
    instruction: `Arrive at ${destination.name || "destination"}`,
    distance: 0,
    duration: 0,
    icon: <NavigationIcon />
  });

  return instructions;
}