import { db } from "@/lib/db";
export async function ensureLedgerTable() {
  await db.$executeRawUnsafe(
    "CREATE TABLE IF NOT EXISTS PointsLedger (resultId TEXT PRIMARY KEY, studentId TEXT NOT NULL, kind TEXT NOT NULL, points REAL DEFAULT 0, updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP)"
  );
  try {
    await db.$executeRawUnsafe("ALTER TABLE PointsLedger ADD COLUMN note TEXT");
  } catch (e) {
  }
}
export async function syncLedger() {
  await ensureLedgerTable();
  try {
    await db.$executeRawUnsafe(
      "INSERT OR REPLACE INTO PointsLedger (resultId, studentId, kind, points, updatedAt) SELECT er.id, er.studentId, 'exam', COALESCE(er.score, 0), CURRENT_TIMESTAMP FROM ExamResult er WHERE er.studentId IS NOT NULL AND er.studentId != ''"
    );
  } catch (e) {
    console.error("ledger sync exam error:", e);
  }
  try {
    await db.$executeRawUnsafe(
      "INSERT OR REPLACE INTO PointsLedger (resultId, studentId, kind, points, updatedAt) SELECT hr.id, hr.studentId, 'homework', COALESCE(hr.score, 0), CURRENT_TIMESTAMP FROM HomeworkResult hr WHERE hr.studentId IS NOT NULL AND hr.studentId != ''"
    );
  } catch (e) {
    console.error("ledger sync homework error:", e);
  }
  try {
    await db.$executeRawUnsafe(
      "DELETE FROM PointsLedger WHERE studentId NOT IN (SELECT id FROM Student)"
    );
  } catch (e) {
    console.error("ledger ghost cleanup error:", e);
  }
}
export function newManualLedgerId() {
  return "manual_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
}
