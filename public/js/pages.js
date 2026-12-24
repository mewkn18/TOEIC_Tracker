// Các trang: hôm nay, lộ trình, điểm thi, sổ lỗi, thống kê, cài đặt.
import { SKILL, act, api, confirmBox, dayName, dialog, dm, dur, el, field, icon, refresh, split, tabs, toast } from "./core.js";
import { illus, road } from "./illus.js";
import { minutesChart, scoreChart, skillBars } from "./charts.js";
import { start } from "./timer.js";

// Ảnh thật ở khung lớn (public/photos). Đổi ảnh: thay file cùng tên.
const photo = (n) => el("div", { class: "pic" }, el("img", { class: "photo", src: `/photos/${n}.webp`, alt: "", decoding: "async" }));

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
const MILES = [["2027-02-27", 550], ["2027-04-03", 650], ["2027-05-08", 720], ["2027-06-12", 790]];
export const name = { get: () => { try { return localStorage.getItem("name") ?? "Thịnh"; } catch { return "Thịnh"; } }, set: (v) => { try { localStorage.setItem("name", v); } catch {} } };
const setDone = (t, done) => api("plan/" + t.id, "PATCH", { done });
const tick = (t, onDone) => el("input", { type: "checkbox", class: "tick", checked: t.done, "aria-label": "Đã học xong: " + t.title, title: "Đánh dấu đã học xong",
  onchange: async (e) => {
    const box = e.currentTarget, v = box.checked;
    try { await setDone(t, v); t.done = v; box.closest(".les")?.classList.toggle("done", v); onDone?.(); }
    catch (err) { box.checked = !v; toast(err.message, true); }
  } });
const chip = (t) => el("span", { class: "chip " + t.skill }, `${SKILL[t.skill]}, ${t.minutes} phút`);
const learn = (t, cls = "btn small line") => el("button", { class: cls, type: "button", onclick: act(() => start(t.skill)) }, t.done ? "Học lại" : "Bắt đầu học");

/* ---- Hôm nay ---- */
export async function homePage() {
  const t = await api("today");
  const all = await api("plan/summary");
  const next = t.tasks.find((x) => !x.done), left = t.tasks.filter((x) => !x.done).length;
  const hi = `${dayName(t.day)}, ${dm(t.day)}. Chào ${name.get() || "bạn"}, `;
  // Ngày học kế tiếp: tìm trong tuần này, hết thì sang tuần sau.
  const later = [];
  for (const w of all.filter((x) => x.end_day > t.day).slice(0, 1)) later.push(...(await api("plan?week=" + w.week)).filter((x) => x.day > t.day));
  const soon = later.filter((x) => x.day === later[0].day);
  let hero;
  if (next) {
    const [h, sub] = split(next.title);
    hero = el("section", { class: "hero " + next.skill }, el("div", { class: "say" }, el("p", {}, hi + (left === t.tasks.length ? `hôm nay có ${left} bài.` : `còn ${left} bài nữa là xong.`)),
      el("h1", {}, h), sub && el("p", { class: "sub" }, sub), el("p", { style: "font-weight:600" }, `${SKILL[next.skill]}, ${next.minutes} phút`),
      el("div", { class: "row" }, learn(next, "btn"), el("button", { class: "btn line", type: "button", onclick: act(async () => { await setDone(next, true); toast("Đã đánh dấu xong."); refresh(); }) }, "Đã học xong"))),
      photo(next.skill === "mixed" ? "rest" : next.skill));
  } else {
    const off = !t.tasks.length;
    hero = el("section", { class: "hero vocab" }, el("div", { class: "say" }, el("p", {}, hi + (off ? "hôm nay không có bài trong lộ trình." : "bạn đã học xong hết bài.")),
      el("h1", {}, off ? "Nghỉ, hoặc học bù" : "Hôm nay hoàn thành!"), el("p", { class: "sub" }, t.dueWords ? `Còn ${t.dueWords} từ đến hạn ôn, chỉ mất vài phút.` : "Không còn từ nào cần ôn. Nghỉ ngơi nhé."),
      el("div", { class: "row" }, el("a", { class: "btn", href: t.dueWords ? "#/tu-vung/on-the" : "#/lo-trinh" }, t.dueWords ? "Ôn từ" : "Xem lộ trình"))), photo(off ? "rest" : "win"));
  }
  const goal = t.settings.daily_goal_minutes, mile = MILES.find(([d]) => d >= t.day), pc = Math.min(100, (t.minutesToday / goal) * 100);
  return el("div", { class: "wrap" }, hero,
    el("section", { class: "facts", "aria-label": "Số liệu hôm nay" },
      el("div", {}, el("span", {}, "Đã học hôm nay"), el("b", { class: "num" }, `${t.minutesToday} / ${goal} phút`), el("div", { class: "prog" + (pc >= 100 ? " ok" : "") }, el("i", { style: `width:${pc}%` }))),
      el("div", {}, el("span", {}, "Học liên tục"), el("b", { class: "num" }, `${t.streak} ngày`)),
      el("a", { href: "#/tu-vung/on-the" }, el("span", {}, "Từ cần ôn"), el("b", { class: "num" }, `${t.dueWords} từ`)),
      t.daysToExam != null && t.daysToExam >= 0 ? el("div", {}, el("span", {}, "Đến ngày thi"), el("b", { class: "num" }, `${t.daysToExam} ngày`))
        : mile ? el("div", {}, el("span", {}, `Đề mốc ${mile[1]}`), el("b", { class: "num" }, dm(mile[0]))) : el("div", {}, el("span", {}, "Mục tiêu"), el("b", { class: "num" }, String(t.settings.target_score)))),
    t.tasks.length > 0 && el("section", { class: "sec" }, el("h2", {}, "Bài học hôm nay"), el("div", { class: "cards" }, t.tasks.map((x) => {
      const [h, sub] = split(x.title);
      return el("article", { class: "card" }, el("div", { class: "pic " + x.skill }, illus(x.skill), x.done && el("span", { class: "chip ok" }, "Đã xong")),
        el("div", { class: "info" }, el("div", { class: "txt" }, el("h3", {}, h), sub && el("p", {}, sub), el("p", { class: "soft" }, `${SKILL[x.skill]}, ${x.minutes} phút`)),
          el("div", { class: "foot" }, el("label", {}, tick(x, refresh), x.done ? "Đã xong" : "Xong"), learn(x))));
    }))),
    t.late.length > 0 && el("section", { class: "sec" }, el("h2", {}, t.late.length === 20 ? "Bài học bù (20 bài cũ nhất)" : `Bài học bù (${t.late.length})`), t.late.slice(0, 3).map((x) => lesson(x, true)),
      t.late.length > 3 && el("details", {}, el("summary", {}, `Xem thêm ${t.late.length - 3} bài`), t.late.slice(3).map((x) => lesson(x, true)))),
    soon.length > 0 && el("section", { class: "sec" }, el("div", { class: "head" }, el("h2", {}, `Buổi tới: ${dayName(soon[0].day).toLowerCase()}, ${dm(soon[0].day)}`), el("a", { class: "link", href: "#/lo-trinh" }, "Xem cả lộ trình")), soon.map((x) => lesson(x))));
}

