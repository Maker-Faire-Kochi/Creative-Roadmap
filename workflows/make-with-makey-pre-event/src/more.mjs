// The question device (Your questions) in the carousel, poster and banner, and every track in the other forms: the
// story (all but the first three devices' own), live-action frames, motion poster beats, the explainer and difference
// frames, covers and thumbnails, stickers, highlight covers and story reminders. Same kit, same QA as src/compose.mjs.
import { esc, H, bubble, signoff, sideArt, windowArt, steps, footage, LOGO_H } from "./kit.mjs";
import { artParts } from "../content/tracks.mjs";

const isMakey = (id) => /^makey/.test(id || "");
const gridDiv = (t) => (t.grid ? '<div class="grid"></div>' : "");
const col = (x, y, w, h, inner, gap = 22, style = "") => `<div class="col" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;gap:${gap}px;${style}">${inner}</div>`;
const grow = (inner = "", style = "") => `<div class="grow" style="${style}">${inner}</div>`;
const logoRow = (t, variant, h, justify = "flex-end", left = "") => `<div class="row" style="justify-content:${left ? "space-between" : justify};align-items:flex-end;flex:none;gap:30px">${left}${H.logo(variant, h)}</div>`;
const safe = (f) => ({ top: f.safe?.top ?? f.pad, bottom: f.safe?.bottom ?? f.pad });

// ── devices ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** Your questions: the paper half (question) above `y`; the page's own ground (red) is the answer half. */
const paperTop = (t, y) => `<div class="split" style="top:0;height:${y}px;background:${t.colours.paper}"></div>`;
const paperLeft = (t, x) => `<div class="split" style="top:0;bottom:0;width:${x}px;background:${t.colours.paper}"></div>`;
const Q = (t, q, o) => H.head(q, { ...o, style: `color:${t.colours.ink};${o.style || ""}` });

/** One subtitle/caption card in the track's dress, its bottom edge at `bottom` (page px from the bottom). */
function card(t, f, text, { bottom = 384, step, id = "sub", maxw = 860, size = 70, tiltOK = true } = {}) {
  const c = t.colours, d = t.device, tilt = "transform:perspective(1100px) rotateX(16deg) rotateY(9deg) rotate(-2.5deg);transform-origin:50% 100%";
  const head = (o = {}) => H.head(text, { h: Math.round(size * 2.3), max: size, min: Math.round(size * 0.55), id: `${id}-t`, hug: true, style: `width:${maxw - 80}px;text-align:center;${o.style || ""}` });
  const body = (o = {}) => H.body(text, { h: Math.round(size * 2.6), max: Math.round(size * 0.75), min: 28, id: `${id}-t`, hug: true, style: `width:${maxw - 80}px;text-align:center;${o.style || ""}` });
  const wrap = (inner, style) => `<div class="card" data-qa="card" id="${id}" style="left:${(f.w - maxw) / 2}px;width:${maxw}px;bottom:${bottom}px;${style}">${inner}</div>`;
  switch (d) {
    case "bubble": return `<div class="card" style="left:${(f.w - maxw) / 2}px;width:${maxw}px;bottom:${bottom}px">${bubble(t, text, { h: Math.round(size * 2.3), max: size, min: Math.round(size * 0.55), target: "speaker", tx: 0.5, ty: 0.5, id, style: "width:100%;text-align:center" })}</div><div id="speaker" style="position:absolute;left:470px;top:780px;width:140px;height:60px"></div>`;
    case "steps": return wrap(`<div class="row" style="gap:20px;align-items:baseline;justify-content:center;width:100%">${step ? `<div class="step" data-qa="label" id="${id}-n" data-fit="${Math.round(size * 0.6)}" data-min="20" style="height:${Math.round(size * 0.8)}px;width:${Math.round(size * 1.1)}px">${step}</div>` : ""}${H.body(text, { h: Math.round(size * 2), max: Math.round(size * 0.8), min: 28, id: `${id}-t`, hug: true, style: "flex:1;text-align:left" })}</div>`, `background:${c.ground};border:3px solid ${c.text};padding:22px 30px`);
    case "frame": return wrap(`<div class="panel" style="--cut:46px;inset:0;background:${c.frame}"></div><div class="panel" style="--cut:42px;inset:8px;background:#fff"></div><div style="position:relative">${head()}</div>`, `padding:26px 40px;${tiltOK ? tilt : ""}`);
    case "question": return wrap(head({ style: "color:#fff" }), `background:${c.ground};padding:22px 34px;${tiltOK ? tilt : ""}`);
  }
}

