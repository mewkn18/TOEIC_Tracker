// Cửa vào khi chạy trên Vercel (Vercel tự nhận ra app Hono ở file này).
import { Hono } from "hono";
import { createApp } from "./create-app.js";
import { createDb } from "./db.js";

const app = new Hono();
app.route("/", createApp({ db: createDb(process.env.DATABASE_URL), env: process.env }));

// Trang tĩnh nằm ở public/index.html. Nếu nền tảng đưa "/" vào backend thì chuyển sang trang đó.
app.get("/", (c) => c.redirect("/index.html"));

export default app;
