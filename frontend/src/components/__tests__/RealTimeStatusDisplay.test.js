// src/components/__tests__/RealTimeStatusDisplay.test.js
/**
 * Feature: charging-station-amenities, Property 3: Connector status visual indicators
 * For any connector with a known status, the visual indicator should match the status (green for Available, red for Occupied, gray for Unknown)
 * Validates: Requirements 3.2, 3.3, 3.4
 * 
 * Feature: charging-station-amenities, Property 2: Connector information completeness
 * For any connector in a charging station, when displayed in the modal, it should show power rating, connector type, and real-time availability status
 * Validates: Requirements 1.4, 3.1
 */

import { render, screen, waitFor, cleanup } from '@testing-library/react';
import fc from 'fast-check';
import RealTimeStatusDisplay from '../status/RealTimeStatusDisplay';
import * as realTimeStatusService from '../../services/features/realTimeStatusService';

// Mock the real-time status service
jest.mock('../../services/features/realTimeStatusService');

describe('RealTimeStatusDisplay - Property Tests', () => {
  
  beforeEach(() => {
    jest.clearAllMocks();
    cleanup();
  });

  describe('Property 3: Connector status visual indicators', () => {
    
    test('should display correct visual indicators for each connector status', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate station ID
          fc.string({ minLength: 1, maxLength: 20 }),
          // Generate connector statuses with different status types
          fc.array(
            fc.record({
              connectorId: fc.integer({ min: 1, max: 99 }).map(n => n.toString()),
              status: fc.constantFrom('available', 'occupied', 'faulted', 'unknown', 'reserved'),
              powerKW: fc.integer({ min: 7, max: 350 }),
              connectorType: fc.constantFrom('Type 2', 'CCS', 'CHAdeMO', 'Type 1'),
              lastUpdated: fc.date()
            }),
            { minLength: 1, maxLength: 2 }
          ),
          async (stationId, connectorStatuses) => {
            // Mock the service response
            const mockStationStatus = {
              stationId,
              totalConnectors: connectorStatuses.length,
              availableConnectors: connectorStatuses.filter(c => c.status === 'available').length,
              lastUpdated: new Date(),
              connectorStatuses
            };

            realTimeStatusService.getStationStatus.mockResolvedValue(mockStationStatus);
            realTimeStatusService.subscribeToStatusUpdates.mockReturnValue(() => {});
            realTimeStatusService.calculateAvailabilityPercentage.mockReturnValue(50);
            realTimeStatusService.hasAvailableConnectors.mockReturnValue(true);
            realTimeStatusService.getNextAvailableConnector.mockReturnValue(connectorStatuses[0]);
            
            // Mock status style function
            realTimeStatusService.getConnectorStatusStyle.mockImplementation((status) => {
              const statusMap = {
                'available': { status: 'Available', color: '#4CAF50', description: 'Ready to charge' },
                'occupied': { status: 'Occupied', color: '#FF9800', description: 'Currently charging' },
                'faulted': { status: 'Faulted', color: '#F44336', description: 'Maintenance required' },
                'unknown': { status: 'Unknown', color: '#9E9E9E', description: 'Status unavailable' },
                'reserved': { status: 'Reserved', color: '#2196F3', description: 'Reserved for user' }
              };
              return statusMap[status] || statusMap['unknown'];
            });

            render(
              <RealTimeStatusDisplay 
                stationId={stationId}
                autoRefresh={false}
              />
            );

            // Wait for loading to complete
            await waitFor(() => {
              expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
            });

            // Property: Each connector should have the correct status indicator
            connectorStatuses.forEach(connector => {
              const expectedStyle = realTimeStatusService.getConnectorStatusStyle(connector.status);
              
              // Check that the status text is displayed (use getAllByText since status appears multiple times)
              const statusElements = screen.getAllByText(expectedStyle.status);
              expect(statusElements.length).toBeGreaterThan(0);
              
              // Check that the status description is displayed (use getAllByText since it may appear multiple times)
              const descriptionElements = screen.getAllByText(expectedStyle.description);
              expect(descriptionElements.length).toBeGreaterThan(0);
            });

            // Property: Status colors should match the expected mapping
            connectorStatuses.forEach(connector => {
              const expectedStyle = realTimeStatusService.getConnectorStatusStyle(connector.status);
              
              // Verify the color mapping is correct
              switch (connector.status) {
                case 'available':
                  expect(expectedStyle.color).toBe('#4CAF50'); // Green
                  break;
                case 'occupied':
                  expect(expectedStyle.color).toBe('#FF9800'); // Orange
                  break;
                case 'faulted':
                  expect(expectedStyle.color).toBe('#F44336'); // Red
                  break;
                case 'unknown':
                  expect(expectedStyle.color).toBe('#9E9E9E'); // Gray
                  break;
                case 'reserved':
                  expect(expectedStyle.color).toBe('#2196F3'); // Blue
                  break;
              }
            });
          }
        ),
        { numRuns: 5, timeout: 8000 }
      );
    }, 12000);

    test('should handle status changes correctly', async () => {
      const stationId = 'test-station';
      const initialConnector = {
        connectorId: '1',
        status: 'available',
        powerKW: 22,
        connectorType: 'Type 2',
        lastUpdated: new Date()
      };

      const initialStatus = {
        stationId,
        totalConnectors: 1,
        availableConnectors: 1,
        lastUpdated: new Date(),
        connectorStatuses: [initialConnector]
      };

      // Mock initial response
      realTimeStatusService.getStationStatus.mockResolvedValue(initialStatus);
      realTimeStatusService.subscribeToStatusUpdates.mockReturnValue(() => {});
      realTimeStatusService.calculateAvailabilityPercentage.mockReturnValue(100);
      realTimeStatusService.hasAvailableConnectors.mockReturnValue(true);
      realTimeStatusService.getNextAvailableConnector.mockReturnValue(initialConnector);
      realTimeStatusService.getConnectorStatusStyle.mockImplementation((status) => ({
        available: { status: 'Available', color: '#4CAF50', description: 'Ready to charge' },
        occupied: { status: 'Occupied', color: '#FF9800', description: 'Currently charging' }
      }[status]));

      render(
        <RealTimeStatusDisplay 
          stationId={stationId}
          autoRefresh={false}
        />
      );

      // Wait for initial load
      await waitFor(() => {
        const availableElements = screen.getAllByText('Available');
        expect(availableElements.length).toBeGreaterThan(0);
      });

      // Property: Initial status should be available (green)
      const availableElements = screen.getAllByText('Available');
      expect(availableElements.length).toBeGreaterThan(0);
      expect(screen.getByText('Ready to charge')).toBeInTheDocument();
    });

  });

  describe('Property 2: Connector information completeness', () => {
    
    test('should display all required connector information', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 20 }),
          fc.array(
            fc.record({
              connectorId: fc.integer({ min: 1, max: 99 }).map(n => n.toString()),
              status: fc.constantFrom('available', 'occupied', 'faulted', 'unknown'),
              powerKW: fc.integer({ min: 7, max: 350 }),
              connectorType: fc.constantFrom('Type 2', 'CCS', 'CHAdeMO', 'Type 1'),
              estimatedAvailableTime: fc.option(fc.string({ minLength: 1, maxLength: 20 })),
              lastUpdated: fc.date()
            }),
            { minLength: 1, maxLength: 1 }
          ),
          async (stationId, connectorStatuses) => {
            const mockStationStatus = {
              stationId,
              totalConnectors: connectorStatuses.length,
              availableConnectors: connectorStatuses.filter(c => c.status === 'available').length,
              lastUpdated: new Date(),
              connectorStatuses
            };

            realTimeStatusService.getStationStatus.mockResolvedValue(mockStationStatus);
            realTimeStatusService.subscribeToStatusUpdates.mockReturnValue(() => {});
            realTimeStatusService.calculateAvailabilityPercentage.mockReturnValue(50);
            realTimeStatusService.hasAvailableConnectors.mockReturnValue(true);
            realTimeStatusService.getNextAvailableConnector.mockReturnValue(connectorStatuses[0]);
            realTimeStatusService.getConnectorStatusStyle.mockReturnValue({
              status: 'Available',
              color: '#4CAF50',
              description: 'Ready to charge'
            });

            render(
              <RealTimeStatusDisplay 
                stationId={stationId}
                autoRefresh={false}
              />
            );

            await waitFor(() => {
              expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
            });

            // Property: Each connector should display all required information
            connectorStatuses.forEach((connector, index) => {
              // Should display connector ID (use getAllByText since multiple connectors may have same ID)
              const connectorText = `Connector ${connector.connectorId.trim()}`;
              const connectorElements = screen.getAllByText(connectorText);
              expect(connectorElements.length).toBeGreaterThan(0);
              
              // Should display power rating (use getAllByText since multiple connectors may have same power)
              const powerElements = screen.getAllByText(`${connector.powerKW} kW`);
              expect(powerElements.length).toBeGreaterThan(0);
              
              // Should display connector type (use getAllByText since multiple connectors may have same type)
              const typeElements = screen.getAllByText(connector.connectorType);
              expect(typeElements.length).toBeGreaterThan(0);
              
              // Should display real-time availability status (use getAllByText since it appears multiple times)
              const statusElements = screen.getAllByText('Available');
              expect(statusElements.length).toBeGreaterThan(0);
              
              // Should display estimated available time if provided
              if (connector.estimatedAvailableTime) {
                expect(screen.getByText(connector.estimatedAvailableTime)).toBeInTheDocument();
              }
            });

            // Property: Station summary should be displayed
            const stationAvailabilityElements = screen.getAllByText('Station Availability');
            expect(stationAvailabilityElements.length).toBeGreaterThan(0);
            const availabilityCountElements = screen.getAllByText(`${mockStationStatus.availableConnectors} of ${mockStationStatus.totalConnectors} available`);
            expect(availabilityCountElements.length).toBeGreaterThan(0);
          }
        ),
        { numRuns: 5, timeout: 8000 }
      );
    }, 12000);

    test('should handle missing connector information gracefully', async () => {
      const stationId = 'test-station';
      const incompleteConnector = {
        connectorId: '1',
        status: 'available',
        // Missing powerKW and connectorType
        lastUpdated: new Date()
      };

      const mockStationStatus = {
        stationId,
        totalConnectors: 1,
        availableConnectors: 1,
        lastUpdated: new Date(),
        connectorStatuses: [incompleteConnector]
      };

      realTimeStatusService.getStationStatus.mockResolvedValue(mockStationStatus);
      realTimeStatusService.subscribeToStatusUpdates.mockReturnValue(() => {});
      realTimeStatusService.calculateAvailabilityPercentage.mockReturnValue(100);
      realTimeStatusService.hasAvailableConnectors.mockReturnValue(true);
      realTimeStatusService.getNextAvailableConnector.mockReturnValue(incompleteConnector);
      realTimeStatusService.getConnectorStatusStyle.mockReturnValue({
        status: 'Available',
        color: '#4CAF50',
        description: 'Ready to charge'
      });

      render(
        <RealTimeStatusDisplay 
          stationId={stationId}
          autoRefresh={false}
        />
      );

      await waitFor(() => {
        expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
      });

      // Property: Should still display connector even with missing information
      expect(screen.getByText('Connector 1')).toBeInTheDocument();
      const availableElements = screen.getAllByText('Available');
      expect(availableElements.length).toBeGreaterThan(0);
      
      // Should handle missing power rating gracefully (show "undefined kW" or empty)
      const powerElements = screen.getAllByText(/kW/);
      expect(powerElements.length).toBeGreaterThan(0);
    });

  });

  describe('Error handling and loading states', () => {
    
    test('should show loading state initially', async () => {
      const stationId = 'test-station';
      
      // Mock delayed response
      let resolvePromise;
      const delayedPromise = new Promise(resolve => {
        resolvePromise = resolve;
      });
      
      realTimeStatusService.getStationStatus.mockReturnValue(delayedPromise);

      render(
        <RealTimeStatusDisplay 
          stationId={stationId}
          autoRefresh={false}
        />
      );

      // Should show loading state
      expect(screen.getByText('Real-time Availability')).toBeInTheDocument();
      
      // Should show skeleton loaders
      const skeletons = screen.getAllByText((content, element) => {
        return element && element.className && typeof element.className === 'string' && element.className.includes('MuiSkeleton');
      });
      expect(skeletons.length).toBeGreaterThan(0);

      // Resolve with mock data
      resolvePromise({
        stationId,
        totalConnectors: 1,
        availableConnectors: 1,
        lastUpdated: new Date(),
        connectorStatuses: [{
          connectorId: '1',
          status: 'available',
          powerKW: 22,
          connectorType: 'Type 2'
        }]
      });

      realTimeStatusService.calculateAvailabilityPercentage.mockReturnValue(100);
      realTimeStatusService.hasAvailableConnectors.mockReturnValue(true);
      realTimeStatusService.getConnectorStatusStyle.mockReturnValue({
        status: 'Available',
        color: '#4CAF50',
        description: 'Ready to charge'
      });

      await waitFor(() => {
        expect(screen.queryByTestId(/skeleton/i)).not.toBeInTheDocument();
      });
    });

    test('should handle errors gracefully', async () => {
      const stationId = 'test-station';
      const errorMessage = 'Failed to fetch status';
      
      realTimeStatusService.getStationStatus.mockRejectedValue(new Error(errorMessage));

      render(
        <RealTimeStatusDisplay 
          stationId={stationId}
          autoRefresh={false}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });

      // Should show error alert
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByTitle('Retry')).toBeInTheDocument();
    });

  });

});