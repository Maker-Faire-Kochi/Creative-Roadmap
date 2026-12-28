// Writes one carousel slide as an HTML page from a piece (content/pieces.mjs), in the campaign's one look: the media
// team's frame. The cover's callout and the last slide's CTA are full-bleed red with the Poster Studio letters (the
// logo is on the CTA slide only); the statements sit in a red clipped-corner frame inset from the edge, a heavy outline, and one 3D illustration,
// the subject only, whole, on the slide's own ground (no plate behind it). Layout is plain CSS; src/browser.mjs letters the Studio Sans canvases, fits the text, places
// the art and the fault tag, and runs QA.
import { H, signoff, windowArt, css, LOGO_H } from "./kit.mjs";
export { rules } from "./kit.mjs";

function slide(t, f, s, A) {
  const c = t.colours, M = 36, P = f.pad, cut = 120, W = f.w - 2 * P, B = 18, L = LOGO_H.carousel;
  // The column's top and bottom: the form's safe area (a story keeps clear of the app's bars), else the pad.
  const PT = f.safe?.top ?? P, PB = f.safe?.bottom ?? P;
  const filled = s.kind !== "point" && s.kind !== "stat";
  // The callout and the CTA are the Studio's own poster: the red ground fills the whole slide, edge to edge, no inset
  // frame and no cut corner (the user, 2026-12-09: "fully filled bg and then poster studio text", as the teaser). The
  // statements keep the inset frame: a heavy red outline with the clipped corner.
  const panel = filled
    ? `<div class="panel" data-qa="frame" data-cut="0" data-border="0" style="--cut:0px;left:0;top:0;right:0;bottom:0;background:${c.frame}"></div>`
    : `<div class="panel" data-qa="frame" data-cut="${cut}" data-border="${B}" style="--cut:${cut}px;left:${M}px;top:${M}px;right:${M}px;bottom:${M}px;background:${c.frame}"></div><div class="panel" style="--cut:${cut - 7}px;left:${M + B}px;top:${M + B}px;right:${M + B}px;bottom:${M + B}px;background:${c.ground}"></div>`;
  const body = (style, o = {}) => (s.body ? H.body(s.body, { h: 100, max: 40, min: 28, style, hug: true, ...o }) : "");
  // flip: the picture first and the words below it (the cover's callout, a statement, the CTA at the bottom). An
  // empty spacer keeps the words a full gap clear of the logo strip (QA measures both orders the same way).
  const logoRow = (left, variant) => `<div class="row" style="align-items:flex-end;justify-content:space-between;gap:40px;flex:none">${left}${H.logo(variant, L[variant])}</div>`;
  let inner;
  if (s.kind === "cover" && s.textOnly) {
    // A text-only callout: the Studio letters as large as they go, edge to edge on the red field, then the lockup.
    // QA checks that it fills the column (data-fill-min) and stays clear of the logo.
    const callout = H.callout(t, s.callout, { maxh: f.h - PT - PB - L.border - 60, width: W }).replace("<canvas ", '<canvas data-fill-min="0.9" ').replace(`data-tall="${t.tall}"`, 'data-tall="1.42"');
    inner = `<div class="grow"></div>${callout}<div class="grow"></div>`;
  } else if (s.kind === "cover" && s.head) {
    // A cover whose words aren't lettered in Studio Sans (the awareness carousels: Malayalam, or rows too long for a
    // callout): the statement in Anton, white on the red field, as large as it fits.
    const head = H.head(s.head, { h: s.headH ?? Math.round((f.h - PT - PB) * 0.7), max: s.headMax ?? 220, min: 60, style: "color:#FFFFFF", hug: true, cls: s.headCls });
    inner = `<div class="grow"></div>${head}<div class="grow"></div>`;
  } else if (s.kind === "stat") {
    // A numeral as the image (no illustration; the awareness carousels' stat slides): the figure in Anton, red, as
    // large as the frame allows, and its label in IBM Plex Mono.
    const fig = H.head(s.stat, { h: s.statH ?? 560, max: 620, min: 120, id: "stat", style: `color:${c.accent};line-height:0.8;width:${W - cut * 0.55}px`, hug: true });
    inner = `<div class="grow"></div>${fig}${H.label(s.label, { h: 64, max: 52, min: 18, style: "margin-top:24px" })}<div class="grow"></div>`;
  } else if (s.kind === "cover") {
    // The callout across the top (or the bottom), Makey beside it, with the white sticker edge on the red field.
    const callout = H.callout(t, s.callout, { maxh: f.h * 0.42, width: W });
    const win = windowArt(t, s.art, A, { tag: 20, style: s.flip ? "margin-top:20px" : "margin-top:8px", shot: s.shot, sticker: true });
    const foot = body("color:#FFFFFF");
    inner = s.flip ? `${win}${callout}${foot}` : `${callout}${win}${foot}`;
  } else if (s.kind === "point") {
    // One statement, as big as it fits, and its picture: words first, or the picture first.
    const head = H.head(s.head, { h: s.headH ?? 430, max: s.headMax ?? 180, min: 60, style: `margin-top:${s.flip ? 6 : 20}px;width:${W - cut * 0.55}px`, hug: true, cls: s.headCls });
    const win = windowArt(t, s.art, A, { style: `margin-top:${s.flip ? 72 : 10}px`, shot: s.shot });
    inner = s.flip ? `${win}${head}${body("margin-top:6px")}` : `${head}${body("margin-top:6px")}${win}`;
  } else {
    // The CTA, as big as the column allows, its one line in Anton; Makey large. CTA first, or Makey first.
    // `plate`: the line set red on a white plate under the CTA, as the teaser's COMING SOON block.
    const line = s.plate ? "margin-top:28px;color:#EA002A;background:#FFFFFF;padding:6px 28px 2px;align-self:flex-start;width:auto" : "margin-top:24px;color:#FFFFFF";
    // `ctaHead`: CTA words that aren't lettered in Studio Sans (the awareness carousels), set in Anton instead.
    const block = s.ctaHead
      ? H.head(s.ctaHead, { h: s.ctaH ?? 520, max: s.ctaMax ?? 150, min: 56, id: "cta", style: "color:#FFFFFF", hug: true, cls: s.headCls })
      : signoff(t, s, { maxh: s.ctaMaxh ?? (s.ml ? 300 : 640), plate: null, fg: "#FFFFFF" });
    const cta = block + (s.body ? H.head(s.body, { h: 260, max: 120, min: 56, style: line, hug: true, id: "cta-line" }) : "");
    // Make with Makey (`partner`): TinkerSpace at the top right, the lockup always at the bottom left (user, 2026-12-28).
    const top = t.partner ? `<div class="row" style="justify-content:flex-end;flex:none;margin-bottom:16px">${H.partner(L.border)}</div>` : "";
    inner = top + (s.flip
      ? `<div class="grow" style="margin-bottom:10px">${H.art(A(s.art), { sticker: true, ax: 0.85, ay: 0.4, fill: 1 })}</div>${cta}<div style="height:0;flex:none"></div>${t.partner ? `<div class="row" style="flex:none">${H.logo("border", L.border)}</div>` : logoRow("<div></div>", "border")}`
      : `${cta}<div class="row grow" style="align-items:flex-end;justify-content:space-between;gap:40px"><div style="flex:none">${H.logo("border", L.border)}</div><div class="grow" style="height:100%">${H.art(A(s.art), { sticker: true, ax: 0.9, fill: 1 })}</div></div>`);
  }
  return `${panel}<div class="col" style="left:${P}px;top:${PT}px;width:${W}px;height:${f.h - PT - PB}px;gap:20px">${inner}</div>`;
}

/** → a complete HTML document for one slide. `A(artId)` maps an art id to its URL. */
export function compose(piece, formId, form, s, A) {
  const t = { ...piece, _form: form, _formId: formId };
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/brand/tokens.css"><style>${css(piece, form)}</style></head>
<body><div class="page" id="page">${slide(t, form, s, A)}</div></body></html>`;
}
