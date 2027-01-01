// The tea stall: a block print of a Kerala roadside stall that serves tools and crafts, after the media team's workshops poster
// (2026-12-30). Hand-cut letters, rough edges and flecks where the ink missed; the QR is the signboard on the awning. Story only,
// stills only, drawn as SVG over the shared stage. The headline is set in two rows of hand-cut letters (three or four words are
// paired, the shorter pair first); every capital, digit and the headline's punctuation has a letter in G.
import { C } from "/ann/stage.js";
export const T = 1, still = 0, sfx = [];
export async function create(S, { fmt, mods, link, lines, action, small, info }) {
  if (fmt !== "story") throw new Error("the stall is drawn for the story only: use --formats=story");
  const { red: R, white: W, cyan: B, ink: K } = C, r1 = (n) => Math.round(n * 10) / 10;
  let seed = 7; const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
  // ---- hand-cut letters: thick strokes on a 0–1 grid ----
  const O = "M.5,0 Q1,0 1,.3 L1,.7 Q1,1 .5,1 Q0,1 0,.7 L0,.3 Q0,0 .5,0 Z", DOT = "M.5,1 L.5,1";
  const G = { C: "M1,.24 Q1,0 .5,0 Q0,0 0,.3 L0,.7 Q0,1 .5,1 Q1,1 1,.76", A: "M0,1 L.1,.3 Q.16,0 .5,0 Q.84,0 .9,.3 L1,1 M.06,.72 L.94,.72", L: "M0,0 L0,1 L1,1", F: "M1,0 L0,0 L0,1 M0,.5 L.86,.5", O, R: "M0,1 L0,0 L.5,0 Q1,0 1,.3 Q1,.6 .5,.6 L0,.6 M.5,.6 L1,1", W: "M0,0 L.2,1 L.5,.25 L.8,1 L1,0", K: "M0,0 L0,1 M1,0 L.1,.52 L1,1", S: "M1,.2 Q1,0 .5,0 Q0,0 0,.25 Q0,.45 .5,.5 Q1,.55 1,.75 Q1,1 .5,1 Q0,1 0,.8", H: "M0,0 L0,1 M1,0 L1,1 M0,.5 L1,.5", P: "M0,1 L0,0 L.5,0 Q1,0 1,.3 Q1,.6 .5,.6 L0,.6",
    B: "M0,1 L0,0 L.55,0 Q.95,0 .95,.25 Q.95,.48 .55,.48 L0,.48 M.55,.48 Q1,.48 1,.74 Q1,1 .55,1 L0,1", D: "M0,0 L0,1 L.45,1 Q1,1 1,.6 L1,.4 Q1,0 .45,0 Z", E: "M1,0 L0,0 L0,1 L1,1 M0,.5 L.82,.5", G: "M1,.24 Q1,0 .5,0 Q0,0 0,.3 L0,.7 Q0,1 .5,1 Q1,1 1,.7 L1,.55 L.55,.55", I: "M.5,0 L.5,1", J: "M1,0 L1,.7 Q1,1 .5,1 Q0,1 0,.75",
    M: "M0,1 L0,0 L.5,.6 L1,0 L1,1", N: "M0,1 L0,0 L1,1 L1,0", Q: `${O} M.62,.7 L1,1`, T: "M0,0 L1,0 M.5,0 L.5,1", U: "M0,0 L0,.7 Q0,1 .5,1 Q1,1 1,.7 L1,0", V: "M0,0 L.5,1 L1,0", X: "M0,0 L1,1 M1,0 L0,1", Y: "M0,0 L.5,.5 L1,0 M.5,.5 L.5,1", Z: "M0,0 L1,0 L0,1 L1,1",
    0: O, 1: "M0,.25 L.7,0 L.7,1", 2: "M0,.25 Q0,0 .5,0 Q1,0 1,.28 Q1,.5 0,1 L1,1", 3: "M0,.15 Q.2,0 .5,0 Q1,0 1,.26 Q1,.48 .45,.48 Q1,.48 1,.74 Q1,1 .5,1 Q.2,1 0,.85", 4: "M.75,1 L.75,0 L0,.68 L1,.68", 5: "M1,0 L.1,0 L0,.45 Q.2,.38 .5,.38 Q1,.38 1,.7 Q1,1 .5,1 Q.15,1 0,.85",
    6: "M.95,.1 Q.8,0 .5,0 Q0,0 0,.5 L0,.7 Q0,1 .5,1 Q1,1 1,.7 Q1,.42 .5,.42 Q.1,.42 0,.6", 7: "M0,0 L1,0 L.35,1", 8: "M.5,.46 Q.05,.46 .05,.23 Q.05,0 .5,0 Q.95,0 .95,.23 Q.95,.46 .5,.46 Q0,.46 0,.73 Q0,1 .5,1 Q1,1 1,.73 Q1,.46 .5,.46 Z", 9: "M1,.4 Q.9,.58 .5,.58 Q0,.58 0,.3 Q0,0 .5,0 Q1,0 1,.3 L1,.5 Q1,1 .5,1 Q.2,1 .05,.9",
    "-": "M0,.55 L1,.55", "!": `M.5,0 L.5,.62 ${DOT}`, "?": `M0,.22 Q0,0 .5,0 Q1,0 1,.25 Q1,.45 .5,.55 L.5,.68 ${DOT}`, ".": DOT, ",": "M.6,.92 L.35,1.1", "'": "M.5,0 L.45,.25", "’": "M.5,0 L.45,.25", "&": "M1,1 L.2,.42 Q0,.25 .2,.08 Q.4,-.05 .6,.1 Q.75,.28 .45,.5 L.1,.72 Q0,.85 .15,.96 Q.4,1.08 .7,.85 L1,.55" };
  // widths in letter cells; a cell is never wider than 0.78 of the row's height (short words stay upright), and the stroke never
  // more than 0.42 of a cell (long words don't close up); a stroke-only mark (I, 1, punctuation) is at least a stroke wide
  const KW = { " ": 0.2, W: 1.5, M: 1.3, I: 0.3, 1: 0.6, "-": 0.7, "?": 0.8, "!": 0.3, ".": 0.3, ",": 0.3, "'": 0.3, "’": 0.3 };
  const word = (t, x, y, w, h, sw, gap) => { const k = (c) => KW[c] ?? 1, u = Math.min((w - gap * (t.length - 1)) / [...t].reduce((a, c) => a + k(c), 0), h * 0.78), s0 = Math.min(sw, u * 0.42); let o = "";
    for (const c of t) { const cw = c === " " ? u * k(c) : Math.max(u * k(c), s0); if (c !== " ") { if (!G[c]) throw new Error(`no hand-cut letter for ${c}`); const s = c === "W" ? s0 * 0.86 : c === "M" ? s0 * 0.9 : s0, dy = rnd(-5, 5), dh = rnd(-8, 4);
      o += `<path transform="rotate(${r1(rnd(-1.6, 1.6))} ${r1(x + cw / 2)} ${y + h / 2})" d="${G[c].replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, a, b) => `${r1(x + s / 2 + a * (cw - s))},${r1(y + dy + s / 2 + b * (h + dh - s))}`)}" stroke-width="${r1(s)}"/>`; } x += cw + gap; }
    return `<g fill="none" stroke="${W}" stroke-linejoin="round" stroke-linecap="round">${o}</g>`; };
  // ---- drawing shorthands ----
  const p = (d, f = "none", w = 7, s = K) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const c = (x, y, r, f = W, w = 7, s = K) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
  const e = (x, y, a, b, f = W, w = 7, s = K) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
  const box = (x, y, w, h, f = W, k = 7) => p(`M${x},${y} H${x + w} V${y + h} H${x} Z`, f, k);
  const at = (x, y, s, o, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${o}</g>`;
  const gear = (x, y, r, f, n = 8) => { let d = ""; for (let i = 0; i < n * 4; i++) { const a = ((i - 0.5) / (n * 4)) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.74; d += `${i ? "L" : "M"}${r1(x + Math.cos(a) * q)},${r1(y + Math.sin(a) * q)} `; } return p(d + "Z", f, 6) + c(x, y, r * 0.28, K, 0); };
  const string = (x, y0, y1) => p(`M${x},${y0} L${x},${y1}`, "none", 5);
  // ---- what hangs from the awning (origin: end of the string) ----
  const bananas = [[-1, W], [1, W], [0, B]].map(([k, f]) => p(k ? `M0,0 Q${k * 52},22 ${k * 50},92 Q${k * 42},112 ${k * 30},98 Q${k * 30},52 0,16 Z` : "M-13,8 Q-20,64 -8,112 Q0,122 8,112 Q20,64 13,8 Z", f, 7)).join("") + box(-10, -8, 20, 20, K);
  const bulb = box(-13, 0, 26, 24, K) + p("M-13,24 Q-42,48 -34,78 Q-22,106 0,106 Q22,106 34,78 Q42,48 13,24 Z", W) + p("M-12,82 L-6,52 L0,68 L6,52 L12,82", "none", 5, R);
  const spool = box(-32, 0, 64, 16, W) + box(-25, 16, 50, 58, B) + p("M-25,30 L25,24 M-25,44 L25,38 M-25,58 L25,52", "none", 5, W) + box(-32, 74, 64, 16, W) + p("M25,60 Q58,82 36,112 Q22,130 42,146", "none", 6, B);
  const spanner = p("M-11,0 L-11,-0 L-11,72 Q-34,84 -30,112 L-12,102 L-12,122 L12,122 L12,102 L30,112 Q34,84 11,72 L11,0 Q0,-12 -11,0 Z", W);
  const scissors = p("M-10,44 L22,128 L10,40 Z M10,44 L-22,128 L-10,40 Z", W, 6) + e(-22, 18, 17, 22, "none", 18) + e(22, 18, 17, 22, "none", 18) + e(-22, 18, 17, 22, "none", 7, W) + e(22, 18, 17, 22, "none", 7, W) + c(0, 52, 5, K, 0);
  const hammer = box(-9, 0, 18, 92, W) + p("M-36,92 L26,92 Q44,96 50,118 Q30,112 20,122 L-36,122 Z", B);
  // ---- what stands on the counter (origin: base centre) ----
  const jar = (inside, lid) => p("M-46,0 Q-52,-6 -52,-20 L-52,-96 Q-52,-112 -36,-114 L36,-114 Q52,-112 52,-96 L52,-20 Q52,-6 46,0 Z", W) + inside + box(-42, -136, 84, 22, lid) + p("M-38,-94 L-38,-50", "none", 6, B);
  const buttons = [[-24, -20, B], [4, -18, R], [30, -24, W], [-14, -48, R], [14, -50, B], [32, -62, R], [-6, -76, W]].map(([x, y, f]) => c(x, y, 13, f, 5) + c(x - 4, y, 2, K, 0) + c(x + 4, y, 2, K, 0)).join("");
  const gears = gear(-18, -28, 24, R) + gear(22, -40, 20, B) + gear(-8, -72, 18, W, 7);
  const urn = p("M-46,0 L-40,-22 L40,-22 L46,0 Z", K) + p("M58,-62 L96,-62 L96,-38 L80,-38 L80,-46 L58,-46 Z M78,-64 L78,-84 M64,-86 L92,-86", W, 7) + p("M-58,-50 Q-92,-66 -56,-104 M58,-98 Q92,-112 52,-128", "none", 9) + p("M-56,-24 L-56,-136 L56,-136 L56,-24 Z", B) + p("M-56,-48 L56,-48 M-56,-112 L56,-112", "none", 7, W) + e(0, -80, 20, 20, W, 6) + p("M0,-80 L9,-90", "none", 5, R) + p("M-60,-136 Q-40,-164 0,-164 Q40,-164 60,-136 Z", W) + c(0, -171, 8, R);
  const glass = p("M-20,0 L-27,-56 L27,-56 L20,0 Z", W, 6) + p("M-23,-36 L23,-36 L18,-4 L-18,-4 Z", R, 0);
  const tools = p("M-18,-30 L-34,-112 M2,-30 L4,-100 M14,-30 L36,-96", "none", 8) + p("M-40,-142 L-26,-146 L-20,-104 L-34,-100 Z", B, 6) + p("M-6,-98 L14,-98 L11,-134 L4,-146 L-3,-134 Z", W, 6) + e(39, -108, 11, 20, R, 6) + glass;
  // ---- the stall ----
  const AX = [118, 962], BX = [48, 1032], N = 11, y0 = 1048, y1 = 1136, lx = (a, i) => a[0] + ((a[1] - a[0]) * i) / N; let awn = "";
  for (let i = 0; i < N; i++) { const a = lx(BX, i), b = lx(BX, i + 1); awn += p(`M${lx(AX, i)},${y0} L${lx(AX, i + 1)},${y0} L${b},${y1} L${b},${y1 + 16} Q${b},${y1 + 44} ${(a + b) / 2},${y1 + 44} Q${a},${y1 + 44} ${a},${y1 + 16} L${a},${y1} Z`, i % 2 ? B : W); }
  awn += p(`M${BX[0]},${y1} L${BX[1]},${y1}`, "none", 6);
  const hang = [[176, 1206, bananas, 1.02], [304, 1206, spool, 0.95], [436, 1204, bulb, 1], [690, 1206, scissors, 1], [806, 1210, spanner, 1], [912, 1200, hammer, 0.86]].map(([x, y, o, s]) => string(x, 1150, y + 6) + at(x, y, s, o, rnd(-4, 4))).join("");
  const CY = 1462, front = [0, 1, 2, 3].map((i) => { const x = 92 + i * 224, m = x + 112, f = i % 2 ? R : B, y = 1610; return box(x, CY + 40, 224, 206, W) + p(`M${m},${y - 78} L${m + 88},${y} L${m},${y + 78} L${m - 88},${y} Z`, f) + (i % 2 ? c(m, y, 30, W) + p(`M${m - 14},${y} L${m + 14},${y} M${m},${y - 14} L${m},${y + 14}`, "none", 6) : gear(m, y, 40, W)); }).join("");
  const counter = front + box(50, CY, 980, 42, W, 8) + p(`M80,${CY + 24} L330,${CY + 20} M420,${CY + 26} L700,${CY + 22} M780,${CY + 20} L990,${CY + 24}`, "none", 4);
  const posts = [82, 974].map((x) => box(x, 1150, 26, 320, W)).join("");
  const goods = at(560, CY, 1.18, urn) + at(166, CY, 0.96, jar(buttons, R)) + at(286, CY, 0.96, jar(gears, B)) + at(404, CY, 0.92, tools) + at(664, CY, 0.72, glass) + at(740, CY, 0.95, glass) + at(804, CY, 0.95, glass) + at(900, CY, 0.96, jar(gears, R)) + [-16, 12].map((d) => p(`M${560 + d},1240 q-14,-12 0,-24 q12,-10 0,-20`, "none", 7, W)).join("");
  // ---- in front: a bench, a sleeping dog, a pair of chappals ----
  const bench = p("M176,1740 L160,1872 M210,1740 L216,1848 M640,1740 L634,1848 M676,1740 L692,1872", "none", 15) + p("M118,1706 L730,1706 L750,1744 L100,1744 Z", R, 8) + p("M150,1727 L420,1724 M500,1729 L700,1725", "none", 5, W);
  const dog = p("M276,1862 Q236,1850 240,1812 Q262,1812 268,1834 Q280,1846 312,1846 Z", W) + p("M290,1874 Q264,1786 356,1780 Q452,1774 492,1812 L508,1874 Z", W) + p("M330,1786 Q344,1826 384,1822 Q414,1816 412,1782 Z", K, 4) + p("M300,1874 Q300,1826 346,1836 Q376,1846 366,1874 Z", W) + p("M452,1838 Q446,1790 498,1788 Q536,1786 550,1816 L586,1830 Q602,1850 578,1862 L496,1868 Q456,1866 452,1838 Z", W) + p("M474,1792 Q440,1806 446,1852 Q474,1856 494,1800 Z", K, 5) + p("M516,1818 q9,10 20,2", "none", 6) + c(588, 1838, 9, K, 0) + p("M590,1852 Q570,1856 556,1850", "none", 5) + p("M470,1876 L596,1876 Q606,1866 592,1862", "none", 7);
  const zz = p("M556,1784 h16 l-16,18 h16 M590,1766 h22 l-22,24 h22", "none", 6);
  const chappal = (x, y, a) => at(x, y, 1, e(0, 0, 24, 46, W) + p("M0,-24 L-18,8 M0,-24 L18,8", "none", 9, R), a);
  // the link (IBM Plex Mono 34 px, 20.5 px a letter) runs left to right under the question; a link longer than the crow's
  // perch leaves the crow out, and the arrow starts after the link (none past 650 px, where it would only touch the sign)
  if (link.length > 30) throw new Error(`the link ${link} is too long for the stall (30 letters at most)`);
  const ax = Math.max(440, Math.round(64 + link.length * 20.5 + 26)), perch = ax <= 470;
  const crow = !perch ? "" : at(596, 1044, 1, p("M-12,0 L-16,-22 M10,0 L8,-22", "none", 6) + p("M-78,-24 L-30,-52 Q-14,-82 24,-82 Q50,-82 52,-62 L80,-54 L50,-46 Q40,-14 -8,-16 Q-36,-16 -78,-24 Z", K, 5) + c(34, -66, 5, W, 0) + p("M-34,-36 Q-8,-28 14,-44", "none", 5, W));
  const QX = 742, QY = 738, q = 7, qs = (mods.length + 8) * q, BW = 268, BH = 292, sign = p(`M${QX + 44},${QY + BH} V1052 M${QX + BW - 44},${QY + BH} V1052`, "none", 13) + p(`M${QX},${QY + 3} L${QX + BW + 2},${QY - 3} L${QX + BW - 2},${QY + BH} L${QX - 3},${QY + BH - 3} Z`, W, 9);
  const floor = `<rect x="-40" y="1674" width="1160" height="290" fill="${B}"/>`;
  const arrow = ax > 650 ? "" : p(`M${ax},984 Q${Math.min(ax + 100, 640)},880 706,884 M670,852 L710,884 L674,918`, "none", 12, W);
  const streaks = Array.from({ length: 54 }, (_, i) => { const x = i * 21 + rnd(-8, 8); return `<path d="M${r1(x)},-20 q${r1(rnd(-18, 18))},900 ${r1(rnd(-26, 26))},1720" stroke="${i % 3 ? "#d80027" : "#f5213f"}" stroke-width="${r1(rnd(3, 13))}" fill="none" opacity=".5"/>`; }).join("");
  // ---- the flat type, never roughened ----
  const j = (a) => a.join(" "), at1 = lines.length === 2 ? lines : lines.length === 4 ? [j(lines.slice(0, 2)), j(lines.slice(2))] : j(lines.slice(0, 2)).length <= j(lines.slice(1)).length ? [j(lines.slice(0, 2)), lines[2]] : [lines[0], j(lines.slice(1))];
  const sp = action.split(" "), cut = Math.ceil(sp.length / 2), say = [sp.slice(0, cut).join(" "), sp.slice(cut).join(" ")], sz = Math.min(78, Math.floor(656 / (0.46 * Math.max(...say.map((l) => l.length)))));
  const type = (t, x, y, z, a = "start", f = "Anton", fill = W) => `<text x="${x}" y="${y}" font-family="${f}" font-size="${z}" text-anchor="${a}" fill="${fill}">${t.replace(/&/g, "&amp;")}</text>`;
  const code = mods.map((row, j) => row.map((v, i) => (v ? `M${i + 4},${j + 4}h1v1h-1z` : "")).join("")).join(""), qx = QX + Math.round((BW - qs) / 2), qy = QY + 8;
  const full = `filterUnits="userSpaceOnUse" x="-20" y="-20" width="1120" height="1960" color-interpolation-filters="sRGB"`;
  const print = (id, sc, cutoff) => `<filter id="${id}" ${full}><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${sc}" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".07 .22" numOctaves="3" seed="11"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 14 0 0 0 ${cutoff}" result="f"/><feComposite in="d" in2="f" operator="out"/></filter>`;
  const svg = document.createElement("div"); svg.className = "abs";
  svg.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920" style="display:block"><defs>${print("ink", 9, -9.5)}${print("cut", 10, -9.2)}</defs>
<rect width="1080" height="1920" fill="${R}"/><g filter="url(#ink)">${streaks}</g>
<g filter="url(#cut)">${word(at1[0], 64, 296, 952, 176, 49, 9)}${word(at1[1], 64, 494, 952, 212, 38, 7)}</g>
<g filter="url(#ink)">${floor}${posts}${hang}${goods}${counter}${awn}${crow}${sign}${dog}${zz}${bench}${chappal(822, 1806, -12)}${chappal(890, 1800, 9)}${arrow}</g>
<image href="/repo/brand/logo/official/MF_Kochi_Logo_border.png" x="64" y="178" width="376"/>
${info[0] ? type(info[0], 1016, 212, 40, "end") : small ? type(small, 1016, 212, 40, "end") : ""}${info[1] ? type(info[1], 1016, 254, 29, "end") : ""}
${type(say[0], 64, 822, sz)}${type(say[1], 64, 914, sz)}${type(link, 64, 1000, 34, "start", "IBM Plex Mono")}
<rect x="${qx}" y="${qy}" width="${qs}" height="${qs}" fill="#fff"/><path transform="translate(${qx} ${qy}) scale(${q})" d="${code}" fill="#1b1b1b" shape-rendering="crispEdges"/>
<rect x="${QX + 22}" y="${QY + 236}" width="${BW - 44}" height="44" fill="${R}"/>${type("REGISTER NOW", QX + BW / 2, QY + 271, 34, "middle")}</svg>`;
  document.getElementById("poster").appendChild(svg);
  await Promise.all([...svg.querySelectorAll("image")].map((i) => { const m = new Image(); m.src = i.getAttribute("href"); return m.decode(); }));
  return { T, still, sfx, frame() {} };
}
