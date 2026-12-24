// Hàm dùng chung: tạo phần tử, gọi API, biểu tượng, hình minh họa.
export const $ = (id) => document.getElementById(id);

export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k in e && !k.startsWith("aria") && k !== "list" && k !== "form") e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat(9).filter((x) => x != null && x !== false));
  return e;
}
const fromSvg = (s) => { const t = document.createElement("template"); t.innerHTML = s; return t.content.firstElementChild; };

const ICONS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 8.5V13l3 2M9 2h6"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  edit: '<path d="m4 20 1-4.5L16 4.5l3.5 3.5L8.5 19z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>', check: '<path d="m4 12.5 5 5L20 6.5"/>',
};
export const icon = (n) => fromSvg(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${ICONS[n]}</svg>`);
export const logo = () => fromSvg('<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#000" stroke-width="5"><circle cx="16" cy="16" r="11"/><circle cx="48" cy="48" r="11"/><circle cx="16" cy="48" r="11"/></g><circle cx="48" cy="16" r="13.5" fill="#d9001b"/></svg>');

export const SKILL = {
  listening: "Nghe", reading: "Đọc", vocab: "Từ vựng", test: "Làm đề", review: "Chữa bài", mixed: "Tự học",
};

/* Hình minh họa riêng cho từng bài, sinh ra từ mã bài nên mỗi bài một hình cố định. */
function rng(seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
export function art(skill, seed = "x") {
  const r = rng(seed + skill);
  let s = "";
  if (skill === "listening") { // sóng âm
    for (let i = 0; i < 19; i++) {
      const h = 24 + r() * 190 * Math.sin(((i + 1) / 20) * Math.PI);
      s += `<rect x="${31 + i * 18}" y="${150 - h / 2}" width="9" height="${h}" fill="currentColor"/>`;
    }
  } else if (skill === "reading") { // đoạn văn có một dòng được tô
    const mark = 2 + Math.floor(r() * 5);
    for (let i = 0; i < 8; i++) {
      const w = i === 7 ? 120 : 210 + r() * 70;
      if (i === mark) s += `<rect x="52" y="${46 + i * 27}" width="${w + 16}" height="24" fill="#fff"/>`;
      s += `<rect x="60" y="${54 + i * 27}" width="${w}" height="8" fill="currentColor"/>`;
    }
  } else if (skill === "vocab") { // chồng thẻ từ
    const a = 5 + r() * 9, letter = "ABCDEFGHKLMNPRSTVW"[Math.floor(r() * 18)];
    s = `<g transform="rotate(${-a} 200 150)"><rect x="110" y="70" width="180" height="150" fill="none" stroke="currentColor" stroke-width="3"/></g>
      <g transform="rotate(${a / 2} 200 150)"><rect x="110" y="75" width="180" height="150" fill="#fff"/><text x="200" y="183" text-anchor="middle" font-size="96" font-weight="700" fill="#0b7a54" font-family="Hanken,sans-serif">${letter}${letter.toLowerCase()}</text></g>`;
  } else { // phiếu trả lời
    for (let y = 0; y < 6; y++) {
      const pick = Math.floor(r() * 4);
      for (let x = 0; x < 4; x++) s += `<circle cx="${104 + x * 64}" cy="${40 + y * 44}" r="15" fill="${x === pick ? "currentColor" : "none"}" stroke="currentColor" stroke-width="3"/>`;
    }
  }
  return fromSvg(`<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${s}</svg>`);
}

/* Gọi máy chủ */
export class ApiError extends Error { constructor(m, s) { super(m); this.status = s; } }
export async function api(path, method = "GET", data) {
  let r;
  try {
    r = await fetch("/api/" + path, { method, headers: data ? { "Content-Type": "application/json" } : {}, body: data && JSON.stringify(data) });
  } catch { throw new ApiError("Không có mạng. Kiểm tra kết nối rồi thử lại.", 0); }
  const j = await r.json().catch(() => ({ error: "Máy chủ đang bận. Đợi vài giây rồi thử lại." }));
  if (!r.ok) {
    if (r.status === 401 && path !== "login") window.dispatchEvent(new Event("need-login"));
    throw new ApiError(j.error ?? "Có lỗi xảy ra", r.status);
  }
  return j;
}

let toastTimer;
export function toast(msg) {
  $("toast").replaceChildren(el("div", {}, msg));
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $("toast").replaceChildren(), 4000);
}
// Bọc hành động: khóa nút khi đang chạy, báo lỗi nếu hỏng.
export const act = (fn) => async (e) => {
  e?.preventDefault?.();
  const form = e?.type === "submit" ? e.currentTarget : null;
  const btn = form ? form.querySelector("[type=submit],button:not([type])") : e?.currentTarget;
  if (btn?.disabled) return;
  if (btn && "disabled" in btn) btn.disabled = true;
  try { await fn(e, form); } catch (err) { toast(err.message); } finally { if (btn && "disabled" in btn) btn.disabled = false; }
};
export const refresh = () => window.dispatchEvent(new Event("refresh"));

export function dialog(title, content, cls = "") {
  const d = el("dialog", { class: cls, "aria-label": title });
  const close = () => d.close();
  d.append(el("div", { class: "dlg" }, el("div", { class: "head" }, el("h2", {}, title),
    el("button", { class: "icon", type: "button", "aria-label": "Đóng", onclick: close }, icon("close"))), typeof content === "function" ? content(close) : content));
  d.addEventListener("close", () => d.remove());
  d.addEventListener("click", (e) => { if (e.target === d) close(); });
  document.body.append(d); d.showModal();
  return d;
}
export const confirmBox = (title, text, yes) => new Promise((ok) => {
  let v = false;
  dialog(title, (close) => el("div", { class: "row" }, el("p", { style: "flex:1 0 100%" }, text),
    el("button", { class: "btn", type: "button", onclick: () => { v = true; close(); } }, yes),
    el("button", { class: "btn line", type: "button", onclick: close }, "Không"))).addEventListener("close", () => ok(v));
});

/* Ngày giờ */
const D = (day) => new Date(day + "T00:00:00Z");
export const dayName = (day) => ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"][D(day).getUTCDay()];
export const dm = (day) => `${D(day).getUTCDate()}/${D(day).getUTCMonth() + 1}`;
export const dur = (m) => (m < 60 ? `${m} phút` : `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ""}`);
export const split = (title) => { const i = title.indexOf(": "); return i > 0 ? [title.slice(0, i), title[i + 2].toUpperCase() + title.slice(i + 3)] : [title, ""]; };
export const field = (label, input, cls = "") => el("label", { class: "f " + cls }, label, input);
export const tabs = (items, current, label) => el("nav", { class: "tabs", "aria-label": label }, items.map(([href, t]) =>
  el("a", { href, "aria-current": href === current ? "page" : null }, t)));
