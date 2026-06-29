import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { env } from "../lib/env";
import * as schema from "@db/schema";
import * as relations from "@db/relations";

const fullSchema = { ...schema, ...relations };

let pool: mysql.Pool;
let instance: MySql2Database<typeof fullSchema>;

export function getDb() {
  if (!instance) {
    pool = mysql.createPool(env.databaseUrl);
    instance = drizzle(pool as any, {
      mode: "default",
      schema: fullSchema,
    });
  }
  return instance;
}
