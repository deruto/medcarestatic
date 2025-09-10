// server/index.ts
import express2 from "express";

// server/routes.ts
import { createServer } from "http";

// server/storage.ts
import { randomUUID } from "crypto";
var MemStorage = class {
  users;
  bookings;
  contacts;
  smileAnalysisMap;
  constructor() {
    this.users = /* @__PURE__ */ new Map();
    this.bookings = /* @__PURE__ */ new Map();
    this.contacts = /* @__PURE__ */ new Map();
    this.smileAnalysisMap = /* @__PURE__ */ new Map();
  }
  async getUser(id) {
    return this.users.get(id);
  }
  async getUserByUsername(username) {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }
  async createUser(insertUser) {
    const id = randomUUID();
    const user = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }
  async createBooking(insertBooking) {
    const id = randomUUID();
    const booking = {
      ...insertBooking,
      id,
      date: insertBooking.date || "",
      notes: insertBooking.notes || "",
      createdAt: /* @__PURE__ */ new Date()
    };
    this.bookings.set(id, booking);
    return booking;
  }
  async getBookings() {
    return Array.from(this.bookings.values());
  }
  async createContact(insertContact) {
    const id = randomUUID();
    const contact = {
      ...insertContact,
      id,
      createdAt: /* @__PURE__ */ new Date()
    };
    this.contacts.set(id, contact);
    return contact;
  }
  async getContacts() {
    return Array.from(this.contacts.values());
  }
  async createSmileAnalysis(insertAnalysis) {
    const id = randomUUID();
    const analysis = {
      ...insertAnalysis,
      id,
      imagePath: insertAnalysis.imagePath || "",
      paymentStatus: "pending",
      createdAt: /* @__PURE__ */ new Date()
    };
    this.smileAnalysisMap.set(id, analysis);
    return analysis;
  }
  async getSmileAnalysis() {
    return Array.from(this.smileAnalysisMap.values());
  }
  async updateSmileAnalysisPayment(id, status) {
    const analysis = this.smileAnalysisMap.get(id);
    if (analysis) {
      analysis.paymentStatus = status;
      this.smileAnalysisMap.set(id, analysis);
    }
    return analysis;
  }
};
var storage = new MemStorage();

// shared/schema.ts
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
var users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull()
});
var bookings = pgTable("bookings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  service: text("service").notNull(),
  date: text("date").default(""),
  notes: text("notes").default(""),
  createdAt: timestamp("created_at").defaultNow()
});
var contacts = pgTable("contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").defaultNow()
});
var smileAnalysis = pgTable("smile_analysis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  imagePath: text("image_path").default(""),
  paymentStatus: text("payment_status").default("pending"),
  createdAt: timestamp("created_at").defaultNow()
});
var insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true
});
var insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true
});
var insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  createdAt: true
});
var insertSmileAnalysisSchema = createInsertSchema(smileAnalysis).omit({
  id: true,
  createdAt: true,
  paymentStatus: true
});

