// Điểm thi thử và sổ lỗi sai.
import { body, bool, day, fail, int, paramId, queryInt, text, vnDay } from "../util.js";

export function mountRecords(app, { db, now }) {
  app.get("/api/scores", async (c) => c.json(await db.all("select * from scores order by taken_on, id")));
  app.post("/api/scores", async (c) => {
    const b = await body(c);
    const score = (v, name) => { int(v, name, 5, 495); return v % 5 ? fail(400, `${name} phải chia hết cho 5`) : v; };
    const l = score(b.listening, "listening"), r = score(b.reading, "reading");
    const d = b.taken_on == null ? vnDay(now()) : day(b.taken_on, "taken_on");
    return c.json(await db.one(
      "insert into scores (taken_on, test_name, listening, reading, total) values ($1, $2, $3, $4, $5) returning *",
      [d, text(b.test_name, "test_name", { max: 100 }), l, r, l + r]), 201);
  });
  app.delete("/api/scores/:id", async (c) => {
    const row = await db.one("delete from scores where id = $1 returning id", [paramId(c)]);
    return row ? c.json({ ok: true }) : fail(404, "Không có điểm này");
  });

  app.get("/api/mistakes", async (c) => c.json(await db.all(
    `select * from mistakes where ($1::int is null or part = $1) and ($2::boolean or not resolved)
     order by created_at desc, id desc limit 500`,
    [queryInt(c, "part", null, 1, 7), c.req.query("all") === "1"])));
  app.get("/api/mistakes/summary", async (c) => c.json(await db.all(
    `select part, count(*)::int as total, count(*) filter (where not resolved)::int as open
     from mistakes group by part order by open desc, part`)));
  app.post("/api/mistakes", async (c) => {
    const b = await body(c);
    return c.json(await db.one(
      "insert into mistakes (part, question, my_answer, correct_answer, reason) values ($1, $2, $3, $4, $5) returning *",
      [int(b.part, "part", 1, 7), text(b.question, "question", { max: 2000, required: true }),
        text(b.my_answer, "my_answer"), text(b.correct_answer, "correct_answer"), text(b.reason, "reason", { max: 1000 })]), 201);
  });
  app.patch("/api/mistakes/:id", async (c) => {
    const b = await body(c);
    const m = await db.one("select * from mistakes where id = $1", [paramId(c)]);
    if (!m) fail(404, "Không có lỗi này");
    if ("resolved" in b) m.resolved = bool(b.resolved, "resolved");
    if ("reason" in b) m.reason = text(b.reason, "reason", { max: 1000 });
    return c.json(await db.one("update mistakes set resolved = $2, reason = $3 where id = $1 returning *", [m.id, m.resolved, m.reason]));
  });
  app.delete("/api/mistakes/:id", async (c) => {
    const row = await db.one("delete from mistakes where id = $1 returning id", [paramId(c)]);
    return row ? c.json({ ok: true }) : fail(404, "Không có lỗi này");
  });
}
