// The headline is the print: everything is planned in outline first, then the nozzle fills the second sentence in.
// Tied to 3D printing. Needs a headline in two parts whose last line ends with a full stop (the nozzle rests on it).
import { THREE, C, kit, clamp, lerp, io, hermite, autoRows } from "/r/lib.js";
export const T = 14, still = 12.6, sfx = [["whoosh-short.mp3", 0.1, 0.4], ["impact-bass-1.mp3", 8.05, 0.5], ["pop.mp3", 8.4, 0.35], ["pop.mp3", 8.75, 0.35]];
export async function create(S, a) {
  const st = a.fmt === "story", K = await kit(S, { ...a, ground: C.white }), { W, H, Y, bg, sc, head } = K, X = 56, w = W - 112;
  // the sizes: hand-set ones from the spec (tune: [height, inset] a line), else each line to its natural width; the last two lines leave room for the head
  const gap = st ? 25 : 19, lines = a.rows.flat(), n = lines.length, last = n - 1, room = st ? 190 : 150, sizes = a.tune ? a.tune.map(([h, q = 0]) => [h, w - q]) : autoRows(lines, (i) => (i === last ? w - room : i === last - 1 ? w - (st ? 310 : 340) : w), (st ? 996 : 802) - gap * (n - 5)), all0 = lines.map((t, i) => [t, ...sizes[i]]), plan = all0.slice(0, a.rows[0].length), fill = all0.slice(a.rows[0].length); all0.forEach((q) => K.checkLine(q[0], q[2], q[1]));
  let y = st ? 326 : 130; const B1 = st ? 9 : 7.4, B2 = st ? 15 : 13, IN = st ? 12.5 : 10.5, rows = (R) => R.flatMap(([t, h, ww = w]) => { const r = K.row(t, X, y, ww, h); y += h + gap; return r; }), PO = rows(plan), FO = rows(fill), tp = (os, b, o) => os.flatMap((q) => K.toolpath(q, b, o));
  const LW = FO.at(-1), DOT = LW.dot; DOT.x = LW.x + LW.w + DOT.r * 1.5 + (st ? 52 : 46); // room for the head beside the D
  const A = tp(PO, B1, { max: 1, p: 0.82 }), O2 = tp(FO, B1, { max: 1 }), Z = tp(FO, B2), Q = tp(FO, IN, { at: 1, max: 2 }).map((g) => { const loops = g.loops.filter((l) => l.len > IN * 9); return { ...g, loops, len: loops.reduce((q, l) => q + l.len, 0) }; });
  const thin = tp(FO, IN * 0.6, { at: 1, max: 1 }); Q.forEach((g, i) => { if (!g.loops.length && thin[i]) Q[i] = thin[i]; }); // the I is too narrow for the full inset
  const times = (G, t0, t1) => { const v = G.map((g) => g.len ** 0.6), tot = v.reduce((s, q) => s + q, 0); let c = 0; return G.map((g, i) => { const r = [t0 + (c / tot) * (t1 - t0), t0 + ((c + v[i]) / tot) * (t1 - t0)]; c += v[i]; return r; }); };
  const rA = times(A, 0.35, 2.3), rO = times(O2, 2.3, 3.4), rZ = times(Z, 3.5, 8.0), all = [...A.map((g, i) => [g, rA[i]]), ...O2.map((g, i) => [g, rO[i]]), ...Z.map((g, i) => [g, rZ[i]])], L = Z.at(-1), rest = { x: DOT.x, y: DOT.y - DOT.r };
  const path = hermite([[0, { x: X - 40, y: A[0].y }], ...all.map(([g, r]) => [(r[0] + r[1]) / 2, { x: (g.x + g.x1) / 2, y: g.y + g.h * 0.55 }]), [8.2, rest], [99, rest]], 0.6), U = st ? 200 : 160, P = head(U, { yaw: 0.72, plate: 28, wire: false, tube: [[0.4, 4, 0], [5, 9.5, 0], [16, 12, 0], [60, 12.5, 0], [260, 12.5, 0]] }); sc.add(P);
  return { frame(t) { K.clear(); K.reset(); const pt = a.poster ? rZ.at(-1)[1] - 0.001 : t; // the poster is caught on the full stop
    const p = path(pt); let tip = null, z = a.poster ? 1 : lerp(1.42, 1, io((t - 1.6) / 1.9)); K.view(z, lerp(p.x + 40, W / 2, io((t - 1.2) / 2.3)), lerp(p.y + 60, H / 2, io((t - 1.2) / 2.3)));
    const run = (G, R, b, col, shade) => G.forEach((g, i) => { const k = (pt - R[i][0]) / (R[i][1] - R[i][0]), q = K.drawPath(bg, g, k, b, col, shade); if (k > 0 && k < 1) tip = q; });
    run(A, rA, B1 / 0.74, C.cyan); O2.forEach((g, i) => { if (pt < rZ[i][1]) run([g], [rO[i]], B1 / 0.74, C.cyan); });
    Z.forEach((g, i) => { const k = (pt - rZ[i][0]) / (rZ[i][1] - rZ[i][0]); if (k <= 0) return; const q = K.drawPath(bg, g, k, B2, C.red, C.red); if (k < 1) tip = q; const c = Q[i]; if (c) { bg.save(); if (k < 1) { bg.beginPath(); } K.contours(bg, c, k * 1.02 - 0.03, C.white, st ? 4 : 3.4); bg.restore(); } });
    // in the hold a glint runs along the filament
    if (!a.poster && t > 8.6) Q.forEach((c, i) => { const u = (t - 8.8 - c.x / 900) % 2.6; if (u > 0 && u < 0.9) { bg.save(); bg.globalAlpha = Math.sin((u / 0.9) * Math.PI) * 0.9; K.contours(bg, c, 1, C.white, 6.5); bg.restore(); } });
    const end = a.poster ? 1 : io((t - 7.9) / 0.3), nx = lerp(tip ? lerp(p.x, tip[0], 0.6) : p.x, rest.x, end), ny = lerp(tip ? lerp(p.y, tip[1], 0.6) : p.y, rest.y, end), done = a.poster ? 0 : io((t - 8.3) / 0.6); P.position.set(nx, Y(ny - done * (12 + 5 * Math.sin(t * 2.4))), 400); P.rotation.set(0.2, 0, 0); P.userData.fan.rotation.z = -t * 9;
    K.header(t, a.poster ? 0 : 3.2, st ? 240 : 52, C.ink, C.red, C.white); K.info(t, 8.4, st ? 1712 : 1310, { col: C.ink });
    K.render(); } };
}
