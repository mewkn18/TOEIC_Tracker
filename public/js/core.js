// Hàm dùng chung: tạo phần tử, gọi API, biểu tượng, thông báo, hộp thoại.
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
  next: '<path d="m9 5 7 7-7 7"/>', alert: '<path d="M12 6v7.5M12 18v.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', whole: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  locate: '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>', check: '<path d="m4 12.5 5 5L20 6.5"/>',
};
export const icon = (n) => fromSvg(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`);
export const logo = () => fromSvg('<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#3350cc" stroke-width="5"><circle cx="16" cy="16" r="11"/><circle cx="48" cy="48" r="11"/><circle cx="16" cy="48" r="11"/></g><circle cx="48" cy="16" r="13.5" fill="#f26d6d"/></svg>');

export const SKILL = {
  listening: "Nghe", reading: "Đọc", vocab: "Từ vựng", test: "Làm đề", review: "Chữa bài", mixed: "Tự học",
};

// Ảnh minh họa dùng chung cho toàn app (public/photos). Đổi ảnh: thay file cùng tên.
export const pic = (n, cls = "") => el("div", { class: "pic " + cls }, el("img", { src: `/photos/${n}.webp`, alt: "", width: 1120, height: 800, decoding: "async" }));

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
export function toast(msg, bad = false) {
  const box = $("toast"), hide = () => { clearTimeout(toastTimer); box.replaceChildren(); if (box.matches(":popover-open")) box.hidePopover(); };
  hide();
  box.append(el("div", { class: "toast" + (bad ? " bad" : "") }, el("span", { class: "dot" }, icon(bad ? "alert" : "check")), el("p", {}, msg),
    el("button", { class: "icon", type: "button", "aria-label": "Đóng thông báo", onclick: hide }, icon("close"))));
  box.showPopover?.(); // luôn nằm trên cùng, kể cả khi đang mở hộp thoại
  toastTimer = setTimeout(hide, bad ? 8000 : 5000);
}
// Bọc hành động: khóa nút khi đang chạy, báo lỗi nếu hỏng.
export const act = (fn) => async (e) => {
  e?.preventDefault?.();
  const form = e?.type === "submit" ? e.currentTarget : null;
  const btn = form ? form.querySelector("[type=submit],button:not([type])") : e?.currentTarget;
  if (btn?.disabled) return;
  if (btn && "disabled" in btn) btn.disabled = true;
  try { await fn(e, form); } catch (err) { toast(err.message, true); } finally { if (btn && "disabled" in btn) btn.disabled = false; }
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
