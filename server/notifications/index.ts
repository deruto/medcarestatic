import { Resend } from 'resend';
import type { Booking, Contact, SmileAnalysis } from '@shared/schema';

// Notification service interfaces for extensibility
export interface INotificationService {
  sendBookingConfirmation(booking: Booking): Promise<boolean>;
  sendContactConfirmation(contact: Contact): Promise<boolean>;
  sendSmileAnalysisConfirmation(analysis: SmileAnalysis): Promise<boolean>;
}

export interface IEmailService {
  sendEmail(to: string, subject: string, html: string): Promise<boolean>;
}

export interface ITelegramService {
  sendMessage(chatId: string, message: string): Promise<boolean>;
}

export interface IWhatsAppService {
  sendMessage(phoneNumber: string, message: string): Promise<boolean>;
}

// Email service using Resend
export class ResendEmailService implements IEmailService {
  private resend: Resend;

  constructor(apiKey: string) {
    this.resend = new Resend(apiKey);
  }

  async sendEmail(to: string, subject: string, html: string): Promise<boolean> {
    try {
      console.log('Attempting to send email to:', to);
      console.log('API Key format check - starts with "re_":', this.resend ? 'API key configured' : 'API key missing');
      
      const { data, error } = await this.resend.emails.send({
        from: 'Medcare Dwarka <onboarding@resend.dev>',
        to: [to],
        subject,
        html,
      });

      if (error) {
        console.error('Resend error details:', JSON.stringify(error, null, 2));
        return false;
      }

      console.log('Email sent successfully:', data?.id);
      return true;
    } catch (error) {
      console.error('Failed to send email - caught exception:', error);
      return false;
    }
  }
}

// Placeholder services for future implementation
export class TelegramService implements ITelegramService {
  async sendMessage(chatId: string, message: string): Promise<boolean> {
    console.log(`[Telegram] Would send to ${chatId}: ${message}`);
    // TODO: Implement Telegram Bot API integration
    return true;
  }
}

export class WhatsAppService implements IWhatsAppService {
  async sendMessage(phoneNumber: string, message: string): Promise<boolean> {
    console.log(`[WhatsApp] Would send to ${phoneNumber}: ${message}`);
    // TODO: Implement WhatsApp Business API integration
    return true;
  }
}

// Main notification service that orchestrates all channels
export class NotificationService implements INotificationService {
  private emailService?: IEmailService;
  private telegramService?: ITelegramService;
  private whatsAppService?: IWhatsAppService;

  constructor(
    emailService?: IEmailService,
    telegramService?: ITelegramService,
    whatsAppService?: IWhatsAppService
  ) {
    this.emailService = emailService;
    this.telegramService = telegramService;
    this.whatsAppService = whatsAppService;
  }

  async sendBookingConfirmation(booking: Booking): Promise<boolean> {
    const customerSubject = 'Booking Confirmation - Medcare Dwarka Dental Clinic';
    const customerHtml = this.generateBookingConfirmationHtml(booking);
    
    const clinicSubject = `New Booking Alert - ${booking.service}`;
    const clinicHtml = this.generateClinicNotificationHtml(booking);
    
    let emailSent = true;
    
    // Send confirmation to customer
    if (this.emailService && booking.email) {
      emailSent = await this.emailService.sendEmail(booking.email, customerSubject, customerHtml);
    }
    
    // Send notification to clinic (you)
    if (this.emailService) {
      const clinicEmail = 'guptadevesh29@gmail.com'; // Your email for booking notifications
      await this.emailService.sendEmail(clinicEmail, clinicSubject, clinicHtml);
    }

    // Send to additional channels if configured
    if (this.telegramService && booking.phone) {
      await this.telegramService.sendMessage(booking.phone, this.generateBookingConfirmationText(booking));
    }

    if (this.whatsAppService && booking.phone) {
      await this.whatsAppService.sendMessage(booking.phone, this.generateBookingConfirmationText(booking));
    }

    return emailSent;
  }