/** A name label over footage, in the track's dress (placeholder words, never a real person's name). */
function lowerThird(t, f, s, { bottom = 384 } = {}) {
  const c = t.colours, d = t.device, x = f.pad, w = 640;
  const nm = (o = {}) => H.head(s.name, { h: 82, max: 64, min: 36, id: "lt-name", hug: true, style: `width:${w - 60}px;${o.style || ""}` });
  const rl = (o = {}) => H.body(s.role, { h: 50, max: 34, min: 26, id: "lt-role", hug: true, style: `width:${w - 60}px;${o.style || ""}` });
  const box = (inner, style = "") => `<div class="col" data-qa="card" id="lt" style="left:${x}px;bottom:${bottom}px;width:${w}px;gap:0;${style}">${inner}</div>`;
  const stack = "display:flex;flex-direction:column;gap:14px";
  switch (d) {
    case "bubble": return box(`<div class="bubble" style="padding:22px 30px;${stack}">${nm()}${rl({ style: `color:${c.bubbleInk}` })}</div>`);
    case "steps": return box(`<div style="background:${c.ground};border:3px solid ${c.text};padding:18px 28px;${stack}">${H.label("Speaker", { h: 30, max: 24, id: "lt-l", style: `color:${c.accent}` })}${nm()}${rl()}</div>`);
    case "frame": return box(`<div class="panel" style="--cut:30px;position:relative;background:${c.frame};padding:16px 28px">${nm({ style: "color:#fff" })}</div><div style="background:#fff;padding:12px 28px">${rl()}</div>`);
    case "question": return box(`<div style="background:${c.paper};padding:16px 28px">${nm({ style: `color:${c.ink}` })}</div><div style="background:${c.ground};padding:12px 28px">${rl({ style: "color:#fff" })}</div>`);
  }
}

/** One moment over the footage, in the top band (never across the face). */
function moment(t, f, s, A) {
  const c = t.colours, d = t.device, P = f.pad, top = safe(f).top + 72, W = f.w - 2 * P, bandH = 290; // above the head (it starts at y 622)
  const band = (inner, style = "") => `<div class="row" style="position:absolute;left:${P}px;top:${top}px;width:${W}px;height:${bandH}px;gap:24px;${style}">${inner}</div>`;
  switch (d) {
    case "bubble": return band(`${grow(H.art(A(s.art), { sticker: true, ax: 0, fill: 1 }), "flex:0 0 36%")}${grow(bubble(t, s.bubble, { h: 150, max: 72, min: 40, target: "art", tx: 0.75, ty: 0.36 }), "padding-top:20px")}`);
    case "steps": return band(`<div class="grow" style="background:${c.ground};border:3px solid ${c.text};padding:18px"><div class="grid" style="background-position:0 0"></div><div class="row" style="position:relative;gap:18px;align-items:center"><div class="step" data-qa="label" id="m-n" data-fit="44" data-min="24" style="height:52px;width:80px">${s.step}</div><div class="rule" style="flex:1"></div></div>${H.tag("Illustration", 20, `right:18px;bottom:16px;color:${c.text}`, "m-tag")}<div style="position:absolute;left:18px;right:18px;top:90px;bottom:48px">${H.art(A(s.art), { ax: 0.5, ay: 0.5, fill: 0.95 })}</div></div>`, `left:${P + W * 0.38}px;width:${W * 0.62}px`);
    case "frame": return band(`<div class="grow" style="position:relative"><div class="panel" data-qa="frame" style="--cut:60px;inset:0;background:${c.frame}"></div><div class="col" style="inset:18px;position:absolute">${windowArt(t, s.art, A, { tag: 20, fill: 0.86 })}</div></div>`, `left:${P + W * 0.45}px;width:${W * 0.55}px`);
    case "question": return `<div class="card" data-qa="card" id="m-q" style="left:${P}px;top:${top}px;width:${W * 0.8}px;background:${c.paper};padding:28px 34px;transform:rotate(-2deg)">${Q(t, s.q, { h: 230, max: 110, min: 50, id: "m-q-t", hug: true, style: "width:100%" })}</div>`;
  }
}

