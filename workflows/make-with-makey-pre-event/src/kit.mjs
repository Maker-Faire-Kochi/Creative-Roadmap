// The shared kit every layout uses: escaping, the accent markup, the page CSS, the QA rules and the element helpers.
import { artParts } from "../content/tracks.mjs";
// Elements carry data-qa roles so the QA (src/browser.mjs) knows what each one is: callout and cta (Studio Sans),
// head, body, label, ml (Malayalam), logo, art, bubble, frame, footage.
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/** `*word*` → the track's accent span (colour, or a plate in the Noise tracks). Hyphenated words never break. */
export const accent = (s) => esc(s).replace(/([\p{L}’']+-[\p{L}’'.,]+)/gu, '<span class="nb">$1</span>').replace(/\*([^*]+)\*/g, '<span class="acc">$1</span>').replace(/Maker Faire Kochi/g, "Maker Faire Kochi").replace(/\n/g, "<br>");
export const plain = (s) => String(s).replace(/\*/g, "").replace(/Maker Faire Kochi/g, "Maker Faire Kochi");

export const LOGOS = { long: "MF_Kochi_Logo_long.png", border: "MF_Kochi_Logo_border.png", square: "MF_Kochi_Logo_square.png" };
/** One logo height per form and variant (page pixels). */
export const LOGO_H = {
  carousel: { long: 68, border: 80 }, story: { long: 76, border: 90 }, poster: { long: 74, border: 88 }, banner: { long: 66, border: 78 },
  live: { long: 72, border: 86 }, beat: { long: 72, border: 86 }, explainer: { long: 64, border: 76 }, difference: { long: 64, border: 76 },
  cover: { long: 72, border: 86 }, thumb: { long: 52, border: 62 }, reminder: { long: 76, border: 90 },
};

/** The QA rules for a page: safe area, the direction's faces, minimum sizes and clearances, and any form checks. */
export function rules(track, form) {
  const f = form, s = f.safe || {};
  return {
    safe: { top: s.top ?? f.pad, bottom: s.bottom ?? f.pad, side: s.side ?? f.pad },
    fonts: track.fonts, weights: track.weights,
    // Minimum sizes in page pixels: 26 px on a 1080 feed post; 22 px on the A4 page (about 10 pt in print).
    minSize: { body: f.w >= 1900 ? 30 : f.scale > 1 ? 22 : f.min?.body ?? 26, label: f.scale > 1 ? 16 : f.min?.label ?? 18, head: f.min?.head ?? 48 },
    gap: { any: 12, logo: 28 },
    circle: f.circle || null, // highlight cover: everything inside the circle the app shows
    keepOut: f.keepOut || [], // e.g. a YouTube thumbnail's timestamp corner
    fontsLoaded: [`${track.weights.head[0]} 40px "${track.fonts.head[0]}"`, `${track.weights.body[0]} 40px "${track.fonts.body[0]}"`, `${track.weights.label[0]} 40px "${track.fonts.label[0]}"`],
  };
}

