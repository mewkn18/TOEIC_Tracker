// Khởi động app: đăng nhập, menu, chuyển trang.
import { illus } from "./illus.js";
import { $, act, api, el, field, icon, logo } from "./core.js";
import { homePage, mistakePage, missing, planPage, scorePage, settingsPage, statsPage } from "./pages.js";
import { openSearch, wordsPage } from "./words.js";
import { sync, toggle } from "./timer.js";

const NAV = [["", "Hôm nay", homePage], ["lo-trinh", "Lộ trình", planPage], ["tu-vung", "Từ vựng", wordsPage], ["diem-thi", "Điểm thi", scorePage], ["so-loi", "Sổ lỗi", mistakePage], ["thong-ke", "Thống kê", statsPage]];
const main = $("main");
let turn = 0, inside = false;

async function render(moved) {
  if (!inside) return;
  const [page = "", sub] = location.hash.replace(/^#\/?/, "").split("/");
  const n = ++turn, hit = NAV.find((x) => x[0] === page), fn = hit?.[2] ?? (page === "cai-dat" ? settingsPage : missing);
  document.querySelectorAll(".nav a").forEach((a, i) => { NAV[i][0] === page ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  document.querySelector(".nav [aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
  const wait = setTimeout(() => { if (n === turn && moved) main.replaceChildren(el("p", { class: "load" }, "Đang tải…")); }, 300);
  let node;
  try { node = await fn(sub); } catch (e) {
    if (e.status === 401) return;
    node = el("div", { class: "wrap page-top" }, el("h1", {}, "Chưa tải được trang"), el("p", { style: "margin:14px 0 20px" }, e.message), el("button", { class: "btn", type: "button", onclick: () => render(true) }, "Tải lại"));
  } finally { clearTimeout(wait); }
  if (n !== turn || !inside) return;
  main.replaceChildren(node);
  document.title = (page === "" ? "" : (node.querySelector("h1")?.textContent ?? "") + " | ") + "TOEIC Tracker";
  if (moved) { scrollTo(0, 0); (node.querySelector("[data-auto]") ?? main).focus({ preventScroll: true }); }
}

function shell() {
  $("top").replaceChildren(el("div", { class: "bar" }, el("a", { class: "logo", href: "#/" }, logo(), "TOEIC Tracker"),
    el("nav", { class: "nav", "aria-label": "Menu chính" }, NAV.map(([h, t]) => el("a", { href: "#/" + h }, t))),
    el("div", { class: "tools" }, el("div", { class: "quick" }, el("button", { class: "tool find", type: "button", onclick: openSearch }, icon("search"), "Tra từ"),
      el("button", { class: "tool time", type: "button", id: "timer", onclick: toggle })), el("a", { class: "tool set", href: "#/cai-dat", "aria-label": "Cài đặt" }, icon("gear")))));
  $("foot").replaceChildren(el("div", { class: "wrap" }, NAV.map(([h, t]) => el("a", { class: "link", href: "#/" + h }, t)), el("a", { class: "link", href: "#/cai-dat" }, "Cài đặt")));
  $("top").hidden = $("foot").hidden = false;
}

async function enter() {
  if (inside) return;
  inside = true; document.body.classList.add("in"); shell(); sync(); await render(true);
}
function login(msg = "") {
  inside = false; turn++; document.body.classList.remove("in");
  document.querySelectorAll("dialog").forEach((d) => d.remove());
  $("top").hidden = $("foot").hidden = true;
  const err = el("p", { class: "err", role: "alert" }, msg), key = el("input", { type: "password", name: "key", required: true, autocomplete: "current-password" });
  main.replaceChildren(el("div", { class: "login" }, el("div", { class: "pic" }, illus("listening")),
    el("form", { onsubmit: act(async () => { err.textContent = ""; try { await api("login", "POST", { key: key.value }); } catch (e) { err.textContent = e.message; key.select(); return; } await enter(); }) },
      el("h1", {}, "Vào học TOEIC"), el("p", {}, "Nhập mã riêng của bạn. Máy này sẽ nhớ, lần sau không phải nhập lại."), field("Mã (APP_KEY)", key), err, el("button", { class: "btn" }, "Vào học"))));
}

window.addEventListener("hashchange", () => render(true));
window.addEventListener("refresh", () => render(false));
window.addEventListener("need-login", () => { if (inside) login("Phiên đã hết hạn, nhập lại mã."); });

(async () => {
  try { await api("settings"); await enter(); } catch (e) {
    if (e.status === 401) return login();
    main.replaceChildren(el("div", { class: "wrap page-top" }, el("h1", {}, "Chưa vào được app"), el("p", { style: "margin:14px 0 20px" }, e.message), el("button", { class: "btn", type: "button", onclick: () => location.reload() }, "Thử lại")));
  }
})();
