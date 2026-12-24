// Các trang: hôm nay, lộ trình, điểm thi, sổ lỗi, thống kê, cài đặt.
import { SKILL, act, api, art, confirmBox, dayName, dialog, dm, dur, el, field, icon, refresh, split, tabs, toast } from "./core.js";
import { minutesChart, scoreChart, skillBars } from "./charts.js";
import { start } from "./timer.js";

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
const MILES = [["2027-02-27", 550], ["2027-04-03", 650], ["2027-05-08", 720], ["2027-06-12", 790]];
export const name = { get: () => { try { return localStorage.getItem("name") ?? "Thịnh"; } catch { return "Thịnh"; } }, set: (v) => { try { localStorage.setItem("name", v); } catch {} } };
const letter = (t) => "ABC"[Number(t.id.at(-1)) - 1] ?? "A";

const setDone = (t, done) => api("plan/" + t.id, "PATCH", { done });
const bubble = (t, onDone) => el("input", { type: "checkbox", class: "bubble", "data-l": letter(t), checked: t.done, "aria-label": "Đã học xong: " + t.title,
  onchange: async (e) => {
    const box = e.currentTarget, v = box.checked;
    try { await setDone(t, v); t.done = v; box.closest(".les,.card")?.classList.toggle("done", v); onDone?.(); }
    catch (err) { box.checked = !v; toast(err.message); }
  } });
const learn = (t, cls = "btn small line") => el("button", { class: cls, type: "button", onclick: act(() => start(t.skill)) }, "Bắt đầu học");

/* ---- Hôm nay ---- */
export async function homePage() {
  const t = await api("today");
  const week = t.tasks[0]?.week ?? null;
  const [summary, sheet] = await Promise.all([api("plan/summary"), week != null ? api("plan?week=" + week) : []]);
  const next = t.tasks.find((x) => !x.done), left = t.tasks.filter((x) => !x.done).length;
  const hi = `${dayName(t.day)}, ${dm(t.day)}. Chào ${name.get() || "bạn"}, `;
  let hero;
  if (next) {
    const [h, sub] = split(next.title);
    hero = el("section", { class: "hero " + next.skill }, el("div", { class: "say" }, el("p", {}, hi + (left === t.tasks.length ? `hôm nay có ${left} bài.` : `còn ${left} bài nữa là xong.`)),
      el("h1", {}, h), sub && el("p", { class: "sub" }, sub), el("p", {}, `${SKILL[next.skill]}, ${next.minutes} phút`),
      el("div", { class: "row" }, learn(next, "btn"), el("button", { class: "btn line", type: "button", onclick: act(async () => { await setDone(next, true); refresh(); }) }, "Đã học xong"))),
      el("div", { class: "art" }, art(next.skill, next.id)));
  } else {
    const off = !t.tasks.length;
    hero = el("section", { class: "hero vocab" }, el("div", { class: "say" }, el("p", {}, hi + (off ? "hôm nay không có bài trong lộ trình." : "xong hết bài hôm nay.")),
      el("h1", {}, off ? "Nghỉ, hoặc học bù" : "Hôm nay đủ rồi"), el("p", { class: "sub" }, t.dueWords ? `Còn ${t.dueWords} từ đến hạn ôn, mất vài phút thôi.` : "Không còn từ nào cần ôn."),
      el("div", { class: "row" }, el("a", { class: "btn", href: t.dueWords ? "#/tu-vung/on-the" : "#/lo-trinh" }, t.dueWords ? "Ôn từ" : "Xem lộ trình"))), el("div", { class: "art" }, art("vocab", t.day)));
  }
  const goal = t.settings.daily_goal_minutes, mile = MILES.find(([d]) => d >= t.day);
  const wk = summary.find((w) => w.week === week);
  return el("div", {}, hero, el("div", { class: "wrap" },
    el("section", { class: "sec facts", "aria-label": "Số liệu hôm nay" },
      el("div", {}, el("span", {}, "Đã học hôm nay"), el("b", { class: "num" }, `${t.minutesToday}/${goal} phút`), el("div", { class: "goal" }, el("i", { style: `width:${Math.min(100, (t.minutesToday / goal) * 100)}%` }))),
      el("div", {}, el("span", {}, "Học liên tục"), el("b", { class: "num" }, `${t.streak} ngày`)),
      el("a", { href: "#/tu-vung/on-the" }, el("span", {}, "Từ cần ôn"), el("b", { class: "num" }, `${t.dueWords} từ`)),
      t.daysToExam != null && t.daysToExam >= 0 ? el("div", {}, el("span", {}, "Đến ngày thi"), el("b", { class: "num" }, `${t.daysToExam} ngày`))
        : mile ? el("div", {}, el("span", {}, `Đề mốc ${mile[1]}`), el("b", { class: "num" }, dm(mile[0]))) : el("div", {}, el("span", {}, "Mục tiêu"), el("b", { class: "num" }, String(t.settings.target_score)))),
    t.tasks.length > 0 && el("section", { class: "sec" }, el("h2", {}, "Bài học hôm nay"), el("div", { class: "cards" }, t.tasks.map((x) => {
      const [h, sub] = split(x.title);
      return el("article", { class: "card " + (x.done ? "done" : "") }, el("div", { class: "pic art " + x.skill }, art(x.skill, x.id)),
        el("div", { class: "info" }, el("h3", {}, h), bubble(x, refresh), el("p", { class: "soft" }, [sub, `${SKILL[x.skill]}, ${x.minutes} phút`].filter(Boolean).join(". "))), learn(x));
    }))),
    t.late.length > 0 && el("section", { class: "sec" }, el("h2", {}, t.late.length === 20 ? "Bài học bù (20 bài cũ nhất)" : `Bài học bù (${t.late.length})`), t.late.slice(0, 5).map((x) => lesson(x, { date: true })),
      t.late.length > 5 && el("details", {}, el("summary", {}, `Xem thêm ${t.late.length - 5} bài`), t.late.slice(5).map((x) => lesson(x, { date: true })))),
    wk && el("section", { class: "sec" }, el("div", { class: "head" }, el("h2", {}, `Tuần ${week}: ${wk.focus}`), el("a", { class: "link", href: "#/lo-trinh/tuan-" + week }, "Mở cả tuần")), days(sheet.filter((x) => x.day > t.day).slice(0, 6)))));
}

