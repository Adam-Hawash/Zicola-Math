// @ts-nocheck
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { makeLibsqlClient, ensureSchema, CORE_TABLES } from "@/lib/ensure-schema";
export async function GET() {
  var env = {
    TURSO_DATABASE_URL: !!process.env.TURSO_DATABASE_URL,
    DATABASE_URL_set: !!process.env.DATABASE_URL,
    DATABASE_URL_is_libsql: String(process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL || "").indexOf("libsql://") === 0,
    TURSO_AUTH_TOKEN: !!process.env.TURSO_AUTH_TOKEN,
    DATABASE_AUTH_TOKEN: !!process.env.DATABASE_AUTH_TOKEN
  };
  var database = "ok";
  var dbError = "";
  var counts = {};
  var countErrors = {};
  var autoFixed = false;
  var repairedTables = [];
  var schemaState = null;
  try {
    await db.$queryRawUnsafe("SELECT 1");
    try {
      var client = makeLibsqlClient();
      if (client) {
        var outcome = await ensureSchema(client);
        if (outcome && outcome.repaired) {
          autoFixed = true;
          repairedTables = outcome.missing || [];
        }
        schemaState = {
          skipped: !!(outcome && outcome.skipped),
          partial: !!(outcome && outcome.partial),
          repairProgress: outcome && outcome.repairProgress || null
        };
        try {
          await client.close();
        } catch (e) {
        }
      }
    } catch (e) {
      schemaState = { error: String(e && e.message ? e.message : e).substring(0, 200) };
    }
    var cnt = async function(key, model) {
      try {
        counts[key] = null;
        counts[key] = await db[model].count();
      } catch (e) {
        counts[key] = "n/a";
        countErrors[key] = String(e && e.message ? e.message : e).substring(0, 250);
      }
    };
    await cnt("students", "student");
    await cnt("videos", "video");
    await cnt("admins", "admin");
  } catch (e) {
    database = "fail";
    dbError = String(e && e.message ? e.message : e).substring(0, 300);
  }
  return NextResponse.json({
    status: database === "ok" ? "healthy" : "unhealthy",
    env,
    database,
    autoFixed,
    repairedTables,
    schemaState,
    coreTables: CORE_TABLES.length,
    dbError,
    counts,
    countErrors,
    time: (/* @__PURE__ */ new Date()).toISOString()
  });
}