/** The tall hero layout (1080×1920): the question device's story, every track's live opener and end card, video
 *  cover and story reminder. What it shows depends on the piece: label, callout, line, device, Makey, sign-off. */
function hero(t, f, s, A) {
  const c = t.colours, P = f.pad, { top, bottom } = safe(f), W = f.w - 2 * P, Hh = f.h - top - bottom, d = t.device;
  const L = LOGO_H[t._formId] || LOGO_H.story;
  const so = (o = {}) => (s.cta ? signoff(t, s, { maxh: !s.callout ? 250 : t._formId === "reminder" ? 230 : 176, pad: 20, ...o }) : "");
  const callout = (maxh) => (s.callout ? H.callout(t, s.callout, { maxh }) : "");
  const label = s.label ? H.label(s.label, { h: 38, max: 34 }) : "";
  const line = (s.head ? H.head(s.head, { h: 260, max: 110, min: 56, hug: true }) : "") + (s.body ? H.body(s.body, { h: 110, max: 44, min: 30, hug: true }) : "");
  switch (d) {
    case "bubble": {
      const mid = s.bubble
        ? `<div class="row grow" style="gap:24px"><div class="grow" style="flex:0 0 58%">${H.art(A(s.art), { sticker: true, ax: 0.1, fill: 1 })}</div>${grow(bubble(t, s.bubble, { h: 300, max: 80, min: 44, target: "art", tx: 0.74, ty: 0.36 }), "padding-top:30px")}</div>`
        : grow(H.art(A(s.art), { sticker: true, ax: 0.5, fill: 1 }));
      return col(P, top, W, Hh, `${callout(s.cta ? 300 : 420)}${mid}${so()}${logoRow(t, "border", L.border)}`, 28);
    }
    case "steps": {
      const mid = s.side ? sideArt(t, s, A, { tag: 22, sideShare: 0.34 }) : grow(H.art(A(s.art), { ax: 0.15, fill: 1 }));
      return `${gridDiv(t)}${col(P, top, W, Hh, `${label}${callout(s.cta ? 300 : 380)}${s.steps ? steps(s.steps, 44, 14) : ""}${mid}${so()}${logoRow(t, "long", L.long)}`, 28)}`;
    }
    case "frame": {
      if (isMakey(s.art)) {
        return `<div class="panel" data-qa="frame" style="--cut:130px;left:36px;top:36px;right:36px;bottom:36px;background:${c.frame}"></div>${col(P, top, W, Hh, `${callout(300)}${grow(H.art(A(s.art), { sticker: true, ax: 0.85, fill: 1 }))}${so({ plate: null, fg: "#fff" })}${logoRow(t, "border", L.border, "flex-start")}`, 28)}`;
      }
      const panelB = top + Math.round(Hh * (s.cta || s.head ? 0.6 : 0.78)), cut = 130;
      return `<div class="panel" data-qa="frame" style="--cut:${cut}px;left:36px;top:36px;right:36px;height:${panelB - 36}px;background:${c.frame}"></div>
      ${col(P, top, W, panelB - top - 40, `${callout(380)}${windowArt(t, s.art, A, { tag: 22 })}`, 24)}
      ${col(P, panelB + 40, W, f.h - bottom - panelB - 40, `${line}<div class="grow"></div>${so({ plate: c.frame, fg: "#fff" })}${logoRow(t, "long", L.long)}`, 24)}`;
    }
    case "question": {
      const y = top + Math.round(Hh * (s.callout && s.q ? 0.4 : 0.3));
      const ans = (s.a ? H.head(s.a, { h: 300, max: 190, min: 80, id: "ans", hug: true }) : "") + (s.body ? H.body(s.body, { h: 100, max: 40, min: 28, hug: true }) : "");
      return `${paperTop(t, y)}${col(P, top, W, y - top - 40, `${s.callout ? H.callout(t, s.callout, { maxh: s.q ? 300 : 420 }) : ""}${s.q ? Q(t, s.q, { h: 220, max: 120, min: 56, hug: true }) : ""}`, 24)}
      ${col(P, y + 40, W, f.h - bottom - y - 40, `<div class="row grow" style="gap:24px"><div class="col grow" style="position:relative;gap:24px">${ans}<div class="grow"></div>${so({ plate: null, fg: "#fff", maxh: 180 })}</div>${s.art ? grow(H.art(A(s.art), { sticker: true, ax: 0.9, fill: 1 }), `flex:0 0 ${s.cta ? 40 : 44}%;margin-bottom:8px`) : ""}</div>${logoRow(t, "border", L.border)}`, 32)}`;
    }
  }
}

