import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface EmailOptions {
    to: string;
    subject: string;
    html: string;
    text?: string;
}

export interface BookingConfirmationData {
    userName: string;
    userEmail: string;
    spaceName: string;
    bookingDate: string;
    bookingTime: string;
    totalAmount: number;
    bookingId: string;
    spaceAddress: string;
}

export interface PasswordResetData {
    userName: string;
    userEmail: string;
    resetToken: string;
    resetUrl: string;
}

@Injectable()
export class EmailService {
    private readonly logger = new Logger(EmailService.name);
    private transporter: nodemailer.Transporter;

    constructor(private configService: ConfigService) {
        this.initializeTransporter();
    }

    private initializeTransporter() {
        const smtpHost = this.configService.get<string>('SMTP_HOST');
        const smtpPort = this.configService.get<number>('SMTP_PORT', 587);
        const smtpUser = this.configService.get<string>('SMTP_USER');
        const smtpPass = this.configService.get<string>('SMTP_PASSWORD');

        if (!smtpHost || !smtpUser || !smtpPass) {
            this.logger.warn('SMTP configuration not found. Email sending will be disabled.');
            return;
        }

        this.transporter = nodemailer.createTransport({
            host: smtpHost,
            port: smtpPort,
            secure: smtpPort === 465, // true for 465, false for other ports
            auth: {
                user: smtpUser,
                pass: smtpPass,
            },
        });

        // Verify connection
        this.transporter.verify((error, success) => {
            if (error) {
                this.logger.error('SMTP connection failed:', error);
            } else {
                this.logger.log('SMTP server connection established successfully');
            }
        });
    }

    async sendEmail(options: EmailOptions): Promise<boolean> {
        if (!this.transporter) {
            this.logger.warn('Email transporter not configured. Skipping email send.');
            return false;
        }

        try {
            const from = this.configService.get<string>('SMTP_FROM', 'noreply@fanpit.com');

            const info = await this.transporter.sendMail({
                from: `"FanPit" <${from}>`,
                to: options.to,
                subject: options.subject,
                text: options.text,
                html: options.html,
            });

            this.logger.log(`Email sent successfully to ${options.to}: ${info.messageId}`);
            return true;
        } catch (error) {
            this.logger.error(`Failed to send email to ${options.to}:`, error);
            return false;
        }
    }

