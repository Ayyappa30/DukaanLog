export type Visit = {
  id: string;
  shop: string;
  outcome: string;
  note: string;
  photo: string;
  video: string;
  created: number;
  synced: number;
  failures: number;
  due: number;
};

type DB = {
  execSync(sql: string): void;
  runSync(sql: string, ...args: (string | number)[]): unknown;
  getAllSync<T>(sql: string, ...args: number[]): T[];
};

export function createQueue(
  db: DB,
  send: (visit: Visit) => Promise<void>,
  now = Date.now,
) {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS visits (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      shop TEXT NOT NULL, outcome TEXT NOT NULL, note TEXT NOT NULL,
      created INTEGER NOT NULL, synced INTEGER DEFAULT 0,
      failures INTEGER DEFAULT 0, due INTEGER DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS by_date ON visits(created);
    CREATE INDEX IF NOT EXISTS outstanding ON visits(due) WHERE synced=0;
  `);
  const columns = db.getAllSync<{ name: string }>("PRAGMA table_info(visits)");
  for (const field of ["photo", "video"]) {
    if (!columns.some((c) => c.name === field))
      db.execSync(
        `ALTER TABLE visits ADD COLUMN ${field} TEXT NOT NULL DEFAULT ''`,
      );
  }
  let busy = false;
  return {
    save(
      shop: string,
      outcome: string,
      note: string,
      media = { photo: "", video: "" },
    ) {
      db.runSync(
        "INSERT INTO visits(shop,outcome,note,created,photo,video) VALUES(?,?,?,?,?,?)",
        shop,
        outcome,
        note,
        now(),
        media.photo,
        media.video,
      );
    },
    today() {
      const date = new Date(now());
      const start = date.setHours(0, 0, 0, 0);
      const end = date.setDate(date.getDate() + 1);
      return db.getAllSync<Visit>(
        "SELECT * FROM visits WHERE created>=? AND created<? ORDER BY created DESC, rowid DESC",
        start,
        end,
      );
    },
    pending() {
      return db.getAllSync<{ count: number }>(
        "SELECT count(*) AS count FROM visits WHERE synced=0",
      )[0].count;
    },
    async sync(
      online: () => boolean,
      active: (id: string | null) => void,
      force = false,
    ) {
      if (busy || !online()) return;
      busy = true;
      try {
        const batch = db.getAllSync<Visit>(
          "SELECT * FROM visits WHERE synced=0 AND due<=? ORDER BY created LIMIT 20",
          force ? Number.MAX_SAFE_INTEGER : now(),
        );
        for (const visit of batch) {
          if (!online()) break;
          active(visit.id);
          try {
            await send(visit);
          } catch {
            const delay = Math.min(60000, 5000 * 2 ** visit.failures);
            db.runSync(
              "UPDATE visits SET failures=failures+1,due=? WHERE id=?",
              now() + delay,
              visit.id,
            );
            continue;
          }
          db.runSync(
            "UPDATE visits SET synced=1, failures=0, due=0 WHERE id=?",
            visit.id,
          );
        }
      } finally {
        busy = false;
        active(null);
      }
    },
  };
}
