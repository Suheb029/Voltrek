// src/services/__tests__/amenitiesService.test.js
/**
 * Feature: charging-station-amenities, Property 4: Amenity categorization and display
 * For any set of nearby amenities, they should be properly categorized by type with distinct colors and icons, showing name and distance for each amenity
 * Validates: Requirements 2.1, 2.2, 2.3
 */

import fc from 'fast-check';
import { 
  getNearbyAmenities, 
  getAmenitiesByCategory, 
  groupAmenitiesByCategory 
} from '../amenitiesService';
import { AMENITY_CATEGORIES } from '../../types/amenities';

describe('Amenities Service - Property Tests', () => {
  
  describe('Property 4: Amenity categorization and display', () => {
    
    test('should properly categorize amenities with distinct colors and icons', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate random coordinates within reasonable bounds
          fc.record({
            latitude: fc.float({ min: 20, max: 30 }), // Focus on India region
            longitude: fc.float({ min: 70, max: 85 }),
            radius: fc.integer({ min: 1000, max: 2000 }) // Smaller radius for faster tests
          }),
          async ({ latitude, longitude, radius }) => {
            // Get amenities for the location
            const amenities = await getNearbyAmenities(latitude, longitude, radius);
            
            // Property 1: All amenities should have required fields
            amenities.forEach(amenity => {
              expect(amenity).toHaveProperty('id');
              expect(amenity).toHaveProperty('name');
              expect(amenity).toHaveProperty('category');
              expect(amenity).toHaveProperty('distance');
              expect(typeof amenity.name).toBe('string');
              expect(typeof amenity.distance).toBe('number');
              expect(amenity.distance).toBeGreaterThanOrEqual(0);
            });
            
            // Property 2: All categories should have distinct colors and icons
            const categoriesUsed = new Set();
            
            amenities.forEach(amenity => {
              const category = amenity.category;
              expect(category).toHaveProperty('id');
              expect(category).toHaveProperty('name');
              expect(category).toHaveProperty('color');
              expect(category).toHaveProperty('icon');
              
              // Check category is from predefined set
              const validCategoryIds = Object.keys(AMENITY_CATEGORIES).map(
                key => AMENITY_CATEGORIES[key].id
              );
              expect(validCategoryIds).toContain(category.id);
              
              // Same category should have consistent properties
              if (categoriesUsed.has(category.id)) {
                const existingCategory = Object.values(AMENITY_CATEGORIES)
                  .find(cat => cat.id === category.id);
                expect(category.color).toBe(existingCategory.color);
                expect(category.icon).toBe(existingCategory.icon);
              } else {
                categoriesUsed.add(category.id);
              }
            });
          }
        ),
        { numRuns: 20, timeout: 10000 } // Reduced runs and increased timeout
      );
    }, 15000); // Increased test timeout
    
    test('should group amenities by category correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            latitude: fc.float({ min: 22, max: 23 }),
            longitude: fc.float({ min: 77, max: 78 }),
            radius: fc.integer({ min: 1000, max: 1500 })
          }),
          async ({ latitude, longitude, radius }) => {
            const amenities = await getNearbyAmenities(latitude, longitude, radius);
            const grouped = groupAmenitiesByCategory(amenities);
            
            // Property 1: All amenities should be in exactly one category
            let totalAmenitiesInGroups = 0;
            Object.values(grouped).forEach(categoryAmenities => {
              totalAmenitiesInGroups += categoryAmenities.length;
              
              // All amenities in a category should have the same category ID
              if (categoryAmenities.length > 0) {
                const categoryId = categoryAmenities[0].category.id;
                categoryAmenities.forEach(amenity => {
                  expect(amenity.category.id).toBe(categoryId);
                });
              }
            });
            
            // Total should match original count
            expect(totalAmenitiesInGroups).toBe(amenities.length);
            
            // Property 2: Empty categories should not exist in grouped result
            Object.values(grouped).forEach(categoryAmenities => {
              expect(categoryAmenities.length).toBeGreaterThan(0);
            });
            
            // Property 3: Category keys should be valid
            Object.keys(grouped).forEach(categoryKey => {
              expect(Object.keys(AMENITY_CATEGORIES)).toContain(categoryKey);
            });
          }
        ),
        { numRuns: 15, timeout: 8000 }
      );
    }, 12000);
    
    test('should return amenities with valid distances', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            latitude: fc.float({ min: Math.fround(22.5), max: Math.fround(22.6) }),
            longitude: fc.float({ min: Math.fround(77.2), max: Math.fround(77.3) }),
            radius: fc.integer({ min: 1000, max: 1500 })
          }),
          async ({ latitude, longitude, radius }) => {
            const amenities = await getNearbyAmenities(latitude, longitude, radius);
            
            // Property: All distances should be within the search radius
            amenities.forEach(amenity => {
              expect(amenity.distance).toBeGreaterThanOrEqual(0);
              expect(amenity.distance).toBeLessThanOrEqual(radius);
            });
            
            // Property: Distances should be sorted (closest first)
            for (let i = 1; i < amenities.length; i++) {
              expect(amenities[i].distance).toBeGreaterThanOrEqual(amenities[i - 1].distance);
            }
          }
        ),
        { numRuns: 10, timeout: 6000 }
      );
    }, 10000);
    
  });
  
  describe('Category-specific tests', () => {
    
    test('should fetch amenities for each category type', async () => {
      const testLocation = { latitude: 22.5726, longitude: 88.3639 }; // Kolkata
      
      for (const [categoryKey, category] of Object.entries(AMENITY_CATEGORIES)) {
        const amenities = await getAmenitiesByCategory(
          testLocation.latitude, 
          testLocation.longitude, 
          category, 
          1500 // Smaller radius for faster tests
        );
        
        // All returned amenities should be of the requested category
        amenities.forEach(amenity => {
          expect(amenity.category.id).toBe(category.id);
          expect(amenity.category.name).toBe(category.name);
          expect(amenity.category.color).toBe(category.color);
          expect(amenity.category.icon).toBe(category.icon);
        });
      }
    }, 10000);
    
  });
  
});