/* ---- Lộ trình ---- */
function lesson(t, { date } = {}) {
  const note = el("input", { class: "note", hidden: !t.note, value: t.note, maxLength: 1000, "aria-label": "Ghi chú cho bài " + t.title, placeholder: "Ghi chú, ví dụ: bài 5 trên Moon",
    onchange: act(async () => { await api("plan/" + t.id, "PATCH", { note: note.value }); t.note = note.value; toast("Đã lưu ghi chú."); }) });
  return el("div", { class: `les ${t.skill} ${t.done ? "done" : ""}` }, bubble(t),
    el("div", {}, el("p", { class: "ttl" }, t.title), el("p", { class: "meta" }, el("span", { class: "tag" }), `${SKILL[t.skill]}, ${t.minutes} phút${date ? `, ${dayName(t.day).toLowerCase()} ${dm(t.day)}` : ""}`)),
    el("button", { class: "icon", type: "button", "aria-label": "Ghi chú cho bài " + t.title, onclick: () => { note.hidden = !note.hidden; if (!note.hidden) note.focus(); } }, icon("edit")), note);
}
function days(rows) {
  const by = Map.groupBy ? Map.groupBy(rows, (r) => r.day) : rows.reduce((m, r) => m.set(r.day, [...(m.get(r.day) ?? []), r]), new Map());
  return el("div", {}, [...by].map(([d, list]) => el("section", { class: "day" + (d === today() ? " now" : "") }, el("h3", {}, d === today() ? "Hôm nay" : dayName(d), el("span", {}, dm(d))), el("div", {}, list.map((t) => lesson(t))))));
}
const PHASES = { 1: ["Nền tảng", 550], 2: ["Tăng tốc", 720], 3: ["Về đích", 850] };
export async function planPage(sub) {
  const all = await api("plan/summary"), now = today();
  const cur = all.find((w) => w.end_day >= now) ?? all.at(-1);
  if (sub?.startsWith("tuan-")) {
    const i = all.findIndex((w) => w.week === Number(sub.slice(5)));
    if (i < 0) return missing();
    const w = all[i], rows = await api("plan?week=" + w.week);
    return el("div", { class: "wrap page-top" }, el("a", { class: "link", href: "#/lo-trinh/giai-doan-" + w.phase }, `Giai đoạn ${w.phase}: ${PHASES[w.phase][0]}`),
      el("h1", {}, `Tuần ${w.week}: ${w.focus}`), el("p", { class: "soft" }, `${dm(w.start_day)} đến ${dm(w.end_day)}. Từ vựng: ${w.topic}.`),
      el("div", { class: "sec" }, days(rows)),
      el("div", { class: "row", style: "justify-content:space-between;margin-top:20px" }, all[i - 1] ? el("a", { class: "btn line", href: "#/lo-trinh/tuan-" + all[i - 1].week }, "Tuần trước") : el("span"), all[i + 1] && el("a", { class: "btn", href: "#/lo-trinh/tuan-" + all[i + 1].week }, "Tuần sau")));
  }
  const p = Number(sub?.match(/^giai-doan-([123])$/)?.[1] ?? cur.phase), list = all.filter((w) => w.phase === p);
  const done = all.reduce((a, w) => a + w.done, 0), total = all.reduce((a, w) => a + w.total, 0);
  return el("div", { class: "wrap page-top" }, el("h1", {}, "Lộ trình 28 tuần"), el("p", {}, `Đã xong ${done} trên ${total} bài. Mỗi ô tròn là một bài, tô kín khi bạn học xong.`),
    tabs([1, 2, 3].map((n) => ["#/lo-trinh/giai-doan-" + n, `Giai đoạn ${n}: ${PHASES[n][0]}`]), "#/lo-trinh/giai-doan-" + p, "Giai đoạn"),
    el("p", { style: "margin-bottom:26px" }, `${dm(list[0].start_day)} đến ${dm(list.at(-1).end_day)}. Mục tiêu cuối giai đoạn: ${PHASES[p][1]} điểm.`),
    el("div", { class: "weeks" }, list.map((w) => el("a", { class: "week" + (w === cur ? " cur" : ""), href: "#/lo-trinh/tuan-" + w.week },
      el("div", { class: "sheet", "aria-hidden": "true" }, Array.from({ length: w.total }, (_, i) => el("i", { class: i < w.done ? "on" : "" }))),
      el("h3", {}, `Tuần ${w.week}: ${w.focus}`), el("p", { class: "soft" }, `${dm(w.start_day)} đến ${dm(w.end_day)}, xong ${w.done}/${w.total}${w === cur ? ". Tuần này" : ""}`)))));
}