// ── the carousel, poster and banner of the question device (its story is the hero above) ──────────────────────────────────────────────────
function carousel(t, f, s, A, i, n) {
  const P = f.pad, W = f.w - 2 * P, L = LOGO_H.carousel;
  const so = (o = {}) => signoff(t, s, { maxh: 290, pad: 26, ...o });
  const y = Math.round(f.h * (s.kind === "cover" ? 0.46 : 0.36));
  const topIn = (s.kind === "cover" ? H.callout(t, s.callout, { maxh: 250 }) : "") + Q(t, s.q, { h: s.kind === "cover" ? 150 : 300, max: s.kind === "cover" ? 110 : 140, min: 56, hug: true });
  const ans = s.kind === "cta" ? so({ plate: null, fg: "#fff" }) : H.head(s.a, { h: s.kind === "cover" ? 230 : 330, max: s.kind === "cover" ? 110 : 170, min: 60, id: "ans", hug: true });
  const right = grow(H.art(A(s.art), { sticker: true, ax: 0.9, fill: 1 }), "flex:0 0 40%");
  return `${paperTop(t, y)}${col(P, P, W, y - P - 30, topIn, 18, "justify-content:flex-end")}
    ${col(P, y + 40, W, f.h - P - y - 40, `${ans}<div class="row grow" style="gap:24px"><div class="col grow" style="position:relative;justify-content:space-between;align-items:flex-start">${s.body ? H.body(s.body, { h: 160, max: 38, min: 28, hug: true, style: "width:100%" }) : "<div></div>"}${H.logo("border", L.border)}</div>${right}</div>`, 24)}`;
}

function poster(t, f, s, A) {
  const c = t.colours, P = f.pad, W = f.w - 2 * P, L = LOGO_H.poster;
  const y = Math.round(f.h * 0.74);
  const qa = `<div class="col" style="position:relative;gap:0;flex:none">${s.qa.map(([q, a], k) => `<div class="col" style="position:relative;gap:14px;padding:14px 0;border-top:2px solid ${c.ink}">${Q(t, q, { h: 70, max: 52, min: 30, id: `q${k}`, hug: true })}${H.body(a, { h: 90, max: 28, min: 22, id: `a${k}`, hug: true, style: `color:${c.ink}` })}</div>`).join("")}</div>`;
  return `${paperTop(t, y)}${col(P, P, W, y - P - 24, `${H.label(s.label, { h: 34, max: 30, style: `color:${c.ink}` })}${H.callout(t, s.callout, { maxh: 360 })}${qa}<div class="grow"></div>${Q(t, s.q, { h: 90, max: 64, min: 40, id: "q-when", hug: true })}`, 18)}
    ${col(P, y + 34, W, f.h - P - y - 34, `<div class="row grow" style="gap:30px;align-items:stretch"><div class="col grow" style="position:relative;justify-content:space-between;align-items:flex-start">${signoff(t, s, { maxh: 170, plate: null, fg: "#fff" })}${H.logo("border", L.border)}</div>${grow(H.art(A(s.art), { sticker: true, ax: 0.9, fill: 1 }), "flex:0 0 30%")}</div>`, 0)}`;
}

function banner(t, f, s, A) {
  const P = f.pad, Hh = f.h - 2 * P, L = LOGO_H.banner;
  const x = Math.round(f.w * 0.5);
  return `${paperLeft(t, x)}${col(P, P, x - 2 * P, Hh, `${H.callout(t, s.callout, { maxh: 340 })}<div class="grow"></div>${Q(t, s.q, { h: 260, max: 120, min: 56, hug: true })}`, 20)}
    ${col(x + P, P, f.w - x - 2 * P, Hh, `${H.head(s.a, { h: 260, max: 140, min: 60, id: "ans", hug: true })}<div class="row grow" style="gap:30px"><div class="col grow" style="position:relative;justify-content:flex-end;align-items:flex-start;gap:28px">${signoff(t, s, { maxh: 160, plate: null, fg: "#fff" })}${H.logo("border", L.border)}</div>${grow(H.art(A(s.art), { sticker: true, ax: 0.9, fill: 1 }), "flex:0 0 38%")}</div>`, 20)}`;
}

