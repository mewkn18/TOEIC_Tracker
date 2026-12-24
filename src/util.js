import { HTTPException } from "hono/http-exception";

export const TZ = "Asia/Ho_Chi_Minh";
export const SKILLS = ["listening", "reading", "vocab", "review", "test", "mixed"];

export const fail = (status, message) => { throw new HTTPException(status, { message }); };

// Ngày theo giờ Việt Nam, dạng YYYY-MM-DD.
export const vnDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
export const addDays = (day, n) => {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export async function body(c) {
  const data = await c.req.json().catch(() => fail(400, "Dữ liệu gửi lên không phải JSON hợp lệ"));
  if (!data || typeof data !== "object" || Array.isArray(data)) fail(400, "Dữ liệu gửi lên phải là một object JSON");
  return data;
}

export function text(v, name, { max = 500, required = false } = {}) {
  if (v == null) v = "";
  if (typeof v !== "string") fail(400, `${name} phải là chữ`);
  v = v.trim();
  if (required && !v) fail(400, `Thiếu ${name}`);
  if (v.length > max) fail(400, `${name} dài quá ${max} ký tự`);
  return v;
}
export function int(v, name, min, max) {
  if (!Number.isInteger(v) || v < min || v > max) fail(400, `${name} phải là số nguyên từ ${min} đến ${max}`);
  return v;
}
export function bool(v, name) {
  if (typeof v !== "boolean") fail(400, `${name} phải là true hoặc false`);
  return v;
}
export function oneOf(v, name, list) {
  if (!list.includes(v)) fail(400, `${name} phải là một trong: ${list.join(", ")}`);
  return v;
}
export function day(v, name) {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) fail(400, `${name} phải có dạng YYYY-MM-DD`);
  const d = new Date(v + "T00:00:00Z");
  if (Number.isNaN(+d) || d.toISOString().slice(0, 10) !== v) fail(400, `${name} không phải ngày có thật`);
  return v;
}
export const queryInt = (c, name, def, min, max) => {
  const raw = c.req.query(name);
  return raw == null || raw === "" ? def : int(Number(raw), name, min, max);
};
export const paramId = (c) => int(Number(c.req.param("id")), "id", 1, 2147483647);