/* ---- Điểm thi ---- */
export async function scorePage() {
  const [rows, set] = await Promise.all([api("scores"), api("settings")]);
  const last = rows.at(-1), num = (n, l) => field(l, el("input", { name: n, type: "number", inputMode: "numeric", min: 5, max: 495, step: 5, required: true }));
  return el("div", { class: "wrap page-top" }, el("h1", {}, last ? `Lần gần nhất: ${last.total} điểm` : "Điểm thi thử"),
    el("p", {}, last ? (last.total >= set.target_score ? `Đã đạt mục tiêu ${set.target_score}.` : `Còn ${set.target_score - last.total} điểm nữa đến mục tiêu ${set.target_score}.`) : "Làm một đề đầy đủ rồi ghi điểm ở đây để thấy mình đang ở đâu."),
    el("div", { class: "sec split" },
      el("div", {}, rows.length ? [scoreChart(rows, set.target_score), el("ul", { class: "list", style: "margin-top:28px" }, [...rows].reverse().map((s) => el("li", {}, el("div", {}, el("p", {}, el("b", {}, String(s.total)), `  ${s.test_name}`), el("p", { class: "soft" }, dm(s.taken_on) + (s.listening ? `. Nghe ${s.listening}, đọc ${s.reading}` : ""))),
        el("button", { class: "icon", type: "button", "aria-label": `Xóa điểm ngày ${dm(s.taken_on)}`, onclick: act(async () => { if (await confirmBox("Xóa điểm này?", `${s.total} điểm, ngày ${dm(s.taken_on)}.`, "Xóa điểm")) { await api("scores/" + s.id, "DELETE"); refresh(); } }) }, icon("trash")))))]
        : el("div", { class: "empty" }, el("h2", {}, "Chưa có điểm nào"), el("p", {}, "Lộ trình có đề đầu vào ngày 26/12. Làm xong ghi điểm nghe và đọc riêng."))),
      el("form", { class: "form", style: "grid-template-columns:1fr 1fr", onsubmit: act(async (_, f) => {
        const d = Object.fromEntries(new FormData(f)); const s = await api("scores", "POST", { ...d, listening: Number(d.listening), reading: Number(d.reading) }); toast(`Đã ghi ${s.total} điểm.`); refresh();
      }) }, el("h2", { class: "all" }, "Ghi điểm mới"), num("listening", "Điểm nghe"), num("reading", "Điểm đọc"), field("Ngày làm", el("input", { name: "taken_on", type: "date", value: today(), required: true }), "all"),
      field("Tên đề", el("input", { name: "test_name", maxLength: 100, placeholder: "Đề đầu vào" }), "all"), el("div", { class: "all" }, el("button", { class: "btn" }, "Ghi điểm")))),
    el("section", { class: "sec" }, el("h2", {}, "Các đề mốc"), el("table", {}, el("tbody", {}, MILES.map(([d, m]) => { const hit = rows.some((s) => s.total >= m); return el("tr", {}, el("td", {}, dm(d)), el("td", {}, `${m} điểm`), el("td", {}, hit ? "Đã đạt" : "Chưa đạt")); })))));
}