// ── the other forms, every track ─────────────────────────────────────────────────────────────────────────────────
function live(t, f, s, A) {
  if (s.kind === "opener" || s.kind === "end") return hero(t, f, s, A);
  if (s.kind === "subtitle") return `${footage(f)}${card(t, f, s.sub, { step: s.step })}`;
  if (s.kind === "lower") return `${footage(f)}${lowerThird(t, f, s)}`;
  return `${footage(f)}${moment(t, f, s, A)}`;
}

/** Words after the first `k` are laid out but hidden (the beat's first key frame). Accent spans stay whole. */
function partial(text, k) {
  const toks = String(text).replace(/\*([^*]+)\*/g, (m) => m.replace(/ /g, "\u0001")).split(" ");
  return toks.map((w, j) => (j < k ? w : `\u0002${w}\u0003`).replace(/\u0001/g, " ")).join(" ");
}
const withHidden = (html) => html.replace(/\u0002/g, '<span class="w-off">').replace(/\u0003/g, "</span>");

function beat(t, f, s, A) {
  const c = t.colours, P = f.pad, { top, bottom } = safe(f), W = f.w - 2 * P, Hh = f.h - top - bottom, d = t.device, st = s.stage, L = LOGO_H.beat;
  const words = (s.head || "").split(" ").length, text = st === 1 ? partial(s.head || "", Math.ceil(words / 2)) : s.head;
  const headH = (o) => withHidden(H.head(text, { h: 560, max: 150, min: 60, hug: true, cls: st < 3 ? "plain" : "", ...o }));
  const vis = (on) => (on ? "" : "visibility:hidden");
  const artBox = (id, o = {}) => grow(H.art(A(id), { ax: 0.5, fill: st === 1 ? 0.8 : st === 2 ? 0.9 : 1, ...o }));
  const logo = (v) => `<div class="row" style="justify-content:flex-end;flex:none;${vis(st === 3)}">${H.logo(v, L[v])}</div>`;
  switch (d) {
    case "bubble":
      return col(P, top, W, Hh, `${withHidden(bubble(t, text, { h: 400, max: 96, min: 56, target: "art", tx: 0.5 }))}${artBox(s.art, { sticker: true, fill: st === 2 ? 0.8 : 1 })}${logo("border")}`, 70);
    case "steps":
      return `${gridDiv(t)}${col(P, top, W, Hh, `<div class="row" style="align-items:center;gap:24px;flex:none"><div class="step" data-qa="label" id="step" data-fit="80" data-min="40" style="height:90px;width:140px">${s.step}</div><div class="rule" style="flex:1"></div></div>${headH()}<div class="grow">${H.art(A(s.art), { ax: 0.5, ay: 0.4, fill: st === 1 ? 0.8 : st === 2 ? 0.9 : 1 })}${H.tag("Illustration", 22, `right:0;top:0;color:${c.text}`)}</div>${logo("long")}`, 34)}`;
    case "frame":
      return `<div class="panel" data-qa="frame" style="--cut:130px;left:36px;top:36px;right:36px;bottom:36px;background:${c.frame}"></div><div class="panel" style="--cut:118px;left:54px;top:54px;right:54px;bottom:54px;background:${c.ground}"></div>${col(P, top, W, Hh, `${headH({ max: 130 })}<div class="col grow" style="position:relative">${windowArt(t, s.art, A, { tag: 22, fill: st === 1 ? 0.8 : st === 2 ? 0.88 : 0.96 })}</div>${logo("long")}`, 34)}`;
    case "question": {
      const y = st === 1 ? f.h : top + Math.round(Hh * 0.42);
      return `${paperTop(t, y)}${col(P, top, W, Math.round(Hh * 0.42) - 40, Q(t, s.q, { h: 400, max: 150, min: 60, hug: true }), 0, "justify-content:flex-end")}
        ${col(P, top + Math.round(Hh * 0.42) + 50, W, Hh - Math.round(Hh * 0.42) - 50, `<div style="${vis(st > 1)};flex:none">${H.head(s.a, { h: 300, max: 230, min: 80, id: "ans", hug: true })}</div>${grow(H.art(A(s.art), { sticker: true, ax: 0.9, fill: 1 }), `${vis(st === 3)};margin-bottom:8px`)}<div class="row" style="justify-content:flex-end;flex:none;${vis(st > 1)}">${H.logo("border", L.border)}</div>`, 24)}`;
    }
  }
}

