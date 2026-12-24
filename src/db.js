import pg from "pg";
import { SCHEMA_SQL, SCHEMA_VERSION } from "./schema.js";
import { planRows } from "./plan-data.js";

// Trả cột DATE về dạng "2026-12-28" thay vì đối tượng Date (tránh lệch múi giờ).
pg.types.setTypeParser(1082, (v) => v);

export function createDb(url) {
  if (!url) return null;
  const pool = new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10000 });
  pool.on("error", (e) => console.error("db pool:", e.message));
  return wrapDb({
    query: (sql, params) => pool.query(sql, params),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const out = await fn((sql, params) => client.query(sql, params));
        await client.query("commit");
        return out;
      } catch (e) {
        await client.query("rollback").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
  });
}

// Thêm các hàm tiện dụng và tự tạo bảng ở lần chạy đầu tiên.
export function wrapDb(raw) {
  let ready = null;
  const db = {
    async all(sql, params = []) { return (await raw.query(sql, params)).rows; },
    async one(sql, params = []) { return (await raw.query(sql, params)).rows[0] ?? null; },
    tx: (fn) => raw.tx(async (q) => fn({
      all: async (sql, params = []) => (await q(sql, params)).rows,
      one: async (sql, params = []) => (await q(sql, params)).rows[0] ?? null,
    })),
    ensureReady() {
      ready ??= setup(db).catch((e) => { ready = null; throw e; });
      return ready;
    },
  };
  return db;
}

async function setup(db) {
  const exists = await db.one("select to_regclass('public.meta') as t");
  if (exists.t) {
    const v = await db.one("select value from meta where key = 'schema_version'");
    if (v && Number(v.value) === SCHEMA_VERSION) return;
  }
  await db.tx(async (t) => {
    await t.one("select pg_advisory_xact_lock(850)"); // hai yêu cầu đến cùng lúc thì chỉ một bên tạo bảng
    for (const sql of SCHEMA_SQL) await t.all(sql);
    // Cập nhật nội dung lộ trình nhưng giữ nguyên bài đã tick và ghi chú.
    await t.all(
      `insert into plan_tasks (id, phase, week, day, skill, title, minutes, done, done_at)
       select id, phase, week, day, skill, title, minutes, done, case when done then now() end
       from json_to_recordset($1::json)
         as x(id text, phase int, week int, day date, skill text, title text, minutes int, done boolean)
       on conflict (id) do update set phase = excluded.phase, week = excluded.week, day = excluded.day,
         skill = excluded.skill, title = excluded.title, minutes = excluded.minutes`,
      [JSON.stringify(planRows())]);
    await t.all(
      `insert into meta (key, value) values ('schema_version', $1)
       on conflict (key) do update set value = excluded.value`, [String(SCHEMA_VERSION)]);
  });
}