/* ---- Sổ lỗi ---- */
const PART = { 1: "Tả tranh", 2: "Hỏi đáp", 3: "Hội thoại", 4: "Bài nói", 5: "Điền câu", 6: "Điền đoạn", 7: "Đọc hiểu" };
const addMistake = () => dialog("Ghi lỗi sai", (close) => el("form", { class: "form", onsubmit: act(async (_, f) => {
  const d = Object.fromEntries(new FormData(f)); await api("mistakes", "POST", { ...d, part: Number(d.part) }); toast("Đã ghi lỗi."); close(); refresh();
}) }, field("Part", el("select", { name: "part" }, Object.entries(PART).map(([n, t]) => el("option", { value: n, selected: n === "5" }, `Part ${n}: ${t}`))), "all"),
  field("Câu hỏi hoặc điểm bị sai", el("textarea", { name: "question", required: true, maxLength: 2000 }), "all"), field("Bạn chọn", el("input", { name: "my_answer", maxLength: 500 })), field("Đáp án đúng", el("input", { name: "correct_answer", maxLength: 500 })),
  field("Vì sao sai", el("input", { name: "reason", maxLength: 1000, placeholder: "Ví dụ: nhầm tính từ với trạng từ" }), "all"), el("div", { class: "all" }, el("button", { class: "btn" }, "Ghi lỗi"))));
export async function mistakePage(sub) {
  const part = Number(sub?.match(/^part-([1-7])$/)?.[1]) || null, old = sub === "da-nam";
  const [sum, all] = await Promise.all([api("mistakes/summary"), api(`mistakes?${part ? "part=" + part : ""}${old ? "all=1" : ""}`)]);
  const rows = old ? all.filter((m) => m.resolved) : all, open = sum.reduce((a, x) => a + x.open, 0);
  return el("div", { class: "wrap page-top" }, el("div", { class: "head", style: "align-items:center" }, el("div", {}, el("h1", {}, "Sổ lỗi"), el("p", { style: "margin-top:10px" }, sum.length ? `${open} lỗi chưa nắm.${sum[0].open ? ` Sai nhiều nhất ở Part ${sum[0].part}.` : ""}` : "Ghi lại câu sai và lý do. Xem lại trước mỗi đề mốc.")), el("button", { class: "btn", type: "button", onclick: addMistake }, "Ghi lỗi sai")),
    tabs([["#/so-loi", "Chưa nắm"], ...sum.map((x) => x.part).sort().map((n) => ["#/so-loi/part-" + n, "Part " + n]), ["#/so-loi/da-nam", "Đã nắm"]], "#/so-loi" + (part || old ? "/" + sub : ""), "Lọc lỗi"),
    rows.length ? el("ul", { class: "list" }, rows.map((m) => el("li", {}, el("div", {}, el("p", { class: "soft" }, `Part ${m.part}: ${PART[m.part]}`), el("p", { style: "white-space:pre-wrap;font-weight:500;overflow-wrap:anywhere" }, m.question),
      (m.my_answer || m.correct_answer) && el("p", {}, m.my_answer && `Đã chọn: ${m.my_answer}. `, m.correct_answer && el("b", {}, `Đúng: ${m.correct_answer}`)), m.reason && el("p", { class: "soft" }, m.reason)),
      el("div", { class: "row", style: "gap:4px;justify-content:flex-end" }, el("button", { class: "btn line small", type: "button", onclick: act(async () => { await api("mistakes/" + m.id, "PATCH", { resolved: !m.resolved }); refresh(); }) }, m.resolved ? "Ôn lại" : "Đã nắm"),
        el("button", { class: "icon", type: "button", "aria-label": "Xóa lỗi này", onclick: act(async () => { if (await confirmBox("Xóa lỗi này?", m.question.slice(0, 120), "Xóa lỗi")) { await api("mistakes/" + m.id, "DELETE"); refresh(); } }) }, icon("trash"))))))
      : el("div", { class: "empty" }, el("h2", {}, old ? "Chưa có lỗi nào được đánh dấu đã nắm" : "Không có lỗi nào ở đây"), el("p", {}, old ? "Khi làm đúng lại dạng câu từng sai, bấm Đã nắm." : "Sau khi chữa bài, ghi lại câu sai cùng lý do.")));
}

