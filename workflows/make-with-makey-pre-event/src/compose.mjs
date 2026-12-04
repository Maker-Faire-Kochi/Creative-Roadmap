// Writes one carousel slide as an HTML page from a piece (content/pieces.mjs), in the campaign's one look: the media
// team's frame. A red clipped-corner frame inset from the edge, filled red where the Poster Studio letters speak
// (the cover's callout, the last slide's CTA), a heavy red outline around the statements, and a paper window holding
// one 3D illustration. Layout is plain CSS; src/browser.mjs letters the Studio Sans canvases, fits the text, places
// the art and the fault tag, and runs QA.
import { H, signoff, windowArt, css, LOGO_H } from "./kit.mjs";
export { rules } from "./kit.mjs";

function slide(t, f, s, A) {
  const c = t.colours, M = 36, P = f.pad, cut = 120, W = f.w - 2 * P, B = 18, L = LOGO_H.carousel;
  const filled = s.kind !== "point";
  const panel = `<div class="panel" data-qa="frame" style="--cut:${cut}px;left:${M}px;top:${M}px;right:${M}px;bottom:${M}px;background:${c.frame}"></div>${filled ? "" : `<div class="panel" style="--cut:${cut - 7}px;left:${M + B}px;top:${M + B}px;right:${M + B}px;bottom:${M + B}px;background:${c.ground}"></div>`}`;
  const body = (style, o = {}) => (s.body ? H.body(s.body, { h: 100, max: 40, min: 28, style, hug: true, ...o }) : "");
  let inner;
  if (s.kind === "cover") {
    // The callout across the top, Makey in the window under it.
    inner = `${H.callout(t, s.callout, { maxh: f.h * 0.42, width: W - cut * 0.25 })}${windowArt(t, s.art, A, { tag: 20, style: "margin-top:8px", fill: 0.96, shot: s.shot })}<div class="row" style="align-items:flex-end;justify-content:space-between;gap:40px;flex:none">${body("flex:1;color:#FFFFFF") || "<div></div>"}${H.logo("border", L.border)}</div>`;
  } else if (s.kind === "point") {
    // One statement, as big as it fits, then its picture.
    inner = `${H.head(s.head, { h: 430, max: 180, min: 60, style: `margin-top:20px;width:${W - cut * 0.55}px`, hug: true })}${body("margin-top:6px")}${windowArt(t, s.art, A, { style: "margin-top:10px", fill: 0.94, shot: s.shot })}<div class="row" style="align-items:flex-end;justify-content:flex-end;flex:none">${H.logo("long", L.long)}</div>`;
  } else {
    // The CTA, as big as the column allows; its one line (the date, the name) in Anton, not a footnote; Makey large.
    inner = `${signoff(t, s, { maxh: s.ml ? 300 : 640, plate: null, fg: "#FFFFFF" })}${s.body ? H.head(s.body, { h: 260, max: 120, min: 56, style: "margin-top:24px;color:#FFFFFF", hug: true, id: "cta-line" }) : ""}<div class="row grow" style="align-items:flex-end;justify-content:space-between;gap:40px"><div style="flex:none">${H.logo("border", L.border)}</div><div class="grow" style="height:100%">${H.art(A(s.art), { sticker: true, ax: 0.9, fill: 1 })}</div></div>`;
  }
  return `${panel}<div class="col" style="left:${P}px;top:${P}px;width:${W}px;height:${f.h - 2 * P}px;gap:20px">${inner}</div>`;
}

/** → a complete HTML document for one slide. `A(artId)` maps an art id to its URL. */
export function compose(piece, formId, form, s, A) {
  const t = { ...piece, _form: form, _formId: formId };
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/brand/tokens.css"><style>${css(piece, form)}</style></head>
<body><div class="page" id="page">${slide(t, form, s, A)}</div></body></html>`;
}
