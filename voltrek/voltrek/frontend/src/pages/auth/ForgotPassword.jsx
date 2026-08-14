import { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Email, 
  ArrowBack,
  CheckCircle,
  Error as ErrorIcon
} from '@mui/icons-material';
import logo from '../../assets/logo192.png';
import apiService from '../../services/api/apiService';
import logger from '../../services/utils/loggerService';
import '../../styles/Login.css';


const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    logger.userAction('Forgot password form submitted', { email });

    try {
      const response = await apiService.forgotPassword(email);
      
      if (response.success) {
        setSuccess(true);
        logger.userAction('Forgot password request successful', { email });
      } else {
        setError('Failed to send reset email. Please try again.');
        logger.warn('Forgot password request failed', { email });
      }
    } catch (error) {
      logger.error('Forgot password error', { 
        error: error.message,
        email 
      });
      setError(error.message || 'Failed to send reset email. Please try again.');
    }
    
    setLoading(false);
  };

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
                <h1 className="login-title">Check Your Email</h1>
                <p className="login-subtitle" style={{ marginBottom: '20px' }}>
                  We've sent a password reset link to:
                </p>
                <p style={{ 
                  fontSize: '16px', 
                  fontWeight: '600', 
                  color: '#667eea',
                  marginBottom: '30px',
                  wordBreak: 'break-word'
                }}>
                  {email}
                </p>
              </div>

              <div style={{ 
                background: '#f8f9fa', 
                padding: '20px', 
                borderRadius: '8px', 
                marginBottom: '30px',
                border: '1px solid #e9ecef'
              }}>
                <h3 style={{ margin: '0 0 15px 0', fontSize: '16px', color: '#495057' }}>
                  What to do next:
                </h3>
                <ul style={{ margin: 0, paddingLeft: '20px', color: '#6c757d' }}>
                  <li style={{ marginBottom: '8px' }}>Check your email inbox (and spam folder)</li>
                  <li style={{ marginBottom: '8px' }}>Click the reset link in the email</li>
                  <li style={{ marginBottom: '8px' }}>Create a new password</li>
                  <li>The link expires in 1 hour for security</li>
                </ul>
              </div>

              <div style={{ textAlign: 'center' }}>
                <Link to="/login" className="sign-in-btn" style={{ 
                  display: 'inline-block',
                  textDecoration: 'none',
                  marginBottom: '15px'
                }}>
                  <ArrowBack style={{ marginRight: '8px', fontSize: '18px' }} />
                  Back to Login
                </Link>
                
                <p style={{ margin: '15px 0', color: '#6c757d' }}>
                  Didn't receive the email?
                </p>
                
                <button 
                  onClick={() => {
                    setSuccess(false);
                    setEmail('');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#667eea',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  Try again with a different email
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
              <Email style={{ fontSize: '48px', color: '#667eea', marginBottom: '20px' }} />
              <h1 className="login-title">Forgot Password?</h1>
              <p className="login-subtitle">
                No worries! Enter your email address and we'll send you a link to reset your password.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              {error && (
                <div className="error-message" style={{ display: 'flex', alignItems: 'center' }}>
                  <ErrorIcon style={{ marginRight: '8px', fontSize: '18px' }} />
                  {error}
                </div>
              )}

              <div className="form-group">
                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input"
                  required
                  disabled={loading}
                  style={{ paddingLeft: '45px' }}
                />
                <Email style={{ 
                  position: 'absolute', 
                  left: '15px', 
                  top: '50%', 
                  transform: 'translateY(-50%)',
                  color: '#9ca3af',
                  fontSize: '20px'
                }} />
              </div>

              <button type="submit" className="sign-in-btn" disabled={loading}>
                {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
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

            <div style={{ textAlign: 'center', marginTop: '20px' }}>
              <p style={{ color: '#6c757d', fontSize: '14px', margin: 0 }}>
                Don't have an account?{' '}
                <Link to="/register" style={{ color: '#667eea', textDecoration: 'none' }}>
                  Sign up here
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