  async sendContactConfirmation(contact: Contact): Promise<boolean> {
    const subject = 'Thank you for contacting Medcare Dwarka';
    const html = this.generateContactConfirmationHtml(contact);
    
    if (this.emailService && contact.email) {
      return await this.emailService.sendEmail(contact.email, subject, html);
    }
    return true;
  }

  async sendSmileAnalysisConfirmation(analysis: SmileAnalysis): Promise<boolean> {
    const subject = 'Smile Analysis Request Received - Medcare Dwarka';
    const html = this.generateSmileAnalysisConfirmationHtml(analysis);
    
    if (this.emailService && analysis.email) {
      return await this.emailService.sendEmail(analysis.email, subject, html);
    }
    return true;
  }

  private generateBookingConfirmationHtml(booking: Booking): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Booking Confirmation</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="margin: 0; font-size: 28px;">Medcare Dwarka</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px;">Advanced Dental Care</p>
      </div>
      
      <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
        <h2 style="color: #667eea; margin-top: 0;">Booking Confirmation</h2>
        
        <p>Dear ${booking.name},</p>
        
        <p>Thank you for booking an appointment with Medcare Dwarka Dental Clinic. We have received your request and will contact you shortly to confirm your appointment.</p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea;">
          <h3 style="margin-top: 0; color: #333;">Booking Details</h3>
          <p><strong>Service:</strong> ${booking.service}</p>
          <p><strong>Name:</strong> ${booking.name}</p>
          <p><strong>Phone:</strong> ${booking.phone}</p>
          <p><strong>Email:</strong> ${booking.email}</p>
          ${booking.date ? `<p><strong>Preferred Date:</strong> ${booking.date}</p>` : ''}
          ${booking.notes ? `<p><strong>Notes:</strong> ${booking.notes}</p>` : ''}
        </div>
        
        <h3 style="color: #667eea;">What's Next?</h3>
        <ul style="padding-left: 20px;">
          <li>Our team will contact you within 24 hours to confirm your appointment</li>
          <li>We'll schedule a convenient time that works for both parties</li>
          <li>You'll receive appointment details and preparation instructions</li>
        </ul>
        
        <div style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <h4 style="margin-top: 0; color: #1976d2;">Contact Information</h4>
          <p style="margin: 5px 0;"><strong>Address:</strong> Sector 12, Dwarka, New Delhi</p>
          <p style="margin: 5px 0;"><strong>Phone:</strong> +91-XXXX-XXXX-XX</p>
          <p style="margin: 5px 0;"><strong>Email:</strong> info@medcaredwarka.com</p>
        </div>
        
        <p>We look forward to providing you with exceptional dental care using our state-of-the-art laser dentistry technology.</p>
        
