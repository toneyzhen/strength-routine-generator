// Front and back body figure with tappable muscles. Original, schematic shapes on a 120 x 250 grid per view.
const BodyMap = (() => {
  const base =
    typeof module !== "undefined" && module.exports
      ? require("./routine.js")
      : { MUSCLES };
  const ell = (cx, cy, rx, ry) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
  // Left shape plus its mirror image across the middle (x = 60).
  const both = (cx, cy, rx, ry) =>
    ell(cx, cy, rx, ry) + ell(120 - cx, cy, rx, ry);
  const mirrored = (d) =>
    `<path d="${d}"/><path d="${d.replace(/(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)/g, (_, x, y) => `${120 - x} ${y}`)}"/>`;
  const body =
    ell(60, 16, 11, 11) +
    '<rect x="54" y="25" width="12" height="10" rx="3"/>' +
    '<path d="M38 38Q60 32 82 38L80 108Q60 116 40 108Z"/>' +
    '<path d="M40 104Q60 112 80 104L82 126Q60 134 38 126Z"/>' +
    both(31, 66, 7, 17) +
    both(27, 100, 6, 16) +
    both(25, 121, 5, 5) +
    both(49, 152, 11, 28) +
    both(48, 206, 7, 24) +
    both(47, 234, 8, 4);
  const views = {
    Front: {
      shoulders: both(34, 45, 9, 8),
      chest: mirrored("M59 42L45 42Q40 50 43 60Q52 66 59 62Z"),
      biceps: both(31, 68, 6, 13),
      forearms: both(27, 100, 5.5, 14),
      abs: '<rect x="52" y="66" width="16" height="40" rx="5"/>',
      obliques: both(45, 86, 5, 18),
      quads: both(49, 150, 10, 25),
    },
    Back: {
      "upper-back": '<path d="M46 38Q60 34 74 38L78 52L68 66L52 66L42 52Z"/>',
      shoulders: both(34, 45, 9, 8),
      lats: mirrored("M42 56L52 68L54 88Q46 88 42 78Z"),
      "lower-back": '<rect x="53" y="88" width="14" height="18" rx="4"/>',
      triceps: both(31, 66, 6, 13),
      forearms: both(27, 100, 5.5, 14),
      glutes: both(51, 118, 9.5, 10),
      hamstrings: both(49, 156, 9, 22),
      calves: both(48, 204, 6.5, 17),
    },
  };
  // levels: { muscle: 0 none | 1 helper work | 2 main work } in the current routine.
  function figure(levels, picked) {
    const view = (name, x) =>
      `<g transform="translate(${x} 0)"><g class="body-base">${body}</g>${Object.entries(
        views[name],
      )
        .map(
          ([m, shapes]) =>
            `<g class="muscle m-${levels[m] || 0}${m === picked ? " is-picked" : ""}" data-muscle="${m}"><title>${base.MUSCLES[m].label}</title>${shapes}</g>`,
        )
        .join("")}<text x="60" y="254" text-anchor="middle">${name}</text></g>`;
    return `<svg class="body-map" viewBox="0 0 250 260" aria-hidden="true">${view("Front", 0)}${view("Back", 130)}</svg>`;
  }
  return { figure, views };
})();
if (typeof module !== "undefined") module.exports = BodyMap;
