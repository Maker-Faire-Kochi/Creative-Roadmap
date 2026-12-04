// Writes one piece of one form as an HTML page from a track (content/tracks.mjs). Layout is plain CSS;
// src/browser.mjs letters the Studio Sans canvases, fits text, places the art and routes, and runs QA.
//
// The eight tracks share one skeleton per form and differ by their device (TRACKS.md):
//   bubble    Makey says hi: Makey speaks in a white speech bubble; white sticker edge on the red ground
//   steps     Show your work: paper with a hairline grid, numbered steps, labelled beam-kit diagrams, Makey in the margin
//   plates    Make some noise: Dela Gothic One with the accent word knocked out on a blue plate, the Makey duo
//   frame     Problem first: a red clipped-corner frame holds the Studio letters; everyday objects in paper windows
//   slots     The drop: four sealed blue tiles, 01–04, on yellow; one Makey looking up at them
//   fields    The notice: a ruled form (WHAT, WHO, HOW, WHERE, WHEN) on paper; Makey as a round seal
//   question  Your questions: split in two, the question on paper above, the answer white on red below
//   route     Desk to faire: a cyan route from a desk to the faire's tent, Makey somewhere along it
// The carousel, story, poster and banner of the first four devices are below; the other devices and the other forms
// are in src/more.mjs.
import { esc, H, bubble, signoff, sideArt, windowArt, steps, css, LOGO_H } from "./kit.mjs";
import * as more from "./more.mjs";
export { rules } from "./kit.mjs";

const NEW = new Set(["slots", "fields", "question", "route"]);
function carousel(t, f, s, A, i, n) {
  const P = f.pad, W = f.w - 2 * P, c = t.colours, logoH = LOGO_H.carousel[t.logo];
  if (t.frame) return framedCarousel(t, f, s, A, i, n);
  const foot = (left = "<div></div>") => `<div class="row" style="align-items:flex-end;justify-content:space-between;gap:40px;flex:none">${left}${H.logo(t.logo, logoH)}</div>`;
  let inner = "";
  if (s.kind === "cover") {
    let stage;
    if (t.bubble) stage = `<div class="row grow" style="gap:30px"><div class="grow" style="flex:0 0 50%">${H.art(A(s.art), { sticker: true, ax: 0.2, fill: 1 })}</div><div class="grow" style="padding-top:150px">${bubble(t, s.bubble, { h: 190, max: 96, target: "art", tx: 0.74, ty: 0.36 })}</div></div>`;
    else if (s.side) stage = sideArt(t, s, A);
    else stage = `<div class="grow" style="margin-bottom:26px">${H.art(A(s.art), { fill: 1 })}</div>`;
    inner = `${s.label ? H.label(s.label, { h: 36, max: 32 }) : ""}${H.callout(t, s.callout, { maxh: f.h * 0.4 })}${t.plates ? H.body(s.body, { h: 60, max: 42, min: 30, hug: true }) : ""}${stage}${foot(t.plates ? "<div></div>" : H.body(s.body, { h: 104, max: 38, min: 26, style: "flex:1" }))}`;
  } else if (s.kind === "point") {
    if (t.bubble) {
      // Makey under the bubble; he switches sides on a slide that asks for it (makeyRight), never mirrored.
      const makey = `<div class="grow" style="flex:0 0 46%">${H.art(A(s.art), { sticker: true, ax: s.makeyRight ? 0.8 : 0.2, fill: 0.98 })}</div>`;
      const side = `<div class="col" style="position:relative;flex:1;justify-content:space-between;align-items:${s.makeyRight ? "flex-start" : "flex-end"}">${H.body(s.body, { h: 210, max: 40, min: 28, style: "width:100%" })}${H.logo(t.logo, logoH)}</div>`;
      inner = `${bubble(t, s.bubble, { h: 440, max: 140, min: 60, target: "art", tx: 0.55 })}<div class="row grow" style="gap:36px;margin-top:64px">${s.makeyRight ? side + makey : makey + side}</div>`;
    } else {
      const step = t.steps && s.step ? `<div class="row" style="align-items:center;gap:24px;flex:none"><div class="step" data-qa="label" id="step" data-fit="64" data-min="40" style="height:70px;width:110px">${s.step}</div><div class="rule" style="flex:1"></div></div>` : "";
      const art = s.art ? `<div class="grow" style="margin-top:12px;margin-bottom:${t.plates ? 26 : 0}px">${H.art(A(s.art), { fill: t.plates ? 1 : 0.86, ax: 0.5, ay: t.plates ? 1 : 0.85, sticker: t.makeyEdge })}${t.tagArt ? H.tag("Illustration", 20, `right:0;top:0;color:${c.text}`) : ""}</div>` : `<div class="grow"></div>`;
      const bodySize = t.plates ? { max: 44, min: 32 } : { max: 40, min: 28 };
      inner = `${step}${H.head(s.head, { h: s.art ? 380 : 560, max: 170, min: 60, style: "margin-top:16px", hug: true })}${H.body(s.body, { h: 124, ...bodySize, style: "margin-top:16px", hug: true })}${art}${foot()}`;
    }
  } else { // cta
    inner = `${signoff(t, s, { maxh: 280, pad: 28 })}${H.body(s.body, { h: 120, max: 40, min: 28, style: "margin-top:28px", hug: true })}<div class="grow" style="margin-bottom:12px">${H.art(A(s.art), { sticker: t.makeyEdge, ax: t.steps ? 0.08 : 0.5, fill: 1 })}</div>${foot()}`;
  }
  return `${t.grid ? '<div class="grid"></div>' : ""}<div class="col" style="left:${P}px;top:${P}px;width:${W}px;height:${f.h - 2 * P}px;gap:22px">${inner}</div>`;
}

