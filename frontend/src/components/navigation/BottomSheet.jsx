// src/components/navigation/BottomSheet.jsx
import React, { useState, useRef } from 'react';
import { Box, Typography, Chip, IconButton, Divider } from '@mui/material';
import {
  ExpandLess as ExpandLessIcon,
  ExpandMore as ExpandMoreIcon,
  EvStation as EvStationIcon,
  BatteryChargingFull as BatteryIcon,
  AccessTime as TimeIcon,
  Navigation as NavigationIcon,
  Restaurant as RestaurantIcon,
  Hotel as HotelIcon,
  LocalHospital as HospitalIcon,
  Atm as AtmIcon,
  ShoppingCart as ShoppingIcon,
  Coffee as CoffeeIcon,
  Star as StarIcon
} from '@mui/icons-material';

export default function BottomSheet({
  isExpanded,
  onToggle,
  currentChargingStop,
  batteryLevel,
  remainingRange,
  arrivalBattery,
  eta,
  chargingDuration,
  nearbyAmenities,
  onAmenityClick
}) {
  const [activeTab, setActiveTab] = useState('charging');

  const getBatteryColor = (level) => {
    if (level > 50) return '#4CAF50';
    if (level > 20) return '#FF9800';
    return '#f44336';
  };

  const getAmenityIcon = (category) => {
    switch (category) {
      case 'restaurants': return <RestaurantIcon />;
      case 'hotels': return <HotelIcon />;
      case 'hospitals': return <HospitalIcon />;
      case 'atms': return <AtmIcon />;
      case 'shopping': return <ShoppingIcon />;
      case 'cafes': return <CoffeeIcon />;
      default: return <NavigationIcon />;
    }
  };

  return (
    <Box
      sx={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        bgcolor: 'white',
        borderTopLeftRadius: 4,
        borderTopRightRadius: 4,
        boxShadow: '0 -4px 20px rgba(0,0,0,0.15)',
        maxHeight: isExpanded ? '70vh' : '280px',
        transition: 'max-height 0.3s ease',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 1300
      }}
    >
      {/* Drag Handle */}
      <Box
        onClick={onToggle}
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          py: 1.5,
          cursor: 'pointer',
          borderBottom: '1px solid #e0e0e0'
        }}
      >
        <Box
          sx={{
            width: 40,
            height: 4,
            bgcolor: '#ccc',
            borderRadius: 2
          }}
        />
        <IconButton
          size="small"
          sx={{ position: 'absolute', right: 16 }}
        >
          {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        </IconButton>
      </Box>

      {!isExpanded ? (
        /* Collapsed View - Next Charging Stop */
        <Box sx={{ p: 2 }}>
          {currentChargingStop ? (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    bgcolor: '#E3F2FD',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <EvStationIcon sx={{ color: '#2196F3', fontSize: 28 }} />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    {currentChargingStop.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {currentChargingStop.distance} km • {currentChargingStop.chargingTime}
                  </Typography>
                </Box>
                <Chip
                  icon={<BatteryIcon />}
                  label={`${batteryLevel}%`}
                  sx={{
                    bgcolor: getBatteryColor(batteryLevel),
                    color: 'white',
                    fontWeight: 600
                  }}
                />
              </Box>

              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Remaining Range
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {remainingRange} km
                  </Typography>
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    ETA
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {eta}
                  </Typography>
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Arrival Battery
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: getBatteryColor(arrivalBattery) }}>
                    {arrivalBattery}%
                  </Typography>
                </Box>
              </Box>
            </>
          ) : (
            <Box sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="body2" color="text.secondary">
                No charging stops needed
              </Typography>
            </Box>
          )}
        </Box>
      ) : (
        /* Expanded View */
        <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
          {/* Tabs */}
          <Box sx={{ display: 'flex', gap: 1, mb: 2, borderBottom: '1px solid #e0e0e0' }}>
            <Chip
              label="Charging"
              onClick={() => setActiveTab('charging')}
              sx={{
                bgcolor: activeTab === 'charging' ? '#2196F3' : 'transparent',
                color: activeTab === 'charging' ? 'white' : '#666',
                '&:hover': { bgcolor: activeTab === 'charging' ? '#1976D2' : '#f5f5f5' }
              }}
            />
            <Chip
              label="Amenities"
              onClick={() => setActiveTab('amenities')}
              sx={{
                bgcolor: activeTab === 'amenities' ? '#2196F3' : 'transparent',
                color: activeTab === 'amenities' ? 'white' : '#666',
                '&:hover': { bgcolor: activeTab === 'amenities' ? '#1976D2' : '#f5f5f5' }
              }}
            />
          </Box>

          {activeTab === 'charging' && currentChargingStop ? (
            /* Charging Station Details */
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    bgcolor: '#E8F5E9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <EvStationIcon sx={{ fontSize: 36, color: '#4CAF50' }} />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                    {currentChargingStop.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {currentChargingStop.location}
                  </Typography>
                </Box>
              </Box>

              {/* Charging Stats */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 3 }}>
                <Box sx={{ bgcolor: '#f5f5f5', p: 2, borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    Charging Time
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {chargingDuration}
                  </Typography>
                </Box>
                <Box sx={{ bgcolor: '#f5f5f5', p: 2, borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    Power
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {currentChargingStop.power || '50'} kW
                  </Typography>
                </Box>
                <Box sx={{ bgcolor: '#f5f5f5', p: 2, borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    Connectors
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>
                    {currentChargingStop.connectors || 4}
                  </Typography>
                </Box>
                <Box sx={{ bgcolor: '#f5f5f5', p: 2, borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    After Charging
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 600, color: '#4CAF50' }}>
                    {arrivalBattery}% battery
                  </Typography>
                </Box>
              </Box>

              {/* Battery Progress */}
              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Battery Level
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>
                    {batteryLevel}% → {arrivalBattery}%
                  </Typography>
                </Box>
                <Box
                  sx={{
                    height: 8,
                    bgcolor: '#e0e0e0',
                    borderRadius: 4,
                    overflow: 'hidden'
                  }}
                >
                  <Box
                    sx={{
                      height: '100%',
                      width: `${arrivalBattery}%`,
                      bgcolor: getBatteryColor(arrivalBattery),
                      transition: 'width 0.3s ease'
                    }}
                  />
                </Box>
              </Box>

              {/* Action Button */}
              <Box
                sx={{
                  bgcolor: '#4CAF50',
                  color: 'white',
                  p: 2,
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1,
                  cursor: 'pointer',
                  '&:hover': { bgcolor: '#45a049' }
                }}
              >
                <NavigationIcon />
                <Typography sx={{ fontWeight: 600 }}>
                  Navigate to Charging Station
                </Typography>
              </Box>
            </Box>
          ) : (
            /* Amenities List */
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2, color: '#666' }}>
                Nearby Places
              </Typography>
              {nearbyAmenities && nearbyAmenities.length > 0 ? (
                nearbyAmenities.slice(0, 8).map((amenity, index) => (
                  <Box
                    key={index}
                    onClick={() => onAmenityClick && onAmenityClick(amenity)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                      p: 1.5,
                      mb: 1,
                      bgcolor: '#f8f9fa',
                      borderRadius: 2,
                      cursor: 'pointer',
                      '&:hover': { bgcolor: '#f5f5f5' }
                    }}
                  >
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        bgcolor: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#666'
                      }}
                    >
                      {getAmenityIcon(amenity.category)}
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500, mb: 0.25 }}>
                        {amenity.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {Math.round(amenity.distance)}m away
                      </Typography>
                    </Box>
                    {amenity.rating > 0 && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <StarIcon sx={{ fontSize: 16, color: '#ff9800' }} />
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>
                          {amenity.rating}
                        </Typography>
                      </Box>
                    )}
                    <Chip
                      label={amenity.isOpen ? 'Open' : 'Closed'}
                      size="small"
                      sx={{
                        bgcolor: amenity.isOpen ? '#E8F5E9' : '#ffebee',
                        color: amenity.isOpen ? '#4CAF50' : '#f44336',
                        fontSize: 11
                      }}
                    />
                  </Box>
                ))
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                  No nearby amenities found
                </Typography>
              )}
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}