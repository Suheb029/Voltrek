// services/emailService.js
const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    try {
      // Configure email transporter
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: process.env.SMTP_PORT || 587,
        secure: false, // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      logger.info('Email service initialized', {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: process.env.SMTP_PORT || 587
      });
    } catch (error) {
      logger.error('Failed to initialize email service', { error });
    }
  }

  async sendPasswordResetEmail(email, resetToken, firstName) {
    try {
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
      
      const mailOptions = {
        from: `"Voltrek Support" <${process.env.SMTP_USER}>`,
        to: email,
        subject: 'Reset Your Voltrek Password',
        html: this.getPasswordResetTemplate(firstName, resetUrl, resetToken)
      };

      if (!this.transporter) {
        throw new Error('Email service not initialized');
      }

      const info = await this.transporter.sendMail(mailOptions);
      
      logger.info('Password reset email sent', {
        email,
        messageId: info.messageId,
        resetToken: resetToken.substring(0, 8) + '...' // Log partial token for debugging
      });

      return { success: true, messageId: info.messageId };
    } catch (error) {
      logger.error('Failed to send password reset email', {
        email,
        error: error.message
      });
      
      // For development, return success even if email fails
      if (process.env.NODE_ENV === 'development') {
        logger.warn('Development mode: Simulating email send success', { email, resetToken });
        return { success: true, messageId: 'dev-mode-' + Date.now() };
      }
      
      throw error;
    }
  }

  getPasswordResetTemplate(firstName, resetUrl, resetToken) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reset Your Voltrek Password</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
          .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .button:hover { background: #5a6fd8; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
          .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
          .token-info { background: #e3f2fd; border: 1px solid #bbdefb; padding: 15px; border-radius: 5px; margin: 20px 0; font-family: monospace; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔐 Password Reset Request</h1>
            <p>Voltrek - Your EV Journey Companion</p>
          </div>
          
          <div class="content">
            <h2>Hello ${firstName || 'there'}!</h2>
            
            <p>We received a request to reset your Voltrek account password. If you made this request, click the button below to reset your password:</p>
            
            <div style="text-align: center;">
              <a href="${resetUrl}" class="button">Reset My Password</a>
            </div>
            
            <div class="warning">
              <strong>⚠️ Important:</strong> This link will expire in 1 hour for security reasons.
            </div>
            
            <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
            <div class="token-info">
              ${resetUrl}
            </div>
            
            <p><strong>If you didn't request this password reset:</strong></p>
            <ul>
              <li>You can safely ignore this email</li>
              <li>Your password will remain unchanged</li>
              <li>Consider changing your password if you're concerned about account security</li>
            </ul>
            
            <div class="footer">
              <p>This email was sent by Voltrek Support</p>
              <p>If you have questions, please contact our support team</p>
              <p><small>Reset Token: ${resetToken.substring(0, 8)}... (for support reference)</small></p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  async verifyConnection() {
    try {
      if (!this.transporter) {
        throw new Error('Email service not initialized');
      }
      
      await this.transporter.verify();
      logger.info('Email service connection verified');
      return true;
    } catch (error) {
      logger.error('Email service connection failed', { error });
      return false;
    }
  }
}

module.exports = new EmailService();