// Lộ trình, đồng hồ học, thống kê, trang tổng quan, cài đặt.
import { WEEKS } from "../plan-data.js";
import { SKILLS, addDays, body, bool, day, fail, int, oneOf, paramId, queryInt, text, vnDay } from "../util.js";

const IDLE_LIMIT_MS = 4 * 3600 * 1000; // quên bấm dừng quá 4 giờ thì chỉ tính tới lần cuối còn thấy app mở
const STREAK_MIN_SECONDS = 600;        // học từ 10 phút mới tính là một ngày học

const elapsed = (s, now) => {
  const end = now - new Date(s.last_seen_at) > IDLE_LIMIT_MS ? new Date(s.last_seen_at) : now;
  return { end, seconds: Math.max(0, Math.round((end - new Date(s.started_at)) / 1000)) };
};

export function mountStudy(app, { db, now }) {
  const openSession = (q = db) => q.one("select * from sessions where ended_at is null");
  const close = (s, q = db) => {
    const { end, seconds } = elapsed(s, now());
    return q.one(
      `update sessions set ended_at = $2, last_seen_at = $2, seconds = $3
       where id = $1 and ended_at is null returning *`, [s.id, end, seconds]);
  };

  /* ---- Lộ trình ---- */
  app.get("/api/plan", async (c) => {
    const week = queryInt(c, "week", null, 0, 60);
    return c.json(await db.all(
      "select * from plan_tasks where ($1::int is null or week = $1) order by day, id", [week]));
  });
  app.get("/api/plan/summary", async (c) => c.json((await db.all(
    `select phase, week, min(day) as start_day, max(day) as end_day,
       count(*)::int as total, count(*) filter (where done)::int as done
     from plan_tasks group by phase, week order by week`)).map((r) => {
    const w = WEEKS.find((x) => x.w === r.week);
    return { ...r, focus: w?.focus ?? "", topic: w?.topic ?? "", light: !!w?.light };
  })));
  app.patch("/api/plan/:id", async (c) => {
    const b = await body(c);
    const row = await db.one("select * from plan_tasks where id = $1", [c.req.param("id")]);
    if (!row) fail(404, "Không có bài này trong lộ trình");
    const done = "done" in b ? bool(b.done, "done") : row.done;
    const note = "note" in b ? text(b.note, "note", { max: 1000 }) : row.note;
    const doneAt = done ? (row.done_at ?? now()) : null;
    return c.json(await db.one(
      "update plan_tasks set done = $2, done_at = $3, note = $4 where id = $1 returning *", [row.id, done, doneAt, note]));
  });

  /* ---- Đồng hồ học: thời gian tính ở máy chủ nên khóa màn hình vẫn đúng ---- */
  app.get("/api/timer", async (c) => {
    const s = await openSession();
    return c.json(s ? { running: true, session: { ...s, seconds: elapsed(s, now()).seconds } } : { running: false });
  });
  app.post("/api/timer/start", async (c) => {
    const b = await body(c);
    const skill = oneOf(b.skill ?? "mixed", "skill", SKILLS);
    const old = await openSession();
    if (old) {
      if (now() - new Date(old.last_seen_at) <= IDLE_LIMIT_MS) return c.json({ ...old, seconds: elapsed(old, now()).seconds });
      await close(old);
    }
    const t = now();
    const created = await db.one(
      `insert into sessions (skill, day, started_at, last_seen_at) values ($1, $2, $3, $3)
       on conflict do nothing returning *`, [skill, vnDay(t), t]);
    return c.json(created ?? await openSession(), created ? 201 : 200);
  });
  app.post("/api/timer/ping", async (c) => {
    const s = await openSession();
    if (!s) fail(409, "Đồng hồ không chạy");
    if (now() - new Date(s.last_seen_at) > IDLE_LIMIT_MS) return c.json({ running: false, session: await close(s) });
    const row = await db.one("update sessions set last_seen_at = $2 where id = $1 returning *", [s.id, now()]);
    return c.json({ running: true, session: { ...row, seconds: elapsed(row, now()).seconds } });
  });
  app.post("/api/timer/stop", async (c) => {
    const s = await openSession();
    const closed = s && await close(s);
    if (!closed) fail(409, "Đồng hồ không chạy");
    return c.json(closed);
  });

  /* ---- Phiên học: ghi tay, sửa, xóa ---- */
  app.get("/api/sessions", async (c) => c.json(await db.all(
    "select * from sessions where ended_at is not null order by day desc, started_at desc, id desc limit $1", [queryInt(c, "limit", 50, 1, 500)])));
  app.post("/api/sessions", async (c) => {
    const b = await body(c);
    const d = b.day == null ? vnDay(now()) : day(b.day, "day");
    if (d > vnDay(now())) fail(400, "Không ghi giờ học cho ngày chưa tới");
    const minutes = int(b.minutes, "minutes", 1, 720);
    const t = now();
    return c.json(await db.one(
      `insert into sessions (skill, day, started_at, last_seen_at, ended_at, seconds, source)
       values ($1, $2, $3, $3, $3, $4, 'manual') returning *`,
      [oneOf(b.skill ?? "mixed", "skill", SKILLS), d, t, minutes * 60]), 201);
  });
  app.patch("/api/sessions/:id", async (c) => {
    const b = await body(c);
    const row = await db.one("update sessions set seconds = $2 where id = $1 and ended_at is not null returning *",
      [paramId(c), int(b.minutes, "minutes", 0, 720) * 60]);
    return row ? c.json(row) : fail(404, "Không có phiên học này");
  });
  app.delete("/api/sessions/:id", async (c) => {
    const row = await db.one("delete from sessions where id = $1 and ended_at is not null returning id", [paramId(c)]);
    return row ? c.json({ ok: true }) : fail(404, "Không có phiên học này");
  });

  /* ---- Thống kê ---- */
  async function streak(today) {
    const rows = await db.all(
      "select day from sessions where day <= $1 group by day having sum(seconds) >= $2 order by day desc", [today, STREAK_MIN_SECONDS]);
    let expect = rows[0]?.day === today ? today : addDays(today, -1), n = 0;
    for (const r of rows) { if (r.day !== expect) break; n++; expect = addDays(expect, -1); }
    return n;
  }
  app.get("/api/stats", async (c) => {
    const days = queryInt(c, "days", 14, 1, 366);
    const today = vnDay(now()), from = addDays(today, 1 - days);
    const byDay = new Map((await db.all(
      "select day, (sum(seconds) / 60)::int as minutes from sessions where day between $1 and $2 group by day", [from, today]))
      .map((r) => [r.day, r.minutes]));
    return c.json({
      daily: Array.from({ length: days }, (_, i) => { const d = addDays(from, i); return { day: d, minutes: byDay.get(d) ?? 0 }; }),
      bySkill: await db.all(
        "select skill, (sum(seconds) / 60)::int as minutes from sessions where day between $1 and $2 group by skill order by 2 desc", [from, today]),
      totalMinutes: (await db.one("select (coalesce(sum(seconds), 0) / 60)::int as m from sessions")).m,
      streak: await streak(today),
    });
  });

  app.get("/api/today", async (c) => {
    const today = vnDay(now());
    const [settings, tasks, late, plan, time, due, score] = await Promise.all([
      db.one("select daily_goal_minutes, target_score, exam_date from settings where id = 1"),
      db.all("select * from plan_tasks where day = $1 order by id", [today]),
      db.all("select * from plan_tasks where day < $1 and not done order by day, id limit 20", [today]),
      db.one("select count(*)::int as total, count(*) filter (where done)::int as done from plan_tasks"),
      db.one("select (coalesce(sum(seconds), 0) / 60)::int as m from sessions where day = $1", [today]),
      db.one("select count(*)::int as n from vocab where due_on <= $1", [today]),
      db.one("select * from scores order by taken_on desc, id desc limit 1"),
    ]);
    return c.json({
      day: today, settings, tasks, late, plan, minutesToday: time.m, dueWords: due.n, latestScore: score,
      streak: await streak(today),
      daysToExam: settings.exam_date ? Math.round((Date.parse(settings.exam_date) - Date.parse(today)) / 86400000) : null,
    });
  });

  app.get("/api/settings", async (c) => c.json(await db.one("select daily_goal_minutes, target_score, exam_date from settings where id = 1")));
  app.patch("/api/settings", async (c) => {
    const b = await body(c);
    const s = await db.one("select * from settings where id = 1");
    if ("daily_goal_minutes" in b) s.daily_goal_minutes = int(b.daily_goal_minutes, "daily_goal_minutes", 10, 720);
    if ("target_score" in b) s.target_score = int(b.target_score, "target_score", 10, 990);
    if ("exam_date" in b) s.exam_date = b.exam_date === null ? null : day(b.exam_date, "exam_date");
    return c.json(await db.one(
      `update settings set daily_goal_minutes = $1, target_score = $2, exam_date = $3 where id = 1
       returning daily_goal_minutes, target_score, exam_date`, [s.daily_goal_minutes, s.target_score, s.exam_date]));
  });
}
