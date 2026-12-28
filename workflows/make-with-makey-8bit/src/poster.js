// One 8-bit poster in the page: a world, Makey on its ground, the words, the QR on a plain white card, the official
// lockup. The same function draws the still (t = null) and every frame of the motion story, so they can't differ.
// The layout is the user's own Week 2 picture (2026-12-27): two white plates on top (MAKE WITH MAKEY, TinkerSpace), the
// kicker, the outlined headline, the action on a yellow label, Makey large in the middle, the QR card on the horizon at
// his fingertip, the lockup at the bottom left just above the footer (user, 2026-12-28), the URL in white on the full-width navy footer bar (kept from the first design at the user's request). Small text is the real IBM Plex Mono SemiBold, never a pixel font.
//   title: true      the kit's own MAKE WITH MAKEY title, large, under the tagline; else `headline` lines in Jersey 10
//   kicker, action   the line over the headline; the yellow label
//   motion, still    the kit's motion and the frame the picture uses; loop: [a, b] the frames he stays in once he gets there
import { page, type, motion, marks, fonts, CELL, NAVY, WHITE, YEL } from "./px.js";
import { loadWorld, WORLDS, DARK } from "./worlds.js";
export const T = 8, FPS = 30, BEATS = { run: [0, 1.2], plates: 1.2, kicker: 1.35, head: 1.5, tag: 2.1, card: 2.3, qr: 2.4, url: 2.9 };
export const RATE = 12.5, M = 50; // Makey's frames a second; the page margin, px
const clamp = (v) => Math.max(0, Math.min(1, v));
const img = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };

