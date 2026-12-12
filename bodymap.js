// One body you can turn all the way around. The body is a set of upright parts whose width, depth and centre
// change with height; muscles are outlines drawn on those surfaces. Each draw projects them for the chosen
// angle and paints back to front. Original, schematic shapes; no 3D library or model file.
// x: left (-) / right (+), z: front (+), y: down.
const BodyMap = (() => {
  const base =
    typeof module !== "undefined" && module.exports
      ? require("./routine.js")
      : { MUSCLES };
  const PI = Math.PI;
  // A value along a part: a number, or evenly spaced stops eased together so bulges stay round.
  const lerp = (v, k) => {
    if (!Array.isArray(v)) return v;
    const at = Math.min(Math.max(k, 0), 1) * (v.length - 1);
    const i = Math.min(v.length - 2, Math.floor(at));
    const u = (1 - Math.cos((at - i) * PI)) / 2;
    return v[i] + (v[i + 1] - v[i]) * u;
  };
  const f = (n) => +n.toFixed(1);
  const parts = [];
  const part = (p) => (parts.push(p), p);
  part({ x: 0, z: 0, y1: 24, y2: 40, rx: [5.5, 7.5], rz: [5.5, 6] }); // neck, listed first so the head covers it
  // Skull widest at the temples, narrowing to a jaw and chin that sit forward.
  const head = part({
    x: 0,
    z: [-1, -0.5, 0, 0.5, 1.2, 2],
    y1: 5.5,
    y2: 28,
    rx: [5, 9, 9.5, 8.8, 6.8, 3.5],
    rz: [6, 10, 10.5, 10, 8.5, 5.5],
  });
  for (const s of [-1, 1])
    part({
      x: 9 * s,
      z: -0.5,
      y1: 14,
      y2: 20.5,
      rx: 1.3,
      rz: 2.6,
      round: true,
    }); // ears
  const torso = part({
    x: 0,
    z: [-1, 0, 1, 0.5, 0, 0, -0.5, -0.5],
    y1: 36,
    y2: 104,
    rx: [14, 22.5, 23.5, 22, 19.5, 17.5, 17, 17.5],
    rz: [8, 11, 12.5, 12, 11, 10, 10, 10.5],
  });
  const pelvis = part({
    x: 0,
    z: [-0.5, -1, -1, 0],
    y1: 98,
    y2: 128,
    rx: [17.5, 19.5, 19, 17],
    rz: [10.5, 11.5, 12, 11],
  });
  const limbs = [-1, 1].map((s) => ({
    s,
    upper: part({
      x: [27 * s, 29 * s, 30.5 * s, 31.5 * s, 32.5 * s],
      z: 0,
      y1: 41,
      y2: 86,
      rx: [7.5, 8, 6.5, 6.2, 5.2],
      rz: [7.5, 7.5, 6.8, 6.5, 5.5],
    }),
    fore: part({
      x: [32.5 * s, 34.5 * s, 36 * s],
      z: 0,
      y1: 84,
      y2: 120,
      rx: [5.6, 5.8, 4.6, 3.6],
      rz: [5.2, 5.5, 4.2, 3.2],
    }),
    // Palms face the body, so the hand is thin from the front and wide from the side.
    hand: part({
      x: 36.5 * s,
      z: 0,
      y1: 117,
      y2: 135,
      rx: [3.2, 3.6, 3, 2.2],
      rz: [3.6, 5, 4.6, 3],
    }),
    thigh: part({
      x: [11 * s, 11.5 * s, 11.5 * s, 11 * s],
      z: [0, 0.5, 0.5, 0],
      y1: 122,
      y2: 182,
      rx: [9.5, 9, 7.5, 6],
      rz: [10.5, 9.5, 8, 6.5],
    }),
    shin: part({
      x: [11 * s, 11 * s, 11.2 * s, 11.5 * s],
      z: [0, -1.2, -0.8, 0, 0],
      y1: 180,
      y2: 234,
      rx: [5.8, 6, 5, 4.2, 3.8],
      rz: [6.2, 7, 5.5, 4.4, 4],
    }),
    // Narrow at the ankle, a long flat sole from heel to toe.
    foot: part({
      x: 11.5 * s,
      z: [0, 1.5, 3.5, 4.5],
      y1: 230,
      y2: 242,
      rx: [3.8, 4.2, 4.6, 4.8],
      rz: [4, 6, 9, 10],
      cap: 0.12,
    }),
  }));

  // A point on a part's surface: phi is the direction around it (0 front, PI back, +PI/2 right).
  const surface = (p, phi, y) => {
    const k = (y - p.y1) / (p.y2 - p.y1);
    return [
      lerp(p.x, k) + lerp(p.rx, k) * Math.sin(phi),
      lerp(p.z, k) + lerp(p.rz, k) * Math.cos(phi),
    ];
  };

  // Muscles: centred at phi / y, h tall and w wide along the surface; taper > 0 widens the top;
  // lean (radians) moves the top that way and the bottom the other.
  const patches = [];
  const patch = (m, seg, phi, y, h, w, taper = 0, lean = 0) =>
    patches.push({ m, seg, phi, y, h, w, taper, lean });
  for (const s of [-1, 1]) {
    patch("chest", torso, 0.44 * s, 53, 8.5, 10, 0.3, 0.22 * s);
    for (const y of [67, 78, 89]) patch("abs", torso, 0.14 * s, y, 4.6, 3.6);
    patch("obliques", torso, 1.0 * s, 82, 13, 5);
    patch("lats", torso, 2.3 * s, 72, 16, 7, 0.35, -0.3 * s);
    patch("lower-back", torso, PI + 0.15 * s, 95, 10, 3.5);
    patch("glutes", pelvis, PI + 0.5 * s, 115, 10, 9);
  }
  patch("upper-back", torso, PI, 55, 14, 15, 0.4);
  for (const { s, upper, fore, thigh, shin } of limbs) {
    patch("shoulders", upper, (s * PI) / 2, 47, 8, 13, 0.3);
    patch("biceps", upper, 0, 68, 11, 5.5);
    patch("triceps", upper, PI, 66, 13, 6);
    patch("forearms", fore, 0, 100, 13, 5, 0.4);
    patch("forearms", fore, PI, 100, 13, 5, 0.4);
    patch("quads", thigh, 0, 150, 24, 8, 0.35);
    patch("hamstrings", thigh, PI, 152, 24, 7);
    patch("calves", shin, PI, 198, 15, 7, 0.4);
  }

  function face(project, turn) {
    const facing = Math.cos(turn);
    if (facing <= -0.1) return "";

    // Place the marks on the front of the head. The nose projects past it in profile.
    const point = (phi, y, lift = 0) => {
      const [x, z] = surface(head, phi, y);
      return f(project(x + lift * Math.sin(phi), z + lift * Math.cos(phi))[0]);
    };
    const features = [-0.42, 0.42]
      .filter((phi) => Math.cos(phi + turn) > 0.15)
      .map((phi) => {
        const side = Math.sign(phi);
        const eye = `<ellipse class="body-eye" cx="${point(phi, 15)}" cy="15" rx="${f(1.5 * Math.cos(phi + turn))}" ry="0.75"/>`;
        const brow = `<path d="M${point(phi - 0.22 * side, 13.3)} 13.3Q${point(phi, 12.4)} 12.4 ${point(phi + 0.26 * side, 13)} 13"/>`;
        return eye + brow;
      })
      .join("");
    const nose = `<path d="M${point(0, 15.5, 0.6)} 15.5L${point(0, 19.4, 2.4)} 19.4Q${point(0, 20.4, 1.4)} 20.6 ${point(0.12, 20.2)} 20.2"/>`;
    const mouth =
      facing > 0.28
        ? `<path d="M${point(-0.3, 23)} 23Q${point(0, 23.7, 0.6)} 23.7 ${point(0.3, 23)} 23"/>`
        : "";
    return `<g class="body-face" opacity="${f(Math.min(1, (facing + 0.1) * 10))}">${features}${nose}${mouth}</g>`;
  }

  // Hair: the skull above a hairline that sits on the forehead, clears the ears and drops to the nape.
  // Its top follows a shape a little fuller than the skull.
  const hair = { x: 0, z: -1, y1: 1.8, y2: 24, rx: 10.1, rz: 11.6 };
  const hairline = (phi) => {
    const a = Math.abs(Math.atan2(Math.sin(phi), Math.cos(phi)));
    const back = Math.min(1, Math.max(0, (a - 1.75) / 0.8)); // 0 above the ear, 1 across the back
    return (
      8.6 + 1.9 * Math.min(a, 1.5) ** 2 + (6.5 * (1 - Math.cos(back * PI))) / 2
    );
  };
  function hairPath(project, turn) {
    // The hairline across the half of the head facing you, left edge to right edge.
    const line = Array.from({ length: 25 }, (_, i) => {
      const phi = -PI / 2 + (PI * i) / 24 - turn,
        y = hairline(phi);
      return [project(...surface(head, phi, y))[0], y];
    });
    const hx = project(hair.x, hair.z)[0],
      hy = (hair.y1 + hair.y2) / 2,
      hry = (hair.y2 - hair.y1) / 2,
      hrx = Math.hypot(hair.rx * Math.cos(turn), hair.rz * Math.sin(turn));
    const edge = (y) => hrx * Math.sqrt(Math.max(0, 1 - ((y - hy) / hry) ** 2));
    const yL = line[0][1],
      yR = line[24][1];
    return `<path class="body-hair" d="M${line.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}L${f(hx + edge(yR))} ${f(yR)}A${f(hrx)} ${hry} 0 ${(yL + yR) / 2 > hy ? 1 : 0} 0 ${f(hx - edge(yL))} ${f(yL)}Z"/>`;
  }

  // Lit from the front: parts darken toward their edges, wherever the body is turned.
  const defs = `<defs><linearGradient id="body-shade"><stop offset="0" class="shade-edge"/><stop offset="0.38" class="shade-light"/><stop offset="1" class="shade-edge"/></linearGradient>${[
    0, 1, 2,
  ]
    .map(
      (n) =>
        `<linearGradient id="shade-${n}"><stop offset="0" class="m${n}-edge"/><stop offset="0.4" class="m${n}-mid"/><stop offset="1" class="m${n}-edge"/></linearGradient>`,
    )
    .join("")}</defs>`;

  // levels: { muscle: 1 helper | 2 main } from the routine; angle in degrees, 0 = front, 180 = back.
  function figure(levels, picked, angle = 0) {
    const t = (angle * PI) / 180,
      c = Math.cos(t),
      sn = Math.sin(t);
    const project = (x, z) => [x * c + z * sn, -x * sn + z * c];
    const items = parts.map((p) => {
      const at = (y) => {
        const k = (y - p.y1) / (p.y2 - p.y1);
        const [X] = project(lerp(p.x, k), lerp(p.z, k));
        return [X, Math.hypot(lerp(p.rx, k) * c, lerp(p.rz, k) * sn)];
      };
      const Z = project(lerp(p.x, 0.5), lerp(p.z, 0.5))[1];
      if (p.round) {
        const [X, half] = at(p.y1);
        return [
          Z,
          `<ellipse class="body-part" cx="${f(X)}" cy="${(p.y1 + p.y2) / 2}" rx="${f(half)}" ry="${(p.y2 - p.y1) / 2}"/>`,
        ];
      }
      // Sides sampled down the part, rounded ends so joints overlap smoothly.
      const ys = Array.from(
        { length: 13 },
        (_, i) => p.y1 + ((p.y2 - p.y1) * i) / 12,
      );
      const rows = ys.map((y) => [at(y), y]);
      const [[x1, h1]] = rows[0],
        [[x2, h2]] = rows[12];
      const right = rows.map(([[x, h], y]) => `${f(x + h)} ${f(y)}`).join("L");
      const left = rows
        .reverse()
        .map(([[x, h], y]) => `${f(x - h)} ${f(y)}`)
        .join("L");
      return [
        Z,
        `<path class="body-part" d="M${f(x1 - h1)} ${p.y1}A${f(h1)} ${f(h1 * (p.cap ?? 0.5))} 0 0 1 ${right}A${f(h2)} ${f(h2 * (p.cap ?? 0.5))} 0 0 1 ${left}Z"/>`,
      ];
    });
    for (const q of patches) {
      const k = (q.y - q.seg.y1) / (q.seg.y2 - q.seg.y1);
      const r = (lerp(q.seg.rx, k) + lerp(q.seg.rz, k)) / 2;
      const seen = Math.atan2(Math.sin(q.phi + t), Math.cos(q.phi + t));
      // How squarely its nearer half faces you; wide muscles like the shoulder stay visible longer.
      const facing = Math.cos(Math.max(0, Math.abs(seen) - q.w / r / 2));
      if (facing < 0.2) continue; // turned away from you
      // A rounded-rectangle outline on the surface, kept on the half facing you so it squashes at the edge.
      const outline = Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * 2 * PI,
          dx = Math.cos(a),
          dy = Math.sin(a);
        const sx = Math.sign(dx) * Math.abs(dx) ** 0.8,
          sy = Math.sign(dy) * Math.abs(dy) ** 0.8;
        const along =
          seen - q.lean * sy + ((q.w * (1 - q.taper * sy)) / r) * sx;
        const phi = Math.min(PI / 2, Math.max(-PI / 2, along)) - t;
        const [X] = project(...surface(q.seg, phi, q.y + q.h * sy));
        return `${f(X)} ${f(q.y + q.h * sy)}`;
      });
      const [, Z] = project(...surface(q.seg, q.phi, q.y));
      const d = `M${outline.join("L")}Z`;
      items.push([
        Z,
        `<path class="muscle-hit" data-muscle="${q.m}" d="${d}"/><path class="muscle m-${levels[q.m] || 0}${q.m === picked ? " is-picked" : ""}" data-muscle="${q.m}" opacity="${f(0.6 + 0.4 * facing)}" d="${d}"><title>${base.MUSCLES[q.m].label}</title></path>`,
      ]);
    }
    items.sort((a, b) => a[0] - b[0]);
    // The parts drawn once more, behind everything, with a thick edge: an outline round the body, no seams inside.
    const outline = items
      .filter(
        (i) =>
          i[1].startsWith('<path class="body-part"') ||
          i[1].startsWith('<ellipse class="body-part"'),
      )
      .map((i) => i[1].replace('class="body-part"', 'class="body-outline"'))
      .join("");
    return `<svg class="body-map" viewBox="-55 0 110 248" aria-hidden="true">${defs}${outline}${items.map((i) => i[1]).join("")}${hairPath(project, t)}${face(project, t)}</svg>`;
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
