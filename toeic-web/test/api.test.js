import test from "node:test";
import assert from "node:assert/strict";
import { PGlite, types } from "@electric-sql/pglite";
import { createApp } from "../src/create-app.js";
import { wrapDb } from "../src/db.js";
import { planRows, WEEKS } from "../src/plan-data.js";
import { mwAudioUrl } from "../src/dictionary.js";
import { nextReview } from "../src/srs.js";

const KEY = "ma-bi-mat-cua-toi";
const FREE = [{ word: "schedule", phonetic: "/ˈskɛdʒuːl/", phonetics: [
  { text: "/a/", audio: "https://api.dictionaryapi.dev/media/pronunciations/en/schedule-us.mp3" }, { text: "/b/", audio: "" },
  { audio: "//x.test/schedule-uk.mp3" }], meanings: [{ partOfSpeech: "noun", definitions: [{ definition: "A plan.", example: "On schedule." }] }] }];

async function setup(opts = {}) {
  const pg = new PGlite({ parsers: { [types.DATE]: (v) => v } });
  const db = wrapDb({ query: (s, p) => pg.query(s, p), tx: (fn) => pg.transaction((t) => fn((s, p) => t.query(s, p))) });
  const clock = { t: new Date("2026-12-28T03:00:00Z") };
  const calls = [];
  const fetch = opts.fetch ?? (async (url) => {
    calls.push(String(url));
    if (url.includes("dictionaryapi.dev")) return url.endsWith("/zzzz") ? new Response("{}", { status: 404 }) : Response.json(FREE);
    if (url.includes("mymemory")) return Response.json({ responseStatus: 200, responseData: { translatedText: "lịch trình" } });
    if (url.includes("dictionaryapi.com")) return Response.json([{ meta: { id: "schedule:1" }, fl: "noun", shortdef: ["a plan"], hwi: { prs: [{ ipa: "ˈskɛʤuːl", sound: { audio: "schedu02" } }] } }]);
    if (url.includes("oxforddictionaries")) return Response.json({ results: [{ lexicalEntries: [{ entries: [{ pronunciations: [{ audioFile: `https://ox.test/${url.includes("en-gb") ? "gb" : "us"}.mp3`, phoneticSpelling: "x" }] }] }] }] });
    throw new Error("unexpected " + url);
  });
  const app = createApp({ db, env: { APP_KEY: KEY, ...opts.env }, fetch, now: () => new Date(clock.t) });
  const api = async (method, path, data, headers = { authorization: "Bearer " + KEY }) => {
    const r = await app.request("/api/" + path, { method, headers: { ...headers, ...(data ? { "content-type": "application/json" } : {}) }, body: data && JSON.stringify(data) });
    return { status: r.status, body: await r.json(), headers: r.headers };
  };
  return { api, clock, calls, db, app };
}

test("khóa bằng mã: sai bị chặn, đúng thì có cookie dùng được", async () => {
  const { api } = await setup();
  assert.equal((await api("GET", "today", null, {})).status, 401);
  assert.equal((await api("GET", "backup", null, { authorization: "Bearer sai" })).status, 401);
  assert.equal((await api("POST", "login", { key: "sai" }, {})).status, 401);
  const ok = await api("POST", "login", { key: KEY }, {});
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/); assert.match(cookie, /SameSite=Strict/); assert.ok(!cookie.includes(KEY));
  assert.equal((await api("GET", "today", null, { cookie: cookie.split(";")[0] })).status, 200);
});
test("thiếu APP_KEY thì khóa hết, không mở toang", async () => {
  const { api } = await setup({ env: { APP_KEY: "" } });
  assert.equal((await api("GET", "today", null, { authorization: "Bearer " })).status, 503);
  assert.equal((await api("GET", "health", null, {})).status, 503);
});

test("lộ trình: ngày liền mạch, không trùng, đủ 28 tuần", () => {
  const rows = planRows();
  assert.equal(new Set(rows.map((r) => r.id)).size, rows.length);
  for (let i = 1; i < WEEKS.length; i++) {
    assert.equal(WEEKS[i].w, i); assert.equal(WEEKS[i].days.length, 6);
    assert.equal(new Date(WEEKS[i].start).getUTCDay(), 1, "tuần phải bắt đầu thứ 2");
    if (i > 1) assert.equal(Date.parse(WEEKS[i].start) - Date.parse(WEEKS[i - 1].start), 7 * 86400000);
  }
  assert.equal(rows.at(-1).day, "2027-07-10");
  assert.ok(rows.every((r) => Number.isInteger(r.minutes)));
});
test("tick bài, ghi chú, trang hôm nay, bài trễ", async () => {
  const { api, clock } = await setup();
  let t = (await api("GET", "today")).body;
  assert.equal(t.day, "2026-12-28"); assert.equal(t.tasks.length, 3); assert.equal(t.late.length, 9);
  const r = await api("PATCH", "plan/w01d1t1", { done: true, note: "Moon bài 3" });
  assert.equal(r.body.done, true); assert.equal(r.body.note, "Moon bài 3");
  assert.equal((await api("PATCH", "plan/khong-co", { done: true })).status, 404);
  assert.equal((await api("PATCH", "plan/w01d1t1", { done: "x" })).status, 400);
  clock.t = new Date("2026-12-28T17:30:00Z"); // 0h30 ngày 29 ở Việt Nam
  t = (await api("GET", "today")).body;
  assert.equal(t.day, "2026-12-29"); assert.equal(t.plan.done, 1);
  assert.equal((await api("GET", "plan?week=1")).body.length, 18);
  assert.equal((await api("GET", "plan/summary")).body.length, 29);
});

