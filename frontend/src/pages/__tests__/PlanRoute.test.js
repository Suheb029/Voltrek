// src/pages/__tests__/PlanRoute.test.js
/**
 * Unit Tests for PlanRoute Integration with StationDetailsModal
 * 
 * This test suite validates the integration between PlanRoute page and the enhanced
 * StationDetailsModal, ensuring proper click handlers, data passing, and modal management.
 * 
 * Validates: Requirements 1.1, 1.5, 4.5
 */

import React from 'react';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PlanRoute from '../route/PlanRoute';
import * as evDataService from '../../services/api/evDataService';
import * as chargingStandards from '../../services/data/chargingStandards';

// Mock the services
jest.mock('../../services/api/evDataService');
jest.mock('../../services/data/chargingStandards');

// Mock the StationDetailsModal component
jest.mock('../../components/station/StationDetailsModal', () => {
  return function MockStationDetailsModal({ station, open, onClose }) {
    if (!open) return null;
    
    return (
      <div data-testid="station-details-modal" role="dialog">
        <div data-testid="modal-station-title">{station?.AddressInfo?.Title}</div>
        <div data-testid="modal-station-id">{station?.ID}</div>
        <div data-testid="modal-station-location">
          {station?.AddressInfo?.Town}, {station?.AddressInfo?.StateOrProvince}
        </div>
        <button onClick={onClose} data-testid="modal-close-button">Close</button>
      </div>
    );
  };
});

// Mock Navbar component
jest.mock('../../shared/Navbar', () => {
  return function MockNavbar() {
    return <div data-testid="navbar">Navbar</div>;
  };
});

// Mock console methods to avoid noise in tests
const originalConsoleLog = console.log;
const originalConsoleError = console.error;

