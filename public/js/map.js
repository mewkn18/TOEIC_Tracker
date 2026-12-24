// Bản đồ lộ trình tương tác, vẽ hoàn toàn bằng SVG. Kéo để di chuyển, lăn chuột hoặc chụm tay để phóng to.
import { el, icon } from "./core.js";

const NS = "http://www.w3.org/2000/svg";
const s = (t, a = {}, ...k) => { const e = document.createElementNS(NS, t); for (const [n, v] of Object.entries(a)) if (v != null) e.setAttribute(n, v); e.append(...k); return e; };
const W = 2860, H = 1500, COLS = 26, ROWS = 14, CX = W / COLS, CY = H / ROWS;

/* ---- Địa hình: lưới phố được uốn cong nhẹ, sinh cố định từ một số hạt giống ---- */
let seed = 850;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const warp = (x, y) => [x + 26 * Math.sin(y / 260) + 9 * Math.sin(x / 170), y + 34 * Math.sin(x / 430) + 10 * Math.cos(y / 190)];
const at = (c, r) => warp(c * CX, r * CY);
const f1 = (n) => n.toFixed(1);
const path = (pts, close) => "M" + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join("L") + (close ? "Z" : "");
// Đường gấp khúc với góc bo tròn.
function smooth(pts, rad) {
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, q, n] = [pts[i - 1], pts[i], pts[i + 1]], cut = (a) => { const l = Math.hypot(a[0] - q[0], a[1] - q[1]) || 1, k = Math.min(rad, l / 2) / l; return [q[0] + (a[0] - q[0]) * k, q[1] + (a[1] - q[1]) * k]; };
    const a = cut(p), b = cut(n);
    d += `L${f1(a[0])} ${f1(a[1])}Q${f1(q[0])} ${f1(q[1])} ${f1(b[0])} ${f1(b[1])}`;
  }
  return d + `L${f1(pts.at(-1)[0])} ${f1(pts.at(-1)[1])}`;
}
// Các điểm dọc theo phố giữa hai ngã tư, để tuyến đường bám đúng phố đã uốn cong.
const street = (nodes) => { const out = [at(...nodes[0])]; for (let i = 1; i < nodes.length; i++) { const [a, b] = [nodes[i - 1], nodes[i]], n = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) * 2; for (let k = 1; k <= n; k++) out.push(at(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n)); } return out; };

const RIVERS = [8.5, 17.5];
const river = (c) => { const pts = []; for (let r = -8; r <= ROWS + 8; r++) pts.push([c * CX + 46 * Math.sin(r * 0.8 + c), r * CY]); return smooth(pts, 60); };
const PARKS = [[2, 1, 4, 2], [5, 8, 2, 2], [10, 2, 3, 2], [12, 9, 2, 2], [19, 1, 2, 2], [19, 10, 3, 2], [0, 5, 1, 2], [23, 6, 2, 2]];
const LAKE = [22.3, 10.2];
const MAJOR_C = [-6, -2, 3, 7, 10, 15, 18, 22, 27, 32], MAJOR_R = [-5, -1, 3, 5, 8, 11, 15, 19];

// Tuyến học: ba đoạn, mỗi đoạn một giai đoạn. Hai cây cầu nằm ngay sau đề mốc 550 và 720.
const LEGS = [
  [[1, 12], [1, 9], [3, 9], [3, 11], [6, 11], [6, 7], [4, 7], [4, 4], [7, 4], [7, 5]],
  [[7, 5], [10, 5], [10, 8], [12, 8], [12, 11], [15, 11], [15, 7], [13, 7], [13, 3], [15, 3]],
  [[15, 3], [19, 3], [19, 6], [18, 6], [18, 9], [21, 9], [21, 5], [23, 5], [23, 2]],
];
const AREAS = [[4.6, 12.3, "Nền tảng"], [12.5, 5.7, "Tăng tốc"], [19.7, 10.7, "Về đích"]];
const GOAL = { 9: 550, 14: 650, 19: 720, 24: 790, 28: 850 };

