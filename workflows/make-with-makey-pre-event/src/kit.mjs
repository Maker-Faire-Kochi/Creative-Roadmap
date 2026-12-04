// The shared kit every layout uses: escaping, the accent markup, the page CSS, the QA rules and the element helpers.
import { artParts } from "../content/pieces.mjs";
// Elements carry data-qa roles so the QA (src/browser.mjs) knows what each one is: callout and cta (Studio Sans),
// head, body, label, ml (Malayalam), logo, art, frame.
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/** `*word*` → the track's accent span (its colour). Hyphenated words never break. */
export const accent = (s) => esc(s).replace(/([\p{L}’']+-[\p{L}’'.,]+)/gu, '<span class="nb">$1</span>').replace(/\*([^*]+)\*/g, '<span class="acc">$1</span>').replace(/Maker Faire Kochi/g, "Maker Faire Kochi").replace(/\n/g, "<br>");
export const plain = (s) => String(s).replace(/\*/g, "").replace(/Maker Faire Kochi/g, "Maker Faire Kochi");

export const LOGOS = { long: "MF_Kochi_Logo_long.png", border: "MF_Kochi_Logo_border.png", square: "MF_Kochi_Logo_square.png" };
/** One logo height per form and variant (page pixels). */
export const LOGO_H = { carousel: { long: 68, border: 80 } };

/** The QA rules for a page: safe area, the direction's faces, minimum sizes and clearances, and any form checks. */
export function rules(track, form) {
  const f = form, s = f.safe || {};
  return {
    safe: { top: s.top ?? f.pad, bottom: s.bottom ?? f.pad, side: s.side ?? f.pad },
    fonts: track.fonts, weights: track.weights,
    // Minimum sizes in page pixels: 26 px on a 1080 feed post; 22 px on the A4 page (about 10 pt in print).
    minSize: { body: 26, label: 18, head: 48 },
    gap: { any: 12, logo: 28 },
    fontsLoaded: [`${track.weights.head[0]} 40px "${track.fonts.head[0]}"`, `${track.weights.body[0]} 40px "${track.fonts.body[0]}"`, `${track.weights.label[0]} 40px "${track.fonts.label[0]}"`],
  };
}

