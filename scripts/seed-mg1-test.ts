import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const phone = "01099988777";
  const old = await db.student.findUnique({ where: { phone } });
  if (old) {
    await db.student.delete({ where: { phone } });
  }
  const st = await db.student.create({
    data: {
      name: "\u0637\u0627\u0644\u0628 \u0627\u062E\u062A\u0628\u0627\u0631 MG1",
      phone,
      password: "test1234",
      grade: "\u062A\u0627\u0644\u062A\u0629 \u0625\u0639\u062F\u0627\u062F\u064A",
      status: "approved",
      parentName: "\u0648\u0627\u0644\u062F \u0627\u062E\u062A\u0628\u0627\u0631",
      parentPhone: "01112345678",
      isPaidAccess: false,
      loginCount: 0
    }
  });
  const vid = await db.video.create({
    data: { title: "\u0641\u064A\u062F\u064A\u0648 \u0627\u062E\u062A\u0628\u0627\u0631 MG1", grade: "\u062A\u0627\u0644\u062A\u0629 \u0625\u0639\u062F\u0627\u062F\u064A", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", price: 0 }
  });
  const exam = await db.exam.create({
    data: { title: "\u0627\u0645\u062A\u062D\u0627\u0646 \u062A\u062C\u0631\u064A\u0628\u064A MG1", grade: "\u062A\u0627\u0644\u062A\u0629 \u0625\u0639\u062F\u0627\u062F\u064A", passScore: 50 }
  });
  await db.examResult.create({
    data: { examId: exam.id, studentId: st.id, score: 8, maxScore: 10 }
  });
  const hw = await db.homework.create({
    data: { title: "\u0648\u0627\u062C\u0628 \u062A\u062C\u0631\u064A\u0628\u064A MG1", grade: "\u062A\u0627\u0644\u062A\u0629 \u0625\u0639\u062F\u0627\u062F\u064A" }
  });
  await db.homeworkResult.create({
    data: { homeworkId: hw.id, studentId: st.id, score: 15, maxScore: 20 }
  });
  await db.videoProgress.create({
    data: { videoId: vid.id, studentId: st.id, watchedSeconds: 60, totalSeconds: 100, completed: false }
  });
  console.log("SEEDED student=" + st.id + " video=" + vid.id + " exam=" + exam.id + " hw=" + hw.id);
}
main().then(() => process.exit(0)).catch((e) => {
  console.error(e);
  process.exit(1);
});
