import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createQueue } from "../src/queue.ts";

const yes = () => true,
  idle = () => {};
function open(send, now = Date.now, path = ":memory:") {
  const db = new DatabaseSync(path);
  const queue = createQueue(
    {
      execSync: (sql) => db.exec(sql),
      runSync: (sql, ...args) => db.prepare(sql).run(...args),
      getAllSync: (sql, ...args) => db.prepare(sql).all(...args),
    },
    send,
    now,
  );
  return { ...queue, close: () => db.close() };
}
test("offline visit survives closing and reopening the database", async () => {
  const file = join(mkdtempSync(join(tmpdir(), "dukaan-")), "visits.db");
  const sent = [];
  const connect = () => open((v) => sent.push(v.id), Date.now, file);
  const q = connect();
  q.save("Ali's", "Closed", "come back");
  await q.sync(() => false, idle);
  assert.equal(sent.length, 0);
  const [visit] = q.today();
  q.close();
  const next = connect();
  assert.deepEqual(next.today()[0], visit);
  await next.sync(yes, idle);
  assert.deepEqual(sent, [visit.id]);
  assert.equal(next.today()[0].synced, 1);
  next.close();
});
test("failed visit backs off without blocking the next one", async () => {
  let time = Date.now(),
    attempts = 0;
  const q = open(
    (v) => {
      if (v.shop === "A" && ++attempts <= 2) throw Error();
    },
    () => time,
  );
  for (const name of ["A", "B"]) q.save(name, "Closed", "");
  await q.sync(yes, idle);
  assert.equal(q.pending(), 1);
  for (const delay of [5000, 10000]) {
    time += delay - 1;
    await q.sync(yes, idle);
    assert.equal(q.pending(), 1);
    time++;
    await q.sync(yes, idle);
  }
  assert.equal(q.pending(), 0);
});
test("overlapping workers only upload once", async () => {
  let calls = 0;
  const q = open(async () => calls++);
  q.save("A", "Closed", "");
  await Promise.all([q.sync(yes, idle), q.sync(yes, idle)]);
  assert.equal(calls, 1);
});
test("manual retry after lost acknowledgement preserves identity", async () => {
  const ids = [];
  const q = open((v) => {
    ids.push(v.id);
    if (ids.length === 1) throw Error();
  });
  q.save("A", "Closed", "");
  await q.sync(yes, idle);
  await q.sync(yes, idle, true);
  assert.equal(ids.length, 2);
  assert.equal(ids[0], ids[1]);
  assert.equal(q.pending(), 0);
});
test("yesterday leaves the list but stays in the queue", async () => {
  let day = new Date(2026, 5, 21, 23, 59).getTime();
  const q = open(idle, () => day);
  q.save("A", "Closed", "");
  day += 60000;
  assert.equal(q.today().length, 0);
  assert.equal(q.pending(), 1);
  await q.sync(yes, idle);
  assert.equal(q.pending(), 0);
});
test("existing visits survive migration and both media references survive restart and retry", async () => {
  const path = join(mkdtempSync(join(tmpdir(), "media-")), "old.db");
  const db = new DatabaseSync(path);
  db.exec(
    "CREATE TABLE visits(id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),shop TEXT,outcome TEXT,note TEXT,created INTEGER,synced INTEGER DEFAULT 0,failures INTEGER DEFAULT 0,due INTEGER DEFAULT 0)",
  );
  db.prepare("INSERT INTO visits(shop,created,synced) VALUES('Old',?,1)").run(
    Date.now(),
  );
  db.close();
  const q = open(
    () => {
      throw Error();
    },
    Date.now,
    path,
  );
  assert.equal(q.today()[0].photo, "");
  const media = { photo: "shop.jpg", video: "shop.mov" };
  q.save("New", "Closed", "", media);
  await q.sync(yes, idle);
  q.close();
  const received = [];
  const next = open(
    ({ photo, video }) => received.push({ photo, video }),
    Date.now,
    path,
  );
  await next.sync(yes, idle, true);
  assert.deepEqual(received, [media]);
  assert.equal(next.today().length, 2);
  next.close();
});
