// src/services/apiService.js
// Service for communicating with the backend API

import logger from '../utils/loggerService';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
    logger.info('ApiService initialized', { baseURL: this.baseURL });
  }

  // Get auth token from localStorage
  getAuthToken() {
    const token = localStorage.getItem('voltrek_token');
    logger.debug('Auth token retrieved', { hasToken: !!token });
    return token;
  }

  // Set auth token in localStorage
  setAuthToken(token) {
    localStorage.setItem('voltrek_token', token);
    logger.auth('Token stored', true, { tokenLength: token?.length });
  }

  // Remove auth token
  removeAuthToken() {
    localStorage.removeItem('voltrek_token');
    logger.auth('Token removed', true);
  }

  // Make authenticated request
  async makeRequest(endpoint, options = {}) {
    const startTime = Date.now();
    const url = `${this.baseURL}${endpoint}`;
    const token = this.getAuthToken();

    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    // Add auth token if available
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    logger.debug('Making API request', {
      method: config.method || 'GET',
      endpoint,
      hasAuth: !!token,
      hasBody: !!config.body
    });

    try {
      const response = await fetch(url, config);
      const responseTime = Date.now() - startTime;
      
      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        logger.warn('Failed to parse response as JSON', { 
          endpoint, 
          status: response.status,
          parseError: parseError.message 
        });
        data = { error: 'Invalid response format' };
      }

      logger.apiCall(
        config.method || 'GET',
        endpoint,
        response.status,
        responseTime,
        { success: response.ok }
      );

      if (!response.ok) {
        const error = new Error(data.error || `HTTP error! status: ${response.status}`);
        logger.error('API request failed', {
          endpoint,
          status: response.status,
          error: data.error,
          responseTime
        });
        throw error;
      }

      logger.debug('API request successful', {
        endpoint,
        status: response.status,
        responseTime,
        hasData: !!data
      });

      return data;
    } catch (error) {
      const responseTime = Date.now() - startTime;
      logger.error('API request error', {
        endpoint,
        error: error.message,
        responseTime,
        networkError: error.name === 'TypeError'
      });
      throw error;
    }
  }

  // Auth methods
  async register(userData) {
    logger.userAction('Registration attempt', { email: userData.email });
    
    try {
      const response = await this.makeRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData)
      });
      
      logger.auth('Registration', true, { 
        email: userData.email,
        userId: response.data?.userId 
      });
      
      return response;
    } catch (error) {
      logger.auth('Registration', false, { 
        email: userData.email,
        error: error.message 
      });
      throw error;
    }
  }

  async login(credentials) {
    logger.userAction('Login attempt', { email: credentials.email });
    
    try {
      const response = await this.makeRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials)
      });

      // Store token if login successful
      if (response.success && response.data.token) {
        this.setAuthToken(response.data.token);
        logger.auth('Login', true, { 
          email: credentials.email,
          userId: response.data.userId 
        });
      }

      return response;
    } catch (error) {
      logger.auth('Login', false, { 
        email: credentials.email,
        error: error.message 
      });
      throw error;
    }
  }

  async logout() {
    const userId = this.getUserInfo()?.userId;
    this.removeAuthToken();
    
    logger.userAction('Logout', { userId });
    logger.auth('Logout', true, { userId });
    
    return { success: true };
  }

  async getProfile() {
    logger.userAction('Profile fetch');
    
    try {
      const response = await this.makeRequest('/auth/profile');
      logger.userAction('Profile fetched', { 
        userId: response.data?.id,
        hasVehicleInfo: !!(response.data?.vehicle_model || response.data?.vehicle_range)
      });
      return response;
    } catch (error) {
      logger.error('Profile fetch failed', { error: error.message });
      throw error;
    }
  }

  async updateProfile(profileData) {
    logger.userAction('Profile update attempt', { 
      fields: Object.keys(profileData),
      hasVehicleUpdate: !!(profileData.vehicle_model || profileData.vehicle_range)
    });
    
    try {
      const response = await this.makeRequest('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profileData)
      });
      
      logger.userAction('Profile updated', { 
        updatedFields: Object.keys(profileData)
      });
      
      return response;
    } catch (error) {
      logger.error('Profile update failed', { 
        error: error.message,
        fields: Object.keys(profileData)
      });
      throw error;
    }
  }

  // Password reset methods
  async forgotPassword(email) {
    logger.userAction('Forgot password request', { email });
    
    try {
      const response = await this.makeRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      
      logger.userAction('Forgot password email sent', { email });
      return response;
    } catch (error) {
      logger.error('Forgot password failed', { 
        error: error.message,
        email 
      });
      throw error;
    }
  }

  async resetPassword(token, password) {
    logger.userAction('Reset password attempt', { 
      hasToken: !!token,
      hasPassword: !!password 
    });
    
    try {
      const response = await this.makeRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password })
      });
      
      logger.userAction('Password reset successful');
      return response;
    } catch (error) {
      logger.error('Password reset failed', { error: error.message });
      throw error;
    }
  }

  async verifyResetToken(token) {
    logger.userAction('Verify reset token', { hasToken: !!token });
    
    try {
      const response = await this.makeRequest(`/auth/verify-reset-token/${token}`);
      logger.userAction('Reset token verified', { valid: response.valid });
      return response;
    } catch (error) {
      logger.error('Reset token verification failed', { error: error.message });
      throw error;
    }
  }

  // Station methods
  async getNearbyStations(latitude, longitude, radius = 10) {
    logger.userAction('Search nearby stations', { latitude, longitude, radius });
    
    const params = new URLSearchParams({
      latitude: latitude.toString(),
      longitude: longitude.toString(),
      radius: radius.toString()
    });

    try {
      const response = await this.makeRequest(`/stations/nearby?${params}`);
      logger.userAction('Nearby stations fetched', { 
        count: response.data?.length || 0,
        radius 
      });
      return response;
    } catch (error) {
      logger.error('Failed to fetch nearby stations', { 
        error: error.message,
        latitude,
        longitude,
        radius
      });
      throw error;
    }
  }

  async getStationById(stationId) {
    logger.userAction('Fetch station details', { stationId });
    
    try {
      const response = await this.makeRequest(`/stations/${stationId}`);
      logger.userAction('Station details fetched', { stationId });
      return response;
    } catch (error) {
      logger.error('Failed to fetch station details', { 
        error: error.message,
        stationId 
      });
      throw error;
    }
  }

  async searchStations(searchTerm, latitude = null, longitude = null) {
    logger.userAction('Search stations', { 
      searchTerm,
      hasLocation: !!(latitude && longitude)
    });
    
    const params = new URLSearchParams();
    if (latitude && longitude) {
      params.append('latitude', latitude.toString());
      params.append('longitude', longitude.toString());
    }

    const queryString = params.toString();
    const endpoint = `/stations/search/${encodeURIComponent(searchTerm)}${queryString ? `?${queryString}` : ''}`;
    
    try {
      const response = await this.makeRequest(endpoint);
      logger.userAction('Station search completed', { 
        searchTerm,
        resultCount: response.data?.length || 0
      });
      return response;
    } catch (error) {
      logger.error('Station search failed', { 
        error: error.message,
        searchTerm 
      });
      throw error;
    }
  }

  async updateStationStatus(stationId, status, availableConnectors) {
    logger.userAction('Update station status', { 
      stationId,
      status,
      availableConnectors 
    });
    
    try {
      const response = await this.makeRequest(`/stations/${stationId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          available_connectors: availableConnectors
        })
      });
      
      logger.userAction('Station status updated', { stationId, status });
      return response;
    } catch (error) {
      logger.error('Failed to update station status', { 
        error: error.message,
        stationId,
        status 
      });
      throw error;
    }
  }

  // Health check
  async healthCheck() {
    logger.debug('Health check requested');
    
    try {
      const response = await this.makeRequest('/health');
      logger.info('Health check successful', { 
        status: response.status,
        database: response.database 
      });
      return response;
    } catch (error) {
      logger.error('Health check failed', { error: error.message });
      throw error;
    }
  }

  // Utility method to check if user is authenticated
  isAuthenticated() {
    const token = this.getAuthToken();
    if (!token) {
      logger.debug('No auth token found');
      return false;
    }

    try {
      // Basic token validation (check if it's not expired)
      const payload = JSON.parse(atob(token.split('.')[1]));
      const isValid = payload.exp * 1000 > Date.now();
      
      logger.debug('Token validation', { 
        isValid,
        expiresAt: new Date(payload.exp * 1000).toISOString(),
        userId: payload.userId 
      });
      
      if (!isValid) {
        this.removeAuthToken();
        logger.auth('Token expired', false, { userId: payload.userId });
      }
      
      return isValid;
    } catch (error) {
      logger.error('Token validation error', { error: error.message });
      this.removeAuthToken();
      return false;
    }
  }

  // Get user info from token
  getUserInfo() {
    const token = this.getAuthToken();
    if (!token) return null;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return {
        userId: payload.userId,
        email: payload.email
      };
    } catch (error) {
      logger.error('Token parsing error', { error: error.message });
      return null;
    }
  }
}

// Create singleton instance
const apiService = new ApiService();

export default apiService;