/** Problem first: a clipped-corner frame inset from the edge, red and filled on the cover and sign-off (the media
 *  team's frame), a heavy red outline on the points. */
function framedCarousel(t, f, s, A, i, n) {
  const c = t.colours, M = 36, P = f.pad, cut = 120, W = f.w - 2 * P, B = 18;
  const filled = s.kind !== "point";
  const panel = `<div class="panel" data-qa="frame" style="--cut:${cut}px;left:${M}px;top:${M}px;right:${M}px;bottom:${M}px;background:${c.frame}"></div>${filled ? "" : `<div class="panel" style="--cut:${cut - 7}px;left:${M + B}px;top:${M + B}px;right:${M + B}px;bottom:${M + B}px;background:${c.ground}"></div>`}`;
  const logoH = LOGO_H.carousel;
  let inner;
  if (s.kind === "cover") {
    inner = `${H.callout(t, s.callout, { maxh: f.h * 0.34, width: W - cut * 0.6 })}${windowArt(t, s.art, A, { tag: 20, style: "margin-top:8px", fill: 0.84 })}<div class="row" style="align-items:flex-end;justify-content:space-between;gap:40px;flex:none">${H.body(s.body, { h: 100, max: 34, min: 26, style: "flex:1;color:#FFFFFF" })}${H.logo("border", logoH.border)}</div>`;
  } else if (s.kind === "point") {
    inner = `${H.head(s.head, { h: 400, max: 170, min: 60, style: `margin-top:20px;width:${W - cut * 0.55}px`, hug: true })}${H.body(s.body, { h: 110, max: 38, min: 28, style: "margin-top:6px", hug: true })}${s.art ? windowArt(t, s.art, A, { style: "margin-top:10px", fill: 0.8 }) : '<div class="grow"></div>'}<div class="row" style="align-items:flex-end;justify-content:flex-end;flex:none">${H.logo("long", logoH.long)}</div>`;
  } else {
    inner = `${signoff(t, s, { maxh: 280, plate: null, fg: "#FFFFFF" })}${H.body(s.body, { h: 110, max: 38, min: 28, style: "margin-top:28px;color:#FFFFFF", hug: true })}<div class="row grow" style="align-items:flex-end;justify-content:space-between;gap:48px"><div style="flex:none">${H.logo("border", logoH.border)}</div><div class="grow" style="height:100%">${H.art(A(s.art), { sticker: true, ax: 0.9, fill: 0.94 })}</div></div>`;
  }
  return `${panel}<div class="col" style="left:${P}px;top:${P}px;width:${W}px;height:${f.h - 2 * P}px;gap:20px">${inner}</div>`;
}