    async sendBookingConfirmation(data: BookingConfirmationData): Promise<boolean> {
        const subject = `Booking Confirmed - ${data.spaceName}`;

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <title>Booking Confirmation</title>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; }
                    .content { padding: 30px 20px; }
                    .booking-details { background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
                    .detail-row { display: flex; justify-content: space-between; margin: 10px 0; }
                    .amount { font-size: 24px; font-weight: bold; color: #16a34a; }
                    .footer { background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 14px; color: #666; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🎉 Booking Confirmed!</h1>
                    </div>
                    
                    <div class="content">
                        <p>Hi ${data.userName},</p>
                        
                        <p>Great news! Your booking has been confirmed. Here are your booking details:</p>
                        
                        <div class="booking-details">
                            <h3>Booking Details</h3>
                            <div class="detail-row">
                                <strong>Booking ID:</strong>
                                <span>${data.bookingId}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Space:</strong>
                                <span>${data.spaceName}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Date & Time:</strong>
                                <span>${data.bookingDate} at ${data.bookingTime}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Location:</strong>
                                <span>${data.spaceAddress}</span>
                            </div>
                            <div class="detail-row">
                                <strong>Total Amount:</strong>
                                <span class="amount">₹${(data.totalAmount / 100).toFixed(2)}</span>
                            </div>
                        </div>
                        
                        <p><strong>What's next?</strong></p>
                        <ul>
                            <li>Save this email for your records</li>
                            <li>Arrive on time for your booking</li>
                            <li>Bring a valid ID for verification</li>
                            <li>Contact us if you need to make any changes</li>
                        </ul>
                        
                        <p>Thank you for choosing FanPit! We hope you have a great experience.</p>
                        
                        <p>Best regards,<br>The FanPit Team</p>
                    </div>
                    
                    <div class="footer">
                        <p>Questions? Reply to this email or contact us at support@fanpit.com</p>
                        <p>© 2025 FanPit. All rights reserved.</p>
                    </div>
                </div>
            </body>
            </html>
        `;

        const text = `
            Booking Confirmed!
            
            Hi ${data.userName},
            
            Your booking has been confirmed:
            
            Booking ID: ${data.bookingId}
            Space: ${data.spaceName}
            Date & Time: ${data.bookingDate} at ${data.bookingTime}
            Location: ${data.spaceAddress}
            Total Amount: ₹${(data.totalAmount / 100).toFixed(2)}
            
            Thank you for choosing FanPit!
        `;

        return this.sendEmail({
            to: data.userEmail,
            subject,
            html,
            text,
        });
    }

    async sendPasswordResetEmail(data: PasswordResetData): Promise<boolean> {
        const subject = 'Reset Your FanPit Password';

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <title>Password Reset</title>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background-color: #EF4444; color: white; padding: 20px; text-align: center; }
                    .content { padding: 30px 20px; }
                    .reset-button { 
                        display: inline-block; 
                        background-color: #EF4444; 
                        color: white; 
                        padding: 12px 30px; 
                        text-decoration: none; 
                        border-radius: 5px; 
                        margin: 20px 0; 
                    }
                    .warning { 
                        background-color: #FEF3C7; 
                        border: 1px solid #F59E0B; 
                        padding: 15px; 
                        border-radius: 5px; 
                        margin: 20px 0; 
                    }
                    .footer { background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 14px; color: #666; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🔐 Password Reset Request</h1>
                    </div>
                    
                    <div class="content">
                        <p>Hi ${data.userName},</p>
                        
                        <p>We received a request to reset your FanPit account password. If you made this request, click the button below to reset your password:</p>
                        
                        <div style="text-align: center;">
                            <a href="${data.resetUrl}" class="reset-button">Reset Password</a>
                        </div>
                        
                        <p>Or copy and paste this link into your browser:</p>
                        <p style="word-break: break-all; background-color: #f8f9fa; padding: 10px; border-radius: 5px;">
                            ${data.resetUrl}
                        </p>
                        
                        <div class="warning">
                            <strong>⚠️ Security Notice:</strong>
                            <ul>
                                <li>This link will expire in 1 hour</li>
                                <li>If you didn't request this reset, please ignore this email</li>
                                <li>Your password won't change until you access the link above</li>
                            </ul>
                        </div>
                        
                        <p>If you're having trouble with the button above, you can also use the reset token directly:</p>
                        <p><strong>Reset Token:</strong> <code>${data.resetToken}</code></p>
                        
                        <p>Best regards,<br>The FanPit Team</p>
                    </div>
                    
                    <div class="footer">
                        <p>Questions? Contact us at support@fanpit.com</p>
                        <p>© 2025 FanPit. All rights reserved.</p>
                    </div>
                </div>
            </body>
            </html>
        `;

        const text = `
            Password Reset Request
            
            Hi ${data.userName},
            
            We received a request to reset your FanPit account password.
            
            To reset your password, visit: ${data.resetUrl}
            
            Or use this reset token: ${data.resetToken}
            
            This link will expire in 1 hour.
            
            If you didn't request this reset, please ignore this email.
            
            Best regards,
            The FanPit Team
        `;

        return this.sendEmail({
            to: data.userEmail,
            subject,
            html,
            text,
        });
    }

    async sendBookingCancellation(data: any): Promise<boolean> {
        // TODO: Implement booking cancellation email
        return true;
    }

    async sendBookingReminder(data: any): Promise<boolean> {
        // TODO: Implement booking reminder email
        return true;
    }
}
