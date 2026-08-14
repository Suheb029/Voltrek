import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  FlightTakeoff, 
  LocationOn, 
  Map, 
  Lightbulb,
  Visibility,
  VisibilityOff
} from '@mui/icons-material';
import logo from '../../assets/logo192.png';
import apiService from '../../services/api/apiService';
import logger from '../../services/utils/loggerService';
import '../../styles/Register.css';


const Register = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    logger.userAction('Registration form submitted', { 
      email: formData.email,
      hasVehicleInfo: !!(formData.fullName)
    });

    // Validate passwords match
    if (formData.password !== formData.confirmPassword) {
      logger.warn('Registration validation failed', { 
        reason: 'Passwords do not match',
        email: formData.email
      });
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    // Validate password length
    if (formData.password.length < 6) {
      logger.warn('Registration validation failed', { 
        reason: 'Password too short',
        email: formData.email,
        passwordLength: formData.password.length
      });
      setError('Password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    try {
      // Split full name into first and last name
      const nameParts = formData.fullName.trim().split(' ');
      const first_name = nameParts[0] || '';
      const last_name = nameParts.slice(1).join(' ') || '';

      // Use API service to register
      const response = await apiService.register({
        email: formData.email,
        password: formData.password,
        first_name,
        last_name
      });
      
      if (response.success) {
        // Store login state
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userEmail', formData.email);
        localStorage.setItem('userName', formData.fullName);
        
        logger.userAction('Registration successful', { 
          email: formData.email,
          userId: response.data.userId,
          redirectTo: '/map'
        });
        
        logger.navigation(window.location.pathname, '/map', 'registration_redirect');
        
        // Success - redirect to map
        navigate('/map');
      } else {
        logger.warn('Registration failed - unsuccessful response', { 
          email: formData.email
        });
        setError('Registration failed. Please try again.');
      }
    } catch (error) {
      logger.error('Registration error', { 
        error: error.message,
        email: formData.email,
        errorType: error.name
      });
      setError(error.message || 'Registration failed. Please try again.');
    }
    
    setLoading(false);
  };

  return (
    <div className="register-container">
      {/* Left side - Welcome section */}
      <div className="welcome-section">
        <div className="welcome-content">
          <div className="welcome-logo">
            <img src={logo} alt="Voltrek" className="logo-image" />
            <span className="logo-text">voltrek</span>
          </div>

          <h1 className="welcome-title">Welcome to Voltrek</h1>
          <p className="welcome-subtitle">
            Your ultimate route visualization companion. Create, analyze,
            and discover amenities along your journey.
          </p>

          <div className="feature-cards">
            <div className="feature-card">
              <div className="feature-icon blue">
                <FlightTakeoff />
              </div>
              <h3>Route Creation</h3>
              <p>Design custom routes with our intuitive route builder</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon purple">
                <LocationOn />
              </div>
              <h3>Nearby Amenities</h3>
              <p>Find restaurants, hotels, and attractions on your route</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon green">
                <Map />
              </div>
              <h3>Interactive Map</h3>
              <p>Visualize routes and points of interest in real-time</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon orange">
                <Lightbulb />
              </div>
              <h3>Smart Suggestions</h3>
              <p>Get personalized recommendations for stops and activities</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - Registration form */}
      <div className="register-section">
        <div className="register-form-container">
          <div className="register-header">
            <div className="register-logo">
              <img src={logo} alt="Voltrek" className="logo-image" />
              <span className="logo-text">voltrek</span>
            </div>
          </div>

          <div className="register-content">
            <h1 className="register-title">Create your account</h1>
            <p className="register-subtitle">
              Or <Link to="/" className="login-link">sign in to an existing account</Link>
            </p>

            <form onSubmit={handleSubmit} className="register-form">
              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              <div className="form-group">
                <input
                  type="text"
                  name="fullName"
                  placeholder="Full name"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="form-input"
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <input
                  type="email"
                  name="email"
                  placeholder="Email address"
                  value={formData.email}
                  onChange={handleChange}
                  className="form-input"
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <div className="password-input-container">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Password (min 6 characters)"
                    value={formData.password}
                    onChange={handleChange}
                    className="form-input"
                    required
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading}
                  >
                    {showPassword ? <VisibilityOff /> : <Visibility />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <div className="password-input-container">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    placeholder="Confirm password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="form-input"
                    required
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={loading}
                  >
                    {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                  </button>
                </div>
              </div>

              <button type="submit" className="create-account-btn" disabled={loading}>
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <Link to="/map" className="back-to-home">
              Back to Map
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
