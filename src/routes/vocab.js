// Từ điển, giọng đọc, sổ từ vựng, ôn ngắt quãng, trắc nghiệm.
import { addDays, body, fail, oneOf, paramId, queryInt, text, vnDay } from "../util.js";
import { lookupOnline } from "../dictionary.js";
import { GRADES, nextReview } from "../srs.js";

const FIELDS = { word: 80, meaning: 300, pos: 30, ipa: 80, example: 500, topic: 60 };

export function mountVocab(app, { db, env, fetch, now }) {
  async function lookup(raw) {
    const word = raw.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, " ");
    if (!/^[a-z][a-z' -]{0,59}$/.test(word)) fail(400, "Chỉ tra được từ hoặc cụm từ tiếng Anh");
    const hit = await db.one("select data from dict_cache where word = $1", [word]);
    if (hit) return hit.data;
    const { data, complete } = await lookupOnline({ word, env, fetch });
    if (complete && data.found) {
      await db.all("insert into dict_cache (word, data) values ($1, $2) on conflict do nothing", [word, JSON.stringify(data)]);
    }
    return data;
  }

  app.get("/api/dict/:word", async (c) => c.json(await lookup(c.req.param("word"))));

  app.get("/api/vocab", async (c) => {
    const q = text(c.req.query("q"), "q", { max: 80 }).toLowerCase();
    return c.json(await db.all(
      `select * from vocab
       where ($1 = '' or position($1 in lower(word)) > 0 or position($1 in lower(meaning)) > 0)
         and ($2 = '' or topic = $2)
       order by created_at desc, id desc limit $3 offset $4`,
      [q, text(c.req.query("topic"), "topic", { max: 60 }), queryInt(c, "limit", 100, 1, 500), queryInt(c, "offset", 0, 0, 100000)]));
  });

  // Thêm từ. Ô nào bỏ trống thì tự điền từ từ điển.
  app.post("/api/vocab", async (c) => {
    const b = await body(c);
    const v = {};
    for (const [k, max] of Object.entries(FIELDS)) v[k] = text(b[k], k, { max, required: k === "word" });
    if (await db.one("select 1 from vocab where lower(word) = lower($1)", [v.word])) fail(409, `Đã có từ "${v.word}" trong sổ`);
    if (!v.meaning || !v.ipa || !v.pos) {
      const d = await lookup(v.word).catch(() => null); // từ điển lỗi thì vẫn lưu được từ
      if (d) {
        v.meaning ||= (d.vietnamese || d.meanings[0]?.definition || "").slice(0, FIELDS.meaning);
        v.ipa ||= d.ipa.slice(0, FIELDS.ipa);
        v.pos ||= (d.meanings[0]?.pos ?? "").slice(0, FIELDS.pos);
        v.example ||= (d.meanings.find((m) => m.example)?.example ?? "").slice(0, FIELDS.example);
      }
    }
    const row = await db.one(
      `insert into vocab (word, meaning, pos, ipa, example, topic, due_on) values ($1, $2, $3, $4, $5, $6, $7)
       on conflict do nothing returning *`, [v.word, v.meaning, v.pos, v.ipa, v.example, v.topic, vnDay(now())]);
    return row ? c.json(row, 201) : fail(409, `Đã có từ "${v.word}" trong sổ`);
  });

  app.get("/api/vocab/due", async (c) => c.json(await db.all(
    "select * from vocab where due_on <= $1 order by due_on, id limit $2", [vnDay(now()), queryInt(c, "limit", 50, 1, 200)])));

  // Trắc nghiệm: chọn nghĩa đúng trong 4 đáp án, ưu tiên từ hay quên.
  app.get("/api/vocab/quiz", async (c) => {
    const pool = await db.all("select id, word, ipa, meaning, lapses from vocab where meaning <> ''");
    if (new Set(pool.map((v) => v.meaning)).size < 4) fail(409, "Cần ít nhất 4 từ có nghĩa khác nhau để làm trắc nghiệm");
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const picked = shuffle([...pool]).sort((a, b) => b.lapses - a.lapses).slice(0, queryInt(c, "n", 10, 1, 50));
    return c.json(shuffle(picked).map((v) => {
      const wrong = shuffle([...new Set(pool.map((x) => x.meaning).filter((m) => m !== v.meaning))]).slice(0, 3);
      return { id: v.id, word: v.word, ipa: v.ipa, options: shuffle([v.meaning, ...wrong]), answer: v.meaning };
    }));
  });

  app.post("/api/vocab/:id/review", async (c) => {
    const b = await body(c);
    const grade = oneOf(b.grade, "grade", GRADES);
    const v = await db.one("select * from vocab where id = $1", [paramId(c)]);
    if (!v) fail(404, "Không có từ này");
    const n = nextReview(v, grade);
    return c.json(await db.one(
      "update vocab set reps = $2, lapses = $3, ease = $4, interval_days = $5, due_on = $6 where id = $1 returning *",
      [v.id, n.reps, n.lapses, n.ease, n.interval_days, addDays(vnDay(now()), n.interval_days)]));
  });

  app.patch("/api/vocab/:id", async (c) => {
    const b = await body(c);
    const v = await db.one("select * from vocab where id = $1", [paramId(c)]);
    if (!v) fail(404, "Không có từ này");
    for (const [k, max] of Object.entries(FIELDS)) if (k in b) v[k] = text(b[k], k, { max, required: k === "word" });
    if (await db.one("select 1 from vocab where lower(word) = lower($1) and id <> $2", [v.word, v.id])) fail(409, `Đã có từ "${v.word}" trong sổ`);
    return c.json(await db.one(
      "update vocab set word = $2, meaning = $3, pos = $4, ipa = $5, example = $6, topic = $7 where id = $1 returning *",
      [v.id, v.word, v.meaning, v.pos, v.ipa, v.example, v.topic]));
  });
  app.delete("/api/vocab/:id", async (c) => {
    const row = await db.one("delete from vocab where id = $1 returning id", [paramId(c)]);
    return row ? c.json({ ok: true }) : fail(404, "Không có từ này");
  });
}
