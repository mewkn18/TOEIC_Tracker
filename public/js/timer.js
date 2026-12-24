// Đồng hồ học. Giờ tính ở máy chủ, ở đây chỉ hiển thị.
import { illus } from "./illus.js";
import { $, SKILL, act, api, dialog, dur, icon, refresh, toast, el } from "./core.js";

let started = null, skill = "mixed";
const now = () => Math.max(0, Math.floor((Date.now() - started) / 1000));
const clock = (s) => [s / 3600, (s / 60) % 60, s % 60].map((x) => String(Math.floor(x)).padStart(2, "0")).join(":");

function set(t) {
  started = t.running ? Date.now() - t.session.seconds * 1000 : null;
  if (t.running) skill = t.session.skill;
  paint(true);
}
function paint(full) {
  const b = $("timer");
  if (!b) return;
  if (full) {
    b.className = "tool time" + (started ? " live" : "");
    b.replaceChildren(icon("clock"), el("span", { class: "txt num" }, started ? "" : "Bấm giờ học"));
    b.setAttribute("aria-label", started ? `Đang học ${SKILL[skill]}. Bấm để dừng` : "Bấm giờ học");
  }
  if (started) b.querySelector(".txt").textContent = clock(now());
}
setInterval(() => paint(false), 500);
setInterval(() => { if (started && !document.hidden) api("timer/ping", "POST", {}).then(set).catch((e) => { if (e.status === 409) set({ running: false }); }); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && $("timer")) sync(); });
export const sync = () => api("timer").then(set).catch(() => {});

export async function stop() {
  const s = await api("timer/stop", "POST", {}).catch(async (e) => { await sync(); throw e; });
  set({ running: false });
  toast(s.seconds < 60 ? "Đã dừng. Chưa đủ 1 phút." : `Đã lưu ${dur(Math.floor(s.seconds / 60))} ${SKILL[s.skill].toLowerCase()}.`);
}
export async function start(k) {
  if (started && skill !== k) await stop();
  const s = await api("timer/start", "POST", { skill: k });
  set({ running: true, session: s });
  toast(`Đang tính giờ ${SKILL[k].toLowerCase()}. Bấm nút đỏ để dừng.`);
}
export const toggle = act(async () => {
  if (started) { await stop(); refresh(); return; }
  dialog("Bạn học gì bây giờ?", (close) => el("div", { class: "pick" }, ["listening", "reading", "vocab", "test", "review", "mixed"].map((k) =>
    el("button", { type: "button", class: k, onclick: act(async () => { await start(k); close(); }) }, illus(k), SKILL[k]))));
});
