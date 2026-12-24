// Sao lưu, khôi phục, và chuyển dữ liệu từ app TOEIC cũ sang.
import { addDays, body, fail, vnDay } from "../util.js";

const TABLES = ["settings", "plan_tasks", "sessions", "vocab", "mistakes", "scores"];
const WITH_ID = ["sessions", "vocab", "mistakes", "scores"];

const parse = (v, def) => { try { return (typeof v === "string" ? JSON.parse(v) : v) ?? def; } catch { return def; } };
const padDay = (s) => {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s ?? "");
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : null;
};

export function mountBackup(app, { db, now }) {
  app.get("/api/backup", async (c) => {
    const tables = {};
    for (const t of TABLES) tables[t] = await db.all(`select * from ${t} order by id`);
    c.header("Content-Disposition", `attachment; filename="toeic-backup-${vnDay(now())}.json"`);
    return c.json({ format: "toeic-web", version: 1, exportedAt: now().toISOString(), tables });
  });

  // Ghi đè toàn bộ dữ liệu hiện tại bằng file sao lưu.
  app.post("/api/backup/restore", async (c) => {
    const b = await body(c);
    if (b.format !== "toeic-web" || !TABLES.every((t) => Array.isArray(b.tables?.[t]))) fail(400, "Không phải file sao lưu của app này");
    if (c.req.query("confirm") !== "1") fail(400, "Thao tác này ghi đè toàn bộ dữ liệu. Thêm ?confirm=1 để xác nhận");
    try {
      await db.tx(async (q) => {
        for (const t of TABLES) {
          await q.all(`delete from ${t}`);
          await q.all(`insert into ${t} select * from json_populate_recordset(null::${t}, $1::json)`, [JSON.stringify(b.tables[t])]);
        }
        for (const t of WITH_ID) {
          await q.all(`select setval(pg_get_serial_sequence('${t}', 'id'), coalesce((select max(id) from ${t}), 0) + 1, false)`);
        }
      });
    } catch (e) {
      if (/^2[23]/.test(e.code ?? "")) fail(400, "File sao lưu bị hỏng, dữ liệu hiện tại được giữ nguyên");
      throw e;
    }
    return c.json({ ok: true });
  });

  // Nhận file toeic550-backup.json của app cũ. Gửi lại nhiều lần cũng không bị nhân đôi.
  app.post("/api/import/old-app", async (c) => {
    const b = await body(c);
    if (b._v !== 1) fail(400, "Không phải file toeic550-backup.json của app cũ");
    const today = vnDay(now());
    const out = { days: 0, words: 0, scores: 0 };
    await db.tx(async (q) => {
      const t = now();
      for (const [k, sec] of Object.entries(parse(b.toeic550time_v1, {}).days ?? {})) {
        const d = padDay(k), s = Math.round(Number(sec));
        if (!d || !(s > 0) || s > 86400) continue;
        await q.all(
          `insert into sessions (skill, day, started_at, last_seen_at, ended_at, seconds, source)
           values ('mixed', $1, $2, $2, $2, $3, 'import')
           on conflict (day) where source = 'import' do update set seconds = greatest(sessions.seconds, excluded.seconds)`, [d, t, s]);
        out.days++;
      }
      for (const v of parse(b.toeic550vocab_v1, [])) {
        const word = String(v?.w ?? "").trim().slice(0, 80);
        if (!word) continue;
        const known = v.learned === true;
        const row = await q.one(
          `insert into vocab (word, meaning, pos, reps, interval_days, due_on) values ($1, $2, $3, $4, $5, $6)
           on conflict do nothing returning id`,
          [word, String(v.m ?? "").slice(0, 300), String(v.pos ?? "").slice(0, 30), known ? 3 : 0, known ? 14 : 0, known ? addDays(today, 14) : today]);
        if (row) out.words++;
      }
      for (const s of parse(b.toeic550scores_v1, [])) {
        const d = padDay(s?.d), total = Number(s?.score);
        if (!d || !Number.isInteger(total) || total < 10 || total > 990) continue;
        const row = await q.one(
          `insert into scores (taken_on, test_name, total) select $1::date, 'App cũ', $2::int
           where not exists (select 1 from scores where taken_on = $1::date and total = $2::int and test_name = 'App cũ') returning id`, [d, total]);
        if (row) out.scores++;
      }
      const goal = Number(parse(b.toeic550goal_v1, {}).min);
      if (Number.isInteger(goal) && goal >= 10 && goal <= 720) await q.all("update settings set daily_goal_minutes = $1 where id = 1", [goal]);
    });
    return c.json({ ok: true, imported: out, note: "Các bài đã tick trong lộ trình cũ không chuyển sang vì lộ trình đã thiết kế lại" });
  });
}
