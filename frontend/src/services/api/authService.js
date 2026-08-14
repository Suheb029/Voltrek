// Authentication Service - localStorage-based helpers

/**
 * Check if user is logged in (token-based)
 */
export function isAuthenticated() {
  const token = localStorage.getItem('voltrek_token');
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

/**
 * Get current user email
 */
export function getCurrentUser() {
  return localStorage.getItem('userEmail');
}

/**
 * Logout user - clears all stored auth data
 */
export function logout() {
  localStorage.removeItem('voltrek_token');
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('userEmail');
  localStorage.removeItem('userName');
}
