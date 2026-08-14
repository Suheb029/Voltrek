// src/components/AmenitiesDisplay.jsx
import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Skeleton,
  Alert,
  Collapse,
  IconButton,
  Divider
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import RefreshIcon from '@mui/icons-material/Refresh';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import AtmIcon from '@mui/icons-material/Atm';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import StoreIcon from '@mui/icons-material/Store';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import StarIcon from '@mui/icons-material/Star';
import { 
  getNearbyAmenities, 
  groupAmenitiesByCategory,
  clearAmenityCache 
} from '../../services/features/amenitiesService';
import { AMENITY_CATEGORIES } from '../../services/data/amenities';

/**
 * AmenitiesDisplay Component
 * Displays nearby amenities categorized by type around a charging station
 */

// Icon mapping for amenity categories
const getAmenityIcon = (iconName, color) => {
  const iconProps = { sx: { fontSize: '1.2rem', color } };
  
  switch (iconName) {
    case 'RestaurantIcon':
      return <RestaurantIcon {...iconProps} />;
    case 'LocalHospitalIcon':
      return <LocalHospitalIcon {...iconProps} />;
    case 'AtmIcon':
      return <AtmIcon {...iconProps} />;
    case 'ShoppingCartIcon':
      return <ShoppingCartIcon {...iconProps} />;
    case 'StoreIcon':
      return <StoreIcon {...iconProps} />;
    case 'LocalPharmacyIcon':
      return <LocalPharmacyIcon {...iconProps} />;
    case 'AccountBalanceIcon':
      return <AccountBalanceIcon {...iconProps} />;
    default:
      return <LocationOnIcon {...iconProps} />;
  }
};

