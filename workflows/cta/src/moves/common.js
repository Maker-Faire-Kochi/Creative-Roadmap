// What the Maker Faire Kochi moves share (runs in the page): the card's layout, the acting helpers and the ending.
// The stage, lettering, link plate, QR, logo and Makey's white edge come from the shared General stage, design-system/stage/ (stage.js, kit.js).
// Page pixels, 1080 × 1920. The link plate is the ground he stands on: its top edge is BAR.
import { kit, THREE, KIT, C, clamp, lerp, sm, jelly, REST } from "/ann/kit.js"; import { weight } from "/ann/solid.js"; import { spring } from "/anim/moves/common.js";
export { THREE, KIT, C, clamp, lerp, sm, jelly, REST, spring };
export const BAR = 1345, QR = 350, W = 1080, FPS = 30;
export const WHITE = ["#fbfbf9", "#d6d6d0"], CYAN = [C.cyan, "#0089bd"], INK = [C.ink, "#0e0e0e"];
/** rows for 2–4 one-word lines in a box: the last word is the news and gets the most room, a short joining word the least (in a shallow box the letters would go flat, so there they stay closer) */
export const rows = (lines, { x, y, w, h, gap = 26 }) => {
  const k = lines.map((l, i) => (i === lines.length - 1 ? (h > w / 2 ? 1.3 : 1.12) : l.length < 4 ? (h > w / 2 ? 0.58 : 0.9) : 1)), sum = k.reduce((a, b) => a + b), room = Math.min(h - gap * (lines.length - 1), 320 * lines.length); let at = y;
  return lines.map((text, i) => { const r = { text, x, y: at, w, h: (room * k[i]) / sum }; at += r.h + gap; return r; });
};
export async function card(S, o, { qrX = 64, qrSize = QR, beside = false } = {}) {
  const K = await kit(S, { ...o, block: { qr: qrSize, qx: qrX, qy: BAR - qrSize + 1, py: BAR, ph: 132, ps: 108, ly: 1512, lw: 400, line: o.action, ss: 38 } });
  const words = (box, colour, z) => rows(o.lines, box).map((r) => ({ ...r, ls: K.word(r.text, r.x, r.y, r.w, r.h, z, colour, weight(r.text, r.w, r.h, 0.66)) }));
  const qr = { x: K.qr.position.x, y: K.qr.position.y };
  // the scan line sits right above the QR, as wide as it (beside), or opposite the logo
  if (beside) { const k = qrSize / K.sc.userData.w; K.sc.position.set(qr.x, S.Y(BAR - qrSize - 14 - (K.sc.userData.h * k) / 2), -290); K.sc.userData.k = k; }
  /** SCAN TO REGISTER comes with the QR, not before it */
  const scan = (t, t0) => { const k = jelly(t - t0, 22, 9); K.sc.visible = k > 0; K.sc.scale.setScalar((k || 0.001) * (K.sc.userData.k || 1)); };
  /** the QR slides in along the link plate from the left and stops with a jolt at `t0`, leaning over as it brakes */
  const slideQR = (t, t0, run = 0.36) => { const u = t - t0, v = clamp((u + run) / run), tip = u > 0 ? -0.07 * Math.exp(-u * 7) * Math.sin(Math.min(u * 16, Math.PI)) : 0; K.qr.visible = u > -run; K.qr.scale.setScalar(1); K.qr.rotation.z = tip; const h = qrSize / 2, c = Math.cos(tip), n = Math.sin(tip); K.qr.position.set(qr.x - (qrSize + 90) * (1 - v) + h - h * c - h * n, qr.y - h - h * n + h * c, 330); scan(t, t0 + 0.12); };
  /** the QR comes up out of the link plate like a ticket, in one move from `t0`; what is still inside the plate is cut off */
  const ticketQR = (t, t0) => { if (!S.rd.localClippingEnabled) { S.rd.localClippingEnabled = true; K.qr.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -S.Y(BAR))]; K.qr.material.needsUpdate = true; }
    const k = 1 - (1 - clamp((t - t0) / 0.24)) ** 3; K.qr.visible = t > t0; K.qr.scale.setScalar(1); K.qr.position.set(qr.x, qr.y - qrSize * (1 - Math.min(k, 1)), 330); scan(t, t0 + 0.24); };
  /** letters jump when something hits: the sum of damped hops from each time in `hits` [[t, px]] */
  const jolt = (t, i, hits) => hits.reduce((a, [h, px]) => a + (t > h ? px * Math.exp(-(t - h - (i % 5) * 0.008) * 9) * Math.sin(Math.max(0, t - h - (i % 5) * 0.008) * 34) : 0), 0);
  const slam = (row, t, t0) => row.ls.forEach((l, i) => { const u = t - t0 - i * 0.018, k = u < 0 ? 0 : lerp(0.35, 1, jelly(u + 0.04, 24, 10)); K.set(l, k ? 2 - Math.min(k, 1.35) : 0, k); });
  /** solids in page pixels, centred on (x, y) */
  const solid = (geo, [a, b], x, y, z, ln = 3.5, parent = S.dyn) => { const m = KIT.part(geo, KIT.flat(a, b), ln); m.position.set(x, S.Y(y), z); parent.add(m); return m; };
  const box = (w, h, d, col, x, y, z, { r = 6, rot = 0, parent = S.dyn } = {}) => { const m = solid(KIT.box(w, h, d, r), col, x, y, z, 3.5, parent); m.rotation.z = rot; return m; };
  /** a straight bar between two page points */
  const bar = (p, q, w, d, col, z) => box(w, Math.hypot(q[0] - p[0], q[1] - p[1]), d, col, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z, { r: w * 0.3, rot: Math.atan2(-(q[1] - p[1]), q[0] - p[0]) - Math.PI / 2 });
  /** Makey's hands in page pixels: [his right (the viewer's left), his left] */
  const hands = (g) => g.userData.hands.map(([x, y, z]) => [x, S.H - y, z]);
  return { K, words, slideQR, ticketQR, scan, jolt, slam, solid, box, bar, hands };
}