// server/notifications/index.ts
import { Resend } from "resend";
var ResendEmailService = class {
  resend;
  constructor(apiKey) {
    this.resend = new Resend(apiKey);
  }
  async sendEmail(to, subject, html) {
    try {
      console.log("Attempting to send email to:", to);
      console.log('API Key format check - starts with "re_":', this.resend ? "API key configured" : "API key missing");
      const { data, error } = await this.resend.emails.send({
        from: "Medcare Dwarka <onboarding@resend.dev>",
        to: [to],
        subject,
        html
      });
      if (error) {
        console.error("Resend error details:", JSON.stringify(error, null, 2));
        return false;
      }
      console.log("Email sent successfully:", data?.id);
      return true;
    } catch (error) {
      console.error("Failed to send email - caught exception:", error);
      return false;
    }
  }
};
var TelegramService = class {
  async sendMessage(chatId, message) {
    console.log(`[Telegram] Would send to ${chatId}: ${message}`);
    return true;
  }
};
var WhatsAppService = class {
  async sendMessage(phoneNumber, message) {
    console.log(`[WhatsApp] Would send to ${phoneNumber}: ${message}`);
    return true;
  }
};
var NotificationService = class {
  emailService;
  telegramService;
  whatsAppService;
  constructor(emailService2, telegramService2, whatsAppService2) {
    this.emailService = emailService2;
    this.telegramService = telegramService2;
    this.whatsAppService = whatsAppService2;
  }
  async sendBookingConfirmation(booking) {
    const customerSubject = "Booking Confirmation - Medcare Dwarka Dental Clinic";
    const customerHtml = this.generateBookingConfirmationHtml(booking);
    const clinicSubject = `New Booking Alert - ${booking.service}`;
    const clinicHtml = this.generateClinicNotificationHtml(booking);
    let emailSent = true;
    if (this.emailService && booking.email) {
      emailSent = await this.emailService.sendEmail(booking.email, customerSubject, customerHtml);
    }
    if (this.emailService) {
      const clinicEmail = "guptadevesh29@gmail.com";
      await this.emailService.sendEmail(clinicEmail, clinicSubject, clinicHtml);
    }
    if (this.telegramService && booking.phone) {
      await this.telegramService.sendMessage(booking.phone, this.generateBookingConfirmationText(booking));
    }
    if (this.whatsAppService && booking.phone) {
      await this.whatsAppService.sendMessage(booking.phone, this.generateBookingConfirmationText(booking));
    }
    return emailSent;
  }
  async sendContactConfirmation(contact) {
    const subject = "Thank you for contacting Medcare Dwarka";
    const html = this.generateContactConfirmationHtml(contact);
    if (this.emailService && contact.email) {
      return await this.emailService.sendEmail(contact.email, subject, html);
    }
    return true;
  }
  async sendSmileAnalysisConfirmation(analysis) {
    const subject = "Smile Analysis Request Received - Medcare Dwarka";
    const html = this.generateSmileAnalysisConfirmationHtml(analysis);
    if (this.emailService && analysis.email) {
      return await this.emailService.sendEmail(analysis.email, subject, html);
    }
    return true;
  }
  generateBookingConfirmationHtml(booking) {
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
          ${booking.date ? `<p><strong>Preferred Date:</strong> ${booking.date}</p>` : ""}
          ${booking.notes ? `<p><strong>Notes:</strong> ${booking.notes}</p>` : ""}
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
  generateContactConfirmationHtml(contact) {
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
  generateSmileAnalysisConfirmationHtml(analysis) {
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
          <p><strong>Analysis Fee:</strong> \u20B92,500</p>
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
  generateClinicNotificationHtml(booking) {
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
        <h1 style="margin: 0; font-size: 28px;">\u{1F6A8} New Booking Alert</h1>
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
          ${booking.date ? `<p><strong>Preferred Date:</strong> ${booking.date}</p>` : ""}
          ${booking.notes ? `<p><strong>Notes:</strong> ${booking.notes}</p>` : ""}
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
  generateBookingConfirmationText(booking) {
    return `\u{1F9B7} Medcare Dwarka - Booking Confirmation

Dear ${booking.name},

Your appointment request has been received:
\u2022 Service: ${booking.service}
\u2022 Phone: ${booking.phone}
${booking.date ? `\u2022 Preferred Date: ${booking.date}` : ""}

We'll contact you within 24 hours to confirm your appointment.

Team Medcare Dwarka`;
  }
};
var emailService = process.env.RESEND_API_KEY ? new ResendEmailService(process.env.RESEND_API_KEY) : void 0;
var telegramService = new TelegramService();
var whatsAppService = new WhatsAppService();
var notificationService = new NotificationService(
  emailService,
  telegramService,
  whatsAppService
);

// server/routes.ts
import { z } from "zod";
async function registerRoutes(app2) {
  app2.post("/api/bookings", async (req, res) => {
    try {
      const bookingData = insertBookingSchema.parse(req.body);
      const booking = await storage.createBooking(bookingData);
      try {
        await notificationService.sendBookingConfirmation(booking);
      } catch (emailError) {
        console.error("Failed to send booking confirmation email:", emailError);
      }
      res.json({ success: true, booking });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ success: false, errors: error.errors });
      } else {
        res.status(500).json({ success: false, message: "Failed to create booking" });
      }
    }
  });
  app2.get("/api/bookings", async (req, res) => {
    try {
      const bookings2 = await storage.getBookings();
      res.json(bookings2);
    } catch (error) {
      res.status(500).json({ success: false, message: "Failed to fetch bookings" });
    }
  });
  app2.post("/api/contacts", async (req, res) => {
    try {
      const contactData = insertContactSchema.parse(req.body);
      const contact = await storage.createContact(contactData);
      try {
        await notificationService.sendContactConfirmation(contact);
      } catch (emailError) {
        console.error("Failed to send contact confirmation email:", emailError);
      }
      res.json({ success: true, contact });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ success: false, errors: error.errors });
      } else {
        res.status(500).json({ success: false, message: "Failed to create contact" });
      }
    }
  });
  app2.get("/api/contacts", async (req, res) => {
    try {
      const contacts2 = await storage.getContacts();
      res.json(contacts2);
    } catch (error) {
      res.status(500).json({ success: false, message: "Failed to fetch contacts" });
    }
  });
  app2.post("/api/smile-analysis", async (req, res) => {
    try {
      const analysisData = insertSmileAnalysisSchema.parse(req.body);
      const analysis = await storage.createSmileAnalysis(analysisData);
      try {
        await notificationService.sendSmileAnalysisConfirmation(analysis);
      } catch (emailError) {
        console.error("Failed to send smile analysis confirmation email:", emailError);
      }
      res.json({ success: true, analysis });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ success: false, errors: error.errors });
      } else {
        res.status(500).json({ success: false, message: "Failed to create smile analysis" });
      }
    }
  });
  app2.get("/api/smile-analysis", async (req, res) => {
    try {
      const analyses = await storage.getSmileAnalysis();
      res.json(analyses);
    } catch (error) {
      res.status(500).json({ success: false, message: "Failed to fetch smile analyses" });
    }
  });
  app2.patch("/api/smile-analysis/:id/payment", async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const analysis = await storage.updateSmileAnalysisPayment(id, status);
      if (analysis) {
        res.json({ success: true, analysis });
      } else {
        res.status(404).json({ success: false, message: "Analysis not found" });
      }
    } catch (error) {
      res.status(500).json({ success: false, message: "Failed to update payment status" });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express2();
app.use(express2.json());
app.use(express2.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const start = Date.now();
  const path3 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path3.startsWith("/api")) {
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
})();
