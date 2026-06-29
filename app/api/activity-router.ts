import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { activityLogs } from "@db/schema";
import { eq, desc } from "drizzle-orm";

export const activityRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        userId: z.number(),
        type: z.string().optional(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const filters = [eq(activityLogs.userId, input.userId)];

      if (input.type) {
        filters.push(eq(activityLogs.type, input.type));
      }

      const results = await db
        .select()
        .from(activityLogs)
        .where(eq(activityLogs.userId, input.userId))
        .orderBy(desc(activityLogs.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      return results;
    }),

  create: publicQuery
    .input(
      z.object({
        userId: z.number(),
        type: z.string().min(1).max(50),
        message: z.string().min(1),
        metadata: z.any().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const values = {
        userId: input.userId,
        type: input.type,
        message: input.message,
        metadata: input.metadata,
      };
      const result = await db.insert(activityLogs).values(values as typeof activityLogs.$inferInsert);
      return result;
    }),
});
