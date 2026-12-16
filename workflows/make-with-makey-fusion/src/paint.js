// Seeded paint ground (the chat brief: "makey in the paint bg"). A seed string decides the strokes (Lenny/Chimala
// "seed string" technique: variety comes from a random string, judgment from the rules below).
// Rules: the ground stays maker red; strokes are tonal reds; white is used once, as the swash that lifts Makey off
// the red (contrast, not decoration), plus a few drops.

export function rng(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

export function paintSVG(W, H, seed, o = {}) {
  const r = rng(seed), R = (a, b) => a + (b - a) * r();
  const ground = o.ground || "#ed1c24", tones = o.tones || ["#d9121b", "#f6363c", "#c80f17", "#ff4b4f"];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <filter id="bristle" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.006 0.09" numOctaves="3" seed="${Math.floor(R(1, 99))}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="38" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="rough" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.02 0.05" numOctaves="4" seed="${Math.floor(R(1, 99))}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="44" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 0.62"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="${ground}"/>`;
  if (o.mode !== "plate") {
    // paint: a few broad roller passes on one diagonal, tonal reds only
    s += `<g filter="url(#bristle)">`;
    const n = o.strokes ?? 7, ang = R(-0.22, -0.12);
    for (let i = 0; i < n; i++) {
      const y = ((i + R(0.1, 0.9)) / n) * H * 1.2 - H * 0.1, w = R(150, 300), c = tones[i % tones.length], op = R(0.35, 0.7);
      const x0 = -W * 0.2, x1 = W * 1.2, y1 = y + (x1 - x0) * ang;
      s += `<path d="M${x0},${y} L${x1},${y1}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" opacity="${op.toFixed(2)}"/>`;
    }
    s += `</g>`;
  }
  if (o.swash) {
    // a cut-paper plate behind Makey: a smooth, slightly hand-cut disc with a soft offset shadow (contrast for a red Makey)
    const { cx, cy, rx, ry } = o.swash, col = o.swashColor || "#ffffff", N = 9, pts = [];
    for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2, j = o.swash.circle ? 1 : R(0.965, 1.035); pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]); }
    const path = (P) => { let d = ""; for (let k = 0; k < P.length; k++) { const p0 = P[(k - 1 + P.length) % P.length], p1 = P[k], p2 = P[(k + 1) % P.length], p3 = P[(k + 2) % P.length];
      if (k === 0) d += `M${p1[0]},${p1[1]}`;
      d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`; } return d + "Z"; };
    const d = path(pts);
    s += o.swash.circle ? `${o.swash.flat ? "" : `<circle cx="${cx}" cy="${cy}" r="${rx}" transform="translate(6 8)" fill="#7a0a0f" opacity=".22"/>`}<circle cx="${cx}" cy="${cy}" r="${rx}" fill="${col}"/>`
      : `<path d="${d}" transform="translate(12 16)" fill="#7a0a0f" opacity=".35"/><path d="${d}" fill="${col}"/>`;
  }
  if (!o.noGrain) s += `<rect width="${W}" height="${H}" filter="url(#grain)" opacity=".16"/>`;
  s += `</svg>`;
  return s;
}
