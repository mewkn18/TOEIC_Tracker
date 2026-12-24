import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { body, fail } from "./util.js";

const COOKIE = "toeic_session";
const same = (a, b) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
const token = (key) => createHmac("sha256", key).update("toeic-session-v1").digest("hex");

function appKey(env) {
  const key = env.APP_KEY ?? "";
  if (key.length < 12) fail(503, "Chưa cấu hình APP_KEY (tối thiểu 12 ký tự) trong Environment Variables");
  return key;
}

export function mountAuth(app, env) {
  app.post("/api/login", async (c) => {
    const key = appKey(env);
    const { key: given } = await body(c);
    if (typeof given !== "string" || !same(given, key)) fail(401, "Mã không đúng");
    setCookie(c, COOKIE, token(key), {
      httpOnly: true, sameSite: "Strict", path: "/", maxAge: 400 * 86400,
      secure: new URL(c.req.url).protocol === "https:",
    });
    return c.json({ ok: true });
  });
  app.post("/api/logout", (c) => { deleteCookie(c, COOKIE, { path: "/" }); return c.json({ ok: true }); });

  // Mọi API đăng ký sau dòng này đều cần mã.
  app.use("/api/*", async (c, next) => {
    const key = appKey(env);
    const bearer = (c.req.header("authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!same(getCookie(c, COOKIE) ?? "", token(key)) && !same(bearer, key)) fail(401, "Cần nhập mã trước");
    await next();
  });
}