function story(t, f, s, A) {
  const c = t.colours, P = f.pad, top = f.safe.top, bottom = f.safe.bottom, W = f.w - 2 * P, Hh = f.h - top - bottom;
  const logoH = LOGO_H.story;
  if (t.frame) {
    // The frame (bleeding up into the top overlay, colour only) holds the callout and the window; the line and the
    // sign-off sit on white below it.
    const panelB = top + Math.round(Hh * 0.56), cut = 130;
    return `<div class="panel" data-qa="frame" style="--cut:${cut}px;left:36px;top:36px;right:36px;height:${panelB - 36}px;background:${c.frame}"></div>
    <div class="col" style="left:${P}px;top:${top}px;width:${W}px;height:${panelB - top - 40}px;gap:24px">${H.callout(t, s.callout, { maxh: 420, width: W - cut * 0.5 })}${windowArt(t, s.art, A, { tag: 22 })}</div>
    <div class="col" style="left:${P}px;top:${panelB + 40}px;width:${W}px;height:${f.h - bottom - panelB - 40}px;gap:24px">${H.head(s.head, { h: 200, max: 110, min: 56, hug: true })}<div class="grow"></div>${signoff(t, s, { maxh: 168, plate: c.frame, fg: "#FFFFFF", pad: 20 })}<div class="row" style="justify-content:flex-end">${H.logo("long", logoH.long)}</div></div>`;
  }
  let line = "", mid;
  // Makey beside his bubble, as on the cover, so he can stand as tall as the column allows (critics: he was small).
  if (t.bubble) mid = `<div class="row grow" style="gap:24px"><div class="grow" style="flex:0 0 58%">${H.art(A(s.art), { sticker: true, ax: 0.1, fill: 1 })}</div><div class="grow" style="padding-top:30px">${bubble(t, s.bubble, { h: 330, max: 76, min: 44, target: "art", tx: 0.74, ty: 0.36 })}</div></div>`;
  else {
    if (s.steps) line = steps(s.steps, 44, 14);
    else if (s.head) line = H.head(s.head, { h: 240, max: 96, min: 56, hug: true }) + (s.body ? H.body(s.body, { h: 64, max: 44, min: 32, hug: true }) : "");
    mid = s.side ? sideArt(t, s, A, { tag: 22, sideShare: 0.32 }) : `<div class="grow">${H.art(A(s.art), { fill: 1 })}</div>`;
  }
  return `${t.grid ? '<div class="grid"></div>' : ""}<div class="col" style="left:${P}px;top:${top}px;width:${W}px;height:${Hh}px;gap:28px">
    ${s.label ? H.label(s.label, { h: 38, max: 34 }) : ""}${H.callout(t, s.callout, { maxh: t.bubble ? 300 : 350 })}${line}${mid}
    ${signoff(t, s, { maxh: 176, pad: 20 })}<div class="row" style="justify-content:flex-end;flex:none">${H.logo(t.logo, logoH[t.logo])}</div></div>`;
}

function poster(t, f, s, A) {
  const c = t.colours, P = f.pad, W = f.w - 2 * P;
  const logoH = LOGO_H.poster;
  // The points: numbered in Show your work (its steps), ruled lines elsewhere.
  const rule = t.frame ? c.frame : c.text;
  const points = `<div class="col" style="position:relative;gap:0;flex:none">${s.points.map((x, k) => `<div class="row" style="gap:20px;align-items:flex-start;padding:12px 0;${t.steps ? "" : `border-top:2px solid ${rule}`}">${t.steps ? `<div class="step" data-qa="label" id="pn${k}" data-fit="32" data-min="22" style="height:42px;width:60px">0${k + 1}</div>` : ""}${H.body(x, { h: 90, max: 32, min: 22, id: `pt${k}`, style: "flex:1", hug: true })}</div>`).join("")}</div>`;
  if (t.frame) {
    const panelB = Math.round(f.h * 0.58), cut = 130;
    return `<div class="panel" data-qa="frame" style="--cut:${cut}px;left:${P - 34}px;top:${P - 34}px;right:${P - 34}px;height:${panelB - P + 34}px;background:${c.frame}"></div>
    <div class="col" style="left:${P}px;top:${P}px;width:${W}px;height:${panelB - P - 34}px;gap:16px">${H.label(s.label, { h: 34, max: 30, style: "color:#FFFFFF" })}${H.callout(t, s.callout, { maxh: 420, width: W - cut * 0.5 })}${windowArt(t, s.art, A, { tag: 18 })}</div>
    <div class="col" style="left:${P}px;top:${panelB + 36}px;width:${W}px;height:${f.h - panelB - 36 - P}px;gap:26px">${points}<div class="grow"></div><div class="row" style="justify-content:space-between;align-items:flex-end">${signoff(t, s, { maxh: 190, plate: c.frame, fg: "#FFFFFF", pad: 22 })}${H.logo("long", logoH.long)}</div></div>`;
  }
  let mid;
  if (t.bubble) mid = `<div class="row grow" style="gap:30px"><div class="grow" style="flex:0 0 46%">${H.art(A(s.art), { sticker: true, ax: 0.3, fill: 1 })}</div><div class="grow" style="padding-top:170px">${bubble(t, s.bubble, { h: 230, max: 80, min: 40, target: "art", tx: 0.74, ty: 0.36 })}</div></div>`;
  else if (s.side) mid = sideArt(t, s, A, { tag: 18 });
  else mid = `<div class="grow">${H.art(A(s.art), { fill: 1 })}</div>`;
  return `${t.grid ? '<div class="grid"></div>' : ""}<div class="col" style="left:${P}px;top:${P}px;width:${W}px;height:${f.h - 2 * P}px;gap:26px">
    ${H.label(s.label, { h: 34, max: 30 })}${H.callout(t, s.callout, { maxh: 460 })}${s.head ? H.head(s.head, { h: 130, max: 110, min: 50, hug: true }) : ""}${mid}${points}
    <div class="row" style="justify-content:space-between;align-items:flex-end;flex:none">${signoff(t, s, { maxh: 190, pad: 22 })}${H.logo(t.logo, logoH[t.logo])}</div></div>`;
}

