// One 8-bit poster in the page: a world, Makey (or Evil Makey) on its ground, the words, the QR in the kit's window, the
// official lockup. The same function draws the still (t = null) and every frame of the motion story, so they can't differ.
//   title: true      the kit's own MAKE WITH MAKEY title, large; else `headline` lines in Jersey 10 under a small title
//   kicker, action   a yellow label over the headline; the words on the QR window's bar
import { page, piece, type, motion, turnOf, evil, marks, fonts, mk, CELL, NAVY, WHITE, YEL } from "./px.js";
import { loadWorld, DARK } from "./worlds.js";
export const T = 8, FPS = 30, BEATS = { run: [0, 1.2], head: 1.35, kicker: 1.9, window: 2.3, qr: 2.6, url: 2.95, logo: 1.35 };
const RATE = 12.5, clamp = (v) => Math.max(0, Math.min(1, v));
const img = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };

export async function setup(o, { fmt, dpr, qr, VC }) {
  await fonts(); const W = 1080, H = fmt === "story" ? 1920 : 1350, st = fmt === "story", P = page(W, H, dpr), { g } = P;
  const world = await loadWorld(o.world, o.villain ? VC.world : null), win = await piece("3-Blank-versions/Window-blank"), logo = await img("/repo/brand/logo/official/MF_Kochi_Logo_border.png");
  const dark = (o.villain && VC.world && VC.night) || NAVY; // the bar and the letters' shadow: navy, or the villain's own dark
  const full = await type("Title-for-dark-backgrounds"), title = mk(full.width, 77); title.getContext("2d").drawImage(full, 0, 0); const tagline = await type("Tagline-white");
  const dir = o.dir || "Front-right"; // three-quarter by default, towards the QR and into the page (README, "The angle")
  let act = await motion(o.motion || "Wave", dir), run = await motion("Run", "Right"); if (DARK.includes(o.world)) [act, run] = [act, run].map((a) => a.map((f) => marks(f, YEL))); if (o.villain) { act = act.map((f) => evil(f, VC, { turn: turnOf(dir), ...(o.villain === true ? {} : o.villain) })); run = act; }
  const top = st ? 260 : 56, ground = st ? 129 : 104, base = ground + 19, QW = 33, QH = 49, modules = qr ? qr.length + 8 : 0, qpx = qr ? Math.floor(300 / modules) * modules : 0;
  const rows = (dy0, dy1, k, f) => { const n = Math.round((dy1 - dy0) / 20) + 1, r = Math.ceil(clamp(k) * n); if (r <= 0) return; g.save(); g.beginPath(); g.rect(0, dy0 - 10, W, r * 20); g.clip(); f(); g.restore(); }; // builds downwards, 2 cells at a time

  return { P, W, H, frame(t) {
    const S = t === null, at = (b, d = 0.4) => (S ? 1 : clamp((t - b) / d)), on = (b) => S || t >= b, now = S ? 3.2 : t; g.clearRect(0, 0, W, H);
    // the words' place first: the world needs to know how low they reach
    const lw = st ? 330 : 290, lh = (lw * logo.height) / logo.width; let y = top, end;
    const big = o.title, tu = big ? 5 : 2.5, tw = title.width * tu, th = title.height * tu;
    const bar = !big, hy0 = top + (bar ? th + 40 : lh + 44);
    const lines = big ? [] : o.headline, u = big ? 0 : P.fit(lines, "Jersey", W - 120 - 15, 12.5), lineH = 13 * u, kh = o.kicker && !big ? 66 : 0;
    end = big ? hy0 + th + 20 + 50 : hy0 + kh + lines.length * lineH;
    const { feet } = world(P, { y: ground, t: now, low: Math.ceil(end / CELL), top: top / CELL, side: o.side });
    // Makey: he runs in, then plays his motion where he stands
    const cx = o.x ?? (qr ? 30 : 54), k = o.k || 1, m = o.villain || S ? 1 : clamp((t - BEATS.run[0]) / (BEATS.run[1] - BEATS.run[0]));
    if (m < 1) P.actor(run[Math.floor(t / 0.06) % run.length], Math.round(-30 + (cx + 30) * m), feet, { k }); else { const i = S ? o.still ?? 0 : Math.floor((t - BEATS.run[1]) * RATE); P.actor(act[((i % act.length) + act.length) % act.length], cx, feet, { k }); }
    // the top row: title (small) left, the official lockup right, never touched by anything
    if (on(BEATS.logo)) g.imageSmoothingEnabled = true, g.imageSmoothingQuality = "high", g.drawImage(logo, big ? 60 : W - 60 - lw, top, lw, lh), g.imageSmoothingEnabled = false;
    if (bar && on(0)) g.drawImage(title, 60, top, tw, th);
    if (big) { rows(hy0, hy0 + th + 80, at(BEATS.head, 0.6), () => { g.drawImage(title, Math.round((W - tw) / 2 / 5) * 5, hy0, tw, th); g.drawImage(tagline, Math.round((W - tagline.width * tu) / 2 / 5) * 5, hy0 + th + 20, tagline.width * tu, tagline.height * tu); }); }
    else { y = hy0; if (kh) { if (on(BEATS.kicker)) P.tag(o.kicker, 65, y, 2.5); y += kh + 24; } rows(y, y + lines.length * lineH, at(BEATS.head, 0.6), () => lines.forEach((l, i) => P.text(l, 60, y + i * lineH, u, { drop: 1, dropCol: dark, col: i === lines.length - 1 ? YEL : WHITE }))); }
    // the window: opens a cell-row at a time, the QR is wiped in; its white quiet zone is part of it
    if (qr && on(BEATS.window)) { const hh = Math.max(18, Math.round(QH * at(BEATS.window, 0.25))), x = P.w - QW - 6, wy = base - QH; P.window(win, x, wy, QW, hh); if (hh < QH) return; P.text(o.action, (x + QW / 2) * CELL, wy * CELL + 137, 2.5, { font: "PlexPx", col: NAVY, align: "center" });
      const qx = x * CELL + Math.round((QW * CELL - qpx) / 2), qy = wy * CELL + 178, s = qpx / modules, r = Math.round(modules * at(BEATS.qr, 0.35)); if (on(BEATS.qr)) { g.fillStyle = WHITE; g.fillRect(qx, qy, qpx, r * s); g.fillStyle = NAVY; qr.forEach((row, j) => { if (j + 4 < r) row.forEach((d, i) => d && g.fillRect(qx + (i + 4) * s, qy + (j + 4) * s, s, s)); }); } }
    if (o.urlShown && on(BEATS.url)) { const uy = (base + 1) * CELL; g.fillStyle = dark; g.fillRect(0, uy, W, st ? 80 : H - uy); P.text(o.urlShown, W / 2, uy + (st ? 26 : 42), 2.5, { font: "PlexPx", align: "center" }); }
    return { end: end / CELL, u };
  } };
}
