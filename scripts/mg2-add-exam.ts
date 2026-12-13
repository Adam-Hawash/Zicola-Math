import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const e = await db.exam.create({ data: { title: "\u0627\u0645\u062A\u062D\u0627\u0646 \u0644\u0633\u0647 \u0645\u0627 \u062F\u062E\u0644\u0648\u0634 MG2", grade: "\u062A\u0627\u0644\u062A\u0629 \u0625\u0639\u062F\u0627\u062F\u064A", passScore: 50 } });
  console.log("EXAM=" + e.id);
}
main().then(() => process.exit(0)).catch((e2) => {
  console.error(e2);
  process.exit(1);
});
