import { openDatabaseSync } from "expo-sqlite";
import { createQueue } from "./queue";

const db = openDatabaseSync("dukaan.db");
db.execSync(
  "CREATE TABLE IF NOT EXISTS receipts(id TEXT PRIMARY KEY, payload TEXT)",
);
export const demo = { offline: false, fail: false };
export const queue = createQueue(
  db,
  async ({ id, shop, outcome, note, created, photo, video }) => {
    await new Promise((resolve) => setTimeout(resolve, 750));
    if (demo.fail) {
      demo.fail = false;
      throw Error("Simulated server failure");
    }
    db.runSync(
      "INSERT OR IGNORE INTO receipts VALUES (?,?)",
      id,
      JSON.stringify({ shop, outcome, note, created, photo, video }),
    );
  },
);
