import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { matches, jobs } from "@db/schema";
import { eq, and, desc, sql, gte } from "drizzle-orm";

export const matchesRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        resumeId: z.number().optional(),
        minScore: z.number().optional(),
        status: z.string().optional(),
        limit: z.number().min(1).max(50).default(20),
        offset: z.number().min(0).default(0),
      }).optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const filters = [];

      if (input?.resumeId) {
        filters.push(eq(matches.resumeId, input.resumeId));
      }
      if (input?.minScore) {
        filters.push(gte(matches.combinedScore, input.minScore));
      }
      if (input?.status) {
        filters.push(eq(matches.status, input.status as "pending" | "scored" | "saved" | "dismissed" | "applied"));
      }

      const where = filters.length > 0 ? and(...filters) : undefined;

      const listQuery = db
        .select({
          id: matches.id,
          jobId: matches.jobId,
          resumeId: matches.resumeId,
          llmScore: matches.llmScore,
          embeddingScore: matches.embeddingScore,
          combinedScore: matches.combinedScore,
          matchReasons: matches.matchReasons,
          missingSkills: matches.missingSkills,
          status: matches.status,
          createdAt: matches.createdAt,
          jobTitle: jobs.title,
          jobCompany: jobs.companyName,
          jobLocation: jobs.location,
          jobTags: jobs.tags,
          jobSalaryMin: jobs.salaryMin,
          jobSalaryMax: jobs.salaryMax,
          jobUrl: jobs.url,
        })
        .from(matches)
        .leftJoin(jobs, eq(matches.jobId, jobs.id))
        .where(where)
        .orderBy(desc(matches.combinedScore))
        .limit(input?.limit ?? 20);

      if (input?.offset) {
        listQuery.offset(input.offset);
      }

      const results = await listQuery;

      return results;
    }),

  create: publicQuery
    .input(
      z.object({
        jobId: z.number(),
        resumeId: z.number(),
        llmScore: z.number().min(0).max(100).optional(),
        embeddingScore: z.number().min(0).max(1).optional(),
        combinedScore: z.number().min(0).max(100),
        matchReasons: z.array(z.string()).optional(),
        missingSkills: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(matches).values([{
        jobId: input.jobId,
        resumeId: input.resumeId,
        llmScore: input.llmScore,
        embeddingScore: input.embeddingScore,
        combinedScore: input.combinedScore,
        matchReasons: input.matchReasons,
        missingSkills: input.missingSkills,
        status: "scored",
      }]);
      return result;
    }),

  updateStatus: publicQuery
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["pending", "scored", "saved", "dismissed", "applied"]),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(matches)
        .set({ status: input.status, updatedAt: new Date() })
        .where(eq(matches.id, input.id));
      return { success: true };
    }),

  scoreDistribution: publicQuery.query(async () => {
    const db = getDb();
    const result = await db
      .select({
        range: sql<string>`case
          when ${matches.combinedScore} >= 90 then '90-100'
          when ${matches.combinedScore} >= 80 then '80-89'
          when ${matches.combinedScore} >= 70 then '70-79'
          when ${matches.combinedScore} >= 60 then '60-69'
          when ${matches.combinedScore} >= 50 then '50-59'
          else '<50'
        end`,
        count: sql<number>`count(*)`,
      })
      .from(matches)
      .groupBy(sql`case
        when ${matches.combinedScore} >= 90 then '90-100'
        when ${matches.combinedScore} >= 80 then '80-89'
        when ${matches.combinedScore} >= 70 then '70-79'
        when ${matches.combinedScore} >= 60 then '60-69'
        when ${matches.combinedScore} >= 50 then '50-59'
        else '<50'
      end`);
    return result;
  }),

  topMatches: publicQuery
    .input(z.object({ limit: z.number().default(5) }).optional())
    .query(async ({ input }) => {
      const db = getDb();
      const results = await db
        .select({
          id: matches.id,
          combinedScore: matches.combinedScore,
          jobTitle: jobs.title,
          jobCompany: jobs.companyName,
          jobLocation: jobs.location,
          jobUrl: jobs.url,
        })
        .from(matches)
        .leftJoin(jobs, eq(matches.jobId, jobs.id))
        .orderBy(desc(matches.combinedScore))
        .limit(input?.limit ?? 5);
      return results;
    }),
});
