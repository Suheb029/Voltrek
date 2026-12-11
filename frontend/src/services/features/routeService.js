// Route service for saving and loading routes

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

/**
 * Save route to user profile
 * @param {Object} routeData - Route data to save
 * @param {string} token - Auth token
 * @returns {Promise<Object>}
 */
export async function saveRoute(routeData, token) {
  try {
    console.log('API: Saving route with token:', token ? 'present' : 'missing');
    const response = await fetch(`${API_BASE_URL}/routes/save`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(routeData)
    });

    const data = await response.json();
    console.log('API Response:', response.status, data);
    
    if (!response.ok) {
      throw new Error(data.message || data.error || 'Failed to save route');
    }

    return data;
  } catch (error) {
    console.error('Save route error:', error);
    throw error;
  }
}

/**
 * Get all saved routes for user
 * @param {string} token - Auth token
 * @returns {Promise<Array>}
 */
export async function getSavedRoutes(token) {
  try {
    const response = await fetch(`${API_BASE_URL}/routes/saved`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch saved routes');
    }

    return data.routes || [];
  } catch (error) {
    console.error('Get saved routes error:', error);
    throw error;
  }
}

/**
 * Get single saved route
 * @param {string} routeId - Route ID
 * @param {string} token - Auth token
 * @returns {Promise<Object>}
 */
export async function getSavedRoute(routeId, token) {
  try {
    const response = await fetch(`${API_BASE_URL}/routes/saved/${routeId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch route');
    }

    return data.route;
  } catch (error) {
    console.error('Get route error:', error);
    throw error;
  }
}

/**
 * Delete saved route
 * @param {string} routeId - Route ID
 * @param {string} token - Auth token
 * @returns {Promise<Object>}
 */
export async function deleteSavedRoute(routeId, token) {
  try {
    const response = await fetch(`${API_BASE_URL}/routes/saved/${routeId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Failed to delete route');
    }

    return data;
  } catch (error) {
    console.error('Delete route error:', error);
    throw error;
  }
}

/**
 * Update saved route name
 * @param {string} routeId - Route ID
 * @param {string} name - New route name
 * @param {string} token - Auth token
 * @returns {Promise<Object>}
 */
export async function updateRouteName(routeId, name, token) {
  try {
    const response = await fetch(`${API_BASE_URL}/routes/saved/${routeId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ name })
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Failed to update route');
    }

    return data;
  } catch (error) {
    console.error('Update route error:', error);
    throw error;
  }
}