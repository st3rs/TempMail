// Reference: javascript_database and javascript_log_in_with_replit blueprints
import {
  users,
  domains,
  tempEmails,
  messages,
  type User,
  type UpsertUser,
  type Domain,
  type InsertDomain,
  type TempEmail,
  type InsertTempEmail,
  type Message,
  type InsertMessage,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and, gt } from "drizzle-orm";

export interface IStorage {
  // User operations (REQUIRED for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Domain operations
  getAllDomains(): Promise<Domain[]>;
  getActiveDomains(): Promise<Domain[]>;
  getDomainById(id: string): Promise<Domain | undefined>;
  createDomain(domain: InsertDomain): Promise<Domain>;
  updateDomain(id: string, data: Partial<InsertDomain>): Promise<Domain | undefined>;
  deleteDomain(id: string): Promise<void>;

  // Temporary email operations
  getAllTempEmails(): Promise<TempEmail[]>;
  getActiveTempEmails(): Promise<TempEmail[]>;
  getTempEmailById(id: string): Promise<TempEmail | undefined>;
  getTempEmailByEmail(email: string): Promise<TempEmail | undefined>;
  createTempEmail(tempEmail: InsertTempEmail): Promise<TempEmail>;

  // Message operations
  getMessagesByTempEmailId(tempEmailId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;

  // Statistics
  getDashboardStats(): Promise<{
    totalEmails: number;
    activeEmails: number;
    totalDomains: number;
    totalMessages: number;
  }>;

  getEmailLogsWithDomain(): Promise<Array<TempEmail & { domainName: string; messageCount: number }>>;
}

export class DatabaseStorage implements IStorage {
  // User operations (REQUIRED for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Domain operations
  async getAllDomains(): Promise<Domain[]> {
    return await db.select().from(domains).orderBy(desc(domains.createdAt));
  }

  async getActiveDomains(): Promise<Domain[]> {
    return await db.select().from(domains).where(eq(domains.isActive, true)).orderBy(domains.domain);
  }

  async getDomainById(id: string): Promise<Domain | undefined> {
    const [domain] = await db.select().from(domains).where(eq(domains.id, id));
    return domain;
  }

  async createDomain(domainData: InsertDomain): Promise<Domain> {
    const [domain] = await db.insert(domains).values(domainData).returning();
    return domain;
  }

  async updateDomain(id: string, data: Partial<InsertDomain>): Promise<Domain | undefined> {
    const [domain] = await db
      .update(domains)
      .set(data)
      .where(eq(domains.id, id))
      .returning();
    return domain;
  }

  async deleteDomain(id: string): Promise<void> {
    await db.delete(domains).where(eq(domains.id, id));
  }

  // Temporary email operations
  async getAllTempEmails(): Promise<TempEmail[]> {
    return await db.select().from(tempEmails).orderBy(desc(tempEmails.createdAt));
  }

  async getActiveTempEmails(): Promise<TempEmail[]> {
    const now = new Date();
    return await db
      .select()
      .from(tempEmails)
      .where(gt(tempEmails.expiresAt, now))
      .orderBy(desc(tempEmails.createdAt));
  }

  async getTempEmailById(id: string): Promise<TempEmail | undefined> {
    const [tempEmail] = await db.select().from(tempEmails).where(eq(tempEmails.id, id));
    return tempEmail;
  }

  async getTempEmailByEmail(email: string): Promise<TempEmail | undefined> {
    const [tempEmail] = await db.select().from(tempEmails).where(eq(tempEmails.email, email));
    return tempEmail;
  }

  async createTempEmail(tempEmailData: InsertTempEmail): Promise<TempEmail> {
    const [tempEmail] = await db.insert(tempEmails).values(tempEmailData).returning();
    return tempEmail;
  }

  // Message operations
  async getMessagesByTempEmailId(tempEmailId: string): Promise<Message[]> {
    return await db
      .select()
      .from(messages)
      .where(eq(messages.tempEmailId, tempEmailId))
      .orderBy(desc(messages.receivedAt));
  }

  async createMessage(messageData: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(messageData).returning();
    return message;
  }

  // Statistics
  async getDashboardStats() {
    const now = new Date();

    const [totalEmailsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(tempEmails);

    const [activeEmailsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(tempEmails)
      .where(gt(tempEmails.expiresAt, now));

    const [totalDomainsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(domains);

    const [totalMessagesResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(messages);

    return {
      totalEmails: totalEmailsResult?.count || 0,
      activeEmails: activeEmailsResult?.count || 0,
      totalDomains: totalDomainsResult?.count || 0,
      totalMessages: totalMessagesResult?.count || 0,
    };
  }

  async getEmailLogsWithDomain() {
    const result = await db
      .select({
        id: tempEmails.id,
        email: tempEmails.email,
        domainId: tempEmails.domainId,
        expiresAt: tempEmails.expiresAt,
        createdAt: tempEmails.createdAt,
        domainName: sql<string>`COALESCE(${domains.domain}, 'Unknown')`,
        messageCount: sql<number>`count(${messages.id})::int`,
      })
      .from(tempEmails)
      .leftJoin(domains, eq(tempEmails.domainId, domains.id))
      .leftJoin(messages, eq(tempEmails.id, messages.tempEmailId))
      .groupBy(tempEmails.id, domains.domain)
      .orderBy(desc(tempEmails.createdAt));

    return result;
  }
}

export const storage = new DatabaseStorage();
