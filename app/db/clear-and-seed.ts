import { getDb } from "../api/queries/connection";
import { jobs, activityLogs, workflows } from "./schema";

async function seed() {
  const db = getDb();

  // Clear existing data
  console.log("Clearing existing data...");
  await db.delete(activityLogs);
  await db.delete(workflows);
  await db.delete(jobs);
  console.log("✓ Cleared existing data");

  // Insert jobs one by one to handle errors gracefully
  const allJobs = [
    { source: "linkedin", sourceId: "li-001", companyName: "Google", companyLogo: "https://logo.clearbit.com/google.com", title: "Senior ML Engineer", description: "Design and implement machine learning models for Google's search and recommendation systems. Work with TensorFlow, PyTorch, and large-scale distributed systems.", location: "Mountain View, CA", jobType: "full_time" as const, salaryMin: 180000, salaryMax: 250000, tags: ["Python", "TensorFlow", "ML", "Distributed Systems"], url: "https://careers.google.com/jobs/001" },
    { source: "linkedin", sourceId: "li-002", companyName: "Meta", companyLogo: "https://logo.clearbit.com/meta.com", title: "Frontend Engineer - React", description: "Build cutting-edge user interfaces for Meta's family of apps. Focus on performance optimization and accessibility.", location: "Menlo Park, CA", jobType: "full_time" as const, salaryMin: 160000, salaryMax: 230000, tags: ["React", "TypeScript", "GraphQL", "CSS"], url: "https://careers.meta.com/jobs/002" },
    { source: "linkedin", sourceId: "li-003", companyName: "Netflix", companyLogo: "https://logo.clearbit.com/netflix.com", title: "Senior Data Scientist", description: "Develop recommendation algorithms and analyze user behavior data to improve content discovery and personalization.", location: "Los Gatos, CA", jobType: "full_time" as const, salaryMin: 200000, salaryMax: 300000, tags: ["Python", "SQL", "Spark", "Statistics"], url: "https://jobs.netflix.com/jobs/003" },
    { source: "linkedin", sourceId: "li-004", companyName: "Amazon", companyLogo: "https://logo.clearbit.com/amazon.com", title: "Software Development Engineer II", description: "Design and build scalable distributed systems for Amazon's e-commerce platform. Work with AWS services and microservices architecture.", location: "Seattle, WA", jobType: "full_time" as const, salaryMin: 150000, salaryMax: 210000, tags: ["Java", "AWS", "Microservices", "Distributed Systems"], url: "https://amazon.jobs/en/jobs/004" },
    { source: "linkedin", sourceId: "li-005", companyName: "Microsoft", companyLogo: "https://logo.clearbit.com/microsoft.com", title: "Cloud Solutions Architect", description: "Help enterprise customers design and implement cloud-native solutions on Azure. Lead technical workshops and architecture reviews.", location: "Redmond, WA", jobType: "full_time" as const, salaryMin: 170000, salaryMax: 240000, tags: ["Azure", "Kubernetes", "Terraform", "Architecture"], url: "https://careers.microsoft.com/jobs/005" },
    { source: "linkedin", sourceId: "li-006", companyName: "Apple", companyLogo: "https://logo.clearbit.com/apple.com", title: "iOS Engineer", description: "Develop next-generation iOS applications and frameworks. Work with Swift, SwiftUI, and CoreML to build intuitive user experiences.", location: "Cupertino, CA", jobType: "full_time" as const, salaryMin: 170000, salaryMax: 250000, tags: ["Swift", "SwiftUI", "CoreML", "iOS"], url: "https://jobs.apple.com/en-us/details/006" },
    { source: "linkedin", sourceId: "li-007", companyName: "Stripe", companyLogo: "https://logo.clearbit.com/stripe.com", title: "Backend Engineer - Payments", description: "Build the infrastructure that powers global payments processing. Work with Ruby, Scala, and distributed ledger technologies.", location: "San Francisco, CA", jobType: "full_time" as const, salaryMin: 190000, salaryMax: 280000, tags: ["Ruby", "Scala", "PostgreSQL", "Distributed Systems"], url: "https://stripe.com/jobs/search?j=007" },
    { source: "linkedin", sourceId: "li-008", companyName: "OpenAI", companyLogo: "https://logo.clearbit.com/openai.com", title: "Research Engineer", description: "Conduct cutting-edge research in large language models and AI alignment. Publish at top conferences and collaborate with academia.", location: "San Francisco, CA", jobType: "full_time" as const, salaryMin: 250000, salaryMax: 400000, tags: ["Python", "PyTorch", "LLMs", "Research"], url: "https://openai.com/careers/research-engineer" },
    { source: "linkedin", sourceId: "li-009", companyName: "Databricks", companyLogo: "https://logo.clearbit.com/databricks.com", title: "Staff Engineer - Lakehouse", description: "Lead the development of Databricks' lakehouse platform. Work with Apache Spark, Delta Lake, and cloud-native architectures.", location: "San Francisco, CA", jobType: "full_time" as const, salaryMin: 220000, salaryMax: 320000, tags: ["Spark", "Scala", "Delta Lake", "Cloud"], url: "https://www.databricks.com/company/careers/engineering/staff-engineer" },
    { source: "linkedin", sourceId: "li-010", companyName: "Airbnb", companyLogo: "https://logo.clearbit.com/airbnb.com", title: "Senior Frontend Engineer", description: "Build the frontend infrastructure and component library that powers Airbnb's marketplace. Focus on design systems and developer experience.", location: "San Francisco, CA", jobType: "remote" as const, salaryMin: 180000, salaryMax: 260000, tags: ["React", "TypeScript", "Design Systems", "Node.js"], url: "https://careers.airbnb.com/positions/010" },
    { source: "indeed", sourceId: "in-001", companyName: "Uber", companyLogo: "https://logo.clearbit.com/uber.com", title: "Machine Learning Engineer", description: "Build ML models for Uber's ride-sharing marketplace optimization, pricing algorithms, and demand forecasting.", location: "San Francisco, CA", jobType: "full_time" as const, salaryMin: 175000, salaryMax: 240000, tags: ["Python", "TensorFlow", "Spark", "SQL"], url: "https://www.uber.com/careers/list/001" },
    { source: "indeed", sourceId: "in-002", companyName: "Spotify", companyLogo: "https://logo.clearbit.com/spotify.com", title: "Data Engineer", description: "Design and maintain data pipelines for Spotify's music recommendation and analytics platforms. Work with Kafka, Beam, and BigQuery.", location: "New York, NY", jobType: "full_time" as const, salaryMin: 160000, salaryMax: 220000, tags: ["Python", "Kafka", "SQL", "GCP"], url: "https://www.lifeatspotify.com/jobs/data-engineer" },
    { source: "indeed", sourceId: "in-003", companyName: "Coinbase", companyLogo: "https://logo.clearbit.com/coinbase.com", title: "Blockchain Engineer", description: "Develop and maintain blockchain infrastructure for cryptocurrency trading. Work with Ethereum, Solidity, and smart contracts.", location: "Remote", jobType: "remote" as const, salaryMin: 190000, salaryMax: 280000, tags: ["Solidity", "Ethereum", "Go", "Cryptography"], url: "https://www.coinbase.com/careers/positions/003" },
    { source: "indeed", sourceId: "in-004", companyName: "Palantir", companyLogo: "https://logo.clearbit.com/palantir.com", title: "Forward Deployed Engineer", description: "Work directly with clients to solve complex data problems using Palantir's Foundry platform. Build ontology models and analytical workflows.", location: "London, UK", jobType: "full_time" as const, salaryMin: 140000, salaryMax: 200000, tags: ["Python", "Ontology", "Data Modeling", "Consulting"], url: "https://www.palantir.com/careers/forward-deployed-engineer" },
    { source: "indeed", sourceId: "in-005", companyName: "Tesla", companyLogo: "https://logo.clearbit.com/tesla.com", title: "Computer Vision Engineer", description: "Develop computer vision algorithms for Tesla's Autopilot and Full Self-Driving systems. Work with neural networks and sensor fusion.", location: "Palo Alto, CA", jobType: "full_time" as const, salaryMin: 180000, salaryMax: 260000, tags: ["Python", "PyTorch", "OpenCV", "C++"], url: "https://www.tesla.com/careers/search/job/computer-vision-005" },
    { source: "indeed", sourceId: "in-006", companyName: "Shopify", companyLogo: "https://logo.clearbit.com/shopify.com", title: "Staff Developer - Rails", description: "Lead development of Shopify's core commerce platform. Work with Ruby on Rails, MySQL, and Redis at massive scale.", location: "Toronto, Canada", jobType: "remote" as const, salaryMin: 170000, salaryMax: 250000, tags: ["Ruby on Rails", "MySQL", "Redis", "GraphQL"], url: "https://www.shopify.com/careers/locations/toronto" },
    { source: "indeed", sourceId: "in-007", companyName: "Snowflake", companyLogo: "https://logo.clearbit.com/snowflake.com", title: "Database Engineer", description: "Build the core database engine that powers Snowflake's cloud data platform. Work with query optimization, distributed systems, and SQL.", location: "Bellevue, WA", jobType: "full_time" as const, salaryMin: 200000, salaryMax: 300000, tags: ["C++", "SQL", "Distributed Systems", "Query Optimization"], url: "https://careers.snowflake.com/us/en/job/SN00007" },
    { source: "indeed", sourceId: "in-008", companyName: "Roblox", companyLogo: "https://logo.clearbit.com/roblox.com", title: "Game Engine Engineer", description: "Develop the core game engine and rendering pipeline for the Roblox platform. Work with C++, Lua, and real-time 3D graphics.", location: "San Mateo, CA", jobType: "full_time" as const, salaryMin: 190000, salaryMax: 280000, tags: ["C++", "Lua", "Graphics", "Game Engine"], url: "https://careers.roblox.com/jobs/engineering" },
    { source: "indeed", sourceId: "in-009", companyName: "Discord", companyLogo: "https://logo.clearbit.com/discord.com", title: "Infrastructure Engineer", description: "Build and maintain the infrastructure that serves 150M+ monthly active users. Work with Elixir, Rust, and Kubernetes.", location: "San Francisco, CA", jobType: "full_time" as const, salaryMin: 180000, salaryMax: 260000, tags: ["Elixir", "Rust", "Kubernetes", "Distributed Systems"], url: "https://discord.com/careers/infrastructure-engineer" },
    { source: "indeed", sourceId: "in-010", companyName: "Figma", companyLogo: "https://logo.clearbit.com/figma.com", title: "Software Engineer - Performance", description: "Optimize Figma's browser-based design tool for maximum performance. Work with WebAssembly, Canvas API, and rendering engines.", location: "San Francisco, CA", jobType: "full_time" as const, salaryMin: 180000, salaryMax: 260000, tags: ["TypeScript", "WebAssembly", "Canvas", "Performance"], url: "https://www.figma.com/careers/performance-engineer" },
    { source: "direct", sourceId: "dir-001", companyName: "Anthropic", companyLogo: "https://logo.clearbit.com/anthropic.com", title: "AI Safety Researcher", description: "Research methods for ensuring AI systems are safe, beneficial, and aligned with human values. Work on RLHF, interpretability, and constitutional AI.", location: "San Francisco, CA", jobType: "full_time" as const, salaryMin: 250000, salaryMax: 400000, tags: ["Python", "PyTorch", "RLHF", "Research"], url: "https://www.anthropic.com/careers/ai-safety-researcher" },
    { source: "direct", sourceId: "dir-002", companyName: "Vercel", companyLogo: "https://logo.clearbit.com/vercel.com", title: "Developer Experience Engineer", description: "Build tools and SDKs that improve the developer experience on Vercel's platform. Work with Next.js, Turborepo, and edge functions.", location: "Remote", jobType: "remote" as const, salaryMin: 160000, salaryMax: 230000, tags: ["Next.js", "TypeScript", "Node.js", "Developer Tools"], url: "https://vercel.com/careers/devx-engineer" },
    { source: "direct", sourceId: "dir-003", companyName: "Notion", companyLogo: "https://logo.clearbit.com/notion.so", title: "Full-Stack Engineer", description: "Build features for Notion's all-in-one workspace. Work with React, TypeScript, Node.js, and PostgreSQL to ship products millions use daily.", location: "New York, NY", jobType: "full_time" as const, salaryMin: 170000, salaryMax: 250000, tags: ["React", "TypeScript", "Node.js", "PostgreSQL"], url: "https://www.notion.so/careers/full-stack-engineer" },
    { source: "direct", sourceId: "dir-004", companyName: "Linear", companyLogo: "https://logo.clearbit.com/linear.app", title: "Product Engineer", description: "Ship high-quality product features for Linear's issue tracking platform. Work with React, GraphQL, and Rust.", location: "San Francisco, CA", jobType: "full_time" as const, salaryMin: 180000, salaryMax: 260000, tags: ["React", "GraphQL", "Rust", "Product"], url: "https://linear.app/careers/product-engineer" },
    { source: "direct", sourceId: "dir-005", companyName: "Supabase", companyLogo: "https://logo.clearbit.com/supabase.com", title: "Database Engineer", description: "Build the open-source Firebase alternative. Work with PostgreSQL extensions, real-time systems, and edge computing.", location: "Remote", jobType: "remote" as const, salaryMin: 150000, salaryMax: 220000, tags: ["PostgreSQL", "TypeScript", "Elixir", "Real-time"], url: "https://supabase.com/careers/database-engineer" },
    { source: "direct", sourceId: "dir-006", companyName: "Scale AI", companyLogo: "https://logo.clearbit.com/scale.com", title: "ML Platform Engineer", description: "Build the infrastructure that powers AI data labeling and model evaluation at scale. Work with Kubernetes, GPU clusters, and ML pipelines.", location: "San Francisco, CA", jobType: "full_time" as const, salaryMin: 200000, salaryMax: 300000, tags: ["Python", "Kubernetes", "GPU", "ML Pipelines"], url: "https://scale.com/careers/ml-platform-engineer" },
    { source: "direct", sourceId: "dir-007", companyName: "Zapier", companyLogo: "https://logo.clearbit.com/zapier.com", title: "Platform Engineer", description: "Build the infrastructure behind Zapier's no-code automation platform. Work with Python, Django, and distributed task queues.", location: "Remote", jobType: "remote" as const, salaryMin: 150000, salaryMax: 210000, tags: ["Python", "Django", "Celery", "Platform"], url: "https://zapier.com/jobs/platform-engineer" },
    { source: "direct", sourceId: "dir-008", companyName: "Plaid", companyLogo: "https://logo.clearbit.com/plaid.com", title: "API Engineer", description: "Develop and maintain Plaid's financial data APIs. Work with Go, gRPC, and high-availability distributed systems.", location: "San Francisco, CA", jobType: "full_time" as const, salaryMin: 180000, salaryMax: 260000, tags: ["Go", "gRPC", "PostgreSQL", "APIs"], url: "https://plaid.com/careers/openings/api-engineer" },
    { source: "direct", sourceId: "dir-009", companyName: "Datadog", companyLogo: "https://logo.clearbit.com/datadoghq.com", title: "Site Reliability Engineer", description: "Ensure the reliability and scalability of Datadog's monitoring platform. Work with Go, Kubernetes, and observability tools.", location: "New York, NY", jobType: "full_time" as const, salaryMin: 170000, salaryMax: 250000, tags: ["Go", "Kubernetes", "Observability", "SRE"], url: "https://careers.datadoghq.com/detail/?gh=009" },
    { source: "direct", sourceId: "dir-010", companyName: "Cloudflare", companyLogo: "https://logo.clearbit.com/cloudflare.com", title: "Edge Platform Engineer", description: "Build the infrastructure that powers Cloudflare's edge network serving 25M+ websites. Work with Rust, WebAssembly, and V8 isolates.", location: "Austin, TX", jobType: "full_time" as const, salaryMin: 180000, salaryMax: 260000, tags: ["Rust", "WebAssembly", "C++", "Edge Computing"], url: "https://www.cloudflare.com/careers/departments/engineering" },
  ];

  console.log(`Inserting ${allJobs.length} jobs one by one...`);
  let inserted = 0;
  for (const job of allJobs) {
    try {
      await db.insert(jobs).values(job as any);
      inserted++;
    } catch (e: any) {
      if (e.message?.includes('Duplicate')) {
        console.log(`  Skipping duplicate: ${job.sourceId}`);
      } else {
        console.log(`  Error inserting ${job.sourceId}: ${e.message}`);
      }
    }
  }
  console.log(`✓ Inserted ${inserted} jobs`);

  // Activity logs
  console.log("Inserting activity logs...");
  await db.delete(activityLogs);
  const logs = [
    { userId: 1, type: "scrape", message: "LinkedIn scraper completed: 142 new jobs indexed", metadata: JSON.stringify({ source: "linkedin", count: 142 }) },
    { userId: 1, type: "scrape", message: "Indeed scraper completed: 89 new jobs indexed", metadata: JSON.stringify({ source: "indeed", count: 89 }) },
    { userId: 1, type: "scrape", message: "Direct career pages scraper: 34 new jobs indexed", metadata: JSON.stringify({ source: "direct", count: 34 }) },
    { userId: 1, type: "match", message: "LLM scoring completed for 265 jobs", metadata: JSON.stringify({ processed: 265 }) },
    { userId: 1, type: "system", message: "Career Nexus workspace initialized", metadata: JSON.stringify({ version: "1.0.0" }) },
  ];
  for (const log of logs) {
    try {
      await db.insert(activityLogs).values(log as any);
    } catch (e) { /* ignore */ }
  }
  console.log("✓ Inserted activity logs");

  // Workflow
  console.log("Inserting workflow...");
  await db.delete(workflows);
  try {
    await db.insert(workflows).values({
      userId: 1,
      name: "Daily Job Discovery",
      description: "Automatically scrape all sources and score new jobs every morning",
      pipeline: JSON.stringify({
        nodes: [
          { id: "scrape-linkedin", type: "scraper", config: { source: "linkedin", filters: { keywords: ["senior", "staff"], location: "remote" } } },
          { id: "scrape-indeed", type: "scraper", config: { source: "indeed", filters: { keywords: ["engineer"], postedWithin: "24h" } } },
          { id: "scrape-direct", type: "scraper", config: { source: "direct", companies: ["Google", "Meta", "OpenAI"] } },
          { id: "dedup", type: "transform", config: { action: "deduplicate", by: ["title", "company"] } },
          { id: "score-llm", type: "matcher", config: { method: "llm", model: "gemini-pro" } },
          { id: "score-embed", type: "matcher", config: { method: "embedding", model: "mpnet" } },
          { id: "filter", type: "transform", config: { action: "filter", minScore: 70 } },
          { id: "notify", type: "action", config: { type: "notification", channel: "dashboard" } },
        ],
        edges: [
          { from: "scrape-linkedin", to: "dedup" },
          { from: "scrape-indeed", to: "dedup" },
          { from: "scrape-direct", to: "dedup" },
          { from: "dedup", to: "score-llm" },
          { from: "dedup", to: "score-embed" },
          { from: "score-llm", to: "filter" },
          { from: "score-embed", to: "filter" },
          { from: "filter", to: "notify" },
        ],
      }),
      isActive: true,
      nextRunAt: new Date(Date.now() + 86400000),
    } as any);
    console.log("✓ Inserted workflow");
  } catch (e) { console.log("  Workflow insert skipped"); }

  console.log("\n✅ Seed complete!");
}

seed().catch(console.error);