test("đồng hồ: tính ở máy chủ, chống chạy đôi, chống quên tắt", async () => {
  const { api, clock } = await setup();
  const fwd = (m) => { clock.t = new Date(+clock.t + m * 60000); };
  assert.equal((await api("POST", "timer/start", { skill: "reading" })).status, 201);
  fwd(90);
  assert.equal((await api("POST", "timer/start", {})).body.seconds, 5400, "bấm lần 2 trả về phiên đang chạy");
  assert.equal((await api("POST", "timer/stop", {})).body.seconds, 5400);
  assert.equal((await api("POST", "timer/stop", {})).status, 409);
  await api("POST", "timer/start", {}); fwd(10); await api("POST", "timer/ping", {}); fwd(600);
  assert.equal((await api("POST", "timer/stop", {})).body.seconds, 600, "quên tắt thì chỉ tính tới lần ping cuối");
});
test("thống kê và chuỗi ngày học", async () => {
  const { api } = await setup();
  for (const day of ["2026-12-27", "2026-12-26", "2026-12-24"]) await api("POST", "sessions", { minutes: 30, day, skill: "listening" });
  assert.equal((await api("POST", "sessions", { minutes: 30, day: "2026-12-29" })).status, 400);
  const s = (await api("GET", "stats?days=7")).body;
  assert.equal(s.streak, 2); assert.equal(s.totalMinutes, 90); assert.equal(s.daily.length, 7);
  assert.deepEqual(s.daily.at(-2), { day: "2026-12-27", minutes: 30 });
  const id = (await api("GET", "sessions")).body[0].id;
  await api("PATCH", "sessions/" + id, { minutes: 5 });
  assert.equal((await api("DELETE", "sessions/" + id)).status, 200);
});

