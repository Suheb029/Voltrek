// src/components/__tests__/AmenitiesDisplay.test.js
/**
 * Feature: charging-station-amenities, Property 5: Empty category hiding
 * For any amenity category with no results, that category should not be displayed in the modal
 * Validates: Requirements 2.4
 * 
 * Feature: charging-station-amenities, Property 8: Loading state management
 * For any data fetching operation (amenities, real-time status), appropriate loading indicators should be displayed until data is loaded or an error occurs
 * Validates: Requirements 2.5, 5.2
 */

import React from 'react';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import fc from 'fast-check';
import AmenitiesDisplay from '../amenities/AmenitiesDisplay';
import * as amenitiesService from '../../services/features/amenitiesService';
import { AMENITY_CATEGORIES } from '../../types/amenities';

// Mock the amenities service
jest.mock('../../services/features/amenitiesService');

describe('AmenitiesDisplay - Property Tests', () => {
  
  beforeEach(() => {
    jest.clearAllMocks();
    cleanup();
  });

  describe('Property 5: Empty category hiding', () => {
    
    test('should not display categories with no amenities', async () => {
      // Test with a specific case that has some amenities
      const stationLocation = { latitude: 22.5, longitude: 77.2 };
      const mockAmenities = [
        {
          id: 'test-restaurant',
          name: 'Test Restaurant',
          category: AMENITY_CATEGORIES.RESTAURANTS,
          distance: 500,
          walkingTime: 6
        }
        // Only restaurants, no other categories
      ];

      // Mock the service to return our test amenities
      amenitiesService.getNearbyAmenities.mockResolvedValue(mockAmenities);
      amenitiesService.groupAmenitiesByCategory.mockReturnValue({
        RESTAURANTS: [mockAmenities[0]]
        // Only restaurants category, others are empty and should be excluded
      });

      render(
        <AmenitiesDisplay 
          stationLocation={stationLocation}
          radius={2000}
        />
      );

      // Wait for loading to complete
      await waitFor(() => {
        expect(screen.queryByTestId('category-skeleton')).not.toBeInTheDocument();
      });

      // Property: Only restaurants category should be displayed
      expect(screen.getByText('Restaurants')).toBeInTheDocument();
      expect(screen.getByText('1 places found')).toBeInTheDocument();

      // Property: Other categories should NOT be displayed
      const otherCategories = ['Hospitals', 'ATMs', 'Supermarkets', 'Convenience', 'Pharmacies', 'Banks'];
      otherCategories.forEach(categoryName => {
        expect(screen.queryByText(categoryName)).not.toBeInTheDocument();
      });
    });

    test('should handle completely empty amenities list', async () => {
      const stationLocation = { latitude: 22.5, longitude: 77.2 };
      
      // Mock empty response
      amenitiesService.getNearbyAmenities.mockResolvedValue([]);
      amenitiesService.groupAmenitiesByCategory.mockReturnValue({});

      render(
        <AmenitiesDisplay 
          stationLocation={stationLocation}
          radius={2000}
        />
      );

      // Wait for loading to complete
      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });

      // Should show "no amenities found" message
      expect(screen.getByText(/no amenities found/i)).toBeInTheDocument();
      
      // Should not show any category buttons
      Object.values(AMENITY_CATEGORIES).forEach(category => {
        expect(screen.queryByText(category.name)).not.toBeInTheDocument();
      });
    });

  });

  describe('Property 8: Loading state management', () => {
    
    test('should display loading indicators during data fetching', async () => {
      const stationLocation = { latitude: 22.5, longitude: 77.2 };
      
      // Mock a delayed response
      let resolvePromise;
      const delayedPromise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      
      amenitiesService.getNearbyAmenities.mockReturnValue(delayedPromise);

      // Render component
      render(
        <AmenitiesDisplay 
          stationLocation={stationLocation}
          radius={2000}
        />
      );

      // Property: Loading indicators should be present immediately
      expect(screen.getAllByText(/NEARBY AMENITIES TO YOUR CHARGING STOP/i)[0]).toBeInTheDocument();
      
      // Should show skeleton loading elements
      const skeletons = screen.getAllByTestId('category-skeleton');
      expect(skeletons.length).toBeGreaterThan(0);

      // Should not show actual content yet
      expect(screen.queryByText(/places found/i)).not.toBeInTheDocument();

      // Resolve the promise with mock data
      const mockAmenities = [
        {
          id: 'test-1',
          name: 'Test Restaurant',
          category: AMENITY_CATEGORIES.RESTAURANTS,
          distance: 500,
          walkingTime: 6
        }
      ];
      
      amenitiesService.groupAmenitiesByCategory.mockReturnValue({
        RESTAURANTS: [mockAmenities[0]]
      });
      
      resolvePromise(mockAmenities);

      // Wait for loading to complete
      await waitFor(() => {
        expect(screen.queryByTestId(/skeleton/i)).not.toBeInTheDocument();
      }, { timeout: 3000 });

      // Property: Loading indicators should be removed after data loads
      expect(screen.queryByTestId('category-skeleton')).not.toBeInTheDocument();
      expect(screen.getByText(/1 places found/i)).toBeInTheDocument();
    }, 8000);

    test('should show error state when data fetching fails', async () => {
      const stationLocation = { latitude: 22.5, longitude: 77.2 };
      const errorMessage = 'Network error occurred';
      
      // Mock error response
      amenitiesService.getNearbyAmenities.mockRejectedValue(new Error(errorMessage));

      render(
        <AmenitiesDisplay 
          stationLocation={stationLocation}
          radius={2000}
        />
      );

      // Wait for error to appear
      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });

      // Property: Error state should be displayed
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
      
      // Should show retry button
      expect(screen.getByTitle(/retry/i)).toBeInTheDocument();
      
      // Should not show loading indicators
      expect(screen.queryByTestId('category-skeleton')).not.toBeInTheDocument();
    });

    test('should handle retry functionality', async () => {
      const stationLocation = { latitude: 22.5, longitude: 77.2 };
      
      // Mock initial error, then success
      amenitiesService.getNearbyAmenities
        .mockRejectedValueOnce(new Error('Initial error'))
        .mockResolvedValueOnce([
          {
            id: 'test-1',
            name: 'Test Restaurant',
            category: AMENITY_CATEGORIES.RESTAURANTS,
            distance: 500
          }
        ]);

      amenitiesService.groupAmenitiesByCategory.mockReturnValue({
        RESTAURANTS: [{
          id: 'test-1',
          name: 'Test Restaurant',
          category: AMENITY_CATEGORIES.RESTAURANTS,
          distance: 500
        }]
      });

      render(
        <AmenitiesDisplay 
          stationLocation={stationLocation}
          radius={2000}
        />
      );

      // Wait for initial error
      await waitFor(() => {
        expect(screen.getByText(/Initial error/i)).toBeInTheDocument();
      });

      // Click retry button
      const retryButton = screen.getByTitle(/retry/i);
      fireEvent.click(retryButton);

      // Wait for success
      await waitFor(() => {
        expect(screen.getByText(/1 places found/i)).toBeInTheDocument();
      });

      // Property: Retry should work and show data
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByText(/restaurants/i)).toBeInTheDocument();
    });

  });

});