        <p style="margin-top: 30px;">
          Best regards,<br>
          <strong>Team Medcare Dwarka</strong>
        </p>
      </div>
    </body>
    </html>
    `;
  }

  private generateContactConfirmationHtml(contact: Contact): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Contact Confirmation</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="margin: 0; font-size: 28px;">Medcare Dwarka</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px;">Advanced Dental Care</p>
      </div>
      
      <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
        <h2 style="color: #667eea; margin-top: 0;">Thank You for Contacting Us</h2>
        
        <p>Dear ${contact.name},</p>
        
        <p>We have received your inquiry and appreciate you reaching out to Medcare Dwarka Dental Clinic. Our team will review your message and respond within 24 hours.</p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea;">
          <h3 style="margin-top: 0; color: #333;">Your Message</h3>
          <p><strong>Subject:</strong> ${contact.subject}</p>
          <p><strong>Message:</strong> ${contact.message}</p>
        </div>
        
        <p>If you have an urgent dental concern, please don't hesitate to call us directly at +91-XXXX-XXXX-XX.</p>
        
        <p style="margin-top: 30px;">
          Best regards,<br>
          <strong>Team Medcare Dwarka</strong>
        </p>
      </div>
    </body>
    </html>
    `;
  }

  private generateSmileAnalysisConfirmationHtml(analysis: SmileAnalysis): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Smile Analysis Request</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="margin: 0; font-size: 28px;">Medcare Dwarka</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px;">Advanced Dental Care</p>
      </div>
      
      <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
        <h2 style="color: #667eea; margin-top: 0;">Smile Analysis Request Received</h2>
        
        <p>Dear ${analysis.name},</p>
        
        <p>Thank you for requesting our professional smile analysis service. We have received your submission and photos.</p>
        
        <div style="background: #fff3e0; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ff9800;">
          <h3 style="margin-top: 0; color: #e65100;">Payment Required</h3>
          <p><strong>Analysis Fee:</strong> ₹2,500</p>
          <p>Please complete the payment to proceed with your smile analysis. Our dental experts will provide detailed recommendations within 48 hours after payment confirmation.</p>
        </div>
        
        <h3 style="color: #667eea;">What's Included?</h3>
        <ul style="padding-left: 20px;">
          <li>Professional dental assessment of your smile</li>
          <li>Personalized treatment recommendations</li>
          <li>Digital smile preview (if applicable)</li>
          <li>Consultation with our lead cosmetic dentist</li>
        </ul>
        
        <p>We'll contact you shortly with payment details and next steps.</p>
        
        <p style="margin-top: 30px;">
          Best regards,<br>
          <strong>Team Medcare Dwarka</strong>
        </p>
      </div>
    </body>
    </html>
    `;
  }

  private generateClinicNotificationHtml(booking: Booking): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>New Booking Alert</title>
    </head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="margin: 0; font-size: 28px;">🚨 New Booking Alert</h1>
        <p style="margin: 10px 0 0 0; font-size: 16px;">Medcare Dwarka Dental Clinic</p>
      </div>
      
      <div style="background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px;">
        <h2 style="color: #e74c3c; margin-top: 0;">New Appointment Request</h2>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #e74c3c;">
          <h3 style="margin-top: 0; color: #333;">Patient Details</h3>
          <p><strong>Name:</strong> ${booking.name}</p>
          <p><strong>Phone:</strong> ${booking.phone}</p>
          <p><strong>Email:</strong> ${booking.email}</p>
          <p><strong>Service Requested:</strong> ${booking.service}</p>
          ${booking.date ? `<p><strong>Preferred Date:</strong> ${booking.date}</p>` : ''}
          ${booking.notes ? `<p><strong>Notes:</strong> ${booking.notes}</p>` : ''}
        </div>
        
        <div style="background: #fff3e0; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ff9800;">
          <h3 style="margin-top: 0; color: #e65100;">Action Required</h3>
          <p>Please contact the patient within 24 hours to confirm their appointment.</p>
        </div>
        
        <p style="margin-top: 30px; font-size: 12px; color: #666;">
          This is an automated notification from your booking system.
        </p>
      </div>
    </body>
    </html>
    `;
  }

  private generateBookingConfirmationText(booking: Booking): string {
    return `🦷 Medcare Dwarka - Booking Confirmation

Dear ${booking.name},

Your appointment request has been received:
• Service: ${booking.service}
• Phone: ${booking.phone}
${booking.date ? `• Preferred Date: ${booking.date}` : ''}

We'll contact you within 24 hours to confirm your appointment.

Team Medcare Dwarka`;
  }
}

// Initialize the notification service
const emailService = process.env.RESEND_API_KEY 
  ? new ResendEmailService(process.env.RESEND_API_KEY)
  : undefined;

const telegramService = new TelegramService();
const whatsAppService = new WhatsAppService();

export const notificationService = new NotificationService(
  emailService,
  telegramService,
  whatsAppService
);