import { getDb } from './api/queries/connection.js';
import { jobs } from './db/schema.js';
import { sql } from 'drizzle-orm';

async function main() {
  try {
    const db = getDb();
    const result = await db.select({ count: sql<number>`count(*)` }).from(jobs);
    console.log('Count:', result);
  } catch (err) {
    console.error('Error fetching count:', err);
  }
}

main();