export function css(track, form) {
  const c = track.colours, k = track.css, hair = (form.w / 360).toFixed(1), unit = Math.min(form.w, form.h);
  return `
  html,body{margin:0;background:${form.transparent ? "transparent" : c.ground}}
  *{box-sizing:border-box}
  .page{position:relative;width:${form.w}px;height:${form.h}px;overflow:hidden;background:${form.transparent ? "transparent" : c.ground};color:${c.text}}
  .col{position:absolute;display:flex;flex-direction:column}
  .row{display:flex;flex-direction:row}
  .grow{flex:1 1 0;min-height:0;min-width:0;position:relative}
  .head{font:${k.head};text-transform:${k.headCase};color:${c.head || c.text};overflow:hidden;text-wrap:balance}
  .body{font:${k.body};color:${c.text};overflow:hidden;text-wrap:pretty}
  .label{font:${k.label};letter-spacing:${k.labelTrack};text-transform:uppercase;color:${c.text};overflow:hidden;white-space:nowrap}
  .ml{font:800 1em/1 "Baloo Chettan 2";overflow:hidden;white-space:nowrap;display:flex;align-items:center;min-width:0}
  .acc{color:${c.accent}}
  .nb{white-space:nowrap}
  .box{position:relative;width:100%;min-width:0}
  canvas[data-studio]{display:block}
  .art{position:absolute;display:block}
  .sticker{filter:${[[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].map(([x, y]) => `drop-shadow(${(x * unit / 180).toFixed(1)}px ${(y * unit / 180).toFixed(1)}px 0 #fff)`).join(" ")}}
  .tag{font:${k.label};line-height:1;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;overflow:hidden;position:absolute}
  .panel{position:absolute;clip-path:polygon(0 0,calc(100% - var(--cut)) 0,100% var(--cut),100% 100%,0 100%)}
  .window{background:${c.window || "transparent"}}
  svg.leaders{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
  .lbl{position:absolute;font:${k.label};letter-spacing:${k.labelTrack};text-transform:uppercase;white-space:nowrap;overflow:hidden}
  `;
}

// ── element helpers ─────────────────────────────────────────────────────────────────────────────────────────────
export const H = {
  /** Studio Sans callout. Rows are the text's lines; the block is as wide as its box allows within maxh. */
  callout: (t, text, { maxh, id = "callout", fg, width, style = "" } = {}) =>
    `<div class="box"${width || style ? ` style="${width ? `width:${width}px;flex:none;` : ""}${style}"` : ""}><canvas data-qa="callout" id="${id}" data-studio="${esc(text)}" data-fg="${fg || t.colours.studio}" data-maxh="${maxh}" data-tall="${t.tall}"></canvas></div>`,
  // hug: after fitting, the box shrinks to its text, so what follows moves up to it.
  head: (text, { h, max, min = 40, id = "head", style = "", hug = false, cls = "" } = {}) =>
    `<div class="head${cls ? ` ${cls}` : ""}" data-qa="head" id="${id}" data-fit="${max}" data-min="${min}"${hug ? " data-hug" : ""} style="height:${h}px;flex:none;${style}">${accent(text)}</div>`,
  body: (text, { h, max, min = 20, id = "body", style = "", hug = false } = {}) =>
    `<div class="body" data-qa="body" id="${id}" data-fit="${max}" data-min="${min}"${hug ? " data-hug" : ""} style="height:${h}px;flex:none;${style}">${esc(plain(text))}</div>`,
  label: (text, { h, max, id = "label", style = "", min = 14 } = {}) =>
    `<div class="label" data-qa="label" id="${id}" data-fit="${max}" data-min="${min}" style="height:${h}px;line-height:${h}px;flex:none;${style}">${esc(text)}</div>`,
  logo: (variant, h, { id = "logo", style = "" } = {}) =>
    `<img data-qa="logo" id="${id}" src="/brand/logo/official/${LOGOS[variant]}" style="height:${h}px;width:auto;flex:none;${style}" alt="Maker Faire Kochi">`,
  /** Art fills its container (contain), aligned by ax/ay (0..1), at `fill` of the container. */
  art: (src, { id = "art", ax = 0.5, ay = 1, fill = 1, sticker = false, cls = "", style = "", same = "" } = {}) =>
    `<img class="art${sticker ? " sticker" : ""}${cls ? ` ${cls}` : ""}" data-qa="art" data-art id="${id}" data-ax="${ax}" data-ay="${ay}" data-fill="${fill}"${same ? ` data-same="${same}"` : ""} src="${src}" alt=""${style ? ` style="${style}"` : ""}>`,
  tag: (text, size, style, id = "tag") => `<div class="tag" data-qa="label" id="${id}" style="font-size:${size}px;height:${Math.round(size * 1.1)}px;${style}">${esc(text)}</div>`,
};

/** The sign-off: COMING SOON (Studio Sans, two rows) beside ഉടൻ / വരുന്നു (Baloo Chettan 2, two rows) at the same
 *  height, on the track's plate. Equal presence for Malayalam. */
export function signoff(t, s, { maxh, plate = t.colours.cta.plate, fg = t.colours.cta.fg, pad = 24, gap = 36, width, style = "" } = {}) {
  const ml = s.ml ? `<div class="ml" data-qa="ml" id="ml" data-fit="${Math.round(maxh * 0.6)}" data-min="20" data-match="cta" style="color:${fg};white-space:pre;line-height:0.98;align-items:center;flex:none;width:${Math.round(maxh * 1.55)}px">${esc(s.ml)}</div>` : "";
  return `<div class="row" style="align-items:center;gap:${gap}px;flex:none;align-self:flex-start;padding:${plate ? `${pad}px ${Math.round(pad * 1.3)}px` : 0};background:${plate || "transparent"}${width ? `;width:${width}px` : ""};${style}"><div class="box" style="width:${Math.round(maxh * 1.2)}px;flex:none"><canvas data-qa="cta" id="cta" data-studio="${esc(s.cta)}" data-fg="${fg}" data-maxh="${maxh}" data-tall="${t.tall}"></canvas></div>${ml}</div>`;
}

/** An illustration in a paper window, labelled as one. The subject fills the window (shot.fill, relative to the
 *  window, may be over 1: the window edge crops it) and stands on a plain surface plane (a slightly darker paper
 *  band with an ink hairline): the 3D standard has no shadows, so the floor gives the ground. A still with a marked
 *  fault gets a red ring and a THE PROBLEM tag on a leader. */
export function windowArt(t, art, A, { tag = 18, style = "", fill = 0.94, id = "art", shot = {} } = {}) {
  const fault = artParts(art).fault, fs = Math.round(tag * 1.5), floor = shot.floor ?? 0.16;
  const tagF = fault ? `<svg class="leaders" data-leaders data-clamp-y="1" data-colour="${t.colours.accent}" data-pad="${tag}" data-ring="${Math.round(tag * 2.6)}"></svg><div class="lbl" data-qa="label" data-qa-with="${id}" id="${id}-fault" data-anchor="${id}" data-ax="${fault[0]}" data-ay="${fault[1]}" data-dx="${Math.round(fs * 6)}" data-dy="${-Math.round(fs * 2.6)}" style="font-size:${fs}px;height:${Math.round(fs * 1.6)}px;line-height:${Math.round(fs * 1.45)}px;padding:0 ${Math.round(fs * 0.45)}px;background:#fff;color:${t.colours.accent};border:3px solid ${t.colours.accent}">The problem</div>` : "";
  const plane = floor ? `<div style="position:absolute;left:0;right:0;bottom:0;height:${Math.round(floor * 100)}%;background:#E8E7E1;border-top:3px solid #222"></div>` : "";
  // The subject's box: from the top to just below the floor line, so its base sits on the plane.
  return `<div class="grow window" data-window style="overflow:hidden;margin-bottom:10px;${style}">${plane}<div style="position:absolute;left:0;right:0;top:0;bottom:${Math.round((floor ? floor - 0.05 : 0) * 100)}%">${H.art(A(art), { ax: shot.ax ?? 0.5, ay: shot.ay ?? 1, fill: shot.fill ?? fill, id })}</div>${H.tag("Illustration", tag, `left:${tag}px;bottom:${Math.round(tag * 0.8)}px;color:${t.colours.text};background:#E8E7E1;padding:2px 4px;height:auto`, `${id}-tag`).replace('data-qa="label"', `data-qa="label" data-qa-with="${id}"`)}${tagF}</div>`;
}