function terrain() {
  const inPark = (c, r) => PARKS.some(([x, y, w, h]) => c >= x && c < x + w && r >= y && r < y + h);
  let land = "", built = "", green = "";
  const quad = (c, r, a, b, cc, d) => path([at(c + a, r + b), at(c + (a + cc) / 2, r + b), at(c + cc, r + b), at(c + cc, r + d), at(c + (a + cc) / 2, r + d), at(c + a, r + d)], true);
  for (let c = -9; c < COLS + 9; c++) for (let r = -8; r < ROWS + 8; r++) {
    const l = MAJOR_C.includes(c) ? 0.12 : 0.065, t = MAJOR_R.includes(r) ? 0.12 : 0.065, rt = 1 - (MAJOR_C.includes(c + 1) ? 0.12 : 0.065), b = 1 - (MAJOR_R.includes(r + 1) ? 0.12 : 0.065);
    if (inPark(c, r)) continue;
    if (rnd() < 0.05) { green += quad(c, r, l, t, rt, b); continue; }
    land += quad(c, r, l, t, rt, b);
    const nx = 2 + Math.floor(rnd() * 2), ny = 2; // nhà cửa trong khu phố
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (rnd() < 0.72) {
      const w = (rt - l) / nx, h = (b - t) / ny, x = l + i * w + 0.035, y = t + j * h + 0.045;
      built += quad(c, r, x, y, x + w * (0.5 + rnd() * 0.3), y + h * (0.45 + rnd() * 0.3));
    }
  }
  for (const [x, y, w, h] of PARKS) green += path([...Array.from({ length: 5 }, (_, i) => at(x + 0.07 + ((w - 0.14) * i) / 4, y + 0.07)), ...Array.from({ length: 5 }, (_, i) => at(x + w - 0.07 - ((w - 0.14) * i) / 4, y + h - 0.07))], true);
  let trees = "";
  for (const [x, y, w, h] of PARKS) for (let i = 0; i < w * h * 9; i++) { const [a, b] = at(x + 0.16 + rnd() * (w - 0.32), y + 0.16 + rnd() * (h - 0.32)), k = 4 + rnd() * 5; trees += `M${f1(a - k)} ${f1(b)}a${f1(k)} ${f1(k)} 0 1 0 ${f1(2 * k)} 0a${f1(k)} ${f1(k)} 0 1 0 ${f1(-2 * k)} 0`; }
  const line = (fixed, isCol) => path(Array.from({ length: 91 }, (_, i) => (isCol ? at(fixed, -8 + (i * (ROWS + 16)) / 90) : at(-9 + (i * (COLS + 18)) / 90, fixed))));
  const major = MAJOR_C.map((c) => line(c, true)).join("") + MAJOR_R.map((r) => line(r, false)).join("");
  const bridges = MAJOR_R.map((r) => RIVERS.map((c) => path([at(c - 1.05, r), at(c - 0.5, r), at(c, r), at(c + 0.5, r), at(c + 1.05, r)])).join("")).join("");
  const [lx, ly] = at(...LAKE);
  return s("g", { "aria-hidden": "true" }, s("rect", { x: -1200, y: -1100, width: W + 2400, height: H + 2200, fill: "#fff" }),
    s("path", { d: land, fill: "#eef1f6" }), s("path", { d: green, fill: "#cfe9d6" }), s("path", { d: trees, fill: "#b3dabf" }), s("path", { d: built, fill: "#dfe4ee", class: "built" }),
    s("path", { d: major, class: "case" }), s("path", { d: major, class: "main" }),
    s("path", { d: `M${lx - 95} ${ly}c0-52 60-70 112-58s92 30 80 74-66 58-116 50-76-22-76-66z`, fill: "#b9d8f3" }),
    ...RIVERS.flatMap((c) => [s("path", { d: river(c), class: "bank" }), s("path", { d: river(c), class: "water" })]),
    s("path", { d: bridges, class: "case b" }), s("path", { d: bridges, class: "main" }));
}

