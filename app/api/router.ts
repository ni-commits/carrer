import { authRouter } from "./auth-router";
import { jobsRouter } from "./jobs-router";
import { matchesRouter } from "./matches-router";
import { chatRouter } from "./chat-router";
import { applicationsRouter } from "./applications-router";
import { workflowsRouter } from "./workflows-router";
import { activityRouter } from "./activity-router";
import { createRouter, publicQuery } from "./middleware";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  jobs: jobsRouter,
  matches: matchesRouter,
  chat: chatRouter,
  applications: applicationsRouter,
  workflows: workflowsRouter,
  activity: activityRouter,
});

export type AppRouter = typeof appRouter;