/** The explainer: the same crank in every track, part labels on leader lines, the ILLUSTRATION tag, a caption. */
function explainer(t, f, s, A, i, n, artParts) {
  const c = t.colours, P = f.pad, { top } = safe(f), W = f.w - 2 * P, d = t.device;
  const parts = artParts(s.art);
  const plateStyle = "background:#fff;color:#222;border:3px solid #222", leader = "#222";
  const off = { crank: [150, d === "question" ? -150 : -190], arm: [-40, 160] };
  const labels = s.labels.map(([text, part], k) => `<div class="lbl" data-qa="label" data-qa-with="art" id="lbl-${part}" data-anchor="art" data-ax="${parts[part][0]}" data-ay="${parts[part][1]}" data-dx="${off[part]?.[0] ?? 100}" data-dy="${off[part]?.[1] ?? -120}" style="font-size:40px;height:66px;line-height:60px;padding:0 20px;${plateStyle}">${d === "steps" ? `<span style="color:${c.accent}">0${k + 1}</span> ` : ""}${esc(text)}</div>`).join("");
  const leaders = `<svg class="leaders" data-leaders data-colour="${leader}"></svg>`;
  const artTop = d === "question" ? top + 500 : d === "bubble" ? top + 230 : top + 250, artH = d === "question" ? 520 : d === "bubble" ? 640 : 780;
  const artArea = `<div style="position:absolute;left:${P}px;top:${artTop}px;width:${W}px;height:${artH}px">${H.art(A(s.art), { ax: 0.5, ay: 0.5, fill: 1 })}</div>${H.tag("Illustration", 30, `right:${P}px;top:${artTop - 46}px;color:${d === "bubble" || d === "question" ? "#fff" : c.text}`)}`;
  let ground = "", cap = card(t, f, s.caption, { bottom: 384, size: 84 });
  if (d === "steps") ground = gridDiv(t);
  if (d === "frame") ground = `<div class="panel" data-qa="frame" style="--cut:130px;left:36px;top:36px;right:36px;bottom:36px;background:${c.frame}"></div><div class="panel window" style="--cut:118px;left:54px;top:54px;right:54px;bottom:54px"></div>`;
  if (d === "question") ground = `${paperTop(t, top + 360)}${col(P, top, W, 320, Q(t, s.q, { h: 300, max: 120, min: 56, hug: true }), 0, "justify-content:flex-end")}`;
  if (d === "question") cap = `<div class="card" style="left:${P}px;right:${P}px;bottom:384px">${H.head(s.caption, { h: 170, max: 72, min: 40, id: "cap", hug: true, style: "width:100%;text-align:center;color:#fff" })}</div>`;
  if (d === "bubble") cap = `<div class="row" style="position:absolute;left:${P}px;width:${W}px;bottom:${f.safe.bottom}px;height:380px;gap:24px"><div class="grow" style="flex:0 0 30%">${H.art(A("makey-3q"), { id: "mk", sticker: true, ax: 0, fill: 1 })}</div>${grow(bubble(t, s.caption, { h: 190, max: 64, min: 36, target: "mk", tx: 0.75, ty: 0.36, id: "cap" }), "padding-top:20px")}</div>`;
  return `${ground}${artArea}${leaders}${labels}${cap}`;
}

