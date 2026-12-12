import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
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
import '../../styles/Login.css';


const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    logger.userAction('Login form submitted', { email });

    try {
      // Use API service to login
      const response = await apiService.login({ email, password });
      
      if (response.success) {
        // Store login state
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('userEmail', email);
        localStorage.setItem('userName', `${response.data.first_name} ${response.data.last_name}`);
        
        logger.userAction('Login successful', { 
          email,
          userId: response.data.userId,
          redirectTo: '/map'
        });
        
        logger.navigation(window.location.pathname, '/map', 'login_redirect');
        
        const redirectTo = location.state?.from?.pathname
          ? `${location.state.from.pathname}${location.state.from.search || ''}`
          : '/map';

        // Success - redirect to requested destination or map
        navigate(redirectTo, { replace: true });
      } else {
        logger.warn('Login failed - unsuccessful response', { email });
        setError('Login failed. Please try again.');
      }
    } catch (error) {
      logger.error('Login error', { 
        error: error.message,
        email,
        errorType: error.name
      });
      setError(error.message || 'Invalid email or password. Please try again.');
    }
    
    setLoading(false);
  };

  return (
    <div className="login-container">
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

      {/* Right side - Login form */}
      <div className="login-section">
        <div className="login-form-container">
          <div className="login-header">
            <div className="login-logo">
              <img src={logo} alt="Voltrek" className="logo-image" />
              <span className="logo-text">voltrek</span>
            </div>
          </div>

          <div className="login-content">
            <h1 className="login-title">Sign in to your account</h1>
            <p className="login-subtitle">
              Or <Link to="/register" className="register-link">create a new account</Link>
            </p>

            <form onSubmit={handleSubmit} className="login-form">
              {error && (
                <div className="error-message">
                  {error}
                </div>
              )}

              <div className="form-group">
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input"
                  required
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <div className="password-input-container">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
                <Link to="/forgot-password" className="forgot-password">
                  Forgot password?
                </Link>
              </div>

              <button type="submit" className="sign-in-btn" disabled={loading}>
                {loading ? 'Signing In...' : 'Sign In'}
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

export default Login;