function banner(t, f, s, A) {
  const c = t.colours, P = f.pad, Wl = Math.round((f.w - 2 * P) * 0.54), Hh = f.h - 2 * P, Wr = f.w - 2 * P - Wl - 60, xr = P + Wl + 60;
  const logoH = LOGO_H.banner;
  if (t.frame) {
    // Left: the red frame with the Studio letters and the sign-off; right, on white: the line and the window.
    const cut = 110;
    return `<div class="panel" data-qa="frame" style="--cut:${cut}px;left:36px;top:36px;width:${Wl + P - 36 + 24}px;bottom:36px;background:${c.frame}"></div>
    <div class="col" style="left:${P}px;top:${P}px;width:${Wl - 20}px;height:${Hh}px;gap:22px">${H.callout(t, s.callout, { maxh: 400, width: Wl - cut * 0.7 })}${H.body(s.body, { h: 50, max: 36, min: 26, style: "color:#FFFFFF", hug: true })}<div class="grow"></div><div class="row" style="align-items:flex-end;justify-content:space-between;gap:30px">${signoff(t, s, { maxh: 190, plate: null, fg: "#FFFFFF" })}${H.logo("border", logoH.border)}</div></div>
    <div class="col" style="left:${xr}px;top:${P}px;width:${Wr}px;height:${Hh}px;gap:24px">${H.head(s.head, { h: 200, max: 90, min: 48, hug: true })}${windowArt(t, s.art, A, { tag: 18, fill: 0.8 })}</div>`;
  }
  let line = "", right;
  if (s.steps) line = steps(s.steps, 36, 14);
  else if (s.head) line = H.head(s.head, { h: 180, max: 90, min: 48, hug: true }) + (s.body ? H.body(s.body, { h: 50, max: 36, min: 26, hug: true }) : "");
  else if (s.body) line = H.body(s.body, { h: 50, max: 38, min: 26, hug: true });
  if (t.bubble) right = `<div class="col" style="left:${xr}px;top:${P}px;width:${Wr}px;height:${Hh}px">${bubble(t, s.bubble, { h: 170, max: 66, min: 36, target: "art", tx: 0.45 })}<div class="grow" style="margin-top:56px">${H.art(A(s.art), { sticker: true, ax: 0.45, fill: 1 })}</div></div>`;
  else if (s.side) right = `<div class="col" style="left:${xr}px;top:${P}px;width:${Wr}px;height:${Hh}px">${sideArt(t, s, A, { tag: 18, sideShare: 0.34, fill: 0.9 })}</div>`;
  else right = `<div class="col" style="left:${xr + 40}px;top:${P}px;width:${Wr - 40}px;height:${Hh}px"><div class="grow">${H.art(A(s.art), { fill: 1 })}</div></div>`;
  return `${t.grid ? '<div class="grid"></div>' : ""}<div class="col" style="left:${P}px;top:${P}px;width:${Wl}px;height:${Hh}px;gap:22px">
    ${s.label ? H.label(s.label, { h: 34, max: 30 }) : ""}${H.callout(t, s.callout, { maxh: 360 })}${line}<div class="grow"></div>
    <div class="row" style="align-items:flex-end;justify-content:space-between;gap:30px;flex:none">${signoff(t, s, { maxh: 180, pad: 20 })}${H.logo(t.logo, logoH[t.logo])}</div></div>${right}`;
}

const OLD = { carousel, story, poster, banner };

/** → a complete HTML document for one piece. `A(artId)` maps an art id to its URL. */
export function compose(track, formId, form, piece, A, i = 0, n = 1) {
  const t = { ...track, _form: form, _formId: formId };
  const html = OLD[formId] && !NEW.has(track.device) ? OLD[formId](t, form, piece, A, i, n) : more.FORMS[formId](t, form, piece, A, i, n);
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/brand/tokens.css"><style>${css(track, form)}</style></head>
<body><div class="page" id="page">${html}</div></body></html>`;
}
