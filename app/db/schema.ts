import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  int,
  float,
  json,
  bigint,
  boolean,
} from "drizzle-orm/mysql-core";

// ── Users (auth) ────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ── Resumes ─────────────────────────────────────────────────────
export const resumes = mysqlTable("resumes", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileUrl: text("fileUrl").notNull(),
  parsedText: text("parsedText"),
  skills: json("skills").$type<string[]>(),
  experience: json("experience").$type<{ company: string; role: string; duration: string }[]>(),
  education: json("education").$type<{ school: string; degree: string }[]>(),
  isDefault: boolean("isDefault").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Resume = typeof resumes.$inferSelect;
export type InsertResume = typeof resumes.$inferInsert;

// ── Jobs ────────────────────────────────────────────────────────
export const jobs = mysqlTable("jobs", {
  id: serial("id").primaryKey(),
  source: varchar("source", { length: 50 }).notNull(), // linkedin, indeed, direct, etc.
  sourceId: varchar("sourceId", { length: 255 }).notNull().unique(), // external job ID
  companyName: varchar("companyName", { length: 255 }).notNull(),
  companyLogo: text("companyLogo"),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  location: varchar("location", { length: 255 }),
  jobType: mysqlEnum("jobType", ["full_time", "part_time", "contract", "internship", "remote"]).default("full_time"),
  salaryMin: int("salaryMin"),
  salaryMax: int("salaryMax"),
  currency: varchar("currency", { length: 10 }).default("USD"),
  tags: json("tags").$type<string[]>(),
  url: text("url").notNull(),
  postedAt: timestamp("postedAt"),
  scrapedAt: timestamp("scrapedAt").defaultNow().notNull(),
  isActive: boolean("isActive").default(true).notNull(),
});

export type Job = typeof jobs.$inferSelect;
export type InsertJob = typeof jobs.$inferInsert;

// ── Matches ─────────────────────────────────────────────────────
export const matches = mysqlTable("matches", {
  id: serial("id").primaryKey(),
  jobId: bigint("jobId", { mode: "number", unsigned: true }).notNull(),
  resumeId: bigint("resumeId", { mode: "number", unsigned: true }).notNull(),
  llmScore: float("llmScore"), // 0-100 score from LLM analysis
  embeddingScore: float("embeddingScore"), // 0-1 cosine similarity
  combinedScore: float("combinedScore").notNull(), // weighted average
  matchReasons: json("matchReasons").$type<string[]>(),
  missingSkills: json("missingSkills").$type<string[]>(),
  status: mysqlEnum("status", ["pending", "scored", "saved", "dismissed", "applied"]).default("pending").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Match = typeof matches.$inferSelect;
export type InsertMatch = typeof matches.$inferInsert;

// ── Chat Messages ───────────────────────────────────────────────
export const chatMessages = mysqlTable("chatMessages", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
  role: mysqlEnum("role", ["user", "assistant", "system"]).notNull(),
  content: text("content").notNull(),
  jobId: bigint("jobId", { mode: "number", unsigned: true }),
  resumeId: bigint("resumeId", { mode: "number", unsigned: true }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = typeof chatMessages.$inferInsert;

// ── Applications ────────────────────────────────────────────────
export const applications = mysqlTable("applications", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
  jobId: bigint("jobId", { mode: "number", unsigned: true }).notNull(),
  resumeId: bigint("resumeId", { mode: "number", unsigned: true }).notNull(),
  status: mysqlEnum("status", ["queued", "filling", "submitted", "responded", "rejected", "withdrawn"]).default("queued").notNull(),
  coverLetter: text("coverLetter"),
  appliedAt: timestamp("appliedAt"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Application = typeof applications.$inferSelect;
export type InsertApplication = typeof applications.$inferInsert;

// ── Workflows ───────────────────────────────────────────────────
export const workflows = mysqlTable("workflows", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  pipeline: json("pipeline").$type<{
    nodes: { id: string; type: string; config: Record<string, unknown> }[];
    edges: { from: string; to: string }[];
  }>().notNull(),
  isActive: boolean("isActive").default(false).notNull(),
  lastRunAt: timestamp("lastRunAt"),
  nextRunAt: timestamp("nextRunAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Workflow = typeof workflows.$inferSelect;
export type InsertWorkflow = typeof workflows.$inferInsert;

// ── Activity Log ────────────────────────────────────────────────
export const activityLogs = mysqlTable("activityLogs", {
  id: serial("id").primaryKey(),
  userId: bigint("userId", { mode: "number", unsigned: true }).notNull(),
  type: varchar("type", { length: 50 }).notNull(), // scrape, match, apply, chat, etc.
  message: text("message").notNull(),
  metadata: json("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = typeof activityLogs.$inferInsert;