/* ---- Thống kê ---- */
export async function statsPage(sub) {
  const n = sub === "30-ngay" ? 30 : 14;
  const [s, set, ses] = await Promise.all([api("stats?days=" + n), api("settings"), api("sessions?limit=30")]);
  const sum = s.daily.reduce((a, d) => a + d.minutes, 0);
  const manual = () => dialog("Ghi giờ học", (close) => el("form", { class: "form", onsubmit: act(async (_, f) => { const d = Object.fromEntries(new FormData(f)); await api("sessions", "POST", { ...d, minutes: Number(d.minutes) }); toast("Đã ghi giờ học."); close(); refresh(); }) },
    field("Số phút", el("input", { name: "minutes", type: "number", inputMode: "numeric", min: 1, max: 720, required: true })), field("Ngày", el("input", { name: "day", type: "date", value: today(), max: today(), required: true })),
    field("Học gì", el("select", { name: "skill" }, Object.entries(SKILL).map(([k, v]) => el("option", { value: k }, v))), "all"), el("div", { class: "all" }, el("button", { class: "btn" }, "Ghi giờ học"))));
  const edit = (x) => dialog("Sửa số phút", (close) => el("form", { class: "form", onsubmit: act(async (_, f) => { await api("sessions/" + x.id, "PATCH", { minutes: Number(new FormData(f).get("m")) }); close(); refresh(); }) },
    field("Số phút", el("input", { name: "m", type: "number", min: 0, max: 720, value: Math.round(x.seconds / 60), required: true }), "all"), el("div", { class: "all" }, el("button", { class: "btn" }, "Lưu"))));
  return el("div", { class: "wrap page-top" }, el("div", { class: "head", style: "align-items:center" }, el("div", {}, el("h1", {}, `${dur(sum)} trong ${n} ngày`), el("p", { style: "margin-top:10px" }, `Tổng từ đầu: ${dur(s.totalMinutes)}. Học liên tục ${s.streak} ngày.`)), el("button", { class: "btn", type: "button", onclick: manual }, "Ghi giờ học")),
    tabs([["#/thong-ke", "14 ngày"], ["#/thong-ke/30-ngay", "30 ngày"]], n === 30 ? "#/thong-ke/30-ngay" : "#/thong-ke", "Khoảng thời gian"),
    el("div", { class: "split" }, el("section", {}, el("h2", { style: "margin-bottom:14px" }, "Phút học mỗi ngày"), minutesChart(s.daily, set.daily_goal_minutes)),
      el("section", {}, el("h2", { style: "margin-bottom:14px" }, "Theo kỹ năng"), s.bySkill.some((r) => r.minutes) ? skillBars(s.bySkill.filter((r) => r.minutes)) : el("p", { class: "soft" }, "Chưa có giờ học trong khoảng này. Bấm giờ khi bắt đầu bài đầu tiên."))),
    ses.length > 0 && el("section", { class: "sec" }, el("h2", {}, "Các lần học gần đây"), el("ul", { class: "list" }, ses.map((x) => el("li", {}, el("p", {}, `${dm(x.day)}  ${SKILL[x.skill]}, `, el("b", { class: "num" }, x.seconds < 60 ? "dưới 1 phút" : dur(Math.round(x.seconds / 60)))),
      el("div", { class: "row", style: "gap:0" }, el("button", { class: "icon", type: "button", "aria-label": "Sửa số phút", onclick: () => edit(x) }, icon("edit")), el("button", { class: "icon", type: "button", "aria-label": "Xóa lần học này", onclick: act(async () => { if (await confirmBox("Xóa lần học này?", `${SKILL[x.skill]}, ngày ${dm(x.day)}.`, "Xóa")) { await api("sessions/" + x.id, "DELETE"); refresh(); } }) }, icon("trash"))))))));
}

