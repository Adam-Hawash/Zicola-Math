import { db } from "@/lib/db";
function nid() {
  return "ntf" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
var _notificationTableReady = false;
async function ensureNotificationTable() {
  if (_notificationTableReady) return;
  try {
    try {
      var cols = await db.$queryRawUnsafe("PRAGMA table_info(Notification)");
      var names = (cols || []).map(function(c) {
        return String(c && c.name || "").toLowerCase();
      });
      var need = ["id", "studentid", "type", "title", "body", "read", "createdat"];
      var ok = need.every(function(n) {
        return names.indexOf(n) !== -1;
      });
      if (names.length > 0 && !ok) {
        console.warn("[notify] Notification shape mismatch \u2014 rebuilding (cols: " + names.join(",") + ")");
        try {
          await db.$executeRawUnsafe("DROP TABLE Notification");
        } catch (eD) {
        }
      }
    } catch (eP) {
    }
    await db.$executeRawUnsafe("CREATE TABLE IF NOT EXISTS Notification (id TEXT PRIMARY KEY, studentId TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'general', title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', read INTEGER NOT NULL DEFAULT 0, createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)");
    try {
      await db.$executeRawUnsafe("CREATE INDEX IF NOT EXISTS idx_notification_student ON Notification(studentId, read)");
    } catch (e) {
    }
    try {
      await db.$executeRawUnsafe("CREATE INDEX IF NOT EXISTS idx_notification_created ON Notification(createdAt)");
    } catch (e) {
    }
    _notificationTableReady = true;
  } catch (e) {
    console.error("[notify] ensure table failed (ignored):", e);
  }
}
export async function notifyStudent(studentId, type, title, body) {
  if (!studentId) return;
  var args = [nid(), studentId, type, String(title || "").slice(0, 160), String(body || "").slice(0, 500)];
  try {
    await db.$executeRawUnsafe(
      "INSERT INTO Notification (id, studentId, type, title, body, read, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
      args[0],
      args[1],
      args[2],
      args[3],
      args[4]
    );
    return;
  } catch (e) {
    try {
      await ensureNotificationTable();
      await db.$executeRawUnsafe(
        "INSERT INTO Notification (id, studentId, type, title, body, read, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)",
        nid(),
        studentId,
        type,
        String(title || "").slice(0, 160),
        String(body || "").slice(0, 500)
      );
    } catch (e2) {
      console.error("[notify] insert failed (ignored):", e2);
    }
  }
}
export async function notifyStudents(opts) {
  try {
    var ids = Array.isArray(opts.studentIds) ? opts.studentIds.filter(Boolean) : [];
    if (ids.length === 0 && opts.grade) {
      try {
        var rows = await db.$queryRawUnsafe(
          "SELECT id FROM Student WHERE status IN ('approved','paid','active') AND grade = ?",
          opts.grade
        );
        ids = (rows || []).map(function(r) {
          return String(r.id);
        });
      } catch (eG) {
        try {
          var rows2 = await db.$queryRawUnsafe(
            "SELECT id FROM Student WHERE status IN ('approved','paid','active')"
          );
          ids = (rows2 || []).map(function(r) {
            return String(r.id);
          });
        } catch (eG2) {
          ids = [];
        }
      }
    }
    if (ids.length === 0 && !opts.grade) {
      try {
        var all = await db.$queryRawUnsafe("SELECT id FROM Student WHERE status IN ('approved','paid','active')");
        ids = (all || []).map(function(r) {
          return String(r.id);
        });
      } catch (eA) {
        ids = [];
      }
    }
    var CHUNK = 40;
    var retried = false;
    for (var i = 0; i < ids.length; i += CHUNK) {
      var slice = ids.slice(i, i + CHUNK);
      var values = [];
      var args = [];
      for (var k = 0; k < slice.length; k++) {
        values.push("(?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)");
        args.push(nid(), slice[k], opts.type, String(opts.title || "").slice(0, 160), String(opts.body || "").slice(0, 500));
      }
      try {
        await db.$executeRawUnsafe(
          "INSERT INTO Notification (id, studentId, type, title, body, read, createdAt, updatedAt) VALUES " + values.join(", "),
          ...args
        );
      } catch (eB) {
        if (!retried) {
          retried = true;
          try {
            await ensureNotificationTable();
            await db.$executeRawUnsafe(
              "INSERT INTO Notification (id, studentId, type, title, body, read, createdAt, updatedAt) VALUES " + values.join(", "),
              ...args
            );
            continue;
          } catch (eB2) {
            console.error("[notifyStudents] batch insert failed after heal (ignored):", eB2);
          }
        } else {
          console.error("[notifyStudents] batch insert failed (ignored):", eB);
        }
      }
    }
  } catch (e) {
    console.error("[notifyStudents] failed (ignored):", e);
  }
}