test("từ điển: gộp nguồn, nhớ kết quả, không nhớ khi lỗi", async () => {
  const { api, calls } = await setup({ env: { MW_LEARNERS_KEY: "k", OXFORD_APP_ID: "a", OXFORD_APP_KEY: "b" } });
  const d = (await api("GET", "dict/Schedule")).body;
  assert.deepEqual(d.audio.map((a) => a.source + a.accent), ["Oxforduk", "Oxfordus", "Merriam-Websterus", "Wiktionaryus", "Wiktionaryuk"]);
  assert.equal(d.audio[2].url, "https://media.merriam-webster.com/audio/prons/en/us/mp3/s/schedu02.mp3");
  assert.equal(d.audio[4].url, "https://x.test/schedule-uk.mp3");
  assert.equal(d.vietnamese, "lịch trình");
  const n = calls.length; await api("GET", "dict/schedule"); assert.equal(calls.length, n);
  assert.equal((await api("GET", "dict/" + encodeURIComponent("../etc"))).status, 400);

  let down = true;
  const s2 = await setup({ fetch: async (u) => { if (down) throw new Error("down"); return u.includes("mymemory") ? Response.json({ responseStatus: 200, responseData: { translatedText: "x" } }) : Response.json(FREE); } });
  assert.equal((await s2.api("GET", "dict/schedule")).body.found, false);
  assert.equal((await s2.api("POST", "vocab", { word: "invoice" })).status, 201, "từ điển hỏng vẫn lưu được từ");
  down = false;
  assert.equal((await s2.api("GET", "dict/schedule")).body.found, true);
});
test("đường dẫn âm thanh Merriam-Webster", () => {
  assert.match(mwAudioUrl("bixtest"), /\/bix\/bixtest/); assert.match(mwAudioUrl("ggtest"), /\/gg\//);
  assert.match(mwAudioUrl("3d00001"), /\/number\//); assert.match(mwAudioUrl("apple001"), /\/a\//);
});

test("sổ từ: tự điền, chặn trùng, tìm, sửa, ôn, trắc nghiệm", async () => {
  const { api, clock } = await setup();
  const v = (await api("POST", "vocab", { word: "schedule" })).body;
  assert.equal(v.meaning, "lịch trình"); assert.equal(v.pos, "noun"); assert.equal(v.example, "On schedule.");
  assert.equal((await api("POST", "vocab", { word: "SCHEDULE" })).status, 409);
  assert.equal((await api("POST", "vocab", { word: "" })).status, 400);
  assert.equal((await api("GET", "vocab/quiz")).status, 409);
  for (const [w, m] of [["a1", "một"], ["b1", "hai"], ["c1", "ba"]]) await api("POST", "vocab", { word: w, meaning: m, ipa: "x", pos: "n" });
  assert.equal((await api("PATCH", "vocab/" + v.id, { word: "a1" })).status, 409);
  const quiz = (await api("GET", "vocab/quiz?n=4")).body;
  assert.equal(quiz.length, 4);
  for (const q of quiz) { assert.equal(new Set(q.options).size, 4); assert.ok(q.options.includes(q.answer)); }
  assert.equal((await api("GET", "vocab?q=" + encodeURIComponent("lịch"))).body.length, 1);
  assert.equal((await api("GET", "vocab?q=%25")).body.length, 0);
  assert.equal((await api("GET", "vocab/due")).body.length, 4);
  const r = (await api("POST", `vocab/${v.id}/review`, { grade: "good" })).body;
  assert.equal(r.due_on, "2026-12-29"); assert.equal((await api("GET", "vocab/due")).body.length, 3);
  clock.t = new Date("2026-12-29T03:00:00Z"); assert.equal((await api("GET", "vocab/due")).body.length, 4);
  assert.equal((await api("POST", `vocab/${v.id}/review`, { grade: "?" })).status, 400);
});
test("ôn ngắt quãng giãn dần, quên thì về 1 ngày", () => {
  let s = { reps: 0, lapses: 0, ease: 2.5, interval_days: 0 }; const seen = [];
  for (let i = 0; i < 6; i++) { s = nextReview(s, "good"); seen.push(s.interval_days); }
  assert.deepEqual(seen, [1, 3, 8, 20, 50, 125]);
  s = nextReview(s, "again"); assert.equal(s.interval_days, 1); assert.equal(s.lapses, 1);
});

test("điểm, sổ lỗi, cài đặt", async () => {
  const { api } = await setup();
  assert.equal((await api("POST", "scores", { listening: 300, reading: 250, test_name: "Đầu vào" })).body.total, 550);
  assert.equal((await api("POST", "scores", { listening: 301, reading: 250 })).status, 400);
  const m = (await api("POST", "mistakes", { part: 5, question: "He ___", reason: "sai thì" })).body;
  await api("PATCH", "mistakes/" + m.id, { resolved: true });
  assert.equal((await api("GET", "mistakes")).body.length, 0); assert.equal((await api("GET", "mistakes?all=1")).body.length, 1);
  assert.equal((await api("PATCH", "settings", { exam_date: "2027-07-10" })).body.exam_date, "2027-07-10");
  assert.equal((await api("PATCH", "settings", { exam_date: "2027-02-30" })).status, 400);
  assert.equal((await api("GET", "today")).body.daysToExam, 194);
});

test("sao lưu rồi khôi phục, file hỏng không làm mất dữ liệu", async () => {
  const a = await setup(), b = await setup();
  await a.api("POST", "vocab", { word: "schedule" }); await a.api("PATCH", "plan/w01d1t1", { done: true });
  await a.api("POST", "sessions", { minutes: 30 });
  const file = (await a.api("GET", "backup")).body;
  assert.equal((await b.api("POST", "backup/restore", file)).status, 400);
  assert.equal((await b.api("POST", "backup/restore?confirm=1", file)).status, 200);
  assert.deepEqual((await b.api("GET", "backup")).body.tables, file.tables);
  assert.equal((await b.api("POST", "vocab", { word: "invoice" })).status, 201, "id tiếp theo không đụng nhau");
  const bad = structuredClone(file); bad.tables.vocab[0].due_on = "hỏng";
  assert.equal((await b.api("POST", "backup/restore?confirm=1", bad)).status, 400);
  assert.equal((await b.api("GET", "vocab")).body.length, 2);
});
test("chuyển dữ liệu app cũ, gửi 2 lần không nhân đôi", async () => {
  const { api } = await setup();
  const old = { _v: 1, toeic550time_v1: JSON.stringify({ total: 5000, days: { "2026-12-3": 3600, "2026-12-23": 1400 } }),
    toeic550vocab_v1: JSON.stringify([{ w: "apply", m: "nộp đơn", pos: "v", learned: true }, { w: "mop", m: "lau" }]),
    toeic550scores_v1: JSON.stringify([{ d: "2026-12-20", score: 455 }]), toeic550goal_v1: '{"min":120}', toeic550daily_v1: null };
  assert.deepEqual((await api("POST", "import/old-app", old)).body.imported, { days: 2, words: 2, scores: 1 });
  assert.deepEqual((await api("POST", "import/old-app", old)).body.imported, { days: 2, words: 0, scores: 0 });
  assert.equal((await api("GET", "stats")).body.totalMinutes, 83);
  assert.equal((await api("GET", "settings")).body.daily_goal_minutes, 120);
  assert.equal((await api("GET", "vocab/due")).body.length, 1);
});
