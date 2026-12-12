import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Lock, 
  Visibility,
  VisibilityOff,
  CheckCircle,
  Error as ErrorIcon,
  ArrowBack
} from '@mui/icons-material';
import logo from '../../assets/logo192.png';
import apiService from '../../services/api/apiService';
import logger from '../../services/utils/loggerService';
import '../../styles/Login.css';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [tokenValid, setTokenValid] = useState(null);
  const [userEmail, setUserEmail] = useState('');

  useEffect(() => {
    if (!token) {
      setTokenValid(false);
      setError('Invalid reset link. Please request a new password reset.');
      return;
    }

    // Verify token on component mount
    const verifyToken = async () => {
      try {
        logger.userAction('Verifying reset token');
        const response = await apiService.verifyResetToken(token);
        
        if (response.valid) {
          setTokenValid(true);
          setUserEmail(response.email);
          logger.userAction('Reset token verified', { email: response.email });
        } else {
          setTokenValid(false);
          setError('This reset link is invalid or has expired. Please request a new password reset.');
          logger.warn('Invalid reset token');
        }
      } catch (error) {
        setTokenValid(false);
        setError('This reset link is invalid or has expired. Please request a new password reset.');
        logger.error('Token verification failed', { error: error.message });
      }
    };

    verifyToken();
  }, [token]);

  const validatePassword = (password) => {
    if (password.length < 6) {
      return 'Password must be at least 6 characters long';
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate passwords
    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    logger.userAction('Reset password form submitted');

    try {
      const response = await apiService.resetPassword(token, password);
      
      if (response.success) {
        setSuccess(true);
        logger.userAction('Password reset successful');
        
        // Redirect to login after 3 seconds
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } else {
        setError('Failed to reset password. Please try again.');
        logger.warn('Password reset failed');
      }
    } catch (error) {
      logger.error('Password reset error', { error: error.message });
      setError(error.message || 'Failed to reset password. Please try again.');
    }
    
    setLoading(false);
  };

  // Loading state while verifying token
  if (tokenValid === null) {
    return (
      <div className="login-container">
        <div className="login-section" style={{ width: '100%', maxWidth: '500px', margin: '0 auto' }}>
          <div className="login-form-container">
            <div className="login-header">
              <div className="login-logo">
                <img src={logo} alt="Voltrek" className="logo-image" />
                <span className="logo-text">voltrek</span>
              </div>
            </div>
            <div className="login-content" style={{ textAlign: 'center' }}>
              <div style={{ padding: '40px 0' }}>
                <div className="loading-spinner" style={{
                  width: '40px',
                  height: '40px',
                  border: '4px solid #f3f3f3',
                  borderTop: '4px solid #667eea',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  margin: '0 auto 20px'
                }}></div>
                <p>Verifying reset link...</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Success state
  if (success) {
    return (
      <div className="login-container">
        <div className="login-section" style={{ width: '100%', maxWidth: '500px', margin: '0 auto' }}>
          <div className="login-form-container">
            <div className="login-header">
              <div className="login-logo">
                <img src={logo} alt="Voltrek" className="logo-image" />
                <span className="logo-text">voltrek</span>
              </div>
            </div>

            <div className="login-content">
              <div style={{ textAlign: 'center', marginBottom: '30px' }}>
                <CheckCircle style={{ fontSize: '64px', color: '#4CAF50', marginBottom: '20px' }} />
                <h1 className="login-title">Password Reset Successful!</h1>
                <p className="login-subtitle">
                  Your password has been successfully reset. You can now login with your new password.
                </p>
                <p style={{ color: '#6c757d', fontSize: '14px', marginTop: '20px' }}>
                  Redirecting to login page in 3 seconds...
                </p>
              </div>

              <div style={{ textAlign: 'center' }}>
                <Link to="/login" className="sign-in-btn" style={{ 
                  display: 'inline-block',
                  textDecoration: 'none'
                }}>
                  Go to Login Now
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Invalid token state
  if (tokenValid === false) {
    return (
      <div className="login-container">
        <div className="login-section" style={{ width: '100%', maxWidth: '500px', margin: '0 auto' }}>
          <div className="login-form-container">
            <div className="login-header">
              <div className="login-logo">
                <img src={logo} alt="Voltrek" className="logo-image" />
                <span className="logo-text">voltrek</span>
              </div>
            </div>

            <div className="login-content">
              <div style={{ textAlign: 'center', marginBottom: '30px' }}>
                <ErrorIcon style={{ fontSize: '64px', color: '#f44336', marginBottom: '20px' }} />
                <h1 className="login-title">Invalid Reset Link</h1>
                <p className="login-subtitle">
                  {error}
                </p>
              </div>

              <div style={{ textAlign: 'center' }}>
                <Link to="/forgot-password" className="sign-in-btn" style={{ 
                  display: 'inline-block',
                  textDecoration: 'none',
                  marginBottom: '15px'
                }}>
                  Request New Reset Link
                </Link>
                
                <br />
                
                <Link to="/login" style={{ 
                  color: '#667eea', 
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  fontSize: '14px'
                }}>
                  <ArrowBack style={{ marginRight: '8px', fontSize: '16px' }} />
                  Back to Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Reset password form
  return (
    <div className="login-container">
      <div className="login-section" style={{ width: '100%', maxWidth: '500px', margin: '0 auto' }}>
        <div className="login-form-container">
          <div className="login-header">
            <div className="login-logo">
              <img src={logo} alt="Voltrek" className="logo-image" />
              <span className="logo-text">voltrek</span>
            </div>
          </div>

          <div className="login-content">
            <div style={{ textAlign: 'center', marginBottom: '30px' }}>
              <Lock style={{ fontSize: '48px', color: '#667eea', marginBottom: '20px' }} />
              <h1 className="login-title">Reset Your Password</h1>
              <p className="login-subtitle">
                Enter a new password for your account
              </p>
              {userEmail && (
                <p style={{ 
                  fontSize: '14px', 
                  color: '#6c757d',
                  marginTop: '10px'
                }}>
                  Resetting password for: <strong>{userEmail}</strong>
                </p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              {error && (
                <div className="error-message" style={{ display: 'flex', alignItems: 'center' }}>
                  <ErrorIcon style={{ marginRight: '8px', fontSize: '18px' }} />
                  {error}
                </div>
              )}

              <div className="form-group">
                <div className="password-input-container">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="New password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="form-input"
                    required
                    disabled={loading}
                    minLength={6}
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
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="form-input"
                    required
                    disabled={loading}
                    minLength={6}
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

              <div style={{ 
                fontSize: '12px', 
                color: '#6c757d', 
                marginBottom: '20px',
                padding: '10px',
                background: '#f8f9fa',
                borderRadius: '4px'
              }}>
                Password requirements:
                <ul style={{ margin: '5px 0 0 0', paddingLeft: '20px' }}>
                  <li>At least 6 characters long</li>
                  <li>Both passwords must match</li>
                </ul>
              </div>

              <button type="submit" className="sign-in-btn" disabled={loading}>
                {loading ? 'Resetting Password...' : 'Reset Password'}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: '30px' }}>
              <Link to="/login" style={{ 
                color: '#667eea', 
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                fontSize: '14px'
              }}>
                <ArrowBack style={{ marginRight: '8px', fontSize: '16px' }} />
                Back to Login
              </Link>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default ResetPassword;