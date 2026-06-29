import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { applications, jobs } from "@db/schema";
import { eq, desc, and, sql } from "drizzle-orm";

export const applicationsRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        userId: z.number(),
        status: z.string().optional(),
        limit: z.number().min(1).max(50).default(20),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const filters = [eq(applications.userId, input.userId)];

      if (input.status) {
        filters.push(eq(applications.status, input.status as "queued" | "filling" | "submitted" | "responded" | "rejected" | "withdrawn"));
      }

      const results = await db
        .select({
          id: applications.id,
          status: applications.status,
          coverLetter: applications.coverLetter,
          appliedAt: applications.appliedAt,
          notes: applications.notes,
          createdAt: applications.createdAt,
          jobTitle: jobs.title,
          jobCompany: jobs.companyName,
          jobLocation: jobs.location,
          jobUrl: jobs.url,
        })
        .from(applications)
        .leftJoin(jobs, eq(applications.jobId, jobs.id))
        .where(and(...filters))
        .orderBy(desc(applications.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      return results;
    }),

  create: publicQuery
    .input(
      z.object({
        userId: z.number(),
        jobId: z.number(),
        resumeId: z.number(),
        coverLetter: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(applications).values([{
        userId: input.userId,
        jobId: input.jobId,
        resumeId: input.resumeId,
        coverLetter: input.coverLetter,
        status: "queued",
      }]);
      return result;
    }),

  updateStatus: publicQuery
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["queued", "filling", "submitted", "responded", "rejected", "withdrawn"]),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const update: Record<string, unknown> = { status: input.status, updatedAt: new Date() };
      if (input.notes) update.notes = input.notes;
      if (input.status === "submitted") update.appliedAt = new Date();

      await db.update(applications).set(update).where(eq(applications.id, input.id));
      return { success: true };
    }),

  stats: publicQuery
    .input(z.object({ userId: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const result = await db
        .select({
          status: applications.status,
          count: sql<number>`count(*)`,
        })
        .from(applications)
        .where(eq(applications.userId, input.userId))
        .groupBy(applications.status);

      const totals = {
        queued: 0,
        filling: 0,
        submitted: 0,
        responded: 0,
        rejected: 0,
        withdrawn: 0,
        total: 0,
      };

      for (const row of result) {
        totals[row.status as keyof typeof totals] = row.count;
        totals.total += row.count;
      }

      return totals;
    }),
});
