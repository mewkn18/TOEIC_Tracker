// Biểu đồ. Luôn có bảng số liệu đi kèm.
import { SKILL, dayName, dm, dur, el } from "./core.js";
const NS = "http://www.w3.org/2000/svg";
const s = (t, a, ...k) => { const e = document.createElementNS(NS, t); for (const [n, v] of Object.entries(a)) e.setAttribute(n, v); e.append(...k); return e; };

function withTip(svg, hits, W) {
  const tip = el("div", { class: "tip", hidden: true });
  const box = el("div", { class: "chart" }, svg, tip);
  for (const [node, x, y, text] of hits) {
    const on = () => { const k = box.clientWidth / W; tip.textContent = text; tip.hidden = false; const w = tip.offsetWidth / 2; tip.style.left = Math.min(box.clientWidth - w, Math.max(w, x * k)) + "px"; tip.style.top = y * k + "px"; };
    node.addEventListener("pointerenter", on); node.addEventListener("pointerdown", on); node.addEventListener("pointerleave", () => { tip.hidden = true; });
  }
  return box;
}
const size = () => (innerWidth < 700 ? [360, 220] : [760, 260]);
const data = (head, rows) => el("details", {}, el("summary", {}, "Xem dạng bảng"), el("table", {}, el("thead", {}, el("tr", {}, head.map((h) => el("th", {}, h)))), el("tbody", {}, rows.map((r) => el("tr", {}, r.map((c) => el("td", { class: "num" }, String(c))))))));

export function minutesChart(daily, goal) {
  const [W, H] = size(), L = 34, B = H - 26, T = 14, max = Math.max(goal, ...daily.map((d) => d.minutes), 60) * 1.08;
  const y = (v) => B - (v / max) * (B - T), step = (W - L) / daily.length, w = Math.min(24, step - 4);
  const g = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Phút học ${daily.length} ngày gần nhất` });
  const hits = [];
  g.append(s("line", { x1: L, x2: W, y1: B, y2: B, stroke: "#767676" }), s("line", { x1: L, x2: W, y1: y(goal), y2: y(goal), stroke: "#767676", "stroke-dasharray": "4 4" }),
    s("text", { x: 0, y: y(goal) + 4 }, String(goal)), s("text", { x: 0, y: B + 4 }, "0"));
  daily.forEach((d, i) => {
    const x = L + i * step + (step - w) / 2, h = B - y(d.minutes), r = Math.min(4, h);
    if (h > 0) g.append(s("path", { d: `M${x} ${B}V${B - h + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${B}z`, fill: "#000" }));
    if (daily.length <= 14 ? (W > 400 || i % 2 === daily.length % 2 ^ 1) : i % 5 === 0) g.append(s("text", { x: x + w / 2, y: H - 6, "text-anchor": "middle" }, dm(d.day)));
    const hit = s("rect", { x: L + i * step, y: T, width: step, height: B - T, fill: "transparent" });
    g.append(hit); hits.push([hit, x + w / 2, Math.max(28, y(d.minutes)), `${dayName(d.day)} ${dm(d.day)}: ${dur(d.minutes)}`]);
  });
  return el("div", {}, withTip(g, hits, W), el("p", { class: "soft" }, `Nét đứt là mục tiêu ${goal} phút mỗi ngày.`), data(["Ngày", "Phút học"], daily.map((d) => [dm(d.day), d.minutes])));
}

export function scoreChart(scores, target) {
  const [W, H] = size(), L = 38, R = 30, T = 20, B = H - 26, lo = Math.min(300, ...scores.map((x) => x.total)) - 20;
  const y = (v) => B - ((v - lo) / (990 - lo)) * (B - T), x = (i) => (scores.length === 1 ? (L + W - R) / 2 : L + 14 + (i * (W - L - R - 14)) / (scores.length - 1));
  const g = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Điểm thi thử qua các lần" }), hits = [];
  for (const v of [400, 600, 800, 990]) if (v > lo) g.append(s("line", { x1: L, x2: W, y1: y(v), y2: y(v), stroke: "#e4e4e4" }), s("text", { x: 0, y: y(v) + 4 }, String(v)));
  g.append(s("line", { x1: L, x2: W, y1: y(target), y2: y(target), stroke: "#000", "stroke-dasharray": "4 4" }), s("text", { x: W, y: y(target) - 6, "text-anchor": "end", class: "v" }, `Mục tiêu ${target}`));
  g.append(s("polyline", { points: scores.map((p, i) => `${x(i)},${y(p.total)}`).join(" "), fill: "none", stroke: "#d9001b", "stroke-width": 2 }));
  scores.forEach((p, i) => {
    g.append(s("circle", { cx: x(i), cy: y(p.total), r: 5, fill: "#d9001b", stroke: "#fff", "stroke-width": 2 }));
    if (i === scores.length - 1) g.append(s("text", { x: x(i), y: y(p.total) + 22, "text-anchor": "middle", class: "v" }, String(p.total)));
    if (i === 0 || i === scores.length - 1) g.append(s("text", { x: x(i), y: H - 6, "text-anchor": "middle" }, dm(p.taken_on)));
    const hit = s("circle", { cx: x(i), cy: y(p.total), r: 18, fill: "transparent" });
    g.append(hit); hits.push([hit, x(i), Math.max(30, y(p.total) - 8), `${dm(p.taken_on)}: ${p.total}${p.listening ? ` (nghe ${p.listening}, đọc ${p.reading})` : ""}`]);
  });
  return withTip(g, hits, W);
}

export const skillBars = (rows) => {
  const max = Math.max(...rows.map((r) => r.minutes), 1);
  return el("div", { class: "hbar" }, rows.flatMap((r) => [el("span", {}, SKILL[r.skill] ?? r.skill), el("i", { class: r.skill, style: `width:${(r.minutes / max) * 100}%` + (["review", "mixed"].includes(r.skill) ? ";background:#767676" : "") }), el("span", { class: "num" }, dur(r.minutes))]));
};
