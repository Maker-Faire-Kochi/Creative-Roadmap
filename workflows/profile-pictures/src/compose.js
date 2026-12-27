// A profile picture (1080 square, seen in a circle). In the fusion look (its DESIGN.md § 4, cut down for a small circle): ground,
// dots, burst, Makey, few sparkles. In the General look (a plain ground, `outline: false`, or a colour for a plain edge): Makey and the whole official lockup.
import { layoutTreatment, appendTreatmentArtwork } from "/studio/src/treatment.js";
import { drawPosterScene } from "/studio/src/scene.js";
import { canvas, load, starPath } from "/src/kit.js";
import { rng, paintSVG } from "/src/paint.js";
const C = { ind: "#3a3b9f", sky: "#9fd5f4", red: "#ea002a", yel: "#fdc902", ink: "#141414", cyan: "#00aeef" };
export async function compose(s, mks) {
  const W = 1080, H = 1080, r = rng(s.seed), R = (a, b) => a + (b - a) * r(), [FX, FY] = s.centre;
  document.head.insertAdjacentHTML("beforeend", `<style>*{box-sizing:border-box;margin:0}.abs{position:absolute}</style>`);
  const P = document.createElement("div"); P.id = "poster"; P.style.cssText = `position:relative;overflow:hidden;width:${W}px;height:${H}px;background:${s.ground || C.ind}`; document.body.appendChild(P);
  const svg = (x) => P.insertAdjacentHTML("beforeend", `<svg class="abs" style="left:0;top:0" width="${W}" height="${H}">${x}</svg>`);
  let g = `<defs><pattern id="fb" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="${C.yel}"/><circle cx="11" cy="11" r="4.6" fill="#f39200"/></pattern></defs>`;
  if (!s.ground) { P.insertAdjacentHTML("beforeend", `<div class="abs" style="left:0;top:0">${paintSVG(W, H, s.seed, { mode: "plate", ground: C.ind })}</div>`);
    for (let v = -W; v < W * 1.6; v += 28) for (let u = -W; u < W * 1.6; u += 28) { const x = u * Math.cos(.26) - v * Math.sin(.26), y = u * Math.sin(.26) + v * Math.cos(.26); if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue; const t = Math.min(1, Math.hypot(x - FX, y - FY) / 760) * .9; g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(14 * Math.sqrt(t)).toFixed(2)}" fill="#2a2b86"/>`; } }
  if (s.burst) { let b = ""; const n = s.points || 26; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + R(-.05, .05), q = s.burst * (i % 2 ? R(.68, .75) : R(.94, 1.1)); b += `${i ? "L" : "M"}${FX + Math.cos(a) * q},${FY + Math.sin(a) * q}`; } g += `<path d="${b}Z" fill="url(#fb)" stroke="${C.ink}" stroke-width="10" stroke-linejoin="round"/>`; }
  if (s.star) g += `<path d="${starPath(FX, FY, s.star, 0)}" fill="${C.yel}" stroke="${C.ink}" stroke-width="9" stroke-linejoin="round"/>`;
  if (s.fill) g += `<rect width="${W}" height="${H}" fill="url(#fb)"/>`;
  svg(g);
  if (s.logo) { const [file, x, y, w] = s.logo, im = await load(file); im.className = "abs"; im.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${im.height / im.width * w}px`; P.appendChild(im); }
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute"><filter id="brushF" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.07" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  for (const [i, a] of s.actors.entries()) { const A = mks[i].anchors, img = await load(mks[i].src), bi = await load(A.body), an = a.ring ? A.ground : A.head, k = a.ring ? a.bodyH / (A.ground[1] - A.top[1]) : a.HR / A.head[2];
    const th = a.ring ? a.ring[0] : a.rot || 0, t = th * Math.PI / 180, at = a.ring ? [FX + Math.sin(t) * a.ring[1], FY - Math.cos(t) * a.ring[1]] : a.head;
    const put = (g2, im, dx = 0, dy = 0) => { g2.save(); if (s.clip) { g2.beginPath(); g2.rect(0, 0, W, s.clip); g2.clip(); } g2.translate(at[0] + dx, at[1] + dy); g2.rotate(t); g2.drawImage(im, -an[0] * k, -an[1] * k, im.width * k, im.height * k); g2.restore(); };
    if (s.outline !== false) { const ow = a.ow || Math.min(30, Math.max(18, a.HR * .1)), l0 = R(0, 6), l1 = R(0, 6), [oc, og] = canvas(W, H); for (let q = 0; q < Math.PI * 2; q += Math.PI / 36) { const w = ow * (s.outline ? 1 : 1 + .3 * Math.sin(q * 3 + l0) + .16 * Math.sin(q * 7 + l1)); put(og, bi, Math.cos(q) * w, Math.sin(q) * w); }
      og.globalCompositeOperation = "source-in"; og.fillStyle = s.outline || C.sky; og.fillRect(0, 0, W, H); if (!s.outline) oc.style.filter = "url(#brushF)"; P.appendChild(oc); }
    const [c, cg] = canvas(W, H); cg.imageSmoothingQuality = "high"; put(cg, img); P.appendChild(c); }
  // words: one rect for a stacked block, or lines: [[text, rect], ...] set one by one from the same left edge
  for (const [text, rect4] of s.lines || (s.words ? [[s.words, s.rect]] : [])) { const [x, y, w, h] = rect4, rect = { x, y, w, h };
    for (const [col, dx, dy] of s.plates || [[C.ink, 12, 12], ["#fff", 0, 0]]) { const [c, cg] = canvas(W, H), L = layoutTreatment(text, rect, "air", 0, 1, { font: "original", layout: "stack", contrast: 0, variation: 0, pressure: .42 }, "smooth"), sc = { width: W, height: H, background: "rgba(0,0,0,0)", ops: [] };
      appendTreatmentArtwork(sc, L, { fg: col, bg: s.ground || C.ind }, rect); drawPosterScene(cg, sc); c.style.transformOrigin = s.lines ? `${x}px ${y + h / 2}px` : `${x + w / 2}px ${y + h / 2}px`; c.style.transform = `translate(${dx}px,${dy}px) skewX(-7deg)`; P.appendChild(c); } }
  svg((s.sparkles || []).map(([a, e, q], i) => `<path d="M${a},${e - q} Q${a + q * .16},${e - q * .16} ${a + q},${e} Q${a + q * .16},${e + q * .16} ${a},${e + q} Q${a - q * .16},${e + q * .16} ${a - q},${e} Q${a - q * .16},${e - q * .16} ${a},${e - q}Z" fill="${i % 2 ? "#fff" : C.yel}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/>`).join(""));
}
