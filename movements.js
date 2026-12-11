// Named variations and a shared, original vector movement vocabulary.
const Movements = (() => {
  const base =
    typeof module !== "undefined" && module.exports
      ? require("./routine.js")
      : { EXERCISES };
  const names = {
    "Push-up": ["Counter push-up", "Floor push-up", "Feet-elevated push-up"],
    Squat: ["Chair squat", "Bodyweight squat", "Paused squat"],
    Plank: ["Kneeling plank", "Forearm plank", "One-foot plank"],
    "Pull-up": ["Slow pull-up lowering", "Pull-up", "Paused pull-up"],
    "Chin-up": ["Slow chin-up lowering", "Chin-up", "Paused chin-up"],
    "Goblet squat": [
      "Bodyweight squat",
      "Goblet squat",
      "Heavier goblet squat",
    ],
    "Wall push-up": [
      "Close-stance wall push-up",
      "Wall push-up",
      "Long-stance wall push-up",
    ],
    "Kneeling push-up": [
      "Short-range kneeling push-up",
      "Kneeling push-up",
      "Paused kneeling push-up",
    ],
    "Split squat": ["Shallow split squat", "Split squat", "Paused split squat"],
    "Step-up": ["Supported low step-up", "Step-up", "Paused step-up"],
    "Lateral lunge": [
      "Shallow lateral lunge",
      "Lateral lunge",
      "Paused lateral lunge",
    ],
    "Kettlebell deadlift": [
      "Lighter kettlebell deadlift",
      "Kettlebell deadlift",
      "Heavier kettlebell deadlift",
    ],
    "Bent-over dumbbell row": [
      "Lighter bent-over dumbbell row",
      "Bent-over dumbbell row",
      "Paused bent-over dumbbell row",
    ],
    "Seated band row": [
      "Light-tension seated band row",
      "Seated band row",
      "Paused seated band row",
    ],
    "Single-arm overhead press": [
      "Seated single-arm overhead press",
      "Single-arm overhead press",
      "Heavier single-arm overhead press",
    ],
    "Band squat": ["Bodyweight squat", "Band squat", "Stronger-band squat"],
    "Bulgarian split squat": [
      "Split squat",
      "Rear-foot-elevated split squat",
      "Paused rear-foot-elevated split squat",
    ],
    "Dumbbell bench press": [
      "Lighter dumbbell bench press",
      "Dumbbell bench press",
      "Heavier dumbbell bench press",
    ],
    "Dumbbell floor press": [
      "Lighter dumbbell floor press",
      "Dumbbell floor press",
      "Heavier dumbbell floor press",
    ],
    "Band chest press": [
      "Light-tension band chest press",
      "Band chest press",
      "Higher-tension band chest press",
    ],
    "One-arm row": [
      "Lighter one-arm row",
      "One-arm row",
      "Heavier one-arm row",
    ],
    "Band row": [
      "Light-tension band row",
      "Band row",
      "Higher-tension band row",
    ],
    "Doorframe row": [
      "Upright doorframe row",
      "Doorframe row",
      "Deeper-lean doorframe row",
    ],
    "Romanian deadlift": [
      "Light, short-range Romanian deadlift",
      "Romanian deadlift",
      "Heavier Romanian deadlift",
    ],
    "Band deadlift": [
      "Light-band deadlift",
      "Band deadlift",
      "Stronger-band deadlift",
    ],
    "Glute bridge": [
      "Short-range glute bridge",
      "Glute bridge",
      "Single-leg glute bridge",
    ],
    "Single-leg Romanian deadlift": [
      "Kickstand hip hinge",
      "Single-leg hip hinge",
      "Backpack single-leg hip hinge",
    ],
    "Hanging knee raise": [
      "Hip-height knee raise",
      "Hanging knee raise",
      "Hanging straight-leg raise",
    ],
    "Weighted reverse lunge": [
      "Supported reverse lunge",
      "Weighted reverse lunge",
      "Heavier reverse lunge",
    ],
    "Reverse lunge": [
      "Supported reverse lunge",
      "Reverse lunge",
      "Backpack reverse lunge",
    ],
    "Pistol squat to a chair": [
      "One-leg sit, two-leg stand",
      "One-leg chair squat",
      "Lower-seat one-leg squat",
    ],
    "Weighted hip thrust": [
      "Bodyweight hip thrust",
      "Weighted hip thrust",
      "Heavier hip thrust",
    ],
    "Single-leg glute bridge": [
      "Two-leg glute bridge",
      "Single-leg glute bridge",
      "Shoulders-elevated one-leg bridge",
    ],
    Dip: ["Foot-assisted dip", "Dip", "Paused dip"],
    "Calf raise": ["Floor calf raise", "Calf raise", "Paused calf raise"],
    "Side plank": ["Kneeling side plank", "Side plank", "Leg-lift side plank"],
    Superman: ["Arms-only superman", "Superman", "Long-hold superman"],
    "Biceps curl": [
      "Lighter biceps curl",
      "Biceps curl",
      "Heavier biceps curl",
    ],
    "Band curl": ["Light-band curl", "Band curl", "Stronger-band curl"],
    "Backpack curl": [
      "Lighter backpack curl",
      "Backpack curl",
      "Heavier backpack curl",
    ],
    "Triceps extension": [
      "Seated triceps extension",
      "Overhead triceps extension",
      "Heavier triceps extension",
    ],
    "Farmer carry": [
      "Lighter farmer carry",
      "Farmer carry",
      "Heavier farmer carry",
    ],
    "Dead hang": ["Supported hang", "Dead hang", "Towel hang"],
    "Kettlebell swing": [
      "Kettlebell deadlift",
      "Kettlebell swing",
      "Heavier kettlebell swing",
    ],
    "Hip thrust": ["Floor glute bridge", "Hip thrust", "Paused hip thrust"],
    "Pallof press": [
      "Close-stance Pallof press",
      "Pallof press",
      "Far-stance Pallof press",
    ],
    "Close-grip push-up": [
      "Counter close-grip push-up",
      "Close-grip floor push-up",
      "Feet-elevated close-grip push-up",
    ],
    "Overhead press": [
      "Light seated overhead press",
      "Overhead press",
      "Heavier overhead press",
    ],
    "Band overhead press": [
      "Light-band seated press",
      "Band overhead press",
      "Stronger-band overhead press",
    ],
    "Pike push-up": [
      "Hands-elevated pike push-up",
      "Pike push-up",
      "Feet-elevated pike push-up",
    ],
    "Reverse fly": [
      "Unweighted reverse fly",
      "Dumbbell reverse fly",
      "Weighted, paused reverse fly",
    ],
    "Band pull-apart": [
      "Wide-grip band pull-apart",
      "Band pull-apart",
      "Narrow-grip band pull-apart",
    ],
    "Prone Y-raise": [
      "Alternating-arm Y-raise",
      "Prone Y-raise",
      "Long-hold Y-raise",
    ],
    "Dead bug": ["Leg-only dead bug", "Dead bug", "Slow-tempo dead bug"],
    "Hollow body hold": [
      "Tucked hollow hold",
      "Hollow body hold",
      "Low-leg hollow hold",
    ],
    "Stand on one leg": [
      "Fingertip-supported balance",
      "One-leg balance",
      "Hands-hovering one-leg balance",
    ],
    "Walk backward": [
      "Supported backward walk",
      "Backward walk",
      "Slow backward walk",
    ],
  };
  const specific = {
    "Push-up": [
      "Hands on a counter or wall. Keep your body straight, lower your chest toward your hands, then press away.",
      null,
      "Hands on the floor, feet on a sturdy step or low chair. Keep your body straight as you lower and press up.",
    ],
    Squat: [
      "Sit onto a chair and stand back up.",
      null,
      "Squat down, pause for 3 seconds at the bottom, then stand up.",
    ],
    Plank: [
      "Forearms and knees on the floor. Keep your trunk straight and hold.",
      null,
      "Hold a forearm plank with one foot lifted a few inches. Switch feet halfway.",
    ],
    "Pull-up": [
      null,
      null,
      "Pull until your chin is over the bar. Pause for 2 seconds, then lower slowly.",
    ],
    "Chin-up": [
      null,
      null,
      "With palms facing you, pull your chin above the bar. Pause for 2 seconds, then lower slowly.",
    ],
    "Goblet squat": [
      "Feet shoulder-width apart. Squat down and stand up without added weight.",
    ],
    "Band squat": [
      "Feet shoulder-width apart. Squat down and stand up without a band.",
    ],
    "Bulgarian split squat": [
      "Stand with one foot forward and your back foot on the floor. Lower straight down, then stand up. Switch legs.",
    ],
    "Glute bridge": [
      null,
      null,
      "Lie on your back with one foot planted and the other lifted. Push through the planted heel to lift your hips, then lower. Switch legs.",
    ],
    "Single-leg glute bridge": [
      "Lie on your back, knees bent, both feet planted. Push through both heels to lift your hips, then lower.",
    ],
    "Weighted reverse lunge": [
      "Without added weight, hold a chair for balance. Step one foot back, bend both knees, then stand up. Alternate legs.",
    ],
    "Calf raise": [
      "Stand on the floor, holding a counter. Rise onto your toes, then lower slowly.",
    ],
    "Side plank": [
      "Lie on your side, forearm under your shoulder, knees bent. Lift your hips off the floor. Hold, then switch sides.",
    ],
    Superman: [
      "Lie face down, arms overhead. Lift only your arms and chest a few inches, hold for 2 seconds, then lower.",
    ],
    "Kettlebell swing": [
      "Stand over the kettlebell, feet wider than your shoulders. Hinge at your hips with a flat back, grip it and stand tall. Lower it the same way.",
    ],
    "Hip thrust": [
      "Lie on your back, knees bent. Push through your heels to lift your hips, then lower slowly.",
    ],
    "Weighted hip thrust": [
      "Upper back against a bench, with no added weight. Push through your heels to lift your hips level, then lower.",
    ],
    "Band overhead press": [
      "Sit with a light band secured beneath your feet, handles at your shoulders. Press overhead, then lower slowly.",
    ],
    "Reverse fly": [
      "Hinge forward with a flat back and empty hands hanging down. Lift your arms out to the sides, then lower.",
    ],
    "Dead bug": [
      "Lie on your back, knees bent over your hips and arms still. Lower one leg toward the floor, return, then switch.",
    ],
    "Hollow body hold": [
      "Lie on your back with knees bent and arms by your sides. Keep your low back pressed into the floor and lift your shoulders. Hold.",
    ],
    "Hanging knee raise": [
      "Hang from the bar or support yourself on dip bars. Lift your knees to hip height, then lower slowly.",
    ],
    "Pike push-up": [
      "Hands on a sturdy step or low chair, hips high. Bend your elbows to lower your head toward your hands, then push back up.",
      null,
      "Hands on the floor, feet on a sturdy chair, hips high. Bend your elbows to lower your head toward the floor, then push back up.",
    ],
    "Doorframe row": [
      "Grip both sides of a solid doorway at chest height. Stay fairly upright as you lean back and pull your chest toward the frame.",
      null,
      "Grip a solid doorway at chest height. Lean back further with straight arms, then pull your chest toward the frame.",
    ],
  };
  const weightNames = new Set(
    base.EXERCISES.filter((e) => /dumbbell|kettlebell|weight/i.test(e.how)).map(
      (e) => e.name,
    ),
  );
  function variation(exercise, version = "standard") {
    const e =
      typeof exercise === "string"
        ? base.EXERCISES.find((e) => e.name === exercise)
        : base.EXERCISES.find((e) => e.name === exercise.name) || exercise;
    const i = ["easier", "standard", "harder"].indexOf(version);
    let cue =
      specific[e.name]?.[i] ||
      (version === "standard" ? e.how : `${e.how} ${e[version]}`);
    if (["Pull-up", "Chin-up"].includes(e.name) && version === "easier")
      cue = `Grip the bar, palms ${e.name === "Pull-up" ? "facing away" : "facing you"}. Jump to the top, then lower yourself slowly for 3–5 seconds.`;
    let loadKind = weightNames.has(e.name)
      ? "weight"
      : e.needs.flat().includes("bands")
        ? "band"
        : "none";
    if (
      version === "easier" &&
      /without weight|without the band|no weight|no band|no weight|two-leg|squat without/i.test(
        e.easier,
      )
    )
      loadKind = "none";
    if (
      version === "harder" &&
      /backpack/i.test(e.harder) &&
      !["Pull-up", "Chin-up"].includes(e.name)
    )
      loadKind = "weight";
    const side =
      e.name === "Glute bridge" && version === "harder"
        ? "leg"
        : e.name === "Single-leg glute bridge" && version === "easier"
          ? ""
          : e.side;
    return { name: names[e.name]?.[i] || e.name, cue, loadKind, side };
  }
  const forVariation = (e, version) => ({
    ...e,
    side: variation(e, version).side,
  });
  const dedicatedPoses = {
    "Wall push-up": "wallPush",
    "Kneeling push-up": "kneelingPush",
    "Split squat": "splitSquat",
    "Step-up": "stepUp",
    "Lateral lunge": "lateralLunge",
    "Kettlebell deadlift": "kettlebellDeadlift",
    "Seated band row": "seatedRow",
  };
  function family(e) {
    const n = e.name;
    if (Object.hasOwn(dedicatedPoses, n)) return dedicatedPoses[n];
    if (/Pike/.test(n)) return "pike";
    if (/swing/.test(n)) return "hinge";
    if (/Calf/.test(n)) return "calf";
    if (/curl/.test(n)) return "curl";
    if (/Triceps/.test(n)) return "triceps";
    if (/Side plank/.test(n)) return "plank";
    if (/Superman/.test(n)) return "yraise";
    if (/carry/.test(n)) return "carry";
    if (n === "Dead hang") return "hang";
    if (/Pallof/.test(n)) return "chest";
    if (/push-up/i.test(n)) return "push";
    if (/bench press|floor press/.test(n)) return "bench";
    if (/chest press/.test(n)) return "chest";
    if (/overhead press/i.test(n)) return "press";
    if (/knee raise/.test(n)) return "knees";
    if (/Pull-up|Chin-up/.test(n)) return "pull";
    if (n === "Dip") return "dip";
    if (/squat|lunge/i.test(n))
      return /split|lunge|Pistol/.test(n) ? "lunge" : "squat";
    if (/row/i.test(n)) return "row";
    if (/deadlift/i.test(n)) return "hinge";
    if (/bridge|thrust/i.test(n)) return "bridge";
    if (/Plank/.test(n)) return "plank";
    if (/Dead bug/.test(n)) return "bug";
    if (/Hollow/.test(n)) return "hollow";
    if (n === "Band pull-apart") return "apart";
    if (/fly|pull-apart/.test(n)) return "fly";
    if (/Y-raise/.test(n)) return "yraise";
    if (/one leg/.test(n)) return "balance";
    return "walk";
  }
  // head, shoulder, hip, elbow, wrist, knee, ankle, optional far knee/ankle and arm.
  const poses = {
    apart: [
      [
        100, 25, 100, 45, 100, 85, 125, 59, 111, 70, 95, 110, 83, 136, 117, 111,
        135, 136,
      ],
      [
        100, 25, 100, 45, 100, 85, 130, 49, 162, 50, 95, 110, 83, 136, 117, 111,
        135, 136,
      ],
    ],
    squat: [
      [100, 25, 100, 45, 100, 85, 80, 60, 65, 52, 98, 110, 98, 136],
      [85, 48, 88, 68, 120, 92, 65, 77, 48, 65, 92, 104, 98, 136],
    ],
    lunge: [
      [
        100, 24, 100, 45, 100, 84, 88, 65, 88, 86, 90, 109, 80, 136, 120, 108,
        135, 136,
      ],
      [
        92, 49, 94, 70, 98, 100, 80, 85, 75, 102, 65, 103, 65, 136, 126, 124,
        147, 136,
      ],
    ],
    push: [
      [50, 75, 65, 88, 117, 108, 65, 109, 65, 135, 145, 121, 172, 135],
      [45, 103, 62, 115, 117, 124, 83, 123, 65, 135, 146, 130, 172, 135],
    ],
    wallPush: [
      [113, 27, 126, 45, 153, 84, 99, 51, 64, 55, 163, 110, 172, 136],
      [77, 37, 94, 57, 132, 93, 101, 80, 64, 55, 152, 114, 172, 136],
    ],
    kneelingPush: [
      [54, 82, 70, 93, 124, 113, 69, 112, 68, 137, 155, 137, 178, 127],
      [53, 104, 70, 116, 124, 125, 88, 126, 68, 137, 155, 137, 178, 127],
    ],
    splitSquat: [
      [
        101, 24, 102, 44, 102, 84, 95, 64, 95, 84, 83, 109, 72, 136, 127, 109,
        143, 136,
      ],
      [
        92, 49, 94, 68, 99, 101, 90, 87, 90, 105, 73, 109, 72, 136, 115, 128,
        143, 136,
      ],
    ],
    stepUp: [
      [
        112, 27, 116, 47, 123, 83, 108, 66, 93, 77, 91, 96, 81, 115, 128, 109,
        132, 136,
      ],
      [
        79, 6, 82, 25, 83, 63, 77, 45, 74, 64, 81, 90, 81, 115, 102, 89, 117,
        114,
      ],
    ],
    lateralLunge: [
      [
        100, 25, 100, 45, 100, 85, 79, 60, 92, 74, 127, 110, 151, 136, 73, 109,
        49, 136,
      ],
      [
        125, 44, 125, 64, 125, 96, 104, 76, 117, 83, 155, 111, 151, 136, 85,
        115, 49, 136,
      ],
    ],
    kettlebellDeadlift: [
      [78, 59, 91, 75, 132, 96, 92, 100, 91, 122, 106, 113, 100, 136],
      [102, 24, 105, 44, 106, 83, 96, 72, 94, 99, 102, 110, 100, 136],
    ],
    seatedRow: [
      [
        130, 46, 130, 66, 134, 130, 104, 73, 76, 83, 88, 110, 61, 136, 98, 113,
        71, 136,
      ],
      [
        130, 46, 130, 66, 134, 130, 152, 90, 124, 87, 88, 110, 61, 136, 98, 113,
        71, 136,
      ],
    ],
    plank: [
      [52, 77, 68, 92, 117, 111, 65, 132, 42, 132, 146, 124, 174, 135],
      [52, 77, 68, 92, 117, 111, 65, 132, 42, 132, 146, 124, 174, 135],
    ],
    pike: [
      [56, 80, 70, 93, 116, 47, 65, 113, 60, 135, 144, 89, 167, 135],
      [59, 110, 70, 117, 115, 64, 89, 109, 60, 135, 143, 98, 167, 135],
    ],
    row: [
      [78, 39, 88, 58, 127, 86, 85, 89, 83, 120, 130, 111, 142, 136],
      [78, 39, 88, 58, 127, 86, 107, 76, 116, 70, 130, 111, 142, 136],
    ],
    hinge: [
      [100, 23, 100, 44, 100, 84, 100, 72, 100, 101, 100, 110, 104, 136],
      [62, 61, 79, 72, 127, 88, 79, 97, 79, 122, 120, 111, 106, 136],
    ],
    bridge: [
      [48, 126, 66, 129, 115, 130, 80, 133, 99, 133, 142, 101, 166, 136],
      [48, 126, 66, 124, 110, 95, 80, 130, 99, 133, 142, 101, 166, 136],
    ],
    bench: [
      [50, 89, 68, 94, 119, 94, 83, 108, 68, 73, 147, 109, 147, 136],
      [50, 89, 68, 94, 119, 94, 68, 61, 68, 28, 147, 109, 147, 136],
    ],
    chest: [
      [
        100, 24, 100, 45, 100, 85, 120, 63, 108, 54, 95, 111, 83, 136, 122, 112,
        140, 136,
      ],
      [
        100, 24, 100, 45, 100, 85, 129, 48, 159, 48, 95, 111, 83, 136, 122, 112,
        140, 136,
      ],
    ],
    press: [
      [
        100, 25, 100, 46, 100, 85, 127, 60, 127, 29, 96, 111, 83, 136, 118, 112,
        135, 136,
      ],
      [
        100, 25, 100, 46, 100, 85, 116, 22, 116, 1, 96, 111, 83, 136, 118, 112,
        135, 136,
      ],
    ],
    pull: [
      [100, 48, 100, 68, 100, 101, 86, 38, 74, 10, 95, 122, 104, 142],
      [100, 13, 100, 33, 100, 66, 65, 40, 74, 10, 99, 94, 108, 119],
    ],
    dip: [
      [100, 24, 100, 44, 100, 82, 122, 66, 122, 90, 91, 107, 110, 126],
      [100, 49, 100, 69, 100, 102, 126, 62, 122, 90, 94, 122, 114, 138],
    ],
    knees: [
      [100, 45, 100, 65, 100, 98, 86, 36, 74, 10, 95, 122, 100, 143],
      [100, 45, 100, 65, 100, 98, 86, 36, 74, 10, 63, 96, 65, 123],
    ],
    bug: [
      [50, 124, 68, 127, 119, 128, 67, 101, 67, 70, 119, 92, 153, 92],
      [50, 124, 68, 127, 119, 128, 44, 112, 19, 97, 148, 128, 181, 129],
    ],
    hollow: [
      [50, 115, 68, 120, 116, 131, 42, 102, 16, 99, 145, 104, 170, 85],
      [50, 115, 68, 120, 116, 131, 42, 102, 16, 99, 147, 123, 183, 114],
    ],
    fly: [
      [80, 42, 91, 61, 124, 87, 93, 89, 93, 117, 124, 111, 136, 136],
      [80, 42, 91, 61, 124, 87, 117, 44, 145, 27, 124, 111, 136, 136],
    ],
    yraise: [
      [60, 121, 79, 125, 127, 130, 59, 124, 33, 123, 153, 133, 181, 136],
      [60, 121, 79, 125, 127, 130, 56, 104, 33, 87, 153, 133, 181, 136],
    ],
    balance: [
      [
        100, 24, 100, 45, 100, 85, 76, 61, 50, 64, 100, 111, 100, 136, 126, 96,
        126, 119,
      ],
      [
        100, 24, 100, 45, 100, 85, 76, 61, 50, 64, 100, 111, 100, 136, 126, 96,
        126, 119,
      ],
    ],
    calf: [
      [100, 24, 100, 45, 100, 85, 96, 65, 94, 86, 100, 111, 100, 136],
      [100, 14, 100, 35, 100, 75, 96, 55, 94, 76, 100, 102, 100, 136],
    ],
    curl: [
      [100, 24, 100, 45, 100, 85, 103, 66, 106, 87, 100, 111, 100, 136],
      [100, 24, 100, 45, 100, 85, 103, 66, 121, 52, 100, 111, 100, 136],
    ],
    triceps: [
      [100, 25, 100, 46, 100, 85, 112, 18, 96, 34, 100, 111, 100, 136],
      [100, 25, 100, 46, 100, 85, 112, 18, 116, 0, 100, 111, 100, 136],
    ],
    hang: [
      [100, 45, 100, 65, 100, 98, 86, 36, 74, 10, 95, 122, 100, 143],
      [100, 45, 100, 65, 100, 98, 86, 36, 74, 10, 95, 122, 100, 143],
    ],
    walk: [
      [
        100, 24, 100, 45, 100, 85, 80, 65, 68, 85, 88, 109, 73, 136, 117, 109,
        133, 136,
      ],
      [
        100, 24, 100, 45, 100, 85, 119, 66, 129, 86, 118, 110, 137, 136, 88,
        110, 72, 136,
      ],
    ],
  };
  poses.carry = poses.walk; // a carry is a walk with weights in hand, no counter
  function figure(p, far = "") {
    const [
      hx,
      hy,
      sx,
      sy,
      px,
      py,
      ex,
      ey,
      wx,
      wy,
      kx,
      ky,
      ax,
      ay,
      fkx,
      fky,
      fax,
      fay,
    ] = p;
    return `${far}<g class="figure"><path class="far-limb" d="M${px} ${py}L${fkx ?? kx + 13} ${fky ?? ky}L${fax ?? ax + 13} ${fay ?? ay}"/>
      <path d="${neckPath(p)}"/>
      <path class="torso" d="M${sx} ${sy}L${px} ${py}"/><path d="M${sx} ${sy}L${ex} ${ey}L${wx} ${wy}M${px} ${py}L${kx} ${ky}L${ax} ${ay}"/>
      <circle class="head" cx="${hx}" cy="${hy}" r="10.5"/>${[2, 4, 6, 10].map((i) => `<circle class="joint" cx="${p[i]}" cy="${p[i + 1]}" r="2.6"/>`).join("")}</g>`;
  }
  function neckPath(p) {
    const dx = p[2] - p[0],
      dy = p[3] - p[1],
      length = Math.hypot(dx, dy) || 1;
    return `M${p[0] + (dx / length) * 10} ${p[1] + (dy / length) * 10}L${p[2]} ${p[3]}`;
  }
  const safe = (s) =>
    s.replace(
      /[&<>"]/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
    );
  function scene(e, version = "standard", gear = []) {
    const type =
        e.name === "Kettlebell swing" && version === "easier"
          ? "kettlebellDeadlift"
          : family(e),
      v = variation(e, version),
      pair = poses[type].map((p) => [...p]);
    let equipment = "";
    if (type === "wallPush") {
      equipment = '<path d="M62 12V140H40"/>';
      const stance =
        version === "easier" ? 0.87 : version === "harder" ? 1.1 : 1;
      for (const pose of pair)
        for (let i = 0; i < pose.length; i += 2)
          pose[i] = 64 + (pose[i] - 64) * stance;
    }
    if (type === "stepUp") equipment = '<path d="M40 140V118H110V140"/>';
    if (type === "seatedRow") equipment = '<path d="M23 60V140"/>';
    if (
      version === "easier" &&
      ["kneelingPush", "splitSquat", "lateralLunge"].includes(type)
    ) {
      pair[1] = pair[1].map((end, i) => (pair[0][i] + end) / 2);
    }
    if (["pull", "knees", "hang"].includes(type))
      equipment = '<path d="M42 10H158M44 10V145M157 10V145"/>';
    if (type === "pull") {
      equipment = '<path d="M42 20H158M44 20V145M157 20V145"/>';
      pair[0][9] = 20;
      pair[1] = [100, 8, 100, 28, 100, 61, 65, 40, 74, 20, 99, 90, 108, 119];
      if (version === "easier") pair.reverse();
    }
    if (type === "dip")
      equipment = '<path d="M54 90H140M60 90V142M136 90V142"/>';
    if (type === "bench")
      equipment = e.name.includes("bench")
        ? '<path d="M36 106H131M44 106V140M125 106V140"/>'
        : "";
    if (type === "balance" || type === "walk")
      equipment = '<path d="M30 65H58M34 65V140"/>';
    if (e.name === "Doorframe row") {
      equipment = '<path d="M40 12V140"/>';
      pair[0] = [82, 35, 92, 53, 119, 92, 66, 62, 40, 69, 132, 114, 144, 136];
      pair[1] = [54, 28, 64, 46, 102, 88, 57, 70, 40, 69, 125, 113, 144, 136];
      if (version === "easier") {
        pair[0][0] += 12;
        pair[0][2] += 12;
        pair[0][4] += 3;
        pair[1][0] += 12;
        pair[1][2] += 12;
      }
    }
    if (e.name === "Band row") {
      pair[0] = [100, 25, 100, 45, 100, 85, 70, 55, 40, 65, 100, 111, 100, 136];
      pair[1] = [
        100, 25, 100, 45, 100, 85, 126, 65, 104, 66, 100, 111, 100, 136,
      ];
      equipment = '<path d="M20 30V110"/>';
    }
    if (e.name === "Goblet squat" && version !== "easier") {
      pair[0][6] = 86;
      pair[0][7] = 66;
      pair[0][8] = 100;
      pair[0][9] = 60;
      pair[1][6] = 79;
      pair[1][7] = 89;
      pair[1][8] = 90;
      pair[1][9] = 77;
    }
    if (e.name === "Single-leg Romanian deadlift" && version !== "easier") {
      pair[1][14] = 159;
      pair[1][15] = 73;
      pair[1][16] = 188;
      pair[1][17] = 60;
    }
    if (e.name === "Bulgarian split squat" && version !== "easier") {
      equipment = '<path d="M153 94H191M159 94V140M187 94V140"/>';
      for (const p of pair) {
        p[16] = 173;
        p[17] = 94;
      }
    }
    if (e.name === "Pistol squat to a chair") {
      equipment = '<path d="M98 104H138V60M103 104V140M135 104V140"/>';
      pair[0][14] = 65;
      pair[0][15] = 83;
      pair[0][16] = 35;
      pair[0][17] = 83;
      pair[1][14] = 66;
      pair[1][15] = 92;
      pair[1][16] = 35;
      pair[1][17] = 96;
    }
    if (type === "knees" && gear.includes("dip") && !gear.includes("bar")) {
      equipment = '<path d="M54 70H140M60 70V142M136 70V142"/>';
      pair[0] = [
        100, 12, 100, 32, 100, 72, 124, 52, 124, 70, 97, 106, 101, 137,
      ];
      pair[1] = [100, 12, 100, 32, 100, 72, 124, 52, 124, 70, 65, 73, 65, 105];
    }
    if (["squat", "lunge"].includes(type) && /chair|seat/i.test(v.name))
      if (e.name !== "Pistol squat to a chair")
        equipment = '<path d="M120 96H158V57M125 96V140M155 96V140"/>';
    if (type === "push" && version === "easier") {
      pair[0] = [65, 37, 77, 55, 120, 85, 70, 72, 63, 91, 146, 111, 169, 136];
      pair[1] = [48, 59, 63, 76, 116, 100, 72, 86, 63, 91, 144, 117, 169, 136];
      equipment = '<path d="M20 92H80M25 92V141M75 92V141"/>';
    }
    if (type === "push" && version === "harder") {
      for (const p of pair) {
        p[13] = 95;
        p[11] -= 16;
      }
      equipment = '<path d="M155 96H192V140M159 96V140"/>';
    }
    if (type === "plank" && version === "easier")
      for (const p of pair) {
        p[10] = 137;
        p[11] = 135;
        p[12] = 166;
        p[13] = 116;
      }
    if (type === "plank" && version === "harder") {
      pair[1][17] = 102;
      pair[1][16] = 172;
      pair[1][14] = 145;
      pair[1][15] = 104;
    }
    if (type === "knees" && version === "harder") {
      pair[1][10] = 65;
      pair[1][11] = pair[1][5];
      pair[1][12] = 30;
      pair[1][13] = pair[1][5];
    }
    if (type === "hollow" && version === "easier") {
      for (const p of pair) {
        p[6] = 88;
        p[7] = 126;
        p[8] = 105;
        p[9] = 130;
        p[10] = 135;
        p[11] = 112;
        p[12] = 125;
        p[13] = 96;
      }
    }
    if (type === "press" && version === "easier") {
      equipment = '<path d="M82 93H139M87 93V140M134 93V140"/>';
      for (const p of pair) {
        p[10] = 129;
        p[11] = 99;
        p[12] = 132;
        p[13] = 136;
        p[14] = 114;
        p[15] = 111;
        p[16] = 116;
        p[17] = 136;
      }
    }
    if (
      e.name === "Weighted hip thrust" ||
      (e.name === "Single-leg glute bridge" && version === "harder")
    ) {
      equipment = '<path d="M22 94H80M29 94V140M74 94V140"/>';
      for (const p of pair) {
        p[0] = 48;
        p[1] = 78;
        p[2] = 66;
        p[3] = 88;
      }
      pair[1][5] = 88;
    }
    if (
      ((/Single-leg/.test(e.name) && version !== "easier") ||
        (e.name === "Glute bridge" && version === "harder")) &&
      type === "bridge"
    ) {
      pair[0][14] = 127;
      pair[0][15] = 94;
      pair[0][16] = 140;
      pair[0][17] = 64;
      pair[1][14] = 123;
      pair[1][15] = 65;
      pair[1][16] = 139;
      pair[1][17] = 38;
    }
    const weightPoint = (p) =>
      type === "bridge" ? [p[4], p[5]] : [p[8], p[9]];
    const weightIcon =
      type === "kettlebellDeadlift"
        ? '<path d="M-4 6V4a4 4 0 0 1 8 0v2"/><circle cy="10" r="5"/>'
        : '<path d="M-11 0H11M-11-5V5M11-5V5"/>';
    const bandPath = (p, i) => {
      let anchor = [p[12], 136];
      if (type === "apart") anchor = i ? [38, 50] : [89, 70];
      else if (type === "seatedRow") anchor = [23, 83];
      else if (e.name === "Band row") anchor = [20, 65];
      else if (/chest/.test(e.name)) anchor = [20, 50];
      return `M${anchor.join(" ")}L${p[8]} ${p[9]}`;
    };
    const farArm = (i) =>
      `M100 45L${i ? 70 : 75} ${i ? 49 : 59}L${i ? 38 : 89} ${i ? 50 : 70}`;
    const weights = (p, i) => {
      const [x, y] = weightPoint(p);
      return v.loadKind === "weight"
        ? `<g class="equipment" transform="translate(${x} ${y})">${weightIcon}</g>`
        : v.loadKind === "band"
          ? `<path class="band-line" d="${bandPath(p, i)}" fill="none" stroke="currentColor" stroke-width="2"/>`
          : "";
    };
    return {
      type,
      v,
      pair,
      equipment,
      weightPoint,
      weightIcon,
      bandPath,
      farArm,
      weights,
    };
  }
  function illustration(e, version = "standard", gear = [], compact = false) {
    const { type, v, pair, equipment, farArm, weights } = scene(
      e,
      version,
      gear,
    );
    return `<svg class="movement-diagram" viewBox="0 0 440 ${compact ? 150 : 170}" role="img" aria-label="${safe(v.name)}: two positions showing the movement">
      ${pair.map((p, i) => `<g transform="translate(${i * 230},8)"><path class="ground" d="M15 140H195"/><g class="equipment">${equipment}</g>${figure(p, type === "apart" ? `<g class="figure" opacity=".5"><path d="${farArm(i)}"/></g>` : "")}${weights(p, i)}${compact ? "" : `<text x="100" y="159" text-anchor="middle">${e.unit === "seconds" ? (i ? "Hold" : "Setup") : i ? "Move" : "Start"}</text>`}</g>`).join("")}
      <path class="direction" d="M209 81H226M221 76L226 81L221 86"/></svg>`;
  }
  const hasMotion = (e) => e.unit !== "seconds";
  function timing(e, version = "standard") {
    const cue = variation(e, version).cue;
    if (["Pull-up", "Chin-up"].includes(e.name) && version === "easier")
      return { seconds: 5, keyTimes: "0;0.08;0.88;0.92;1" };
    const pauses = [
      ...cue.matchAll(/(?:pause|hold)[^.!]*?(\d+) seconds?/gi),
    ].map((match) => Number(match[1]));
    const pause = pauses.length ? Math.max(...pauses) : 0.35;
    const slow = /3 seconds down, 3 seconds back/.test(cue),
      go = slow ? 3 : 1.4,
      back = slow ? 3 : 1.4,
      total = 0.4 + go + pause + back;
    return {
      seconds: total,
      keyTimes: [
        0,
        0.4 / total,
        (0.4 + go) / total,
        (0.4 + go + pause) / total,
        1,
      ].join(";"),
    };
  }
  function motion(e, version = "standard", gear = []) {
    if (!hasMotion(e)) return illustration(e, version, gear);
    const {
        type,
        v,
        pair,
        equipment,
        weightPoint,
        weightIcon,
        bandPath,
        farArm,
      } = scene(e, version, gear),
      [a, b] = pair,
      { seconds, keyTimes } = timing(e, version);
    const animate = (attribute, first, last, tag = "animate", extra = "") =>
      `<${tag} attributeName="${attribute}" ${extra} values="${first};${first};${last};${last};${first}" keyTimes="${keyTimes}" dur="${seconds}s" repeatCount="indefinite" calcMode="spline" keySplines=".4 0 .2 1;.4 0 .2 1;.4 0 .2 1;.4 0 .2 1"/>`;
    const path = (cls, shape) =>
      `<path class="${cls}" d="${shape(a, 0)}">${animate("d", shape(a, 0), shape(b, 1))}</path>`;
    const circle = (cls, index, r) =>
      `<circle class="${cls}" cx="${a[index]}" cy="${a[index + 1]}" r="${r}">${animate("cx", a[index], b[index])}${animate("cy", a[index + 1], b[index + 1])}</circle>`;
    const [wx, wy] = weightPoint(a);
    return `<svg class="movement-diagram movement-motion" viewBox="0 0 220 170" role="img" aria-label="${safe(v.name)}: repeating movement guide">
      <g transform="translate(10 6)"><path class="ground" d="M15 140H195"/><g class="equipment">${equipment}</g><g class="figure">
      ${path("far-limb", (p) => `M${p[4]} ${p[5]}L${p[14] ?? p[10] + 13} ${p[15] ?? p[11]}L${p[16] ?? p[12] + 13} ${p[17] ?? p[13]}`)}
      ${type === "apart" ? path("far-limb", (_, i) => farArm(i)) : ""}${path("", neckPath)}${path("torso", (p) => `M${p[2]} ${p[3]}L${p[4]} ${p[5]}`)}${path("", (p) => `M${p[2]} ${p[3]}L${p[6]} ${p[7]}L${p[8]} ${p[9]}M${p[4]} ${p[5]}L${p[10]} ${p[11]}L${p[12]} ${p[13]}`)}${circle("head", 0, 10.5)}${[2, 4, 6, 10].map((i) => circle("joint", i, 2.6)).join("")}</g>
      ${v.loadKind === "weight" ? `<g class="equipment" transform="translate(${wx} ${wy})">${weightIcon}${animate("transform", `${wx} ${wy}`, weightPoint(b).join(" "), "animateTransform", 'type="translate"')}</g>` : v.loadKind === "band" ? path("band-line", bandPath) : ""}</g></svg>`;
  }
  return {
    names,
    variation,
    forVariation,
    family,
    illustration,
    motion,
    hasMotion,
    timing,
  };
})();
if (typeof module !== "undefined") module.exports = Movements;
