import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { jobs } from "@db/schema";
import { eq, and, like, desc, sql, count } from "drizzle-orm";

export const jobsRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        source: z.string().optional(),
        jobType: z.string().optional(),
        location: z.string().optional(),
        search: z.string().optional(),
        tags: z.array(z.string()).optional(),
        minSalary: z.number().optional(),
        limit: z.number().min(1).max(100).default(30),
        offset: z.number().min(0).default(0),
      }).optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const filters = [];

      if (input?.source) {
        filters.push(eq(jobs.source, input.source));
      }
      if (input?.jobType) {
        filters.push(eq(jobs.jobType, input.jobType as "full_time" | "part_time" | "contract" | "internship" | "remote"));
      }
      if (input?.location) {
        filters.push(like(jobs.location, `%${input.location}%`));
      }
      if (input?.search) {
        filters.push(
          sql`${jobs.title} LIKE ${`%${input.search}%`} OR ${jobs.companyName} LIKE ${`%${input.search}%`} OR ${jobs.description} LIKE ${`%${input.search}%`}`
        );
      }
      if (input?.minSalary) {
        filters.push(sql`${jobs.salaryMin} >= ${input.minSalary}`);
      }

      const where = filters.length > 0 ? and(...filters) : undefined;

      const listQuery = db
        .select()
        .from(jobs)
        .where(where)
        .orderBy(desc(jobs.scrapedAt))
        .limit(30);
        
      if (input?.offset) {
        listQuery.offset(input.offset);
      }

      const [results, countResult] = await Promise.all([
        listQuery,
        db
          .select({ count: count(jobs.id) })
          .from(jobs)
          .where(where),
      ]);

      return {
        jobs: results,
        total: countResult[0]?.count ?? 0,
      };
    }),

  getById: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const result = await db
        .select()
        .from(jobs)
        .where(eq(jobs.id, input.id))
        .limit(1);
      return result[0] ?? null;
    }),

  sources: publicQuery.query(async () => {
    const db = getDb();
    const result = await db
      .select({ source: jobs.source, count: count(jobs.id) })
      .from(jobs)
      .groupBy(jobs.source);
    return result;
  }),

  tags: publicQuery.query(async () => {
    const db = getDb();
    const result = await db.select({ tags: jobs.tags }).from(jobs);
    const allTags = result.flatMap((r) => (r.tags as string[]) ?? []);
    const uniqueTags = [...new Set(allTags)];
    return uniqueTags.slice(0, 50);
  }),

  stats: publicQuery.query(async () => {
    const db = getDb();
    const result = await db
      .select({
        totalJobs: sql<number>`count(*)`,
        avgSalaryMin: sql<number>`avg(${jobs.salaryMin})`,
        avgSalaryMax: sql<number>`avg(${jobs.salaryMax})`,
        topCompanies: sql<string>`json_arrayagg(distinct ${jobs.companyName})`,
      })
      .from(jobs);
    return result[0];
  }),
});