export function css(track, form) {
  const c = track.colours, k = track.css, hair = (form.w / 360).toFixed(1), unit = Math.min(form.w, form.h);
  return `
  html,body{margin:0;background:${form.transparent ? "transparent" : c.ground}}
  *{box-sizing:border-box}
  .page{position:relative;width:${form.w}px;height:${form.h}px;overflow:hidden;background:${form.transparent ? "transparent" : c.ground};color:${c.text}}
  .grid{position:absolute;inset:0;background-image:linear-gradient(${c.grid || "transparent"} 1.5px,transparent 1.5px),linear-gradient(90deg,${c.grid || "transparent"} 1.5px,transparent 1.5px);background-size:${Math.round(unit / 30)}px ${Math.round(unit / 30)}px;background-position:${form.pad}px ${form.pad}px}
  .col{position:absolute;display:flex;flex-direction:column}
  .row{display:flex;flex-direction:row}
  .grow{flex:1 1 0;min-height:0;min-width:0;position:relative}
  .head{font:${k.head};text-transform:${k.headCase};color:${c.head || c.text};overflow:hidden;text-wrap:balance}
  .body{font:${k.body};color:${c.text};overflow:hidden;text-wrap:pretty}
  .label{font:${k.label};letter-spacing:${k.labelTrack};text-transform:uppercase;color:${c.text};overflow:hidden;white-space:nowrap}
  .ml{font:800 1em/1 "Baloo Chettan 2";overflow:hidden;white-space:nowrap;display:flex;align-items:center;min-width:0}
  .acc{color:${c.accent}}
  .nb{white-space:nowrap}
  .w-off{visibility:hidden}
  .plain .acc{color:inherit;background:none}
  ${track.plates ? `.head .acc{background:${c.accent};color:${c.plateText};padding:0 .14em;box-decoration-break:clone;-webkit-box-decoration-break:clone}` : ""}
  .box{position:relative;width:100%;min-width:0}
  canvas[data-studio]{display:block}
  .plate{background:${c.cta.plate || "transparent"};display:flex;align-items:center;flex:none}
  .art{position:absolute;display:block}
  .sticker{filter:${[[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].map(([x, y]) => `drop-shadow(${(x * unit / 180).toFixed(1)}px ${(y * unit / 180).toFixed(1)}px 0 #fff)`).join(" ")}}
  .diecut{filter:${[[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].map(([x, y]) => `drop-shadow(${(x * 18).toFixed(1)}px ${(y * 18).toFixed(1)}px 0 #fff)`).join(" ")} drop-shadow(0 0 1.5px #222)}
  .bubble{position:relative;background:${c.bubble || "#fff"};border:${hair}px solid ${c.bubbleInk || "#222"};border-radius:${Math.round(unit / 30)}px;padding:${Math.round(unit / 40)}px ${Math.round(unit / 30)}px;flex:none}
  .bubble .head{color:${c.bubbleInk || "#222"}}
  .bubble svg{position:absolute;left:-${hair}px;top:-${hair}px;overflow:visible;pointer-events:none}
  .tag{font:${k.label};line-height:1;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;overflow:hidden;position:absolute}
  .rule{height:${Math.max(2, Math.round(unit / 540))}px;background:${c.rule};flex:none}
  .step{font:500 1em/1 'IBM Plex Mono';color:${c.accent};white-space:nowrap;overflow:hidden;flex:none}
  .panel{position:absolute;clip-path:polygon(0 0,calc(100% - var(--cut)) 0,100% var(--cut),100% 100%,0 100%)}
  .window{background:${c.window || "transparent"}}
  .tile{background:${c.slot || c.accent};color:${c.slotText || "#fff"};display:flex;align-items:center;justify-content:center;flex:1 1 0;min-width:0;position:relative}
  .tile .head{color:${c.slotText || "#fff"};text-align:center}
  .seal{position:absolute;border-radius:50%;background:#fff;border:${hair}px solid ${c.text};box-shadow:0 0 0 ${(hair * 2.4).toFixed(1)}px #fff,0 0 0 ${(hair * 3.4).toFixed(1)}px ${c.text}}
  .field{display:flex;flex-direction:row;align-items:baseline;border-top:${hair}px solid ${c.rule};flex:none;position:relative}
  .split{position:absolute;left:0;right:0}
  .footage{position:absolute;inset:0;background:#8d8d8a}
  .footage svg{position:absolute;left:0;top:0;width:100%;height:100%}
  svg.route,svg.leaders{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
  .lbl{position:absolute;font:${k.label};letter-spacing:${k.labelTrack};text-transform:uppercase;white-space:nowrap;overflow:hidden}
  .card{position:absolute;display:flex;align-items:center;justify-content:center;text-align:center}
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

export function bubble(t, text, { h, max, min = 36, target = "art", tx = 0.5, ty = 0.16, style = "", id = "bubble" } = {}) {
  return `<div class="bubble" data-qa="bubble" id="${id}" style="${style}">${H.head(text, { h, max, min, id: `${id}-text`, hug: true })}<svg data-tail="${target}" data-tx="${tx}" data-ty="${ty}"><path fill="${t.colours.bubble || "#fff"}" stroke="${t.colours.bubbleInk || "#222"}" stroke-width="${(t._form.w / 360).toFixed(1)}" stroke-linejoin="round"/></svg></div>`;
}

/** The sign-off: COMING SOON (Studio Sans, two rows) beside ഉടൻ / വരുന്നു (Baloo Chettan 2, two rows) at the same
 *  height, on the track's plate. Equal presence for Malayalam. */
export function signoff(t, s, { maxh, plate = t.colours.cta.plate, fg = t.colours.cta.fg, pad = 24, gap = 36, width, style = "" } = {}) {
  const ml = s.ml ? `<div class="ml" data-qa="ml" id="ml" data-fit="${Math.round(maxh * 0.6)}" data-min="20" data-match="cta" style="color:${fg};white-space:pre;line-height:0.98;align-items:center;flex:none;width:${Math.round(maxh * 1.55)}px">${esc(s.ml)}</div>` : "";
  return `<div class="row" style="align-items:center;gap:${gap}px;flex:none;align-self:flex-start;padding:${plate ? `${pad}px ${Math.round(pad * 1.3)}px` : 0};background:${plate || "transparent"}${width ? `;width:${width}px` : ""};${style}"><div class="box" style="width:${Math.round(maxh * 1.2)}px;flex:none"><canvas data-qa="cta" id="cta" data-studio="${esc(s.cta)}" data-fg="${fg}" data-maxh="${maxh}" data-tall="${t.tall}"></canvas></div>${ml}</div>`;
}

/** Show your work: Makey stands in the margin (its own box), the diagram beside it with its ILLUSTRATION tag. */
export function sideArt(t, s, A, { tag = 20, sideShare = 0.3, fill = 0.92 } = {}) {
  return `<div class="row grow" style="gap:${Math.round(t._form.w / 60)}px"><div class="grow" style="flex:0 0 ${Math.round(sideShare * 100)}%">${H.art(A(s.side), { id: "side", ax: 0.2, ay: 1, fill: 0.9 })}</div><div class="col grow" style="position:relative;gap:${Math.round(tag * 0.8)}px"><div class="tag" data-qa="label" id="tag" style="position:relative;flex:none;text-align:right;font-size:${tag}px;height:${Math.round(tag * 1.1)}px;color:${t.colours.text}">Illustration</div><div class="grow">${H.art(A(s.art), { ax: 0.5, ay: 0.15, fill })}</div></div></div>`;
}

/** Problem first: an everyday object in a paper window, labelled as an illustration. */
export function windowArt(t, art, A, { tag = 18, style = "", fill = 0.94, id = "art" } = {}) {
  // The art keeps clear of its tag: it sits in the window above the tag's line. A still with a marked fault (the
  // fan's red blades) gets a red ring and a THE PROBLEM tag on a leader: the problem is shown, not implied.
  const fault = artParts(art).fault, fs = Math.round(tag * 1.5);
  const tagF = fault ? `<svg class="leaders" data-leaders data-clamp-y="1" data-colour="${t.colours.accent}" data-pad="${tag}" data-ring="${Math.round(tag * 2.6)}"></svg><div class="lbl" data-qa="label" data-qa-with="${id}" id="${id}-fault" data-anchor="${id}" data-ax="${fault[0]}" data-ay="${fault[1]}" data-dx="${Math.round(fs * 6)}" data-dy="${-Math.round(fs * 2.6)}" style="font-size:${fs}px;height:${Math.round(fs * 1.6)}px;line-height:${Math.round(fs * 1.45)}px;padding:0 ${Math.round(fs * 0.45)}px;background:#fff;color:${t.colours.accent};border:3px solid ${t.colours.accent}">The problem</div>` : "";
  return `<div class="grow window" style="${style}"><div style="position:absolute;left:0;right:0;top:${Math.round(tag * 0.8)}px;bottom:${Math.round(tag * 2.2)}px">${H.art(A(art), { ax: 0.5, ay: 0.62, fill, id })}</div>${H.tag("Illustration", tag, `left:${tag}px;bottom:${Math.round(tag * 0.8)}px;color:${t.colours.text}`, `${id}-tag`)}${tagF}</div>`;
}

export const steps = (list, size, gap) => `<div class="col" style="position:relative;gap:${gap}px;flex:none">${list.map((x, k) => `<div class="row" style="gap:${Math.round(size * 0.6)}px;align-items:baseline"><div class="step" data-qa="label" id="step${k}" data-fit="${size}" data-min="${Math.round(size * 0.7)}" style="height:${Math.round(size * 1.25)}px;width:${Math.round(size * 1.8)}px">0${k + 1}</div>${H.body(x, { h: Math.round(size * 1.25), max: size, min: Math.round(size * 0.7), id: `stepb${k}`, style: "flex:1;white-space:nowrap" })}</div>`).join("")}</div>`;

/** The drop: the four weeks as four sealed tiles, 01–04. `big` shows one tile alone. */
export function tiles(t, { h, size, gap = 14, only = null, id = "tiles" } = {}) {
  const list = only ? [only] : ["01", "02", "03", "04"];
  return `<div class="row" data-qa="tiles" id="${id}" style="gap:${gap}px;height:${h}px;flex:none;position:relative">${list.map((n) => `<div class="tile">${H.head(n, { h: Math.round(size * 1.1), max: size, min: Math.round(size * 0.5), id: `${id}-${n}`, style: "width:100%;line-height:1.1" })}</div>`).join("")}</div>`;
}

/** The notice: one form row: its label (Plex Mono Medium) and its value (Anton, or Plex Mono when small). */
export function field(t, label, value, { big = false, size, lw, id, h } = {}) {
  const v = big
    ? H.head(value, { h: h ?? Math.round(size * 2.3), max: size, min: Math.round(size * 0.45), id: `${id}-v`, style: "flex:1" })
    : H.body(value, { h: h ?? Math.round(size * 2.7), max: size, min: Math.round(size * 0.75), id: `${id}-v`, style: "flex:1" });
  return `<div class="field" style="gap:${Math.round(size * 0.6)}px;padding-top:${Math.round(size * 0.35)}px">${H.label(label, { h: Math.round(size * (big ? 0.9 : 1.2)), max: Math.round(size * (big ? 0.6 : 0.9)), min: 14, id: `${id}-l`, style: `width:${lw}px;opacity:1` })}${v}</div>`;
}

/** The notice's round seal: Makey (front) inside a double ring, turned a little like a stamp. */
export function seal(t, A, art, { d, left, top, right, bottom, turn = -7, id = "seal" } = {}) {
  const pos = [left != null && `left:${left}px`, top != null && `top:${top}px`, right != null && `right:${right}px`, bottom != null && `bottom:${bottom}px`].filter(Boolean).join(";");
  return `<div class="seal" data-qa="seal" id="${id}" style="${pos};width:${d}px;height:${d}px;transform:rotate(${turn}deg)"><div style="position:absolute;inset:${Math.round(d * 0.12)}px ${Math.round(d * 0.2)}px ${Math.round(d * 0.1)}px">${H.art(A(art), { id: `${id}-art`, ax: 0.5, ay: 0.5, fill: 1 })}</div></div>`;
}

/** Desk to faire: a cyan route between two placed elements (ids), drawn in the page (browser.mjs placeRoute). */
export const route = (t, from, to, { w = 6, id = "route", dots = true } = {}) =>
  `<svg class="route" data-route data-from="${from}" data-to="${to}" data-w="${w}" data-dots="${dots ? 1 : 0}" data-colour="${t.colours.route}" id="${id}"></svg>`;

/** Footage placeholder: flat grey, a plain head-and-shoulders silhouette, a FOOTAGE tag. Never a real person. */
export function footage(f, { tag = true, size = 24 } = {}) {
  const w = f.w, h = f.h, cx = w / 2, hy = h * 0.42, r = w * 0.17;
  return `<div class="footage" data-qa="footage"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><circle cx="${cx}" cy="${hy}" r="${r}" fill="#6f6f6c"/><path d="M${cx - w * 0.42} ${h} C${cx - w * 0.42} ${hy + r * 2.2}, ${cx - w * 0.22} ${hy + r * 1.25}, ${cx} ${hy + r * 1.25} C${cx + w * 0.22} ${hy + r * 1.25}, ${cx + w * 0.42} ${hy + r * 2.2}, ${cx + w * 0.42} ${h} Z" fill="#6f6f6c"/></svg></div>${tag ? `<div class="tag" data-qa="label" id="footage-tag" style="font-size:${size}px;left:${f.pad}px;top:${(f.safe?.top ?? f.pad) + 4}px;color:#fff;background:#222;padding:${Math.round(size * 0.3)}px ${Math.round(size * 0.4)}px;height:auto">Footage</div>` : ""}`;
}
