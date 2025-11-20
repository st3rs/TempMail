// Reference: javascript_log_in_with_replit blueprint
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, isAdmin } from "./replitAuth";
import { insertDomainSchema, insertTempEmailSchema, insertMessageSchema, users } from "@shared/schema";
import { randomBytes } from "crypto";
import { db } from "./db";
import { sql } from "drizzle-orm";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Public routes - Active domains
  app.get("/api/domains/active", async (req, res) => {
    try {
      const domains = await storage.getActiveDomains();
      res.json(domains);
    } catch (error) {
      console.error("Error fetching active domains:", error);
      res.status(500).json({ message: "Failed to fetch domains" });
    }
  });

  // Public routes - Generate temporary email
  app.post("/api/emails/generate", async (req, res) => {
    try {
      // Validate request body
      const bodySchema = insertTempEmailSchema.pick({ domainId: true });
      const validatedBody = bodySchema.parse(req.body);

      const domain = await storage.getDomainById(validatedBody.domainId);
      if (!domain || !domain.isActive) {
        return res.status(400).json({ message: "Invalid or inactive domain" });
      }

      // Generate random email prefix
      const prefix = randomBytes(8).toString('hex');
      const email = `${prefix}@${domain.domain}`;

      // Set expiration to 1 hour from now
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1);

      const tempEmail = await storage.createTempEmail({
        email,
        domainId: validatedBody.domainId,
        expiresAt,
      });

      res.json(tempEmail);
    } catch (error) {
      if (error instanceof Error && error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid request data" });
      }
      console.error("Error generating email:", error);
      res.status(500).json({ message: "Failed to generate email" });
    }
  });

  // Public routes - Get messages for temp email (no auth required - messages are for public temp emails)
  app.get("/api/messages/:tempEmailId", async (req, res) => {
    try {
      const { tempEmailId } = req.params;
      
      // Verify the temp email exists and is not expired
      const tempEmail = await storage.getTempEmailById(tempEmailId);
      if (!tempEmail) {
        return res.status(404).json({ message: "Email not found" });
      }

      if (new Date(tempEmail.expiresAt) < new Date()) {
        return res.status(410).json({ message: "Email expired" });
      }

      const messages = await storage.getMessagesByTempEmailId(tempEmailId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Admin routes - Dashboard statistics
  app.get("/api/admin/stats", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });

  // Admin routes - Get all domains
  app.get("/api/admin/domains", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const domains = await storage.getAllDomains();
      res.json(domains);
    } catch (error) {
      console.error("Error fetching domains:", error);
      res.status(500).json({ message: "Failed to fetch domains" });
    }
  });

  // Admin routes - Create domain
  app.post("/api/admin/domains", isAuthenticated, isAdmin, async (req, res) => {
    try {
      // Only validate user-provided fields
      const createDomainSchema = insertDomainSchema.pick({ domain: true, isActive: true });
      const validatedData = createDomainSchema.parse(req.body);
      
      // Additional validation
      if (!validatedData.domain || validatedData.domain.trim().length === 0) {
        return res.status(400).json({ message: "Domain name cannot be empty" });
      }

      const domain = await storage.createDomain(validatedData);
      res.json(domain);
    } catch (error) {
      if (error instanceof Error && error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid domain data" });
      }
      console.error("Error creating domain:", error);
      res.status(500).json({ message: "Failed to create domain" });
    }
  });

  // Admin routes - Update domain
  app.patch("/api/admin/domains/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      // Only validate user-provided fields
      const updateDomainSchema = insertDomainSchema.pick({ domain: true, isActive: true }).partial();
      const validatedData = updateDomainSchema.parse(req.body);
      
      // Additional validation if domain is being updated
      if (validatedData.domain !== undefined && validatedData.domain.trim().length === 0) {
        return res.status(400).json({ message: "Domain name cannot be empty" });
      }

      const domain = await storage.updateDomain(id, validatedData);
      
      if (!domain) {
        return res.status(404).json({ message: "Domain not found" });
      }

      res.json(domain);
    } catch (error) {
      if (error instanceof Error && error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid domain data" });
      }
      console.error("Error updating domain:", error);
      res.status(500).json({ message: "Failed to update domain" });
    }
  });

  // Admin routes - Delete domain
  app.delete("/api/admin/domains/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteDomain(id);
      res.json({ message: "Domain deleted successfully" });
    } catch (error) {
      console.error("Error deleting domain:", error);
      res.status(500).json({ message: "Failed to delete domain" });
    }
  });

  // Admin routes - Get email logs
  app.get("/api/admin/email-logs", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const logs = await storage.getEmailLogsWithDomain();
      res.json(logs);
    } catch (error) {
      console.error("Error fetching email logs:", error);
      res.status(500).json({ message: "Failed to fetch email logs" });
    }
  });

  // Admin promotion endpoint (DEVELOPMENT ONLY)
  // Protected by ENABLE_ADMIN_PROMOTION environment variable
  // This endpoint allows promoting a user to admin status
  // CRITICAL: Only enable in development or during initial setup
  if (process.env.ENABLE_ADMIN_PROMOTION === 'true') {
    app.post("/api/admin/promote", isAuthenticated, async (req: any, res) => {
      try {
        const currentUserId = req.user?.claims?.sub;
        if (!currentUserId) {
          return res.status(401).json({ message: "Unauthorized" });
        }

        // Only allow if current user is already admin or if no admin exists yet
        const currentUser = await storage.getUser(currentUserId);
        if (!currentUser) {
          return res.status(404).json({ message: "User not found" });
        }

        // Check if any admin exists
        const [adminCount] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(users)
          .where(sql`is_admin = true`);
        
        const noAdminExists = (adminCount?.count || 0) === 0;

        if (!noAdminExists && !currentUser.isAdmin) {
          return res.status(403).json({ message: "Unauthorized: Only admins can promote users" });
        }

        const { userId } = req.body;
        if (!userId) {
          return res.status(400).json({ message: "User ID is required" });
        }

        const userToPromote = await storage.getUser(userId);
        if (!userToPromote) {
          return res.status(404).json({ message: "User to promote not found" });
        }

        // Promote user to admin
        await storage.upsertUser({
          ...userToPromote,
          isAdmin: true,
        });

        console.log(`User ${userId} promoted to admin by ${currentUserId}`);
        res.json({ message: "User promoted to admin successfully" });
      } catch (error) {
        console.error("Error promoting user:", error);
        res.status(500).json({ message: "Failed to promote user" });
      }
    });
  }

  // Test route - Create sample message (for testing purposes)
  app.post("/api/test/message", async (req, res) => {
    try {
      const validatedData = insertMessageSchema.parse(req.body);
      
      // Verify temp email exists
      const tempEmail = await storage.getTempEmailById(validatedData.tempEmailId);
      if (!tempEmail) {
        return res.status(404).json({ message: "Temp email not found" });
      }

      const message = await storage.createMessage(validatedData);
      res.json(message);
    } catch (error) {
      if (error instanceof Error && error.name === 'ZodError') {
        return res.status(400).json({ message: "Invalid message data" });
      }
      console.error("Error creating message:", error);
      res.status(500).json({ message: "Failed to create message" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