function difference(t, f, s, A) {
  const c = t.colours, P = f.pad, { top, bottom } = safe(f), W = f.w - 2 * P, Hh = f.h - top - bottom, d = t.device, L = LOGO_H.difference;
  // The duo gets the wider plate, so both pictures can draw Makey at one height.
  const pic = (side, k) => `<div class="col grow" style="position:relative;gap:14px;flex:${k ? 1.45 : 1} 1 0">${H.head(side.label, { h: 80, max: 64, min: 36, id: `lab${k}`, style: `text-align:center;${d === "question" || d === "bubble" ? "color:#fff" : ""}` })}<div class="grow" style="background:#F6F6F3;border:3px solid #222">${H.art(A(side.art), { id: `pic${k}`, ax: 0.5, ay: 0.75, fill: 0.9, same: "pair" })}</div></div>`;
  const pair = (h) => `<div class="row" style="position:relative;gap:36px;height:${h}px;flex:none">${pic(s.left, 0)}${pic(s.right, 1)}</div>`;
  const qHead = (o = {}) => H.head(s.head, { h: 340, max: 150, min: 60, id: "q", hug: true, ...o });
  if (d === "bubble")
    return col(P, top, W, Hh, `${pair(540)}<div class="row grow" style="gap:24px"><div class="grow" style="flex:0 0 38%">${H.art(A(s.art), { sticker: true, ax: 0.1, fill: 1 })}</div>${grow(bubble(t, s.head, { h: 260, max: 96, min: 48, target: "art", tx: 0.74, ty: 0.36 }), "padding-top:20px")}</div>${logoRow(t, "border", L.border)}`, 40);
  if (d === "question") {
    const y = top + 420;
    return `${paperTop(t, y)}${col(P, top, W, 380, Q(t, s.head, { h: 340, max: 150, min: 60, id: "q", hug: true }), 0, "justify-content:flex-end")}${col(P, y + 50, W, f.h - bottom - y - 50, `${pair(560)}<div class="grow"></div>${logoRow(t, "border", L.border)}`, 30)}`;
  }
  return `${gridDiv(t)}${col(P, top, W, Hh, `${pair(560)}${qHead()}<div class="grow"></div>${logoRow(t, t.logo, L[t.logo])}`, 50)}`;
}

function thumb(t, f, s, A) {
  const c = t.colours, P = f.pad, W = f.w - 2 * P, Hh = f.h - 2 * P, Wl = Math.round(W * 0.56), xr = P + Wl + 30, Wr = f.w - P - xr, d = t.device, L = LOGO_H.thumb;
  const callout = H.callout(t, s.callout, { maxh: 290 });
  const head = s.head ? H.head(s.head, { h: 150, max: 72, min: 40, hug: true }) : "";
  const left = (inner, logo = t.logo) => col(P, P, Wl, Hh, `${inner}<div class="grow"></div><div class="row" style="flex:none">${H.logo(logo, L[logo])}</div>`, 18);
  switch (d) {
    case "bubble": return `${left(`${callout}${bubble(t, s.bubble, { h: 90, max: 60, min: 36, target: "art", tx: 0.3, ty: 0.3, style: "align-self:flex-start" })}`, "border")}${col(xr, P - 20, Wr, Hh + 20, grow(H.art(A(s.art), { sticker: true, ax: 0.5, fill: 1 })), 0)}`;
    case "steps": return `${gridDiv(t)}${left(`${callout}${head}`, "long")}${col(xr, P, Wr, Hh, sideArt(t, s, A, { tag: 16, sideShare: 0.42, fill: 0.95 }), 0)}`;
    case "frame": {
      const xf = Math.round(f.w * 0.5);
      return `<div class="panel" data-qa="frame" style="--cut:80px;left:24px;top:24px;width:${xf - 24}px;bottom:24px;background:${c.frame}"></div>${col(P, P, xf - 2 * P + 10, Hh, `${H.callout(t, s.callout, { maxh: 300 })}<div class="grow"></div><div class="row" style="flex:none">${H.logo("border", L.border)}</div>`, 18)}${col(xf + 30, P, f.w - xf - 30 - P, Hh, `${H.head(s.head, { h: 140, max: 56, min: 34, hug: true })}${windowArt(t, s.art, A, { tag: 16, fill: 0.86 })}`, 14)}`;
    }
    case "question": {
      const x = Math.round(f.w * 0.52);
      return `${paperLeft(t, x)}${col(P, P, x - 2 * P, Hh, `${H.callout(t, s.callout, { maxh: 250 })}<div class="grow"></div>${Q(t, s.q, { h: 170, max: 76, min: 40, hug: true })}`, 14)}${col(x + 40, P, f.w - x - 40 - P, Hh, `${H.head(s.a, { h: 170, max: 130, min: 60, id: "ans", hug: true })}<div class="row grow" style="gap:40px"><div class="col" style="position:relative;justify-content:flex-end;flex:none">${H.logo("border", L.border)}</div>${grow(H.art(A(s.art), { sticker: true, ax: 0.7, fill: 1 }))}</div>`, 10)}`;
    }
  }
}

