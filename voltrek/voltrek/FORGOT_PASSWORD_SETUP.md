# Forgot Password Functionality - Setup Guide

This document explains the complete forgot password functionality implemented for the Voltrek application.

## 🚀 Features Implemented

### Backend Features
- **Password Reset Token System**: Secure token-based password reset
- **Email Service**: Automated password reset emails with HTML templates
- **Database Integration**: Reset token storage with expiration
- **Security Logging**: Comprehensive logging of all password reset activities
- **Token Validation**: Secure token verification and expiration handling

### Frontend Features
- **Forgot Password Page**: User-friendly form to request password reset
- **Reset Password Page**: Secure form to set new password with token validation
- **Email Confirmation**: Success page with clear instructions
- **Error Handling**: Comprehensive error states and user feedback
- **Responsive Design**: Mobile-friendly interface matching app design

## 📁 Files Added/Modified

### Backend Files
```
voltrek/backend/
├── models/User.js                    # Added reset token methods
├── routes/auth.js                    # Added forgot/reset password routes
├── services/emailService.js         # NEW - Email service with templates
├── middleware/logging.js             # Added password reset logging
├── scripts/testForgotPassword.js    # NEW - Test script
├── .env                             # Added SMTP configuration
└── package.json                     # Added nodemailer dependency
```

### Frontend Files
```
voltrek/frontend/
├── src/
│   ├── pages/
│   │   ├── ForgotPassword.jsx       # NEW - Forgot password page
│   │   └── ResetPassword.jsx        # NEW - Reset password page
│   ├── services/apiService.js       # Added password reset methods
│   └── App.jsx                      # Added new routes
```

## 🔧 Setup Instructions

### 1. Backend Setup

#### Install Dependencies
```bash
cd voltrek/backend
npm install nodemailer
```

#### Configure Email Service
Update `voltrek/backend/.env` with your SMTP settings:

```env
# Email Configuration (for password reset)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

**For Gmail Users:**
1. Enable 2-Factor Authentication
2. Generate an App Password (not your regular password)
3. Use the App Password in `SMTP_PASS`

#### Database Updates
The user table will be automatically updated with reset token fields when you restart the server:
- `reset_token` (VARCHAR 255)
- `reset_token_expires` (DATETIME)

### 2. Test the Implementation

Run the test script to verify everything works:

```bash
cd voltrek/backend
node scripts/testForgotPassword.js
```

### 3. Start the Application

```bash
# Backend
cd voltrek/backend
npm run dev

# Frontend (in another terminal)
cd voltrek/frontend
npm run dev
```

## 🔄 User Flow

### 1. Request Password Reset
1. User goes to `/login`
2. Clicks "Forgot password?" link
3. Enters email address on `/forgot-password`
4. Receives confirmation message
5. Checks email for reset link

### 2. Reset Password
1. User clicks reset link in email
2. Redirected to `/reset-password?token=...`
3. Token is automatically verified
4. User enters new password (with confirmation)
5. Password is reset successfully
6. User is redirected to login page

## 🛡️ Security Features

### Token Security
- **Cryptographically Secure**: Uses `crypto.randomBytes(32)`
- **Time-Limited**: Tokens expire after 1 hour
- **Single Use**: Tokens are cleared after successful reset
- **Database Indexed**: Fast token lookups with database indexing

### Email Security
- **No Email Enumeration**: Always returns success to prevent email discovery
- **Secure Templates**: HTML email templates with security warnings
- **Development Mode**: Works without SMTP configuration in development

### Logging & Monitoring
- **Comprehensive Logging**: All password reset activities are logged
- **Security Events**: Failed attempts and suspicious activities tracked
- **User Activity**: Password reset requests and completions logged

## 🎨 UI/UX Features

### Design Consistency
- **Matches App Theme**: Uses existing Voltrek design system
- **Responsive Layout**: Works on all device sizes
- **Loading States**: Clear feedback during API calls
- **Error Handling**: User-friendly error messages

### User Experience
- **Clear Instructions**: Step-by-step guidance throughout process
- **Visual Feedback**: Icons and colors indicate status
- **Accessibility**: Proper form labels and keyboard navigation
- **Progressive Enhancement**: Works with JavaScript disabled

## 📧 Email Template Features

### Professional Design
- **Branded Template**: Voltrek logo and colors
- **Clear Call-to-Action**: Prominent reset button
- **Security Information**: Expiration time and security warnings
- **Fallback Link**: Copy-paste URL if button doesn't work

### Content
- **Personalized**: Uses user's first name
- **Security Warnings**: Clear instructions about suspicious activity
- **Support Information**: Contact details for help
- **Token Reference**: Partial token for support reference

## 🧪 Testing

### Manual Testing Checklist
- [ ] Request password reset with valid email
- [ ] Request password reset with invalid email
- [ ] Click reset link from email
- [ ] Try expired reset token
- [ ] Try invalid reset token
- [ ] Reset password successfully
- [ ] Try to reuse reset token
- [ ] Test email delivery (if SMTP configured)

### Automated Testing
Run the test script:
```bash
node scripts/testForgotPassword.js
```

## 🔍 API Endpoints

### POST `/api/auth/forgot-password`
Request password reset email
```json
{
  "email": "user@example.com"
}
```

### POST `/api/auth/reset-password`
Reset password with token
```json
{
  "token": "reset-token-here",
  "password": "newpassword123"
}
```

### GET `/api/auth/verify-reset-token/:token`
Verify if reset token is valid
```json
{
  "valid": true,
  "email": "user@example.com",
  "firstName": "John"
}
```

## 🚨 Troubleshooting

### Common Issues

#### Email Not Sending
- Check SMTP credentials in `.env`
- Verify Gmail App Password (not regular password)
- Check firewall/network restrictions
- Review server logs for email errors

#### Token Validation Fails
- Check database connection
- Verify token hasn't expired (1 hour limit)
- Ensure token hasn't been used already
- Check for URL encoding issues

#### Frontend Routing Issues
- Verify routes are added to `App.jsx`
- Check for typos in route paths
- Ensure React Router is properly configured

### Development Mode
In development, emails will be simulated even without SMTP configuration. Check server logs for email content.

## 🔮 Future Enhancements

### Potential Improvements
- **Rate Limiting**: Prevent password reset spam
- **Account Lockout**: Temporary lockout after multiple failed attempts
- **Email Templates**: Multiple template options
- **SMS Reset**: Alternative reset method via SMS
- **Admin Dashboard**: Monitor password reset activities

### Security Enhancements
- **CAPTCHA**: Prevent automated attacks
- **IP Tracking**: Monitor suspicious IP addresses
- **Device Fingerprinting**: Detect unusual devices
- **Two-Factor Reset**: Require 2FA for password reset

## 📞 Support

If you encounter any issues with the forgot password functionality:

1. Check the server logs in `voltrek/backend/logs/`
2. Run the test script to verify setup
3. Review this documentation for configuration steps
4. Check email service configuration

The forgot password system is now fully functional and ready for production use!