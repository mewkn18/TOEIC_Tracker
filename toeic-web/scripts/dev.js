// Chạy thử trên máy: npm run dev  ->  http://localhost:3000
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import app from "../src/index.js";

app.use("/*", serveStatic({ root: "./public" }));
serve({ fetch: app.fetch, port: 3000 }, () => console.log("Mở http://localhost:3000"));
