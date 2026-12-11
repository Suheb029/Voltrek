// src/components/__tests__/StationDetailsModal.test.js
/**
 * Feature: charging-station-amenities, Property 1: Modal display completeness
 * For any charging station, when the modal opens, it should display all required information including station name, location, availability status, total connectors, and available connectors
 * Validates: Requirements 1.1, 1.2, 1.3
 * 
 * Feature: charging-station-amenities, Property 6: Navigation functionality
 * For any charging station, clicking the navigate button should call the navigation service with the correct station coordinates and address
 * Validates: Requirements 4.2, 4.3
 * 
 * Feature: charging-station-amenities, Property 10: Modal interaction completeness
 * For any open modal, users should be able to close it and return to the route planning view
 * Validates: Requirements 4.5
 */

import React from 'react';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import fc from 'fast-check';
import StationDetailsModal from '../station/StationDetailsModal';
import * as navigationService from '../../services/features/navigationService';
import * as realTimeStatusService from '../../services/features/realTimeStatusService';
import * as amenitiesService from '../../services/features/amenitiesService';

// Mock all services
jest.mock('../../services/features/navigationService');
jest.mock('../../services/features/realTimeStatusService');
jest.mock('../../services/features/amenitiesService');
jest.mock('../amenities/AmenitiesDisplay', () => {
  return function MockAmenitiesDisplay({ stationLocation, onError }) {
    return (
      <div data-testid="amenities-display">
        <div>Amenities for {stationLocation.latitude}, {stationLocation.longitude}</div>
      </div>
    );
  };
});
jest.mock('../status/RealTimeStatusDisplay', () => {
  return function MockRealTimeStatusDisplay({ stationId, onStatusUpdate }) {
    const { useEffect } = require('react');
    
    // Simulate status update
    useEffect(() => {
      if (onStatusUpdate) {
        onStatusUpdate({
          totalConnectors: 2,
          availableConnectors: 1,
          lastUpdated: new Date()
        });
      }
    }, [onStatusUpdate]);

    return (
      <div data-testid="realtime-status-display">
        <div>Real-time status for station {stationId}</div>
      </div>
    );
  };
});

