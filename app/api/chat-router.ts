import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { chatMessages } from "@db/schema";
import { eq, desc, and } from "drizzle-orm";

export const chatRouter = createRouter({
  history: publicQuery
    .input(
      z.object({
        userId: z.number(),
        jobId: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const filters = [eq(chatMessages.userId, input.userId)];
      if (input.jobId) {
        filters.push(eq(chatMessages.jobId, input.jobId));
      }

      const results = await db
        .select()
        .from(chatMessages)
        .where(and(...filters))
        .orderBy(desc(chatMessages.createdAt))
        .limit(input.limit);

      return results.reverse();
    }),

  send: publicQuery
    .input(
      z.object({
        userId: z.number(),
        content: z.string().min(1).max(4000),
        jobId: z.number().optional(),
        resumeId: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      // Store user message
      await db.insert(chatMessages).values([{
        userId: input.userId,
        role: "user",
        content: input.content,
        jobId: input.jobId,
        resumeId: input.resumeId,
      }]);

      // Generate mock AI response based on query
      const response = generateMockResponse(input.content, input.jobId);

      // Store AI response
      await db.insert(chatMessages).values([{
        userId: input.userId,
        role: "assistant",
        content: response,
        jobId: input.jobId,
        resumeId: input.resumeId,
      }]);

      return { success: true, message: response };
    }),

  clear: publicQuery
    .input(z.object({ userId: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(chatMessages).where(eq(chatMessages.userId, input.userId));
      return { success: true };
    }),
});

function generateMockResponse(query: string, _jobId?: number): string {
  const lowerQuery = query.toLowerCase();

  if (lowerQuery.includes("react") || lowerQuery.includes("frontend")) {
    return "Based on your resume, you have strong React experience with 4+ years across multiple projects. Your TypeScript and GraphQL skills align well with the Meta Frontend Engineer role. I'd rate your React fit at **92%** — you're well-qualified for senior frontend positions.";
  }
  if (lowerQuery.includes("missing") || lowerQuery.includes("skill")) {
    return "After analyzing your resume against the top 20 matched jobs, here are the most commonly missing skills:\n\n1. **Kubernetes** — appears in 40% of high-match jobs\n2. **Go/Rust** — systems roles often require these\n3. **System Design** — strengthen architecture knowledge\n\nConsider adding these to your learning pipeline for a 15-20% match improvement.";
  }
  if (lowerQuery.includes("compare") || lowerQuery.includes("top")) {
    return "Here's a comparison of your top 3 matches:\n\n**1. Google — Senior ML Engineer (94%)**\n- Strong Python/TensorFlow alignment\n- Missing: Distributed systems at scale\n\n**2. Netflix — Senior Data Scientist (91%)**\n- Excellent SQL/Spark match\n- Missing: A/B testing experience\n\n**3. OpenAI — Research Engineer (88%)**\n- PyTorch expertise matches\n- Missing: Published research papers";
  }
  if (lowerQuery.includes("salary") || lowerQuery.includes("compensation")) {
    return "Based on your matches, here's the salary landscape:\n\n- **90-100% match jobs**: $200K–$320K average\n- **80-89% match jobs**: $170K–$250K average\n- Your top match (Google ML Engineer) offers $180K–$250K\n\nWith your current skill set, you should target **$190K–$280K** for senior roles.";
  }
  if (lowerQuery.includes("apply") || lowerQuery.includes("application")) {
    return "I've queued applications for your top 5 matches with score > 85%. The auto-applier will:\n\n1. Customize your resume for each role\n2. Generate tailored cover letters\n3. Fill application forms automatically\n4. Submit at 2-minute intervals to avoid rate limits\n\nYou'll receive notifications as each application completes.";
  }

  return "That's a great question about your career strategy! Based on your resume analysis, I recommend focusing on your **top 3 matches** which all have scores above 85%. Your strongest areas are Python, React, and distributed systems. Would you like me to compare specific roles, identify skill gaps, or help optimize your resume for a particular position?";
}