export default function AmenitiesDisplay({ 
  stationLocation, 
  radius = 2000,
  onError = null 
}) {
  const [amenities, setAmenities] = useState([]);
  const [groupedAmenities, setGroupedAmenities] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const [retryCount, setRetryCount] = useState(0);

  // Fetch amenities when component mounts or location changes
  useEffect(() => {
    if (stationLocation?.latitude && stationLocation?.longitude) {
      fetchAmenities();
    }
  }, [stationLocation?.latitude, stationLocation?.longitude, radius]);

  /**
   * Fetch nearby amenities for the station location
   */
  const fetchAmenities = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('Fetching amenities for station:', stationLocation);
      
      const fetchedAmenities = await getNearbyAmenities(
        stationLocation.latitude,
        stationLocation.longitude,
        radius
      );

      setAmenities(fetchedAmenities);
      
      // Group amenities by category
      const grouped = groupAmenitiesByCategory(fetchedAmenities);
      setGroupedAmenities(grouped);

      // Auto-expand categories with amenities (limit to first 3 for better UX)
      const categoriesWithAmenities = Object.keys(grouped);
      setExpandedCategories(new Set(categoriesWithAmenities.slice(0, 3)));

    } catch (err) {
      console.error('Error fetching amenities:', err);
      setError(err.message || 'Failed to load nearby amenities');
      
      // Call error callback if provided
      if (onError) {
        onError(err);
      }
    } finally {
      setLoading(false);
    }
  };

  /**
   * Retry fetching amenities
   */
  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
    fetchAmenities();
  };

  /**
   * Refresh amenities (clear cache and refetch)
   */
  const handleRefresh = () => {
    clearAmenityCache();
    fetchAmenities();
  };

  /**
   * Toggle category expansion
   */
  const toggleCategory = (categoryKey) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryKey)) {
        newSet.delete(categoryKey);
      } else {
        newSet.add(categoryKey);
      }
      return newSet;
    });
  };

  /**
   * Format distance for display
   */
  const formatDistance = (distance) => {
    if (distance < 1000) {
      return `${Math.round(distance)}m`;
    }
    return `${(distance / 1000).toFixed(1)}km`;
  };

  /**
   * Format walking time for display
   */
  const formatWalkingTime = (walkingTime) => {
    if (!walkingTime) return '';
    return walkingTime === 1 ? '1 min walk' : `${walkingTime} min walk`;
  };

  // Show loading state
  if (loading) {
    return (
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#6366F1' }}>
            NEARBY AMENITIES TO YOUR CHARGING STOP
          </Typography>
        </Box>
        
        {/* Loading skeletons for categories */}
        {Object.keys(AMENITY_CATEGORIES).slice(0, 4).map((categoryKey, index) => (
          <Box key={categoryKey} sx={{ mb: 2 }}>
            <Skeleton 
              variant="rectangular" 
              height={40} 
              sx={{ mb: 1, borderRadius: 1 }} 
              data-testid="category-skeleton"
            />
            <Box sx={{ pl: 2 }}>
              {[...Array(3)].map((_, i) => (
                <Skeleton 
                  key={i} 
                  variant="text" 
                  height={32} 
                  sx={{ mb: 0.5 }} 
                  data-testid="amenity-skeleton"
                />
              ))}
            </Box>
          </Box>
        ))}
      </Box>
    );
  }

  // Show error state
  if (error) {
    return (
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#6366F1' }}>
            NEARBY AMENITIES TO YOUR CHARGING STOP
          </Typography>
          <IconButton onClick={handleRetry} size="small" title="Retry">
            <RefreshIcon />
          </IconButton>
        </Box>
        
        <Alert 
          severity="error" 
          action={
            <IconButton onClick={handleRetry} size="small" color="inherit">
              <RefreshIcon />
            </IconButton>
          }
          sx={{ mb: 2 }}
        >
          {error}
          {retryCount > 0 && ` (Attempt ${retryCount + 1})`}
        </Alert>
      </Box>
    );
  }

  // Show empty state
  if (amenities.length === 0) {
    return (
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, color: '#6366F1' }}>
            NEARBY AMENITIES TO YOUR CHARGING STOP
          </Typography>
          <IconButton onClick={handleRefresh} size="small" title="Refresh">
            <RefreshIcon />
          </IconButton>
        </Box>
        
        <Alert severity="info">
          No amenities found within {formatDistance(radius)} of this charging station.
        </Alert>
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, color: '#6366F1', fontSize: '1.1rem' }}>
          NEARBY AMENITIES TO YOUR CHARGING STOP
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="caption" color="text.secondary">
            {amenities.length} places found
          </Typography>
          <IconButton onClick={handleRefresh} size="small" title="Refresh">
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* Categories */}
      {Object.entries(groupedAmenities).map(([categoryKey, categoryAmenities], index) => {
        const category = AMENITY_CATEGORIES[categoryKey];
        const isExpanded = expandedCategories.has(categoryKey);
        
        if (!category || categoryAmenities.length === 0) {
          return null;
        }

        return (
          <Box key={categoryKey} sx={{ mb: 2 }}>
            {/* Category Header */}
            <Box
              onClick={() => toggleCategory(categoryKey)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                p: 1.5,
                bgcolor: category.color + '15', // 15% opacity
                borderRadius: 2,
                cursor: 'pointer',
                border: `1px solid ${category.color}30`,
                '&:hover': {
                  bgcolor: category.color + '25'
                }
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {getAmenityIcon(category.icon, category.color)}
                <Typography 
                  variant="subtitle2" 
                  sx={{ 
                    fontWeight: 600, 
                    color: category.color,
                    textTransform: 'uppercase',
                    fontSize: '0.85rem'
                  }}
                >
                  {category.name}
                </Typography>
                <Chip 
                  label={categoryAmenities.length}
                  size="small"
                  sx={{ 
                    bgcolor: category.color,
                    color: 'white',
                    fontSize: '0.75rem',
                    height: 20,
                    minWidth: 24
                  }}
                />
              </Box>
              
              <IconButton size="small" sx={{ color: category.color }}>
                {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
              </IconButton>
            </Box>

            {/* Category Content */}
            <Collapse in={isExpanded}>
              <Box sx={{ mt: 1 }}>
                <List sx={{ py: 0 }}>
                  {categoryAmenities.slice(0, 8).map((amenity, amenityIndex) => (
                    <React.Fragment key={amenity.id}>
                      <ListItem 
                        sx={{ 
                          py: 1,
                          px: 2,
                          '&:hover': { bgcolor: '#f8f9fa' }
                        }}
                      >
                        <ListItemIcon sx={{ minWidth: 32 }}>
                          <LocationOnIcon 
                            sx={{ 
                              fontSize: 16, 
                              color: category.color 
                            }} 
                          />
                        </ListItemIcon>
                        
                        <ListItemText
                          primary={
                            <Typography 
                              variant="body2" 
                              sx={{ 
                                fontWeight: 500,
                                fontSize: '0.9rem',
                                color: '#333'
                              }}
                            >
                              {amenity.name}
                            </Typography>
                          }
                          secondary={
                            <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                              <Typography 
                                variant="caption" 
                                sx={{ 
                                  color: category.color,
                                  fontWeight: 500,
                                  fontSize: '0.75rem'
                                }}
                              >
                                {formatDistance(amenity.distance)}
                              </Typography>
                              {amenity.walkingTime && (
                                <>
                                  <Typography variant="caption" color="text.secondary">
                                    •
                                  </Typography>
                                  <Typography 
                                    variant="caption" 
                                    color="text.secondary"
                                    sx={{ fontSize: '0.75rem' }}
                                  >
                                    {formatWalkingTime(amenity.walkingTime)}
                                  </Typography>
                                </>
                              )}
                              {amenity.rating && (
                                <>
                                  <Typography variant="caption" color="text.secondary">
                                    •
                                  </Typography>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    <StarIcon sx={{ fontSize: '0.75rem', color: '#FFD700' }} />
                                    <Typography 
                                      variant="caption" 
                                      color="text.secondary"
                                      sx={{ fontSize: '0.75rem' }}
                                    >
                                      {amenity.rating}
                                    </Typography>
                                  </Box>
                                </>
                              )}
                            </Box>
                          }
                        />
                      </ListItem>
                      
                      {amenityIndex < categoryAmenities.slice(0, 8).length - 1 && (
                        <Divider variant="inset" component="li" />
                      )}
                    </React.Fragment>
                  ))}
                  
                  {categoryAmenities.length > 8 && (
                    <ListItem sx={{ py: 1, px: 2 }}>
                      <ListItemText>
                        <Typography 
                          variant="caption" 
                          color="text.secondary"
                          sx={{ fontStyle: 'italic' }}
                        >
                          +{categoryAmenities.length - 8} more {category.name.toLowerCase()}
                        </Typography>
                      </ListItemText>
                    </ListItem>
                  )}
                </List>
              </Box>
            </Collapse>
          </Box>
        );
      })}

      {/* Footer info */}
      <Box sx={{ mt: 2, p: 1, bgcolor: '#f8f9fa', borderRadius: 1 }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
          Showing amenities within {formatDistance(radius)} • Walking times are estimated
        </Typography>
      </Box>
    </Box>
  );
}
