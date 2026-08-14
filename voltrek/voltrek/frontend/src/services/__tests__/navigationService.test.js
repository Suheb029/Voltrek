// src/services/__tests__/navigationService.test.js
/**
 * Feature: charging-station-amenities, Property 6: Navigation functionality
 * For any charging station, clicking the navigate button should call the navigation service with the correct station coordinates and address
 * Validates: Requirements 4.2, 4.3
 */

import fc from 'fast-check';
import {
  navigateToStation,
  generateNavigationUrl,
  getNavigationOptions,
  copyToClipboard,
  estimateTravelTime
} from '../navigationService';

// Mock window.open and navigator
const mockWindowOpen = jest.fn();
const mockNavigator = {
  userAgent: '',
  clipboard: {
    writeText: jest.fn()
  }
};

// Mock document for clipboard fallback
const mockDocument = {
  createElement: jest.fn(),
  body: {
    appendChild: jest.fn(),
    removeChild: jest.fn()
  },
  execCommand: jest.fn()
};

// Setup global mocks
global.window = { open: mockWindowOpen };
global.navigator = mockNavigator;
global.document = mockDocument;

describe('NavigationService - Property Tests', () => {
  
  beforeEach(() => {
    jest.clearAllMocks();
    mockWindowOpen.mockReturnValue(true);
    mockNavigator.clipboard.writeText.mockResolvedValue(true);
    mockDocument.createElement.mockReturnValue({
      value: '',
      style: {},
      select: jest.fn()
    });
    mockDocument.execCommand.mockReturnValue(true);
  });

  describe('Property 6: Navigation functionality', () => {
    
    test('should generate correct navigation URLs for any valid coordinates', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate valid coordinates
          fc.record({
            latitude: fc.float({ min: -90, max: 90 }),
            longitude: fc.float({ min: -180, max: 180 }),
            address: fc.option(fc.string({ minLength: 1, maxLength: 100 })),
            name: fc.option(fc.string({ minLength: 1, maxLength: 50 }))
          }),
          // Generate user agent strings
          fc.constantFrom(
            'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)', // iOS
            'Mozilla/5.0 (Linux; Android 10)', // Android
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' // Desktop
          ),
          async (location, userAgent) => {
            // Set user agent
            mockNavigator.userAgent = userAgent;
            
            const url = generateNavigationUrl(
              location.latitude, 
              location.longitude, 
              location.address, 
              location.name
            );

            // Property: URL should always be a valid string
            expect(typeof url).toBe('string');
            expect(url.length).toBeGreaterThan(0);

            // Property: URL should contain the coordinates
            const coordsString = `${location.latitude},${location.longitude}`;
            expect(url).toContain(location.latitude.toString());
            expect(url).toContain(location.longitude.toString());

            // Property: URL should be platform-appropriate
            if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
              expect(url).toMatch(/^maps:\/\/|^https:\/\/maps\.apple\.com/);
            } else if (userAgent.includes('Android')) {
              expect(url).toMatch(/^google\.navigation:|^https:\/\/www\.google\.com\/maps/);
            } else {
              expect(url).toMatch(/^https:\/\/www\.google\.com\/maps/);
            }

            // Property: URL should be properly encoded
            if (location.address || location.name) {
              const query = location.address || location.name;
              const encodedQuery = encodeURIComponent(query);
              expect(url).toContain(encodedQuery);
            }
          }
        ),
        { numRuns: 20, timeout: 5000 }
      );
    }, 8000);

    test('should successfully navigate to station with valid coordinates', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            ID: fc.string({ minLength: 1, maxLength: 20 }),
            name: fc.string({ minLength: 1, maxLength: 50 }),
            location: fc.record({
              latitude: fc.float({ min: -90, max: 90 }),
              longitude: fc.float({ min: -180, max: 180 }),
              address: fc.string({ minLength: 1, maxLength: 100 }),
              name: fc.string({ minLength: 1, maxLength: 50 })
            })
          }),
          async (station) => {
            const result = await navigateToStation(station);

            // Property: Should return true for successful navigation
            expect(result).toBe(true);

            // Property: Should call window.open with generated URL
            expect(mockWindowOpen).toHaveBeenCalledTimes(1);
            
            const calledUrl = mockWindowOpen.mock.calls[0][0];
            expect(calledUrl).toContain(station.location.latitude.toString());
            expect(calledUrl).toContain(station.location.longitude.toString());

            // Property: Should open in system browser/app
            expect(mockWindowOpen.mock.calls[0][1]).toBe('_system');
          }
        ),
        { numRuns: 10, timeout: 5000 }
      );
    }, 8000);

    test('should reject navigation for stations without coordinates', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            ID: fc.string({ minLength: 1, maxLength: 20 }),
            name: fc.string({ minLength: 1, maxLength: 50 }),
            location: fc.record({
              address: fc.string({ minLength: 1, maxLength: 100 }),
              name: fc.string({ minLength: 1, maxLength: 50 })
              // Missing latitude and longitude
            })
          }),
          async (station) => {
            // Property: Should throw error for missing coordinates
            await expect(navigateToStation(station)).rejects.toThrow('Station coordinates are required for navigation');

            // Property: Should not call window.open when coordinates are missing
            expect(mockWindowOpen).not.toHaveBeenCalled();
          }
        ),
        { numRuns: 5, timeout: 5000 }
      );
    }, 8000);

    test('should provide navigation options for any valid location', async () => {
      await fc.assert(
        fc.property(
          fc.float({ min: -90, max: 90 }), // latitude
          fc.float({ min: -180, max: 180 }), // longitude
          fc.option(fc.string({ minLength: 1, maxLength: 100 })), // address
          fc.option(fc.string({ minLength: 1, maxLength: 50 })), // name
          (latitude, longitude, address, name) => {
            const options = getNavigationOptions(latitude, longitude, address, name);

            // Property: Should return object with all navigation options
            expect(options).toHaveProperty('googleMaps');
            expect(options).toHaveProperty('appleMaps');
            expect(options).toHaveProperty('waze');
            expect(options).toHaveProperty('copyCoordinates');
            expect(options).toHaveProperty('copyAddress');

            // Property: Each option should have required properties
            Object.values(options).forEach(option => {
              expect(option).toHaveProperty('name');
              expect(option).toHaveProperty('icon');
              expect(option.name).toBeTruthy();
              expect(option.icon).toBeTruthy();
            });

            // Property: URL options should contain coordinates
            const coordsString = `${latitude},${longitude}`;
            expect(options.googleMaps.url).toContain(latitude.toString());
            expect(options.googleMaps.url).toContain(longitude.toString());
            expect(options.appleMaps.url).toContain(latitude.toString());
            expect(options.appleMaps.url).toContain(longitude.toString());
            expect(options.waze.url).toContain(latitude.toString());
            expect(options.waze.url).toContain(longitude.toString());

            // Property: Copy options should have correct values
            expect(options.copyCoordinates.value).toBe(coordsString);
            expect(options.copyAddress.value).toBe(address || coordsString);
          }
        ),
        { numRuns: 15 }
      );
    });

  });

  describe('Clipboard functionality', () => {
    
    test('should copy text to clipboard using modern API', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 200 }),
          async (text) => {
            const result = await copyToClipboard(text);

            // Property: Should return true for successful copy
            expect(result).toBe(true);

            // Property: Should call clipboard API with correct text
            expect(mockNavigator.clipboard.writeText).toHaveBeenCalledWith(text);
          }
        ),
        { numRuns: 10, timeout: 5000 }
      );
    }, 8000);

    test('should fallback to execCommand when clipboard API unavailable', async () => {
      // Mock clipboard API as unavailable
      mockNavigator.clipboard = null;
      
      const mockTextArea = {
        value: '',
        style: {},
        select: jest.fn()
      };
      mockDocument.createElement.mockReturnValue(mockTextArea);

      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 200 }),
          async (text) => {
            const result = await copyToClipboard(text);

            // Property: Should return true for successful copy
            expect(result).toBe(true);

            // Property: Should create textarea element
            expect(mockDocument.createElement).toHaveBeenCalledWith('textarea');

            // Property: Should set textarea value to text
            expect(mockTextArea.value).toBe(text);

            // Property: Should select textarea content
            expect(mockTextArea.select).toHaveBeenCalled();

            // Property: Should execute copy command
            expect(mockDocument.execCommand).toHaveBeenCalledWith('copy');

            // Property: Should clean up textarea
            expect(mockDocument.body.appendChild).toHaveBeenCalledWith(mockTextArea);
            expect(mockDocument.body.removeChild).toHaveBeenCalledWith(mockTextArea);
          }
        ),
        { numRuns: 5, timeout: 5000 }
      );
    }, 8000);

  });

  describe('Travel time estimation', () => {
    
    test('should calculate reasonable travel times for any valid coordinates', async () => {
      await fc.assert(
        fc.property(
          fc.float({ min: -90, max: 90 }), // fromLat
          fc.float({ min: -180, max: 180 }), // fromLng
          fc.float({ min: -90, max: 90 }), // toLat
          fc.float({ min: -180, max: 180 }), // toLng
          fc.constantFrom('driving', 'walking', 'transit'),
          (fromLat, fromLng, toLat, toLng, mode) => {
            const result = estimateTravelTime(fromLat, fromLng, toLat, toLng, mode);

            // Property: Should return object with required properties
            expect(result).toHaveProperty('distance');
            expect(result).toHaveProperty('distanceText');
            expect(result).toHaveProperty('duration');
            expect(result).toHaveProperty('durationText');
            expect(result).toHaveProperty('mode');

            // Property: Distance should be non-negative number
            expect(result.distance).toBeGreaterThanOrEqual(0);
            expect(typeof result.distance).toBe('number');

            // Property: Duration should be non-negative number
            expect(result.duration).toBeGreaterThanOrEqual(0);
            expect(typeof result.duration).toBe('number');

            // Property: Mode should match input
            expect(result.mode).toBe(mode);

            // Property: Text representations should be strings
            expect(typeof result.distanceText).toBe('string');
            expect(typeof result.durationText).toBe('string');

            // Property: Distance text should contain appropriate unit
            expect(result.distanceText).toMatch(/\d+(m|km)$/);

            // Property: Duration text should contain appropriate unit
            expect(result.durationText).toMatch(/\d+(\s?(min|h|m))+$/);

            // Property: Walking should be slower than driving for same distance
            if (mode === 'walking') {
              const drivingResult = estimateTravelTime(fromLat, fromLng, toLat, toLng, 'driving');
              if (result.distance > 0) {
                expect(result.duration).toBeGreaterThanOrEqual(drivingResult.duration);
              }
            }
          }
        ),
        { numRuns: 20 }
      );
    });

    test('should handle zero distance correctly', () => {
      const result = estimateTravelTime(40.7128, -74.0060, 40.7128, -74.0060, 'driving');

      // Property: Same coordinates should result in zero or near-zero distance
      expect(result.distance).toBeLessThan(0.1); // Allow for floating point precision
      expect(result.duration).toBeLessThan(5); // Should be very quick
    });

  });

  describe('Error handling', () => {
    
    test('should handle window.open failures gracefully', async () => {
      mockWindowOpen.mockImplementation(() => {
        throw new Error('Navigation app not available');
      });

      const station = {
        ID: 'test-station',
        name: 'Test Station',
        location: {
          latitude: 40.7128,
          longitude: -74.0060,
          address: '123 Test St',
          name: 'Test Station'
        }
      };

      // Property: Should throw error when navigation fails
      await expect(navigateToStation(station)).rejects.toThrow();
    });

    test('should handle clipboard failures gracefully', async () => {
      mockNavigator.clipboard.writeText.mockRejectedValue(new Error('Clipboard access denied'));
      mockDocument.execCommand.mockReturnValue(false);

      const result = await copyToClipboard('test text');

      // Property: Should return false when clipboard operations fail
      expect(result).toBe(false);
    });

  });

});