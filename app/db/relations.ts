import { relations } from "drizzle-orm";
import { users, resumes, jobs, matches, chatMessages, applications, workflows, activityLogs } from "./schema";

export const usersRelations = relations(users, ({ many }) => ({
  resumes: many(resumes),
  matches: many(matches),
  chatMessages: many(chatMessages),
  applications: many(applications),
  workflows: many(workflows),
  activityLogs: many(activityLogs),
}));

export const resumesRelations = relations(resumes, ({ one, many }) => ({
  user: one(users, { fields: [resumes.userId], references: [users.id] }),
  matches: many(matches),
  applications: many(applications),
}));

export const jobsRelations = relations(jobs, ({ many }) => ({
  matches: many(matches),
  applications: many(applications),
  chatMessages: many(chatMessages),
}));

export const matchesRelations = relations(matches, ({ one }) => ({
  job: one(jobs, { fields: [matches.jobId], references: [jobs.id] }),
  resume: one(resumes, { fields: [matches.resumeId], references: [resumes.id] }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  user: one(users, { fields: [chatMessages.userId], references: [users.id] }),
  job: one(jobs, { fields: [chatMessages.jobId], references: [jobs.id] }),
}));

export const applicationsRelations = relations(applications, ({ one }) => ({
  user: one(users, { fields: [applications.userId], references: [users.id] }),
  job: one(jobs, { fields: [applications.jobId], references: [jobs.id] }),
  resume: one(resumes, { fields: [applications.resumeId], references: [resumes.id] }),
}));

export const workflowsRelations = relations(workflows, ({ one }) => ({
  user: one(users, { fields: [workflows.userId], references: [users.id] }),
}));

export const activityLogsRelations = relations(activityLogs, ({ one }) => ({
  user: one(users, { fields: [activityLogs.userId], references: [users.id] }),
}));