describe('StationDetailsModal - Property Tests', () => {
  
  beforeEach(() => {
    jest.clearAllMocks();
    cleanup();
    
    // Setup default mocks
    navigationService.navigateToStation.mockResolvedValue(true);
    navigationService.copyToClipboard.mockResolvedValue(true);
    realTimeStatusService.getStationStatus.mockResolvedValue({
      totalConnectors: 2,
      availableConnectors: 1,
      lastUpdated: new Date()
    });
    amenitiesService.getNearbyAmenities.mockResolvedValue([]);
  });

  describe('Property 1: Modal display completeness', () => {
    
    test('should display all required station information when modal opens', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate station data
          fc.record({
            ID: fc.string({ minLength: 1, maxLength: 20 }),
            AddressInfo: fc.record({
              Title: fc.string({ minLength: 1, maxLength: 50 }),
              AddressLine1: fc.string({ minLength: 1, maxLength: 100 }),
              Town: fc.string({ minLength: 1, maxLength: 50 }),
              StateOrProvince: fc.string({ minLength: 1, maxLength: 50 }),
              Country: fc.record({
                Title: fc.string({ minLength: 1, maxLength: 50 })
              }),
              Latitude: fc.float({ min: -90, max: 90 }),
              Longitude: fc.float({ min: -180, max: 180 })
            }),
            OperatorInfo: fc.option(fc.record({
              Title: fc.string({ minLength: 1, maxLength: 50 })
            })),
            connectors: fc.array(
              fc.record({
                ConnectionType: fc.record({
                  Title: fc.string({ minLength: 1, maxLength: 30 })
                }),
                PowerKW: fc.integer({ min: 7, max: 350 }),
                CurrentType: fc.record({
                  Title: fc.constantFrom('AC', 'DC')
                })
              }),
              { minLength: 1, maxLength: 4 }
            ),
            ocpp: fc.option(fc.record({
              ocppVersion: fc.constantFrom('1.6', '2.0', '2.0.1')
            })),
            UsageCost: fc.option(fc.string({ minLength: 1, maxLength: 100 }))
          }),
          async (station) => {
            const mockOnClose = jest.fn();

            render(
              <StationDetailsModal 
                station={station}
                open={true}
                onClose={mockOnClose}
              />
            );

            // Wait for modal to render
            await waitFor(() => {
              expect(screen.getByRole('dialog')).toBeInTheDocument();
            });

            // Property: Station name should be displayed
            expect(screen.getByText(station.AddressInfo.Title)).toBeInTheDocument();

            // Property: Location information should be displayed
            expect(screen.getByText(new RegExp(station.AddressInfo.AddressLine1, 'i'))).toBeInTheDocument();
            expect(screen.getByText(new RegExp(station.AddressInfo.Town, 'i'))).toBeInTheDocument();
            expect(screen.getByText(new RegExp(station.AddressInfo.StateOrProvince, 'i'))).toBeInTheDocument();
            expect(screen.getByText(station.AddressInfo.Country.Title)).toBeInTheDocument();

            // Property: Navigation button should be present
            expect(screen.getByText('Navigate to Station')).toBeInTheDocument();

            // Property: OCPP information should be displayed
            expect(screen.getByText('OCPP Protocol Information')).toBeInTheDocument();
            expect(screen.getByText(`Station ID: ${station.ID}`)).toBeInTheDocument();

            // Property: Connector information should be displayed
            expect(screen.getByText(`Connector Specifications (${station.connectors.length})`)).toBeInTheDocument();
            
            // Check each connector is displayed
            station.connectors.forEach((connector, index) => {
              expect(screen.getByText(`Connector ${index + 1}`)).toBeInTheDocument();
              if (connector.PowerKW) {
                expect(screen.getByText(`${connector.PowerKW} kW`)).toBeInTheDocument();
              }
              if (connector.ConnectionType?.Title) {
                expect(screen.getByText(connector.ConnectionType.Title)).toBeInTheDocument();
              }
            });

            // Property: Operator info should be displayed if present
            if (station.OperatorInfo) {
              expect(screen.getByText('Operator')).toBeInTheDocument();
              expect(screen.getByText(station.OperatorInfo.Title)).toBeInTheDocument();
            }

            // Property: Usage cost should be displayed if present
            if (station.UsageCost) {
              expect(screen.getByText('Usage Cost')).toBeInTheDocument();
              expect(screen.getByText(station.UsageCost)).toBeInTheDocument();
            }

            // Property: Real-time status display should be present
            expect(screen.getByTestId('realtime-status-display')).toBeInTheDocument();

            // Property: Amenities display should be present
            expect(screen.getByTestId('amenities-display')).toBeInTheDocument();
          }
        ),
        { numRuns: 10, timeout: 8000 }
      );
    }, 12000);

    test('should handle missing optional station data gracefully', async () => {
      const minimalStation = {
        ID: 'test-station',
        AddressInfo: {
          Title: 'Test Station',
          AddressLine1: '123 Test St',
          Town: 'Test City',
          StateOrProvince: 'Test State',
          Country: { Title: 'Test Country' },
          Latitude: 40.7128,
          Longitude: -74.0060
        },
        connectors: [{
          ConnectionType: { Title: 'Type 2' },
          PowerKW: 22
        }]
      };

      const mockOnClose = jest.fn();

      render(
        <StationDetailsModal 
          station={minimalStation}
          open={true}
          onClose={mockOnClose}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Property: Should display basic information even with minimal data
      expect(screen.getByText('Test Station')).toBeInTheDocument();
      expect(screen.getByText(/123 Test St/)).toBeInTheDocument();
      expect(screen.getByText('Navigate to Station')).toBeInTheDocument();
      expect(screen.getByText('OCPP Protocol Information')).toBeInTheDocument();
      expect(screen.getByText('Station ID: test-station')).toBeInTheDocument();

      // Property: Should not show operator section when not present
      expect(screen.queryByText('Operator')).not.toBeInTheDocument();

      // Property: Should not show usage cost when not present
      expect(screen.queryByText('Usage Cost')).not.toBeInTheDocument();
    });

  });

  describe('Property 6: Navigation functionality', () => {
    
    test('should call navigation service with correct station coordinates and address', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate station data with valid coordinates
          fc.record({
            ID: fc.string({ minLength: 1, maxLength: 20 }),
            AddressInfo: fc.record({
              Title: fc.string({ minLength: 1, maxLength: 50 }),
              AddressLine1: fc.string({ minLength: 1, maxLength: 100 }),
              Town: fc.string({ minLength: 1, maxLength: 50 }),
              StateOrProvince: fc.string({ minLength: 1, maxLength: 50 }),
              Country: fc.record({
                Title: fc.string({ minLength: 1, maxLength: 50 })
              }),
              Latitude: fc.float({ min: -89, max: 89 }),
              Longitude: fc.float({ min: -179, max: 179 })
            }),
            connectors: fc.array(
              fc.record({
                ConnectionType: fc.record({
                  Title: fc.constantFrom('Type 2', 'CCS', 'CHAdeMO')
                }),
                PowerKW: fc.integer({ min: 7, max: 350 })
              }),
              { minLength: 1, maxLength: 2 }
            )
          }),
          async (station) => {
            const mockOnClose = jest.fn();

            render(
              <StationDetailsModal 
                station={station}
                open={true}
                onClose={mockOnClose}
              />
            );

            await waitFor(() => {
              expect(screen.getByRole('dialog')).toBeInTheDocument();
            });

            // Property: Navigation button should be present and enabled for stations with coordinates
            const navButton = screen.getByText('Navigate to Station');
            expect(navButton).toBeInTheDocument();
            expect(navButton).not.toBeDisabled();

            // Property: Clicking navigation should call navigation service with correct data
            fireEvent.click(navButton);

            await waitFor(() => {
              expect(navigationService.navigateToStation).toHaveBeenCalledWith(
                expect.objectContaining({
                  ID: station.ID,
                  location: expect.objectContaining({
                    latitude: station.AddressInfo.Latitude,
                    longitude: station.AddressInfo.Longitude,
                    address: expect.stringContaining(station.AddressInfo.AddressLine1),
                    name: station.AddressInfo.Title
                  })
                })
              );
            });

            // Property: Navigation service should be called exactly once per click
            expect(navigationService.navigateToStation).toHaveBeenCalledTimes(1);
          }
        ),
        { numRuns: 5, timeout: 8000 }
      );
    }, 10000);

    test('should handle navigation success and show confirmation', async () => {
      // Mock successful navigation
      navigationService.navigateToStation.mockResolvedValue(true);

      const testStation = {
        ID: 'success-test-station',
        AddressInfo: {
          Title: 'Success Test Station',
          AddressLine1: '123 Success Ave',
          Town: 'Success City',
          StateOrProvince: 'Success State',
          Country: { Title: 'Success Country' },
          Latitude: 40.7589,
          Longitude: -73.9851
        },
        connectors: [{
          ConnectionType: { Title: 'Type 2' },
          PowerKW: 22
        }]
      };

      const mockOnClose = jest.fn();

      render(
        <StationDetailsModal 
          station={testStation}
          open={true}
          onClose={mockOnClose}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      const navButton = screen.getByText('Navigate to Station');
      fireEvent.click(navButton);

      // Property: Should show success message when navigation succeeds
      await waitFor(() => {
        expect(screen.getByText('Opening navigation app...')).toBeInTheDocument();
      });

      // Property: Should call navigation service with enhanced station object
      expect(navigationService.navigateToStation).toHaveBeenCalledWith(
        expect.objectContaining({
          ID: 'success-test-station',
          location: expect.objectContaining({
            latitude: 40.7589,
            longitude: -73.9851,
            address: '123 Success Ave, Success City, Success State',
            name: 'Success Test Station'
          })
        })
      );
    });

    test('should handle navigation failure with coordinate fallback', async () => {
      // Mock navigation failure and successful clipboard copy
      navigationService.navigateToStation.mockRejectedValue(new Error('Navigation service unavailable'));
      navigationService.copyToClipboard.mockResolvedValue(true);

      const testStation = {
        ID: 'fallback-test-station',
        AddressInfo: {
          Title: 'Fallback Test Station',
          AddressLine1: '456 Fallback Rd',
          Town: 'Fallback Town',
          StateOrProvince: 'Fallback State',
          Country: { Title: 'Fallback Country' },
          Latitude: 51.5074,
          Longitude: -0.1278
        },
        connectors: [{
          ConnectionType: { Title: 'CCS' },
          PowerKW: 50
        }]
      };

      const mockOnClose = jest.fn();

      render(
        <StationDetailsModal 
          station={testStation}
          open={true}
          onClose={mockOnClose}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      const navButton = screen.getByText('Navigate to Station');
      fireEvent.click(navButton);

      // Property: Should attempt navigation first
      await waitFor(() => {
        expect(navigationService.navigateToStation).toHaveBeenCalledTimes(1);
      });

      // Property: Should copy coordinates as fallback when navigation fails
      await waitFor(() => {
        expect(navigationService.copyToClipboard).toHaveBeenCalledWith('51.5074, -0.1278');
      });

      // Property: Should show fallback message
      await waitFor(() => {
        expect(screen.getByText('Navigation failed. Coordinates copied to clipboard.')).toBeInTheDocument();
      });
    });

  });

  describe('Property 10: Modal interaction completeness', () => {
    
    test('should allow users to close modal and return to route planning', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            ID: fc.string({ minLength: 1, maxLength: 20 }),
            AddressInfo: fc.record({
              Title: fc.string({ minLength: 1, maxLength: 50 }),
              AddressLine1: fc.string({ minLength: 1, maxLength: 100 }),
              Town: fc.string({ minLength: 1, maxLength: 50 }),
              StateOrProvince: fc.string({ minLength: 1, maxLength: 50 }),
              Country: fc.record({
                Title: fc.string({ minLength: 1, maxLength: 50 })
              }),
              Latitude: fc.float({ min: -90, max: 90 }),
              Longitude: fc.float({ min: -180, max: 180 })
            }),
            connectors: fc.array(
              fc.record({
                ConnectionType: fc.record({
                  Title: fc.string({ minLength: 1, maxLength: 30 })
                }),
                PowerKW: fc.integer({ min: 7, max: 350 })
              }),
              { minLength: 1, maxLength: 2 }
            )
          }),
          async (station) => {
            const mockOnClose = jest.fn();

            render(
              <StationDetailsModal 
                station={station}
                open={true}
                onClose={mockOnClose}
              />
            );

            await waitFor(() => {
              expect(screen.getByRole('dialog')).toBeInTheDocument();
            });

            // Property: Close button should be present and clickable
            const closeButton = screen.getByRole('button', { name: /close/i });
            expect(closeButton).toBeInTheDocument();

            // Property: Clicking close button should call onClose
            fireEvent.click(closeButton);
            expect(mockOnClose).toHaveBeenCalledTimes(1);

            // Property: Modal should also close when clicking outside (handled by MUI Dialog)
            // This is tested by ensuring the onClose prop is properly passed
            expect(mockOnClose).toHaveBeenCalled();
          }
        ),
        { numRuns: 5, timeout: 8000 }
      );
    }, 10000);

    test('should handle navigation button interaction', async () => {
      const testStation = {
        ID: 'nav-test-station',
        AddressInfo: {
          Title: 'Navigation Test Station',
          AddressLine1: '456 Nav St',
          Town: 'Nav City',
          StateOrProvince: 'Nav State',
          Country: { Title: 'Nav Country' },
          Latitude: 37.7749,
          Longitude: -122.4194
        },
        connectors: [{
          ConnectionType: { Title: 'CCS' },
          PowerKW: 50
        }]
      };

      const mockOnClose = jest.fn();

      render(
        <StationDetailsModal 
          station={testStation}
          open={true}
          onClose={mockOnClose}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Property: Navigation button should be present and clickable
      const navButton = screen.getByText('Navigate to Station');
      expect(navButton).toBeInTheDocument();
      expect(navButton).not.toBeDisabled();

      // Property: Clicking navigation button should call navigation service
      fireEvent.click(navButton);

      await waitFor(() => {
        expect(navigationService.navigateToStation).toHaveBeenCalledWith(
          expect.objectContaining({
            ID: 'nav-test-station',
            location: expect.objectContaining({
              latitude: 37.7749,
              longitude: -122.4194,
              name: 'Navigation Test Station'
            })
          })
        );
      });
    });

    test('should handle navigation errors gracefully', async () => {
      // Mock navigation failure
      navigationService.navigateToStation.mockRejectedValue(new Error('Navigation app not available'));

      const testStation = {
        ID: 'error-test-station',
        AddressInfo: {
          Title: 'Error Test Station',
          AddressLine1: '789 Error St',
          Town: 'Error City',
          StateOrProvince: 'Error State',
          Country: { Title: 'Error Country' },
          Latitude: 34.0522,
          Longitude: -118.2437
        },
        connectors: [{
          ConnectionType: { Title: 'Type 2' },
          PowerKW: 22
        }]
      };

      const mockOnClose = jest.fn();

      render(
        <StationDetailsModal 
          station={testStation}
          open={true}
          onClose={mockOnClose}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      const navButton = screen.getByText('Navigate to Station');
      fireEvent.click(navButton);

      // Property: Should show error message when navigation fails
      await waitFor(() => {
        expect(screen.getByText(/Navigation failed/)).toBeInTheDocument();
      });

      // Property: Should attempt to copy coordinates as fallback
      expect(navigationService.copyToClipboard).toHaveBeenCalledWith('34.0522, -118.2437');
    });

  });

  describe('Error handling and edge cases', () => {
    
    test('should not render when station is null', () => {
      const mockOnClose = jest.fn();

      const { container } = render(
        <StationDetailsModal 
          station={null}
          open={true}
          onClose={mockOnClose}
        />
      );

      // Property: Should not render anything when station is null
      expect(container.firstChild).toBeNull();
    });

    test('should not render when station is undefined', () => {
      const mockOnClose = jest.fn();

      const { container } = render(
        <StationDetailsModal 
          station={undefined}
          open={true}
          onClose={mockOnClose}
        />
      );

      // Property: Should not render anything when station is undefined
      expect(container.firstChild).toBeNull();
    });

    test('should handle missing coordinates gracefully', async () => {
      const stationWithoutCoords = {
        ID: 'no-coords-station',
        AddressInfo: {
          Title: 'No Coordinates Station',
          AddressLine1: '999 No Coords St',
          Town: 'No Coords City',
          StateOrProvince: 'No Coords State',
          Country: { Title: 'No Coords Country' }
          // Missing Latitude and Longitude
        },
        connectors: [{
          ConnectionType: { Title: 'Type 2' },
          PowerKW: 22
        }]
      };

      const mockOnClose = jest.fn();

      render(
        <StationDetailsModal 
          station={stationWithoutCoords}
          open={true}
          onClose={mockOnClose}
        />
      );

      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });

      // Property: Navigation button should be disabled when coordinates are missing
      const navButton = screen.getByText('Navigate to Station');
      expect(navButton).toBeDisabled();

      // Property: Should still display other station information
      expect(screen.getByText('No Coordinates Station')).toBeInTheDocument();
      expect(screen.getByText(/999 No Coords St/)).toBeInTheDocument();
    });

  });

});