describe('PlanRoute Integration Tests', () => {
  
  beforeEach(() => {
    jest.clearAllMocks();
    cleanup();
    
    // Mock console methods
    console.log = jest.fn();
    console.error = jest.fn();
    
    // Setup default service mocks
    evDataService.getEnrichedStationData.mockResolvedValue({});
    evDataService.findNearestStations.mockResolvedValue([]);
    chargingStandards.calculateChargingTime.mockReturnValue('30 min');
  });

  afterEach(() => {
    // Restore console methods
    console.log = originalConsoleLog;
    console.error = originalConsoleError;
  });

  describe('Basic Page Rendering', () => {
    
    test('should render PlanRoute page with all essential elements', () => {
      render(<PlanRoute />);

      // Verify page structure - use more specific selectors
      expect(screen.getAllByText('Plan Your Route')).toHaveLength(2); // Header and empty state
      expect(screen.getByPlaceholderText('mumbai')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('chennai')).toBeInTheDocument();
      expect(screen.getByText('Plan Route')).toBeInTheDocument();
      expect(screen.getByText('Suggested Destinations')).toBeInTheDocument();
      expect(screen.getByText('Your Route')).toBeInTheDocument();
    });

    test('should display suggested destinations', () => {
      render(<PlanRoute />);

      // Verify suggested destinations are displayed
      expect(screen.getByText('Mumbai')).toBeInTheDocument();
      expect(screen.getByText('Bangalore')).toBeInTheDocument();
      expect(screen.getByText('Delhi')).toBeInTheDocument();
      expect(screen.getByText('Chennai')).toBeInTheDocument();
      expect(screen.getByText('Kolkata')).toBeInTheDocument();
    });

  });

  describe('Route Planning Functionality', () => {
    
    test('should enable plan route button when origin and destination are provided', async () => {
      const user = userEvent.setup();
      render(<PlanRoute />);

      const originInput = screen.getByPlaceholderText('mumbai');
      const destinationInput = screen.getByPlaceholderText('chennai');
      const planButton = screen.getByText('Plan Route');

      // Initially button should be disabled
      expect(planButton).toBeDisabled();

      // Enter origin
      await user.type(originInput, 'Mumbai');
      expect(planButton).toBeDisabled(); // Still disabled without destination

      // Enter destination
      await user.type(destinationInput, 'Chennai');
      expect(planButton).not.toBeDisabled(); // Now enabled
    });

    test('should display route plan after planning', async () => {
      const user = userEvent.setup();
      render(<PlanRoute />);

      const originInput = screen.getByPlaceholderText('mumbai');
      const destinationInput = screen.getByPlaceholderText('chennai');
      const planButton = screen.getByText('Plan Route');

      // Enter route details
      await user.type(originInput, 'Mumbai');
      await user.type(destinationInput, 'Chennai');

      // Plan the route
      await user.click(planButton);

      // Wait for route plan to appear - use more flexible text matching and longer timeout
      await waitFor(() => {
        expect(screen.getByText(/1408\.3 km/)).toBeInTheDocument();
      }, { timeout: 3000 });

      // Verify route summary
      expect(screen.getByText(/18h 25m/)).toBeInTheDocument();
      expect(screen.getAllByText('4')).toHaveLength(2); // Charging stops count appears twice

      // Verify charging stops are displayed - use getAllByText for duplicates
      const chargingStopsHeaders = screen.getAllByText('Charging Stops');
      expect(chargingStopsHeaders.length).toBeGreaterThan(0);
      
      // Check for station names with more flexible matching
      await waitFor(() => {
        expect(screen.getByText(/Vijaya Power/)).toBeInTheDocument();
      });
      expect(screen.getByText(/Tourist Hotel/)).toBeInTheDocument();
      expect(screen.getByText(/USHA KIRAN/)).toBeInTheDocument();
      expect(screen.getByText(/Samara's Veg/)).toBeInTheDocument();
    });

  });

  describe('Station Details Modal Integration', () => {
    
    test('should open modal when clicking on a charging stop', async () => {
      const user = userEvent.setup();
      render(<PlanRoute />);

      // Plan a route first
      const originInput = screen.getByPlaceholderText('mumbai');
      const destinationInput = screen.getByPlaceholderText('chennai');
      const planButton = screen.getByText('Plan Route');

      await user.type(originInput, 'Mumbai');
      await user.type(destinationInput, 'Chennai');
      await user.click(planButton);

      // Wait for charging stops to appear
      await waitFor(() => {
        expect(screen.getByText(/Vijaya Power/)).toBeInTheDocument();
      }, { timeout: 3000 });

      // Click on the first charging stop
      const firstStop = screen.getByText(/Vijaya Power/);
      await user.click(firstStop);

      // Verify modal opens
      await waitFor(() => {
        expect(screen.getByTestId('station-details-modal')).toBeInTheDocument();
      });

      // Verify correct station data is passed to modal
      expect(screen.getByTestId('modal-station-title')).toHaveTextContent('Vijaya Power Charging Station 60 + 60 kW');
      expect(screen.getByTestId('modal-station-id')).toHaveTextContent('vijaya-power-pune');
      expect(screen.getByTestId('modal-station-location')).toHaveTextContent('Pune, Maharashtra');
    });

    test('should close modal when close button is clicked', async () => {
      const user = userEvent.setup();
      render(<PlanRoute />);

      // Plan a route and open modal
      const originInput = screen.getByPlaceholderText('mumbai');
      const destinationInput = screen.getByPlaceholderText('chennai');
      const planButton = screen.getByText('Plan Route');

      await user.type(originInput, 'Mumbai');
      await user.type(destinationInput, 'Chennai');
      await user.click(planButton);

      await waitFor(() => {
        expect(screen.getByText(/Tourist Hotel/)).toBeInTheDocument();
      }, { timeout: 3000 });

      // Click on a charging stop to open modal
      const secondStop = screen.getByText(/Tourist Hotel/);
      await user.click(secondStop);

      await waitFor(() => {
        expect(screen.getByTestId('station-details-modal')).toBeInTheDocument();
      });

      // Close the modal
      const closeButton = screen.getByTestId('modal-close-button');
      await user.click(closeButton);

      // Verify modal is closed
      await waitFor(() => {
        expect(screen.queryByTestId('station-details-modal')).not.toBeInTheDocument();
      });
    });

    test('should pass correct station data for each charging stop', async () => {
      const user = userEvent.setup();
      render(<PlanRoute />);

      // Plan a route
      const originInput = screen.getByPlaceholderText('mumbai');
      const destinationInput = screen.getByPlaceholderText('chennai');
      const planButton = screen.getByText('Plan Route');

      await user.type(originInput, 'Mumbai');
      await user.type(destinationInput, 'Chennai');
      await user.click(planButton);

      await waitFor(() => {
        expect(screen.getByText(/USHA KIRAN/)).toBeInTheDocument();
      }, { timeout: 3000 });

      // Test third charging stop
      const thirdStop = screen.getByText(/USHA KIRAN/);
      await user.click(thirdStop);

      await waitFor(() => {
        expect(screen.getByTestId('station-details-modal')).toBeInTheDocument();
      });

      // Verify correct data for third stop
      expect(screen.getByTestId('modal-station-title')).toHaveTextContent('USHA KIRAN SERVICE STATION');
      expect(screen.getByTestId('modal-station-id')).toHaveTextContent('usha-kiran-yemmiganupur');
      expect(screen.getByTestId('modal-station-location')).toHaveTextContent('Yemmiganupur, Andhra Pradesh');

      // Close modal and test fourth stop
      const closeButton = screen.getByTestId('modal-close-button');
      await user.click(closeButton);

      await waitFor(() => {
        expect(screen.queryByTestId('station-details-modal')).not.toBeInTheDocument();
      });

      // Test fourth charging stop
      const fourthStop = screen.getByText(/Samara's Veg/);
      await user.click(fourthStop);

      await waitFor(() => {
        expect(screen.getByTestId('station-details-modal')).toBeInTheDocument();
      });

      // Verify correct data for fourth stop
      expect(screen.getByTestId('modal-station-title')).toHaveTextContent("Samara's Veg Charging Station");
      expect(screen.getByTestId('modal-station-id')).toHaveTextContent('samaras-veg-bagepalli');
      expect(screen.getByTestId('modal-station-location')).toHaveTextContent('Bagepalli, Karnataka');
    });

  });

  describe('User Interaction Flow', () => {
    
    test('should handle complete user journey from route planning to station details', async () => {
      const user = userEvent.setup();
      render(<PlanRoute />);

      // Step 1: Plan a route
      const originInput = screen.getByPlaceholderText('mumbai');
      const destinationInput = screen.getByPlaceholderText('chennai');
      const planButton = screen.getByText('Plan Route');

      await user.type(originInput, 'Delhi');
      await user.type(destinationInput, 'Bangalore');
      await user.click(planButton);

      // Step 2: Wait for route to be planned
      await waitFor(() => {
        const chargingStopsHeaders = screen.getAllByText('Charging Stops');
        expect(chargingStopsHeaders.length).toBeGreaterThan(0);
      }, { timeout: 3000 });

      // Step 3: Click on multiple charging stops
      const stops = [
        /Vijaya Power/,
        /Tourist Hotel/,
        /USHA KIRAN/,
        /Samara's Veg/
      ];

      for (const stopPattern of stops) {
        // Click on stop
        const stop = screen.getByText(stopPattern);
        await user.click(stop);

        // Verify modal opens
        await waitFor(() => {
          expect(screen.getByTestId('station-details-modal')).toBeInTheDocument();
        });

        // Close modal
        const closeButton = screen.getByTestId('modal-close-button');
        await user.click(closeButton);

        // Verify modal closes
        await waitFor(() => {
          expect(screen.queryByTestId('station-details-modal')).not.toBeInTheDocument();
        });
      }
    });

    test('should handle suggested destination selection', async () => {
      const user = userEvent.setup();
      render(<PlanRoute />);

      const originInput = screen.getByPlaceholderText('mumbai');
      const destinationInput = screen.getByPlaceholderText('chennai');

      // Enter origin
      await user.type(originInput, 'Mumbai');

      // Click on suggested destination
      const bangaloreOption = screen.getByText('Bangalore');
      await user.click(bangaloreOption);

      // Verify destination is set
      expect(destinationInput.value).toBe('bangalore');

      // Verify plan button is enabled
      const planButton = screen.getByText('Plan Route');
      expect(planButton).not.toBeDisabled();
    });

  });

  describe('State Management', () => {
    
    test('should manage modal state correctly', async () => {
      const user = userEvent.setup();
      render(<PlanRoute />);

      // Plan route
      const originInput = screen.getByPlaceholderText('mumbai');
      const destinationInput = screen.getByPlaceholderText('chennai');
      const planButton = screen.getByText('Plan Route');

      await user.type(originInput, 'Mumbai');
      await user.type(destinationInput, 'Chennai');
      await user.click(planButton);

      await waitFor(() => {
        expect(screen.getByText(/Vijaya Power/)).toBeInTheDocument();
      }, { timeout: 3000 });

      // Initially no modal should be present
      expect(screen.queryByTestId('station-details-modal')).not.toBeInTheDocument();

      // Open modal
      const firstStop = screen.getByText(/Vijaya Power/);
      await user.click(firstStop);

      await waitFor(() => {
        expect(screen.getByTestId('station-details-modal')).toBeInTheDocument();
      });

      // Open different station modal
      const closeButton = screen.getByTestId('modal-close-button');
      await user.click(closeButton);

      await waitFor(() => {
        expect(screen.queryByTestId('station-details-modal')).not.toBeInTheDocument();
      });

      // Open second station modal
      const secondStop = screen.getByText(/Tourist Hotel/);
      await user.click(secondStop);

      await waitFor(() => {
        expect(screen.getByTestId('station-details-modal')).toBeInTheDocument();
      });

      // Verify different station data
      expect(screen.getByTestId('modal-station-title')).toHaveTextContent('Tourist Hotel Charging Station');
      expect(screen.getByTestId('modal-station-id')).toHaveTextContent('tourist-hotel-managuli');
    });

    test('should handle loading states correctly', async () => {
      const user = userEvent.setup();
      render(<PlanRoute />);

      const originInput = screen.getByPlaceholderText('mumbai');
      const destinationInput = screen.getByPlaceholderText('chennai');
      const planButton = screen.getByText('Plan Route');

      await user.type(originInput, 'Mumbai');
      await user.type(destinationInput, 'Chennai');

      // Click plan route
      await user.click(planButton);

      // Verify loading state
      expect(screen.getByText('Planning Route...')).toBeInTheDocument();
      expect(planButton).toBeDisabled();

      // Wait for loading to complete
      await waitFor(() => {
        expect(screen.getByText('Plan Route')).toBeInTheDocument();
        expect(planButton).not.toBeDisabled();
      });
    });

  });

  describe('Error Handling', () => {
    
    test('should handle missing route data gracefully', () => {
      render(<PlanRoute />);

      // Verify empty state is displayed - use getAllByText for duplicates
      const planYourRouteTexts = screen.getAllByText('Plan Your Route');
      expect(planYourRouteTexts.length).toBeGreaterThan(0);
      expect(screen.getByText('Enter your origin and destination to see the optimal route with charging stops')).toBeInTheDocument();

      // Verify plan button is disabled without input
      const planButton = screen.getByText('Plan Route');
      expect(planButton).toBeDisabled();
    });

    test('should handle modal without station data', async () => {
      const user = userEvent.setup();
      render(<PlanRoute />);

      // Plan route
      const originInput = screen.getByPlaceholderText('mumbai');
      const destinationInput = screen.getByPlaceholderText('chennai');
      const planButton = screen.getByText('Plan Route');

      await user.type(originInput, 'Mumbai');
      await user.type(destinationInput, 'Chennai');
      await user.click(planButton);

      await waitFor(() => {
        expect(screen.getByText(/Vijaya Power/)).toBeInTheDocument();
      }, { timeout: 3000 });

      // The modal should handle the station data properly
      const firstStop = screen.getByText(/Vijaya Power/);
      await user.click(firstStop);

      // Modal should open even if there are any data issues
      await waitFor(() => {
        expect(screen.getByTestId('station-details-modal')).toBeInTheDocument();
      });
    });

  });

});