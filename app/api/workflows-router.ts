import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { workflows } from "@db/schema";
import { eq, desc } from "drizzle-orm";

export const workflowsRouter = createRouter({
  list: publicQuery
    .input(
      z.object({
        userId: z.number(),
        limit: z.number().min(1).max(20).default(10),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const results = await db
        .select()
        .from(workflows)
        .where(eq(workflows.userId, input.userId))
        .orderBy(desc(workflows.createdAt))
        .limit(input.limit)
        .offset(input.offset);
      return results;
    }),

  getById: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const result = await db
        .select()
        .from(workflows)
        .where(eq(workflows.id, input.id))
        .limit(1);
      return result[0] ?? null;
    }),

  create: publicQuery
    .input(
      z.object({
        userId: z.number(),
        name: z.string().min(1).max(255),
        description: z.string().optional(),
        pipeline: z.object({
          nodes: z.array(
            z.object({
              id: z.string(),
              type: z.string(),
              config: z.any(),
            })
          ),
          edges: z.array(
            z.object({
              from: z.string(),
              to: z.string(),
            })
          ),
        }),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(workflows).values([{
        userId: input.userId,
        name: input.name,
        description: input.description,
        pipeline: input.pipeline,
        isActive: false,
      }]);
      return result;
    }),

  update: publicQuery
    .input(
      z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        pipeline: z
          .object({
            nodes: z.array(
              z.object({
                id: z.string(),
                type: z.string(),
                config: z.any(),
              })
            ),
            edges: z.array(
              z.object({
                from: z.string(),
                to: z.string(),
              })
            ),
          })
          .optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const { id, ...update } = input;
      await db
        .update(workflows)
        .set({ ...update, updatedAt: new Date() })
        .where(eq(workflows.id, id));
      return { success: true };
    }),

  delete: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(workflows).where(eq(workflows.id, input.id));
      return { success: true };
    }),

  toggleActive: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const current = await db
        .select({ isActive: workflows.isActive })
        .from(workflows)
        .where(eq(workflows.id, input.id))
        .limit(1);

      if (current[0]) {
        await db
          .update(workflows)
          .set({ isActive: !current[0].isActive, updatedAt: new Date() })
          .where(eq(workflows.id, input.id));
      }
      return { success: true };
    }),
});
