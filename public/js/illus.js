// Tranh minh họa SVG, vẽ riêng cho app. Lớp "mv" là phần chuyển động nhẹ ở khung lớn.
const C = { ink: "#27304a", skin: "#f6c7a4", skin2: "#eeb48c", hair: "#2f2a44", white: "#fff", blue: "#4a6cf0", blueD: "#3350cc", blueL: "#c9d5ff", yel: "#ffc845", yelL: "#ffe9b0", grn: "#2fae80", grnL: "#bfead7", red: "#f26d6d", redL: "#ffd0cd", pur: "#9a78e0", purL: "#ddd0f7", cream: "#fff8ea" };
const r = (x, y, w, h, rx, f, e = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${e}/>`;
const c = (x, y, rad, f, e = "") => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${f}" ${e}/>`;
const p = (d, f = "none", e = "") => `<path d="${d}" fill="${f}" ${e}/>`;
const line = (col, w) => `stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const g = (inner, tr = "", cls = "") => `<g ${tr ? `transform="${tr}"` : ""}>${cls ? `<g class="${cls}">${inner}</g>` : inner}</g>`;
const star = (x, y, s, f) => p(`M${x} ${y - s}q${s * 0.18} ${s * 0.82} ${s} ${s}q${-s * 0.82} ${s * 0.18} ${-s} ${s}q${-s * 0.18} ${-s * 0.82} ${-s} ${-s}q${s * 0.82} ${-s * 0.18} ${s} ${-s}z`, f);
const blob = (f) => p("M58 160c-8-62 42-116 118-120 88-5 172 28 178 104 6 74-62 118-150 118-82 0-138-34-146-102z", f);
const face = (x, y, happy) => c(x - 13, y, 3.2, C.ink) + c(x + 13, y, 3.2, C.ink) + p(happy ? `M${x - 10} ${y + 13}q10 10 20 0` : `M${x - 7} ${y + 15}q7 5 14 0`, "none", line(C.ink, 3)) + c(x - 22, y + 10, 5, "#f39c8b", 'opacity=".5"') + c(x + 22, y + 10, 5, "#f39c8b", 'opacity=".5"');

const S = {
  // Nghe: bạn học đeo tai nghe, hai bong bóng hội thoại
  listening: () => blob("#fff") +
    p("M128 262c0-44 30-66 72-66s72 22 72 66z", C.blue) + p("M186 180h28v24q-14 12-28 0z", C.skin2) +
    c(200, 142, 44, C.skin) + p("M154 146c-6-46 22-62 48-62 30 0 52 22 44 60-8-22-26-32-44-32-20 0-40 10-48 34z", C.hair) + face(200, 148, true) +
    p("M150 146c0-74 100-74 100 0", "none", line(C.ink, 9)) + r(138, 132, 22, 38, 10, C.yel) + r(240, 132, 22, 38, 10, C.yel) +
    g(p("M284 58h72q16 0 16 16v34q0 16-16 16h-46l-16 16v-16h-10q-16 0-16-16V74q0-16 16-16z", C.blueD) + [0, 1, 2, 3, 4].map((i) => r(292 + i * 12, 91 - [8, 16, 11, 18, 7][i], 6, [16, 32, 22, 36, 14][i], 3, C.white)).join(""), "", "mv") +
    g(p("M36 82h66q14 0 14 14v28q0 14-14 14h-6v14l-14-14H36q-14 0-14-14V96q0-14 14-14z", C.yel) + r(38, 98, 56, 7, 3.5, C.white) + r(38, 113, 36, 7, 3.5, C.white), "", "mv b"),
  // Đọc: sách mở, dòng được tô, tách trà
  reading: () => blob("#fff") +
    g(p("M232 64h60l26 78H206z", C.yel, 'opacity=".28"') + r(256, 56, 12, 176, 6, C.ink) + r(236, 226, 52, 12, 6, C.ink) + p("M226 60h72l-14-34h-44z", C.red), "translate(66 4)") +
    p("M200 118c-28-20-66-24-108-18v118c42-6 80-2 108 18z", C.cream, line(C.ink, 5)) + p("M200 118c28-20 66-24 108-18v118c-42-6-80-2-108 18z", C.white, line(C.ink, 5)) +
    [0, 1, 2, 3].map((i) => p(`M112 ${126 + i * 22}c24-2 46 0 68 9`, "none", line(i === 1 ? C.yel : "#c9cedd", i === 1 ? 11 : 6))).join("") +
    [0, 1, 2, 3].map((i) => p(`M288 ${126 + i * 22}${i === 3 ? "c-12-1-24-1-36 1" : "c-24-2-46 0-68 9"}`, "none", line(i === 2 ? C.blueL : "#c9cedd", i === 2 ? 11 : 6))).join("") +
    g(r(30, 198, 46, 42, 10, C.blue) + p("M76 206q20 0 18 14t-20 12", "none", line(C.blue, 7)) + p("M42 188q-7-9 0-17t0-17M60 188q-7-9 0-17t0-17", "none", line("#c3c9da", 5))) +
    g(star(336, 178, 14, C.red) + star(70, 78, 11, C.blue), "", "mv"),
  // Từ vựng: thẻ từ xếp chồng
  vocab: () => blob("#fff") +
    g(r(120, 74, 160, 132, 20, C.yel), "translate(-22 -4) rotate(-15 200 140)") + g(r(120, 74, 160, 132, 20, C.red), "translate(20 -6) rotate(12 200 140)") +
    g(r(116, 76, 168, 136, 20, C.white, line(C.ink, 5)) + `<text x="200" y="156" text-anchor="middle" font-size="62" font-weight="800" fill="${C.grn}" font-family="Hanken,sans-serif">Aa</text>` + r(156, 176, 88, 9, 4.5, C.grnL), "", "mv") +
    p("M292 172h48q14 0 14 14v26q0 14-14 14h-12l-14 14v-14h-22q-14 0-14-14v-26q0-14 14-14z", C.grn) + p("M298 194v11h8l10 8v-27l-10 8z", C.white) + p("M325 191q8 9 0 17", "none", line(C.white, 4)) +
    g(star(84, 92, 15, C.blue) + star(318, 76, 12, C.pur) + c(76, 206, 7, C.yel), "", "mv b"),
  // Làm đề: phiếu trả lời, bút chì, đồng hồ
  test: () => blob("#fff") + r(112, 42, 150, 204, 18, C.white, line(C.ink, 5)) + r(156, 30, 62, 26, 12, C.red) +
    [0, 1, 2, 3, 4].map((y) => r(130, 82 + y * 31, 14, 7, 3.5, "#c9cedd") + [0, 1, 2, 3].map((x) => c(166 + x * 24, 85 + y * 31, 8.5, x === [1, 3, 0, 2, 1][y] ? C.red : C.white, `stroke="${C.red}" stroke-width="3"`)).join("")).join("") +
    g(c(306, 98, 40, C.yel, line(C.ink, 5)) + c(306, 98, 27, C.white) + p("M306 82v17l11 8", "none", line(C.ink, 5)) + r(298, 44, 16, 12, 4, C.ink), "", "mv") +
    g(r(286, 158, 24, 78, 4, C.blue) + r(286, 146, 24, 16, 6, C.redL) + p("M286 236h24l-12 24z", C.skin) + p("M294 251h8l-4 9z", C.ink), "rotate(28 298 200)") + star(74, 96, 13, C.blue) + c(82, 204, 8, C.yel),
  // Chữa bài: vở và kính lúp
  review: () => blob("#fff") + r(98, 52, 164, 190, 18, C.white, line(C.ink, 5)) + r(98, 52, 26, 190, 12, C.pur) +
    [0, 1, 2, 3].map((i) => (i === 2 ? p("M144 172l14 14M158 172l-14 14", "none", line(C.red, 5)) : p(`M142 ${92 + i * 42}l7 8 12-15`, "none", line(C.grn, 5))) + r(176, 88 + i * 42, [64, 50, 60, 42][i], 8, 4, "#c9cedd")).join("") +
    g(p("M308 196l34 38", "none", line(C.ink, 13)) + c(284, 166, 40, C.blueL, `opacity=".75"`) + c(284, 166, 40, "none", line(C.ink, 8)) + p("M262 156q6-14 20-15", "none", line(C.white, 6)), "", "mv") + star(66, 100, 13, C.yel) + star(326, 82, 12, C.red),
  // Nghỉ ngơi: mèo ngủ trên chồng sách
  rest: () => blob("#fff") + r(96, 208, 208, 26, 8, C.blue) + r(112, 182, 180, 26, 8, C.yel) + r(104, 214, 60, 6, 3, C.blueL) + r(124, 190, 40, 6, 3, C.cream) +
    p("M134 182c-6-44 28-66 70-66 46 0 76 24 72 66z", "#f3a65a") + p("M268 176c26 4 30-18 14-26", "none", line("#f3a65a", 14)) +
    p("M122 150l4-30 22 14h22l20-14 6 30c4 24-14 34-37 34s-40-10-37-34z", "#f7b571") + p("M136 156q7 7 14 0M168 156q7 7 14 0", "none", line(C.ink, 3.5)) + p("M155 164h8l-4 5z", C.red) + p("M206 124q8 8 4 20M228 126q8 8 5 20", "none", line("#e08f40", 6)) +
    g(`<text x="196" y="88" font-size="26" font-weight="800" fill="${C.pur}" font-family="Hanken,sans-serif">z</text><text x="222" y="64" font-size="36" font-weight="800" fill="${C.pur}" font-family="Hanken,sans-serif">z</text>`, "", "mv") + star(326, 104, 13, C.yel),
  // Hoàn thành: cúp
  win: () => blob("#fff") + p("M142 76c-40-6-42 58 14 62M258 76c40-6 42 58-14 62", "none", line(C.yel, 12)) + p("M136 58h128c4 62-14 108-64 108s-68-46-64-108z", C.yel) + r(188, 160, 24, 36, 4, "#efb22c") + r(154, 194, 92, 32, 10, C.blue) + star(200, 106, 28, C.white) +
    g([[70, 96, C.red], [92, 180, C.blue], [328, 90, C.grn], [318, 186, C.pur], [118, 40, C.pur], [286, 40, C.red]].map(([x, y, f], i) => r(x, y, 13, 13, 4, f, `transform="rotate(${i * 23} ${x} ${y})"`)).join(""), "", "mv"),
  // Tìm từ
  search: () => blob("#fff") + r(92, 70, 160, 150, 20, C.white, line(C.ink, 5)) + `<text x="118" y="124" font-size="40" font-weight="800" fill="${C.blue}" font-family="Hanken,sans-serif">Abc</text>` + r(118, 146, 104, 9, 4.5, "#c9cedd") + r(118, 168, 76, 9, 4.5, "#c9cedd") +
    g(p("M288 206l32 36", "none", line(C.ink, 13)) + c(264, 176, 40, C.yelL, `opacity=".8"`) + c(264, 176, 40, "none", line(C.ink, 8)), "", "mv") + star(320, 92, 14, C.red) + star(72, 112, 12, C.grn),
};
S.mixed = S.rest;

const toNode = (s) => { const t = document.createElement("template"); t.innerHTML = s; return t.content.firstElementChild; };
export const illus = (name) => toNode(`<svg class="ill" viewBox="0 0 400 290" aria-hidden="true">${(S[name] ?? S.rest)()}</svg>`);

/* Con đường ba chặng. at: đang ở chặng mấy (0-2), done: tỉ lệ hoàn thành của chặng đó. */
export function road(at, done, goals) {
  const pts = [[60, 170], [330, 88], [620, 150], [900, 62]];
  const d = "M60 170C150 170 200 88 330 88S500 150 620 150 780 62 900 62";
  const cols = [C.blue, C.yel, C.grn];
  const svg = toNode(`<svg class="road" viewBox="0 0 980 215" role="img" aria-label="Đang ở giai đoạn ${at + 1}, đích ${goals[at]} điểm">
    <path d="${d}" fill="none" stroke="#dfe4f3" stroke-width="22" stroke-linecap="round"/><path class="go" d="${d}" fill="none" stroke="${C.blue}" stroke-width="22" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 16" stroke-linecap="round"/>
    ${pts.slice(1).map(([x, y], i) => `<path d="M${x} ${y}V${y - 46}" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><path d="M${x} ${y - 48}h58l-12 15 12 15h-58z" fill="${cols[i]}"/><circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="${C.ink}" stroke-width="5"/><text x="${x}" y="${y + 40}" text-anchor="middle" font-size="22" font-weight="700" fill="${C.ink}">${goals[i]}</text>`).join("")}
    <g class="me"><circle r="21" fill="${C.red}" stroke="#fff" stroke-width="5"/><circle cx="-6" cy="-2" r="2.6" fill="#fff"/><circle cx="6" cy="-2" r="2.6" fill="#fff"/><path d="M-6 6q6 5 12 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g></svg>`);
  const go = svg.querySelector(".go"), me = svg.querySelector(".me");
  requestAnimationFrame(() => { // đo độ dài sau khi đã gắn vào trang
    const len = go.getTotalLength(), seek = (x) => { let a = 0, b = len; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; go.getPointAtLength(m).x < x ? (a = m) : (b = m); } return a; };
    const l = seek(pts[at][0] + (pts[at + 1][0] - pts[at][0]) * done), q = go.getPointAtLength(l);
    go.setAttribute("stroke-dasharray", `${Math.max(l, 0.1)} ${len + 40}`); me.setAttribute("transform", `translate(${q.x} ${q.y})`);
  });
  return svg;
}