/* ---- Lộ trình ---- */
function lesson(t, date, onDone) {
  const note = el("input", { class: "note", hidden: !t.note, value: t.note, maxLength: 1000, "aria-label": "Ghi chú cho bài " + t.title, placeholder: "Ghi chú, ví dụ: bài 5 trên Moon",
    onchange: act(async () => { await api("plan/" + t.id, "PATCH", { note: note.value }); t.note = note.value; toast("Đã lưu ghi chú."); }) });
  return el("div", { class: `les ${t.done ? "done" : ""}` }, el("div", { class: "pic " + t.skill }, illus(t.skill)),
    el("div", {}, el("p", { class: "ttl" }, t.title), el("p", { class: "meta" }, `${SKILL[t.skill]}, ${t.minutes} phút${date ? `, ${dayName(t.day).toLowerCase()} ${dm(t.day)}` : ""}`)),
    el("button", { class: "link go", type: "button", onclick: () => { note.hidden = !note.hidden; if (!note.hidden) note.focus(); } }, "Ghi chú", el("span", { class: "sr" }, " cho bài " + t.title)), tick(t, onDone), note);
}
const PHASES = { 1: ["Nền tảng", 550], 2: ["Tăng tốc", 720], 3: ["Về đích", 850] };
const wkName = (n) => (n ? "Tuần " + n : "Mở đầu");
const prog = (d, n) => el("div", { class: "prog" + (d === n ? " ok" : "") }, el("i", { style: `width:${(d / n) * 100}%` }));
const count = (l) => [l.reduce((a, w) => a + w.done, 0), l.reduce((a, w) => a + w.total, 0)];

