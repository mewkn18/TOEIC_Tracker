// Chạy thử trên máy: npm run dev  ->  http://localhost:3000
import { readFile } from "node:fs/promises";
import { serve } from "@hono/node-server";
import app from "../src/index.js";

app.get("/index.html", async (c) => c.html(await readFile(new URL("../public/index.html", import.meta.url), "utf8")));
serve({ fetch: app.fetch, port: 3000 }, () => console.log("Mở http://localhost:3000"));
