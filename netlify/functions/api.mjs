// Cửa vào khi chạy trên Netlify. Mọi địa chỉ /api/* đi qua đây.
import app from "../../src/index.js";

export default (request) => app.fetch(request);
export const config = { path: "/api/*" };