async function weekPage(all, i) {
  const w = all[i], rows = await api("plan?week=" + w.week), now = today();
  const list = [...new Set(rows.map((r) => r.day))], of = (d) => rows.filter((r) => r.day === d);
  let cur = list.includes(now) ? now : list.find((d) => of(d).some((r) => !r.done)) ?? list[0];
  const box = el("div"), picks = el("div", { class: "dayp", role: "group", "aria-label": "Chọn ngày", style: `grid-template-columns:repeat(${list.length},1fr)` });
  const draw = (body) => {
    picks.replaceChildren(...list.map((d) => el("button", { type: "button", "aria-pressed": String(d === cur), onclick: () => { cur = d; draw(true); } }, el("b", {}, d === now ? "Hôm nay" : dayName(d)), el("span", { class: "soft" }, dm(d)),
      el("span", { class: "dots", role: "img", "aria-label": `Xong ${of(d).filter((r) => r.done).length} trên ${of(d).length} bài` }, of(d).map((r) => el("i", { class: r.done ? "on" : "" }))))));
    if (body) box.replaceChildren(...of(cur).map((t) => lesson(t, false, () => draw(false))));
  };
  draw(true);
  const go = (x, label, cls) => (x ? el("a", { class: "btn " + cls, href: "#/lo-trinh/tuan-" + x.week }, label) : el("span"));
  return el("div", { class: "wrap page-top" }, el("a", { class: "link", href: "#/lo-trinh/giai-doan-" + w.phase }, "Về lộ trình"),
    el("h1", {}, `${wkName(w.week)}: ${w.focus}`), el("p", { class: "soft" }, `${dm(w.start_day)} đến ${dm(w.end_day)}. Chủ đề từ vựng: ${w.topic}.`), picks, box,
    el("div", { class: "row", style: "justify-content:space-between;margin-top:30px" }, go(all[i - 1], "Tuần trước", "line"), go(all[i + 1], "Tuần sau", "line")));
}
export async function planPage(sub) {
  const all = await api("plan/summary"), now = today(), cur = all.find((w) => w.end_day >= now) ?? all.at(-1);
  if (sub?.startsWith("tuan-")) { const i = all.findIndex((w) => w.week === Number(sub.slice(5))); return i < 0 ? missing() : weekPage(all, i); }
  const ph = Number(sub?.match(/^giai-doan-([123])$/)?.[1] ?? cur.phase), mine = all.filter((w) => w.phase === cur.phase), pos = (mine.indexOf(cur) + 0.5) / mine.length;
  const [d, n] = count(all);
  return el("div", { class: "wrap page-top" },
    el("div", { class: "head" }, el("div", {}, el("h1", {}, "Lộ trình đến 850"), el("p", { style: "margin-top:8px" }, `Bạn đang ở ${cur.week ? "tuần " + cur.week : "phần mở đầu"}, đã xong ${d} trên ${n} bài.`)), el("a", { class: "btn", href: "#/lo-trinh/tuan-" + cur.week }, "Học tuần này")),
    el("section", { class: "roadbox", "aria-label": "Ba giai đoạn" }, road(cur.phase - 1, pos, [550, 720, 850]),
      el("nav", { class: "stages", "aria-label": "Chọn giai đoạn" }, [1, 2, 3].map((k) => { const l = all.filter((w) => w.phase === k), [a, b] = count(l);
        return el("a", { class: "stage", href: "#/lo-trinh/giai-doan-" + k, "aria-current": k === ph ? "true" : null }, el("b", {}, `${k}. ${PHASES[k][0]}`), el("span", { class: "soft" }, `${dm(l[0].start_day)} đến ${dm(l.at(-1).end_day)}`), prog(a, b)); }))),
    el("section", { class: "sec" }, el("h2", {}, `Các tuần của giai đoạn ${ph}`), all.filter((w) => w.phase === ph).map((w) =>
      el("a", { class: "wk" + (w === cur ? " cur" : ""), href: "#/lo-trinh/tuan-" + w.week }, el("b", {}, wkName(w.week)),
        el("div", { class: "m" }, el("p", { class: "t" }, w.focus), el("p", { class: "soft" }, `${dm(w.start_day)} đến ${dm(w.end_day)}${w === cur ? ", đang học" : ""}`)),
        el("div", { class: "p num" }, prog(w.done, w.total), `${w.done}/${w.total}`), icon("next")))));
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
        : el("div", { class: "empty" }, illus("test"), el("h2", {}, "Chưa có điểm nào"), el("p", {}, "Lộ trình có đề đầu vào ngày 26/12. Làm xong ghi điểm nghe và đọc riêng."))),
      el("form", { class: "form panel", style: "grid-template-columns:1fr 1fr", onsubmit: act(async (_, f) => {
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
      : el("div", { class: "empty" }, illus("review"), el("h2", {}, old ? "Chưa có lỗi nào được đánh dấu đã nắm" : "Không có lỗi nào ở đây"), el("p", {}, old ? "Khi làm đúng lại dạng câu từng sai, bấm Đã nắm." : "Sau khi chữa bài, ghi lại câu sai cùng lý do.")));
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
    el("div", { class: "split" }, el("section", {}, el("h2", { style: "margin-bottom:18px" }, "Phút học mỗi ngày"), minutesChart(s.daily, set.daily_goal_minutes)),
      el("section", { class: "panel" }, el("h2", { style: "margin-bottom:18px" }, "Theo kỹ năng"), s.bySkill.some((r) => r.minutes) ? skillBars(s.bySkill.filter((r) => r.minutes)) : el("p", { class: "soft" }, "Chưa có giờ học trong khoảng này. Bấm giờ khi bắt đầu bài đầu tiên."))),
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
    } catch (e) { toast(e.message, true); } finally { file.value = ""; }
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
export const missing = () => el("div", { class: "wrap page-top" }, el("div", { style: "max-width:300px" }, illus("search")), el("h1", {}, "Không có trang này"), el("p", { style: "margin:16px 0" }, "Có thể đường dẫn đã đổi."), el("a", { class: "btn", href: "#/" }, "Về trang hôm nay"));