export async function setup(o, { fmt, dpr, qr }) {
  await fonts(); const W = 1080, H = fmt === "story" ? 1920 : 1350, st = fmt === "story", P = page(W, H, dpr), { g } = P, big = !!o.title;
  const world = await loadWorld(o.world, null, o.look?.[fmt]), { ink } = WORLDS[o.world], logo = await img("/repo/brand/logo/official/MF_Kochi_Logo_border.png"), partner = await img("/repo/brand/logo/partners/tinkerspace-by-tinkerhub-black.png");
  const title = await type("1-Make-with-Makey/Poster-title-yellow"), plate = await type("1-Make-with-Makey/Wordmark-one-line-on-white", 8); // the kit's white plate, 164 × 28 of its pixels
  const dir = o.dir || "Front-right"; // three-quarter by default, towards the QR and into the page (README, "The angle")
  let act = await motion(o.motion || "Wave", dir), run = await motion("Run", "Right"); if (DARK.includes(o.world)) [act, run] = [act, run].map((a) => a.map((f) => marks(f, YEL)));
  const top = st ? 260 : M, ground = st ? 141 : 111, feet = ground + 2, k = o.k || (st ? 1.4 : 1.18), cx = o.x?.[fmt] ?? (st ? 35 : 48);
  const s = st ? 6 : 5, card = qr ? (qr.length + 8) * s : 0, cardX = W - M - card, cardY = ground * CELL - card; // s: px per module
  const PH = 70, lw = (PH * logo.width) / logo.height, small = 55, tagS = 55; // the kit's own Week 2 sizes; tagBeside: the label stands beside the headline's last line
  const ph = 52, pw = (ph * partner.width) / partner.height; // TinkerSpace: black on a white plate at the top right, the size of the lockup
  const kicker = big ? o.tagline : o.kicker, kickS = small, half = big && o.tagline ? o.tagline.split(" · ") : null, kickL = half ? [half.slice(0, Math.ceil(half.length / 2)), half.slice(Math.ceil(half.length / 2))].map((l) => l.join(" · ")).filter(Boolean) : [kicker], kickY = top + PH + 55, headY = kickY + (big ? 54 : 41 + 34), tu = 4, u = big ? 0 : P.fit(o.headline, "Jersey", W - M * 2 - 15, 12.5), lineH = 12 * u;
  const headEnd = big ? headY + 77 * tu : headY + (o.headline.length - 1) * lineH + 10 * u, beside = o.tagBeside && !big, lineY = headEnd + 42, tagY = beside ? headEnd - 5 * u - 38 : headEnd + (big ? 12 : 28), end = beside ? lineY + (o.line ? 40 : 0) : tagY + 75, footY = st ? 1530 : 1240, footH = st ? 80 : H - footY, logoY = (o.urlShown ? footY - 14 : H - M) - PH; // the lockup: bottom left, just above the footer bar
  const rows = (y0, y1, f, draw) => { const n = Math.ceil((y1 - y0) / 20), r = Math.ceil(clamp(f) * n); if (r <= 0) return; g.save(); g.beginPath(); g.rect(0, y0, W, r * 20); g.clip(); draw(); g.restore(); }; // builds downwards, 2 cells at a time
  const pose = (i) => { const [a, b] = o.loop || [0, act.length - 1]; return act[i <= b ? i : a + ((i - a) % (b - a + 1))]; };

  return { P, W, H, ground, feet, cx, k,
    /** actor: false leaves Makey out (the reel draws him itself while he crosses over) */
    frame(t, { actor = true } = {}) {
      const S = t === null, at = (b, d = 0.4) => (S ? 1 : clamp((t - b) / d)), on = (b) => S || t >= b, now = S ? 3.2 : t; g.clearRect(0, 0, W, H);
      world(P, { y: ground, t: now, low: Math.ceil(end / CELL), head: Math.round(headY / CELL), top: top / CELL, st });
      // the words
      if (on(BEATS.plates)) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.fillStyle = WHITE; g.fillRect(W - M - lw, top, lw, PH); g.drawImage(partner, W - M - lw + (lw - pw) / 2, top + (PH - ph) / 2, pw, ph);
        g.imageSmoothingEnabled = false; if (!big) g.drawImage(plate, M, top, plate.width * 2.5, PH); }
      if (kicker && on(BEATS.kicker)) kickL.forEach((l, i) => P.plex(l, M, kickY - (big ? 21 : 0) - (kickL.length - 1 - i) * 70, kickS, { col: ink }));
      if (big) rows(headY, headEnd + 20, at(BEATS.head, 0.6), () => g.drawImage(title, 0, 0, 177, 77, M, headY, 177 * tu, 77 * tu));
      else rows(headY - 10, headEnd + 20, at(BEATS.head, 0.6), () => o.headline.forEach((l, i) => P.text(l, M, headY + i * lineH, u, { outline: NAVY, col: i === o.headline.length - 1 ? YEL : WHITE })));
      if (o.action && on(BEATS.tag)) P.tag(o.action, beside ? M + P.width(o.headline.at(-1), "Jersey", u) + 45 : M, tagY, tagS);
      if (o.line && on(BEATS.tag)) P.plex(o.line, M, lineY, 40, { col: ink }); // one plain line under the headline (with `tagBeside`)
      if (o.urlShown && on(BEATS.url)) { g.fillStyle = NAVY; g.fillRect(0, footY, W, footH); P.plex(o.urlShown, W / 2, footY + (footH - 27) / 2, 38, { col: WHITE, align: "center" }); } // the footer bar
      if (on(BEATS.url)) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(logo, M, logoY, lw, PH); g.imageSmoothingEnabled = false; } // the lockup comes with the footer, once Makey has walked past its place
      // the QR card stands on the horizon; it drops open a row at a time, and its white border is the quiet zone
      if (qr && on(BEATS.card)) { const open = Math.max(s * 4, Math.round((card * at(BEATS.card, 0.25)) / 10) * 10), r = Math.round((qr.length + 8) * at(BEATS.qr, 0.35)); g.fillStyle = WHITE; g.fillRect(cardX, cardY, card, Math.min(card, open)); g.fillStyle = NAVY; if (on(BEATS.qr)) qr.forEach((row, j) => { if (j + 4 < r) row.forEach((d, i) => d && g.fillRect(cardX + (i + 4) * s, cardY + (j + 4) * s, s, s)); }); }
      // Makey: he runs in, then plays his motion where he stands
      const m = S ? 1 : clamp((t - BEATS.run[0]) / (BEATS.run[1] - BEATS.run[0]));
      if (!actor) return; if (m < 1) P.actor(run[Math.floor(t / 0.06) % run.length], Math.round(-40 + (cx + 40) * m), feet, { k }); else P.actor(S ? act[o.still ?? 0] : pose(Math.floor((t - BEATS.run[1]) * RATE)), cx, feet, { k });
    } };
}
