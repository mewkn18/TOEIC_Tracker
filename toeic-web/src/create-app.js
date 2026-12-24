import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { mountAuth } from "./auth.js";
import { mountStudy } from "./routes/study.js";
import { mountVocab } from "./routes/vocab.js";
import { mountRecords } from "./routes/records.js";
import { mountBackup } from "./routes/backup.js";

export function createApp({ db, env, fetch = globalThis.fetch, now = () => new Date() }) {
  const app = new Hono();
  const ctx = { db, env, fetch, now };

  app.onError((e, c) => {
    if (e instanceof HTTPException) return c.json({ error: e.message }, e.status);
    console.error(e);
    return c.json({ error: "Lỗi máy chủ, xem log trên Vercel/Netlify" }, 500);
  });
  app.notFound((c) => c.json({ error: "Không có địa chỉ này" }, 404));

  app.use("/api/*", async (c, next) => { await next(); c.header("Cache-Control", "no-store"); });

  // Mở công khai: chỉ cho biết đã cấu hình đủ chưa.
  app.get("/api/health", async (c) => {
    let database = "chưa có DATABASE_URL";
    if (db) {
      try { await db.ensureReady(); database = "ok"; }
      catch (e) { console.error(e); database = "không kết nối được"; }
    }
    const appKey = (env.APP_KEY ?? "").length >= 12 ? "ok" : "chưa có hoặc quá ngắn";
    const ok = database === "ok" && appKey === "ok";
    return c.json({ ok, database, appKey }, ok ? 200 : 503);
  });

  mountAuth(app, env);
  app.use("/api/*", async (c, next) => {
    if (!db) throw new HTTPException(503, { message: "Chưa cấu hình DATABASE_URL" });
    await db.ensureReady();
    await next();
  });

  mountStudy(app, ctx);
  mountVocab(app, ctx);
  mountRecords(app, ctx);
  mountBackup(app, ctx);
  return app;
}
