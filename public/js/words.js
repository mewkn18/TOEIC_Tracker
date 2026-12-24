// Từ vựng: tra từ, phát âm, sổ từ, ôn thẻ, trắc nghiệm.
import { act, api, confirmBox, dialog, el, field, icon, refresh, tabs, toast } from "./core.js";
import { illus } from "./illus.js";
import { SYNONYMS } from "./synonyms.js";

/* ---- Phát âm ---- */
const player = new Audio();
const cache = new Map();
const ACCENT = { us: "Mỹ", uk: "Anh", au: "Úc", ca: "Canada", other: "khác" };
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=";
const lookup = (w) => {
  const k = w.trim().toLowerCase();
  if (!cache.has(k)) cache.set(k, api("dict/" + encodeURIComponent(k)).then((d) => { if (!d.found) cache.delete(k); return d; }, (e) => { cache.delete(k); throw e; }));
  return cache.get(k);
};
function speak(w) {
  if (!("speechSynthesis" in window)) return toast("Từ này chưa có giọng đọc.", true);
  const u = new SpeechSynthesisUtterance(w); u.lang = "en-US"; u.rate = 0.9;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
const play = (url, w) => { player.src = url; return player.play().catch(() => speak(w)); };
async function say(w) {
  player.src = SILENT; player.play().catch(() => {}); // Safari trên iPhone chỉ cho phát nếu bắt đầu ngay lúc bấm
  const d = await lookup(w).catch(() => null);
  const a = d?.audio.find((x) => x.accent === "us") ?? d?.audio[0];
  return a ? play(a.url, w) : speak(w);
}
const sayBtn = (w) => el("button", { class: "icon", type: "button", "aria-label": "Nghe " + w, onclick: (e) => { e.stopPropagation(); say(w); } }, icon("sound"));

/* ---- Tra từ ---- */
export function dictPanel(autofocus) {
  const out = el("div", { "aria-live": "polite" });
  const input = el("input", { type: "search", name: "w", placeholder: "Ví dụ: schedule", autocapitalize: "off", autocomplete: "off", spellcheck: false, required: true, maxLength: 60, autofocus });
  const show = (d) => {
    const seen = {};
    out.replaceChildren(el("div", { style: "display:grid;gap:14px;margin-top:22px" },
      el("p", {}, el("span", { class: "word", style: "font-size:1.8rem" }, d.word), d.ipa && el("span", { class: "ipa" }, d.ipa)),
      d.vietnamese && el("p", {}, d.vietnamese, el("span", { class: "soft" }, " (máy dịch, nên kiểm tra lại)")),
      el("div", { class: "row" }, d.audio.length ? d.audio.map((a) => { const n = seen[a.accent] = (seen[a.accent] ?? 0) + 1;
        return el("button", { class: "btn line small", type: "button", title: a.source, onclick: () => play(a.url, d.word) }, `Giọng ${ACCENT[a.accent] ?? "khác"}${n > 1 ? " " + n : ""}`); })
        : el("button", { class: "btn line small", type: "button", onclick: () => speak(d.word) }, "Nghe giọng máy")),
      d.meanings.length > 0 && el("ul", { class: "list" }, d.meanings.map((m) => el("li", { style: "display:block" }, el("b", {}, m.pos + " "), m.definition, m.example && el("p", { class: "soft" }, m.example)))),
      !d.found && el("p", {}, "Không thấy từ này. Kiểm tra chính tả, hoặc mở từ điển ở dưới."),
      el("div", { class: "row" },
        el("button", { class: "btn", type: "button", onclick: act(async () => { const v = await api("vocab", "POST", { word: d.word }); toast(`Đã thêm "${v.word}" vào sổ từ.`); refresh(); }) }, "Thêm vào sổ từ"),
        el("a", { class: "link", href: d.links.cambridge, target: "_blank", rel: "noopener" }, "Mở Cambridge"),
        el("a", { class: "link", href: d.links.oxford, target: "_blank", rel: "noopener" }, "Mở Oxford")),
      d.audio.length > 0 && el("p", { class: "soft" }, "Âm thanh: " + [...new Set(d.audio.map((a) => a.source))].join(", "))));
  };
  out.append(el("div", { style: "max-width:280px;margin:18px auto 0" }, illus("search")));
  return el("div", {}, el("form", { class: "row", style: "flex-wrap:nowrap", role: "search", onsubmit: act(async () => {
    out.replaceChildren(el("p", { class: "soft", style: "margin-top:22px" }, "Đang tra…"));
    try { show(await lookup(input.value)); } catch (e) { out.replaceChildren(el("p", { class: "err", style: "margin-top:22px" }, e.message)); }
  }) }, el("label", { class: "sr", htmlFor: "w" }, "Từ tiếng Anh"), Object.assign(input, { id: "w" }), el("button", { class: "btn", style: "flex:none" }, "Tra từ")), out);
}
export const openSearch = () => dialog("Tra từ", dictPanel(true), "drop");

/* ---- Sổ từ ---- */
function wordForm(v, done) {
  const f = (n, label, cls, req) => field(label, el("input", { name: n, value: v?.[n] ?? "", required: req, maxLength: { word: 80, meaning: 300, pos: 30, topic: 60, example: 500, ipa: 80 }[n], autocapitalize: "off" }), cls);
  return el("form", { class: "form", onsubmit: act(async (_, form) => {
    const b = Object.fromEntries(new FormData(form));
    const r = v ? await api("vocab/" + v.id, "PATCH", b) : await api("vocab", "POST", b);
    toast(v ? "Đã lưu." : `Đã thêm "${r.word}"${r.meaning ? ": " + r.meaning : ""}.`); done(); refresh();
  }) }, f("word", "Từ tiếng Anh", "", true), f("meaning", "Nghĩa"), f("pos", "Từ loại"), f("topic", "Chủ đề"), f("example", "Câu ví dụ", "all"),
    !v && el("p", { class: "soft all" }, "Bỏ trống nghĩa và từ loại cũng được, app tự điền từ từ điển."),
    el("div", { class: "all" }, el("button", { class: "btn" }, v ? "Lưu" : "Thêm từ")));
}
const addWord = () => dialog("Thêm từ mới", (close) => wordForm(null, close));

async function notebook() {
  const box = el("div");
  const draw = async (q) => {
    const rows = await api("vocab?limit=500&q=" + encodeURIComponent(q));
    if (!rows.length) return box.replaceChildren(el("div", { class: "empty" }, illus(q ? "search" : "vocab"), el("h2", {}, q ? "Không có từ nào khớp" : "Sổ từ đang trống"),
      el("p", {}, q ? "Thử tìm bằng nghĩa tiếng Việt, hoặc thêm từ này vào sổ." : "Thêm từ gặp trong bài học hôm nay. Mỗi từ sẽ tự quay lại đúng lúc bạn sắp quên."),
      el("button", { class: "btn", type: "button", onclick: addWord }, "Thêm từ mới")));
    box.replaceChildren(el("p", { class: "soft", style: "margin-bottom:12px" }, `${rows.length} từ`), el("ul", { class: "list" }, rows.map((v) => el("li", {},
      el("div", {}, el("p", { class: "word" }, v.word, v.ipa && el("span", { class: "ipa" }, v.ipa)), el("p", {}, v.pos && el("span", { class: "soft" }, v.pos + " "), v.meaning), v.example && el("p", { class: "soft" }, v.example)),
      el("div", { class: "row", style: "gap:0;flex-wrap:nowrap" }, sayBtn(v.word),
        el("button", { class: "icon", type: "button", "aria-label": "Sửa " + v.word, onclick: () => dialog("Sửa từ", (close) => wordForm(v, close)) }, icon("edit")),
        el("button", { class: "icon", type: "button", "aria-label": "Xóa " + v.word, onclick: act(async () => { if (await confirmBox(`Xóa "${v.word}"?`, "Từ và lịch ôn của nó sẽ mất.", "Xóa từ")) { await api("vocab/" + v.id, "DELETE"); toast("Đã xóa."); refresh(); } }) }, icon("trash")))))));
  };
  let t, turn = 0;
  const s = el("input", { type: "search", "aria-label": "Tìm trong sổ từ", placeholder: "Tìm từ hoặc nghĩa", oninput: () => { clearTimeout(t); const n = ++turn; t = setTimeout(() => n === turn && draw(s.value.trim()).catch((e) => toast(e.message, true)), 250); } });
  await draw("");
  return el("div", {}, el("div", { class: "row", style: "flex-wrap:nowrap;margin-bottom:22px" }, s, el("button", { class: "btn", type: "button", style: "flex:none", onclick: addWord }, "Thêm từ")), box);
}

/* ---- Ôn thẻ ---- */
async function review() {
  const cards = await api("vocab/due?limit=200");
  const total = cards.length;
  const box = el("div", { class: "narrow" });
  if (!total) return el("div", { class: "empty narrow" }, illus("rest"), el("h2", {}, "Không có từ nào cần ôn"), el("p", {}, "Thêm từ mới, hoặc quay lại vào ngày mai."), el("a", { class: "btn", href: "#/tu-vung/so-tu" }, "Mở sổ từ"));
  const G = [["again", "Quên"], ["hard", "Hơi khó"], ["good", "Nhớ"], ["easy", "Quá dễ"]];
  let left = total;
  const next = () => {
    const v = cards[0];
    if (!v) return box.replaceChildren(el("div", { class: "empty" }, illus("win"), el("h2", {}, `Đã ôn xong ${total} từ`), el("p", {}, "Từ nào quên sẽ gặp lại vào ngày mai."), el("a", { class: "btn", href: "#/tu-vung/trac-nghiem" }, "Làm trắc nghiệm")));
    let open = false;
    const back = el("div", { style: "display:grid;gap:8px;justify-items:center" });
    const foot = el("div");
    const flip = () => {
      if (open) return; open = true;
      back.append(el("p", { class: "m" }, v.meaning || "Chưa có nghĩa, hãy bổ sung trong sổ từ"), v.example ? el("p", {}, v.example) : "");
      foot.replaceChildren(el("div", { class: "grades" }, G.map(([g, t], i) => el("button", { class: "btn line", type: "button", "data-k": i + 1, onclick: act(async () => {
        await api(`vocab/${v.id}/review`, "POST", { grade: g }); cards.shift(); left--; next();
      }) }, t))));
      foot.querySelector("[data-k='3']").focus();
    };
    const show = el("button", { class: "btn", type: "button", style: "width:100%;margin-top:12px", "data-auto": true, onclick: flip }, "Xem nghĩa");
    foot.append(show);
    box.replaceChildren(el("p", { class: "soft", style: "margin-bottom:10px" }, `Còn ${left} trên ${total} từ`),
      el("div", { class: "flash", onclick: flip }, el("p", { class: "w" }, v.word), v.ipa && el("p", {}, v.ipa), sayBtn(v.word), back), foot);
    show.focus({ preventScroll: true });
  };
  box.addEventListener("keydown", (e) => { box.querySelector(`[data-k="${CSS.escape(e.key)}"]`)?.click(); });
  next();
  return box;
}

/* ---- Trắc nghiệm ---- */
async function quiz() {
  let qs;
  try { qs = await api("vocab/quiz?n=10"); } catch (e) {
    if (e.status !== 409) throw e;
    return el("div", { class: "empty narrow" }, illus("vocab"), el("h2", {}, "Chưa đủ từ để làm trắc nghiệm"), el("p", {}, "Cần ít nhất 4 từ có nghĩa khác nhau trong sổ."), el("button", { class: "btn", type: "button", onclick: addWord }, "Thêm từ mới"));
  }
  const box = el("div", { class: "narrow" }), wrong = [];
  let i = 0;
  const next = () => {
    const q = qs[i];
    if (!q) return box.replaceChildren(el("div", { class: "empty" }, illus(wrong.length > qs.length / 2 ? "review" : "win"), el("h2", {}, `Đúng ${qs.length - wrong.length} trên ${qs.length} câu`),
      wrong.length ? el("div", {}, el("p", {}, "Các từ sai, ngày mai sẽ ôn lại:"), el("ul", {}, wrong.map((w) => el("li", {}, el("b", {}, w.word), ": " + w.answer)))) : el("p", {}, "Không sai câu nào."),
      el("button", { class: "btn", type: "button", onclick: refresh }, "Làm lượt mới")));
    const more = el("button", { class: "btn", type: "button", hidden: true, style: "margin-top:16px", onclick: () => { i++; next(); } }, i + 1 < qs.length ? "Câu tiếp" : "Xem kết quả");
    const opts = q.options.map((o, n) => el("button", { type: "button", onclick: (e) => {
      const ok = o === q.answer;
      opts.forEach((b, m) => { b.disabled = true; if (q.options[m] === q.answer) b.classList.add("ok"); });
      if (!ok) { e.currentTarget.classList.add("no"); wrong.push(q); api(`vocab/${q.id}/review`, "POST", { grade: "again" }).catch((x) => toast(x.message, true)); }
      res.textContent = ok ? "Đúng." : `Sai. Đáp án: ${q.answer}`;
      more.hidden = false; more.focus();
    } }, el("i", {}, "ABCD"[n]), o));
    const res = el("p", { role: "status", style: "margin-top:14px;font-weight:600" });
    box.replaceChildren(el("p", { class: "soft" }, `Câu ${i + 1} trên ${qs.length}`), el("div", { class: "row", style: "margin-top:8px" }, el("h2", { style: "font-size:2.2rem" }, q.word), q.ipa && el("span", { class: "soft" }, q.ipa), sayBtn(q.word)),
      el("div", { class: "opts" }, opts), res, more);
  };
  next();
  return box;
}

const synonyms = () => el("div", {}, SYNONYMS.map(([g, list]) => el("section", { style: "margin-bottom:36px" }, el("h2", { style: "margin-bottom:12px" }, g),
  el("ul", { class: "syn" }, list.map(([w, s]) => el("li", {}, el("p", { class: "word" }, w), el("p", {}, s.join(", "))))))));

const SUB = { "on-the": review, "so-tu": notebook, "trac-nghiem": quiz, "tra-tu": () => el("div", { class: "narrow" }, dictPanel()), "dong-nghia": synonyms };
export async function wordsPage(sub = "on-the") {
  const fn = SUB[sub] ?? review;
  return el("div", { class: "wrap page-top" }, el("h1", {}, "Từ vựng"),
    tabs([["#/tu-vung/on-the", "Ôn thẻ"], ["#/tu-vung/so-tu", "Sổ từ"], ["#/tu-vung/trac-nghiem", "Trắc nghiệm"], ["#/tu-vung/tra-tu", "Tra từ"], ["#/tu-vung/dong-nghia", "Từ đồng nghĩa"]], "#/tu-vung/" + (SUB[sub] ? sub : "on-the"), "Từ vựng"),
    await fn());
}