/* ---- Cài đặt ---- */
export async function settingsPage() {
  const s = await api("settings");
  const file = el("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: async () => {
    const f = file.files[0]; if (!f) return;
    try {
      let d; try { d = JSON.parse(await f.text()); } catch { throw new Error("File này không phải file sao lưu."); }
      if (d._v === 1) { const r = (await api("import/old-app", "POST", d)).imported; toast(`Đã chuyển ${r.days} ngày học, ${r.words} từ, ${r.scores} điểm từ app cũ.`); refresh(); }
      else if (d.format === "toeic-web") { if (await confirmBox("Khôi phục dữ liệu?", "Toàn bộ dữ liệu hiện tại sẽ bị thay bằng dữ liệu trong file.", "Khôi phục")) { await api("backup/restore?confirm=1", "POST", d); toast("Đã khôi phục."); refresh(); } }
      else throw new Error("File này không phải file sao lưu của app.");
    } catch (e) { toast(e.message); } finally { file.value = ""; }
  } });
  return el("div", { class: "wrap page-top" }, el("h1", {}, "Cài đặt"),
    el("form", { class: "form sec", onsubmit: act(async (_, f) => {
      const d = Object.fromEntries(new FormData(f)); name.set(d.name.trim());
      await api("settings", "PATCH", { daily_goal_minutes: Number(d.g), target_score: Number(d.t), exam_date: d.e || null }); toast("Đã lưu."); refresh();
    }) }, field("Tên của bạn", el("input", { name: "name", value: name.get(), maxLength: 24 })), field("Mục tiêu mỗi ngày (phút)", el("input", { name: "g", type: "number", min: 10, max: 720, value: s.daily_goal_minutes, required: true })),
    field("Điểm mục tiêu", el("input", { name: "t", type: "number", min: 10, max: 990, value: s.target_score, required: true })), field("Ngày thi", el("input", { name: "e", type: "date", value: s.exam_date ?? "" })), el("div", { class: "all" }, el("button", { class: "btn" }, "Lưu cài đặt"))),
    el("section", { class: "sec" }, el("h2", {}, "Dữ liệu"), el("p", { style: "max-width:62ch;margin-bottom:16px" }, "Tải file sao lưu mỗi tháng một lần cho chắc. Nút mở file nhận cả file sao lưu của app TOEIC cũ (toeic550-backup.json)."),
      el("div", { class: "row" }, el("a", { class: "btn", href: "/api/backup", download: "" }, "Tải file sao lưu"), el("button", { class: "btn line", type: "button", onclick: () => file.click() }, "Mở file sao lưu"), file)),
    el("section", { class: "sec" }, el("h2", {}, "Thoát"), el("p", { style: "margin-bottom:16px" }, "Lần sau vào lại trên máy này sẽ phải nhập mã."), el("button", { class: "btn line", type: "button", onclick: act(async () => { await api("logout", "POST", {}); location.reload(); }) }, "Thoát trên máy này")));
}
export const missing = () => el("div", { class: "wrap page-top" }, el("h1", {}, "Không có trang này"), el("p", { style: "margin:16px 0" }, "Có thể đường dẫn đã đổi."), el("a", { class: "btn", href: "#/" }, "Về trang hôm nay"));