function sticker(t, f, s, A) {
  const c = t.colours, d = t.device, P = f.pad, W = f.w - 2 * P;
  const cut = (inner, style) => `<div class="diecut" style="position:absolute;${style}">${inner}</div>`;
  const callout = (fg, maxh = 330, w) => H.callout(t, s.callout, { maxh, fg, width: w });
  switch (d) {
    case "bubble": return `${cut(`<div class="bubble" data-qa="bubble" id="bubble" style="padding:50px 56px;border-radius:60px">${callout(c.ground, 380, 680)}<svg style="position:absolute;left:80px;bottom:-110px;overflow:visible" width="10" height="10"><path d="M0 -6 L-30 110 L140 -6" fill="#fff" stroke="#222" stroke-width="3" stroke-linejoin="round"/></svg></div>`, `left:${P + 70}px;top:220px`)}`;
    case "steps": return cut(`<div style="position:relative;background:${c.ground};border:3px solid ${c.text};padding:56px 60px 60px;width:${W - 140}px"><div class="grid" style="background-position:0 0"></div><div class="col" style="position:relative;gap:24px">${H.label("Free · Online · Four weeks", { h: 40, max: 34 })}${callout(c.studio, 360)}</div></div>`, `left:${P + 70}px;top:210px`);
    case "frame": return cut(`<div class="panel" data-qa="frame" style="--cut:120px;position:relative;background:${c.frame};padding:70px 70px 60px;width:${W - 120}px">${callout("#fff", 380)}</div>`, `left:${P + 60}px;top:230px`);
    case "question": return cut(`<div class="col" style="position:relative;align-items:center"><div style="width:380px;height:380px;border-radius:50%;background:${c.ground};display:flex;align-items:center;justify-content:center">${H.head("?", { h: 300, max: 280, min: 100, id: "st-q", style: "color:#fff;text-align:center;width:200px" })}</div><div style="background:${c.paper};padding:36px 50px;width:${W - 180}px;margin-top:24px">${callout(c.studio, 260)}</div></div>`, `left:${P + 90}px;top:80px`);
  }
}

function highlight(t, f, s, A) {
  const c = t.colours, d = t.device, box = (inner, w, h, style = "") => `<div style="position:absolute;left:${(f.w - w) / 2}px;top:${(f.h - h) / 2}px;width:${w}px;height:${h}px;${style}">${inner}</div>`;
  switch (d) {
    case "bubble": case "steps": {
      // Head and chest fill the circle the app shows (the art is clipped by it, as the app will clip it).
      const R = f.circle.r;
      return `${gridDiv(t)}<div data-clip style="position:absolute;left:${f.circle.cx - R}px;top:${f.circle.cy - R}px;width:${2 * R}px;height:${2 * R}px;border-radius:50%;overflow:hidden"><div style="position:absolute;left:0;right:0;top:11%;height:100%">${H.art(A(s.art), { sticker: d === "bubble", ax: 0.5, ay: 0, fill: 1.3 })}</div></div>`;
    }
    case "frame": return box(`<div class="window" style="position:absolute;inset:0"></div>${H.art(A(s.art), { ax: 0.5, ay: 0.5, fill: 0.84 })}`, 580, 580);
    case "question": return box(H.head("?", { h: 760, max: 720, min: 200, id: "hl-q", style: `color:${c.ground};text-align:center;width:100%` }), 600, 760, "");
  }
}

export const FORMS = {
  carousel, poster, banner, story: hero, live, beat, cover: hero, reminder: hero, thumb, sticker, highlight, difference,
  explainer: (t, f, s, A, i, n) => explainer(t, f, s, A, i, n, artParts),
};
