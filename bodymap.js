// One body you can turn all the way around. The body is a set of upright, possibly tapered cylinders with
// muscle patches on their surfaces; each draw projects them for the chosen angle and paints back to front.
// Original, schematic shapes; no 3D library or model file. x: left (-) / right (+), z: front (+), y: down.
const BodyMap = (() => {
  const base =
    typeof module !== "undefined" && module.exports
      ? require("./routine.js")
      : { MUSCLES };
  const lerp = (v, k) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * k : v);
  const f = (n) => +n.toFixed(1);
  const parts = [];
  const part = (p) => (parts.push(p), p);
  const head = part({
    x: 0,
    z: 0,
    y1: 4,
    y2: 28,
    rx: 10.5,
    rz: 11,
    round: true,
  });
  part({ x: 0, z: 0, y1: 24, y2: 40, rx: 5.5, rz: 5.5 }); // neck
  const torso = part({
    x: 0,
    z: 0,
    y1: 38,
    y2: 106,
    rx: [24, 18],
    rz: [13, 11],
  });
  const pelvis = part({
    x: 0,
    z: 0,
    y1: 100,
    y2: 128,
    rx: [18, 20],
    rz: [11, 12],
  });
  const limbs = [-1, 1].map((s) => ({
    s,
    upper: part({ x: 31 * s, z: 0, y1: 40, y2: 86, rx: [8, 6], rz: [8, 6] }),
    fore: part({
      x: 33 * s,
      z: 0,
      y1: 84,
      y2: 120,
      rx: [6, 4.5],
      rz: [6, 4.5],
    }),
    hand: part({
      x: 33 * s,
      z: 0,
      y1: 118,
      y2: 132,
      rx: 4.5,
      rz: 4,
      round: true,
    }),
    thigh: part({
      x: 13 * s,
      z: 0,
      y1: 122,
      y2: 182,
      rx: [9, 6.5],
      rz: [10, 7],
    }),
    shin: part({ x: 13 * s, z: 0, y1: 180, y2: 234, rx: [6, 4], rz: [7, 4.5] }),
    foot: part({
      x: 13 * s,
      z: 4,
      y1: 232,
      y2: 242,
      rx: 5,
      rz: 9,
      round: true,
    }),
  }));

  // Muscle patches: phi is the direction the patch faces around its part (0 front, PI back, +PI/2 right).
  const patches = [];
  const patch = (m, seg, phi, y, h, w) =>
    patches.push({ m, seg, phi, y, h, w });
  const PI = Math.PI;
  for (const s of [-1, 1]) {
    patch("chest", torso, 0.42 * s, 52, 9.5, 9);
    patch("obliques", torso, 1.05 * s, 84, 15, 5);
    patch("lats", torso, 2.25 * s, 74, 15, 6);
    patch("glutes", pelvis, PI + 0.55 * s, 116, 10, 8.5);
  }
  patch("abs", torso, 0, 80, 20, 7);
  patch("upper-back", torso, PI, 54, 14, 14);
  patch("lower-back", torso, PI, 96, 8, 7);
  for (const { s, upper, fore, thigh, shin } of limbs) {
    for (const phi of [0, (s * PI) / 2, PI])
      patch("shoulders", upper, phi, 47, 7, 7);
    patch("biceps", upper, 0, 68, 12, 5.5);
    patch("triceps", upper, PI, 66, 13, 5.5);
    patch("forearms", fore, 0, 101, 13, 4.5);
    patch("forearms", fore, PI, 101, 13, 4.5);
    patch("quads", thigh, 0, 150, 24, 7);
    patch("hamstrings", thigh, PI, 152, 24, 6.5);
    patch("calves", shin, PI, 200, 17, 6);
  }

  function face(project, turn) {
    const facing = Math.cos(turn);
    if (facing <= -0.1) return "";

    // Place the marks on the rounded front of the head. The nose projects past it in profile.
    const point = (phi, y, lift = 0) => {
      const height = (2 * y - head.y1 - head.y2) / (head.y2 - head.y1);
      const radius = Math.sqrt(1 - height ** 2);
      const [x] = project(
        head.rx * radius * Math.sin(phi),
        head.rz * radius * Math.cos(phi) + lift,
      );
      return f(x);
    };
    const eyes = [-0.46, 0.46]
      .filter((phi) => Math.cos(phi + turn) > 0.15)
      .map((phi) => `<circle cx="${point(phi, 12)}" cy="12" r="1.25"/>`)
      .join("");
    const nose = `<path d="M${point(0, 14)} 14L${point(0, 17, 4.7)} 17L${point(0, 18)} 18"/>`;
    const mouth =
      facing > 0.28
        ? `<path d="M${point(-0.28, 21)} 21L${point(0.28, 21)} 21"/>`
        : "";
    return `<g class="body-face" opacity="${f(Math.min(1, (facing + 0.1) * 10))}">${eyes}${nose}${mouth}</g>`;
  }

  // levels: { muscle: 1 helper | 2 main } from the routine; angle in degrees, 0 = front, 180 = back.
  function figure(levels, picked, angle = 0) {
    const t = (angle * PI) / 180,
      c = Math.cos(t),
      sn = Math.sin(t);
    const project = (x, z) => [x * c + z * sn, -x * sn + z * c];
    const items = parts.map((p) => {
      const [X, Z] = project(p.x, p.z);
      const half = (y) => {
        const k = (y - p.y1) / (p.y2 - p.y1);
        return Math.hypot(lerp(p.rx, k) * c, lerp(p.rz, k) * sn);
      };
      return [
        Z,
        p.round
          ? `<ellipse class="body-part" cx="${f(X)}" cy="${(p.y1 + p.y2) / 2}" rx="${f(half(p.y1))}" ry="${(p.y2 - p.y1) / 2}"/>`
          : `<path class="body-part" d="M${f(X - half(p.y1))} ${p.y1}L${f(X + half(p.y1))} ${p.y1}L${f(X + half(p.y2))} ${p.y2}L${f(X - half(p.y2))} ${p.y2}Z"/>`,
      ];
    });
    for (const q of patches) {
      const facing = Math.cos(q.phi + t);
      if (facing < 0.2) continue; // turned away from you
      const k = (q.y - q.seg.y1) / (q.seg.y2 - q.seg.y1);
      const [X, Z] = project(
        q.seg.x + lerp(q.seg.rx, k) * Math.sin(q.phi),
        q.seg.z + lerp(q.seg.rz, k) * Math.cos(q.phi),
      );
      items.push([
        Z,
        `<ellipse class="muscle m-${levels[q.m] || 0}${q.m === picked ? " is-picked" : ""}" data-muscle="${q.m}" cx="${f(X)}" cy="${q.y}" rx="${f(q.w * facing)}" ry="${q.h}"><title>${base.MUSCLES[q.m].label}</title></ellipse>`,
      ]);
    }
    items.sort((a, b) => a[0] - b[0]);
    return `<svg class="body-map" viewBox="-55 0 110 248" aria-hidden="true">${items.map((i) => i[1]).join("")}${face(project, t)}</svg>`;
  }
  // Angle (degrees) that turns a muscle toward you, from the first patch drawn for it.
  function facing(m) {
    const q = patches.find((p) => p.m === m);
    const a = Math.round((-q.phi * 180) / PI);
    return ((((a + 180) % 360) + 360) % 360) - 180 || 0;
  }
  return { figure, facing };
})();
if (typeof module !== "undefined") module.exports = BodyMap;