/* ---- Bản đồ ---- */
export function routeMap({ weeks, current, onPhase, text }) {
  const legs = LEGS.map((l) => smooth(street(l), 30));
  const probe = legs.map((d) => s("path", { d }));
  const svg = s("svg", { class: "map-svg", role: "group", "aria-label": "Bản đồ lộ trình. Kéo để di chuyển." });
  svg.append(terrain());

  // Vị trí từng tuần: chia đều theo độ dài đoạn đường của giai đoạn.
  const lens = probe.map((p) => p.getTotalLength());
  const spots = weeks.map((w) => {
    const g = weeks.filter((x) => x.phase === w.phase), i = g.indexOf(w), first = w.phase === 1, l = lens[w.phase - 1];
    const t = first ? i / (g.length - 1) : (i + 1) / g.length;
    const p = probe[w.phase - 1].getPointAtLength(l * t);
    return { w, x: p.x, y: p.y, len: lens.slice(0, w.phase - 1).reduce((a, b) => a + b, 0) + l * t };
  });
  const all = legs.map((d, i) => (i ? d.replace(/^M/, "L") : d)).join(""), now = spots[weeks.indexOf(current)], total = lens.reduce((a, b) => a + b, 0);
  svg.append(s("path", { d: all, class: "route-case" }), s("path", { d: all, class: "route" }), s("path", { d: all, class: "route done", "stroke-dasharray": `${now.len} ${total + 50}`, opacity: now.len ? 1 : 0 }));
  for (const [c, r, t] of AREAS) { const [x, y] = at(c, r); svg.append(s("text", { x, y, class: "area" }, t)); }

  const marks = spots.map((p) => {
    const { w } = p, score = GOAL[w.week], full = w.done === w.total, cur = w === current;
    const g = s("g", { class: `stop${full ? " full" : ""}${cur ? " cur" : ""}${score ? " goal" : ""}`, role: "button", tabindex: "0", "aria-label": `${text.name(w.week)}: ${w.focus}. Xong ${w.done} trên ${w.total} bài${score ? `. Đề mốc ${score}` : ""}` });
    g.append(s("circle", { r: 24, fill: "transparent" }));
    if (cur) g.append(s("circle", { r: 26, class: "halo" }));
    g.append(s("circle", { r: score || cur ? 14 : 12.5, class: "ring" }), s("text", { y: 4.5, class: "no" }, w.week ? String(w.week) : ""));
    if (score) { // ghim điểm mốc
      g.append(s("g", { class: "pin", transform: "translate(0 -14)" }, s("path", { d: "M0 0C-3-13-17-19-17-34a17 17 0 0 1 34 0C17-19 3-13 0 0z" }), s("circle", { cy: -34, r: 6.5, fill: "#fff" })),
        s("text", { x: 24, y: -42, class: "score" }, String(score)));
    }
    const words = w.focus.split(" "), half = words.length > 4 ? Math.ceil(words.length / 2) : words.length;
    g.append(s("text", { y: 32, class: "lbl" }, s("tspan", { x: 0 }, words.slice(0, half).join(" ")), s("tspan", { x: 0, dy: 16 }, words.slice(half).join(" "))));
    const pick = () => select(w, true);
    g.addEventListener("click", () => { if (!moved) pick(); });
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    g.addEventListener("focus", () => { if (g.matches(":focus-visible")) fly(p.x, p.y, Math.max(view.k, 0.8)); });
    p.g = g;
    return g;
  });
  svg.append(...marks, ...marks.filter((_, i) => spots[i].w === current)); // điểm hiện tại nằm trên cùng

  /* ---- Khung nhìn: tâm (x, y) và k = số điểm ảnh trên một đơn vị bản đồ ---- */
  const view = { x: now.x, y: now.y, k: 0.9 };
  let vw = 800, vh = 480, raf = 0, moved = false;
  const pad = () => (vw > 760 ? 350 : 0); // chừa chỗ cho thẻ thông tin bên trái
  const EDGE = 820; // nền phố vẽ dư ra mỗi phía
  const minK = () => Math.max(vw / (W + 1100), vh / (H + 1100), 0.18);
  const clamp = () => {
    view.k = Math.min(2.4, Math.max(minK(), view.k));
    const hw = vw / 2 / view.k, hh = vh / 2 / view.k, lim = (v, h, size) => Math.min(size + EDGE - h, Math.max(h - EDGE, v));
    view.x = lim(view.x, hw, W); view.y = lim(view.y, hh, H);
  };
  const draw = () => {
    clamp();
    svg.setAttribute("viewBox", `${view.x - vw / 2 / view.k} ${view.y - vh / 2 / view.k} ${vw / view.k} ${vh / view.k}`);
    const z = (view.k < 0.5 ? 0.78 : 1) / view.k; // điểm dừng giữ nguyên cỡ khi phóng to
    for (const p of spots) p.g.setAttribute("transform", `translate(${p.x} ${p.y}) scale(${z})`);
    svg.dataset.z = view.k < 0.42 ? "far" : view.k < 0.85 ? "mid" : "near";
  };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function fly(x, y, k, ms = 520) {
    cancelAnimationFrame(raf);
    k = Math.min(2.4, Math.max(minK(), k)); x -= pad() / 2 / k;
    if (calm || !box.isConnected) { Object.assign(view, { x, y, k }); return draw(); }
    const a = { ...view }, t0 = performance.now();
    const step = (t) => { const u = Math.min(1, (t - t0) / ms), e = 1 - (1 - u) ** 3; view.k = a.k * (k / a.k) ** e; view.x = a.x + (x - a.x) * e; view.y = a.y + (y - a.y) * e; draw(); if (u < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  const zoomAt = (px, py, f) => { cancelAnimationFrame(raf); const k0 = view.k, k = Math.min(2.4, Math.max(minK(), k0 * f)), dx = px - vw / 2, dy = py - vh / 2; view.x += dx / k0 - dx / k; view.y += dy / k0 - dy / k; view.k = k; draw(); };
  const zoomBtn = (f) => { const c = (vw + pad()) / 2; fly(view.x + pad() / 2 / view.k, view.y, view.k * f, 260); return c; };
  function fit(list, ms) {
    const xs = list.map((p) => p.x), ys = list.map((p) => p.y), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    fly((x0 + x1) / 2, (y0 + y1) / 2 - 12, Math.min((vw - pad() - 90) / (x1 - x0 + 40), (vh - 170) / (y1 - y0 + 40)), ms);
  }

  /* ---- Thẻ thông tin ---- */
  const card = el("div", { class: "map-card", "aria-live": "polite" });
  let sel = null;
  function select(w, move) {
    sel = w;
    const i = weeks.indexOf(w), p = spots[i], score = GOAL[w.week], left = w.total - w.done;
    spots.forEach((q) => q.g.classList.toggle("sel", q.w === w));
    card.replaceChildren(el("p", { class: "soft" }, text.range(w) + (w === current ? ", tuần này" : "")), el("h2", {}, `${text.name(w.week)}: ${w.focus}`),
      el("p", {}, score ? `Có đề mốc ${score} điểm. ` : "", `Từ vựng: ${w.topic.toLowerCase()}.`), text.bar(w), el("p", { class: "soft num" }, left ? `Xong ${w.done} trên ${w.total} bài` : "Đã xong hết"),
      el("div", { class: "row" }, el("a", { class: "btn small", href: "#/lo-trinh/tuan-" + w.week }, w === current ? "Học tuần này" : "Mở tuần này"),
        el("button", { class: "icon back", type: "button", "aria-label": "Tuần trước", disabled: !i, onclick: () => select(weeks[i - 1], true) }, icon("next")),
        el("button", { class: "icon", type: "button", "aria-label": "Tuần sau", disabled: i === weeks.length - 1, onclick: () => select(weeks[i + 1], true) }, icon("next"))));
    if (move) { fly(p.x, p.y, Math.max(view.k, 0.95)); }
    onPhase(w.phase); chips.forEach((c, n) => c.setAttribute("aria-pressed", String(n + 1 === w.phase)));
  }

  /* ---- Nút điều khiển ---- */
  const chips = [1, 2, 3].map((n) => el("button", { type: "button", onclick: () => { fit(spots.filter((p) => p.w.phase === n)); chips.forEach((c, i) => c.setAttribute("aria-pressed", String(i + 1 === n))); onPhase(n); } }, text.phase(n)));
  const ctl = (label, ic, fn) => el("button", { type: "button", "aria-label": label, title: label, onclick: fn }, icon(ic));
  const hint = el("div", { class: "map-hint", hidden: true }, "Giữ phím Ctrl và lăn chuột để phóng to");
  const box = el("div", { class: "map" }, svg, el("div", { class: "map-chips", role: "group", "aria-label": "Chọn giai đoạn" }, chips), card,
    el("div", { class: "map-ctl" }, ctl("Về vị trí của bạn", "locate", () => { select(current, false); fly(now.x, now.y, 1.05); }), ctl("Xem toàn tuyến", "whole", () => fit(spots)),
      el("div", { class: "zoom" }, ctl("Phóng to", "plus", () => zoomBtn(1.5)), ctl("Thu nhỏ", "minus", () => zoomBtn(1 / 1.5)))), hint);

  /* ---- Kéo, chụm tay, lăn chuột ---- */
  const fingers = new Map();
  let last = null, dist = 0, start = null;
  const mid = () => { const v = [...fingers.values()]; return [v.reduce((a, p) => a + p[0], 0) / v.length, v.reduce((a, p) => a + p[1], 0) / v.length]; };
  const gap = () => { const [a, b] = [...fingers.values()]; return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0; };
  svg.addEventListener("pointerdown", (e) => { if (e.button) return; cancelAnimationFrame(raf); if (!fingers.size) { moved = false; start = [e.clientX, e.clientY]; } fingers.set(e.pointerId, [e.clientX, e.clientY]); last = mid(); dist = gap(); });
  svg.addEventListener("pointermove", (e) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (!moved && fingers.size < 2 && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 6) return;
    if (!moved) { moved = true; for (const id of fingers.keys()) try { svg.setPointerCapture(id); } catch {} svg.classList.add("drag"); }
    const m = mid(); view.x -= (m[0] - last[0]) / view.k; view.y -= (m[1] - last[1]) / view.k; last = m;
    const d = gap(); if (d && dist) { const r = svg.getBoundingClientRect(); zoomAt(m[0] - r.left, m[1] - r.top, d / dist); } dist = d;
    draw();
  });
  const up = (e) => { if (!fingers.delete(e.pointerId)) return; if (fingers.size) { last = mid(); dist = gap(); } else { svg.classList.remove("drag"); setTimeout(() => { moved = false; }, 0); } };
  for (const t of ["pointerup", "pointercancel", "pointerleave"]) svg.addEventListener(t, up);
  svg.addEventListener("dblclick", (e) => { const r = svg.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, 1.6); });
  let hintT;
  svg.addEventListener("wheel", (e) => {
    if (!e.ctrlKey && !e.metaKey) { hint.hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { hint.hidden = true; }, 1200); return; } // để trang vẫn cuộn được
    e.preventDefault(); hint.hidden = true;
    const r = svg.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006));
  }, { passive: false });
  let ready = false;
  new ResizeObserver(() => { const r = svg.getBoundingClientRect(); if (!r.width) return; vw = r.width; vh = r.height; if (!ready) { ready = true; const x = now.x, k = vw > 760 ? 0.9 : 0.62; view.k = k; view.x = x - pad() / 2 / k + (vw > 760 ? 200 / k : 60); view.y = now.y - 60; } draw(); }).observe(box);

  select(current, false);
  return { box, showPhase: (n) => chips[n - 1].click() };
}
