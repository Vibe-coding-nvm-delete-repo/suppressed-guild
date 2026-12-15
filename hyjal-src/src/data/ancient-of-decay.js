export const ANCIENT_OF_DECAY = {
  id: "ancient-of-decay",
  name: "Ancient of Decay",
  wing: "East: Labyrinth",
  order: 5,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 5 OF 13 · EAST: VERDANT LABYRINTH",
  subtitle: "Giant corrupted tree guardian · Floor-space enrage check requiring Star-marker disease drops & clockwise 90-deg rotations",
  pullRules: [
    "Clear ALL room trash first; tank faces boss INTO wall and swaps at {danger:2 Rotting Breath stacks}.",
    "Raid stacks tight behind boss; {disease:Mycosis} walks to {dispel:Star left} BEFORE cleanse (no Druids!).",
    "Move IMMEDIATELY on 5s {bomb:Putrefaction} cast and rotate {timing:clockwise 90 deg} into clean floor.",
  ],
  statPills: [
    { label: "Raid Comp", value: "2 Tanks · 5 Healers · Single-Target DPS", tone: "neutral" },
    { label: "Enrage Rule", value: "Clean Floor Space = Enrage Timer", tone: "crimson" },
    { label: "Dispel Rule", value: "Disease Only (Priests / Paladins / Shamans)", tone: "gold" },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "PUTREFACTION MUSHROOMS & MISPLACED MYCOSIS PATCHES",
    detail: "Floor space is the soft enrage. {bomb:Putrefaction} (5s cast) spawns lethal mushrooms under where players started casting - run out immediately and rotate {timing:clockwise}. Never dispel {disease:Mycosis} inside the stack; walk to the {dispel:Star marker} left first!",
  },
  showcase: {
    image: "assets/fight/ancient-of-decay/00-hero.jpg",
    alt: "Ancient of Decay tanked against the Verdant Labyrinth wall with raid stacked tightly behind",
    caption: "ANCIENT OF DECAY",
  },
  heroMap: {
    title: "1. Arena Positioning: Wall Tank, Star Spot & Clockwise Turn",
    subtitle: "MT faces Ancient of Decay straight into the wall; raid stacks tightly behind to pack mushrooms neatly. Diseased players step left to Star before cleansing, then everyone rotates clockwise 90 deg.",
    image: "assets/fight/ancient-of-decay/00-hero.jpg",
    alt: "Ancient of Decay wall anchor, left Star disease drop, and clockwise rotation path",
    annotations: {
      spotlightMask: true,
      cones: [
        {
          category: "danger",
          origin: { x: 640, y: 154 },
          left: { x: 511, y: 0 },
          right: { x: 769, y: 0 },
        },
      ],
      badges: [
        { category: "danger", x: 640, y: 142, text: "MT" },
      ],
      ellipses: [
        { category: "adds", cx: 611, cy: 436, rx: 159, ry: 100 },
      ],
      circles: [
        { category: "dispel", cx: 146, cy: 413, r: 76, dashed: true },
      ],
      arrows: [
        {
          category: "passive",
          from: { x: 790, y: 185 },
          curve: { x: 945, y: 255 },
          to: { x: 990, y: 395 },
          dashed: true,
        },
      ],
      pills: [
        {
          category: "danger",
          x: 255,
          y: 140,
          title: "1. FACE WALL · SWAP @ 2",
          arrowTo: { x: 530, y: 110 },
        },
        {
          category: "dispel",
          x: 225,
          y: 590,
          title: "2. STAR DISPEL SPOT LEFT",
          arrowTo: { x: 155, y: 495 },
        },
        {
          category: "adds",
          x: 1015,
          y: 575,
          title: "3. STACK TIGHT BEHIND",
          arrowTo: { x: 750, y: 455 },
        },
        {
          category: "passive",
          x: 1025,
          y: 95,
          title: "4. ROTATE CLOCKWISE 90 DEG",
          arrowTo: { x: 940, y: 245 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "danger",
        title: "Face Wall, Swap at 2 Stacks",
        detail: "Only active tank in {danger:Rotting Breath} cone (-25% healing taken/stack, undispellable).",
      },
      {
        number: 2,
        category: "dispel",
        title: "Left Wall Star Dispel Spot",
        detail: "{disease:Mycosis} drops a permanent brown fungus patch on cleanse - walk to Star FIRST!",
      },
      {
        number: 3,
        category: "adds",
        title: "Tight Raid Stack Behind",
        detail: "Packing behind boss keeps {bomb:Putrefaction} mushrooms grouped in one small footprint.",
      },
      {
        number: 4,
        category: "passive",
        title: "Quarter-Turn Clockwise",
        detail: "On {bomb:Putrefaction}, boss + raid rotate {timing:90 deg clockwise} and move Star left behind you.",
      },
    ],
  },
  fightLoopTitle: "How the Fight Loops (Putrefaction -> 90 Deg Clockwise)",
  fightLoop: [
    {
      step: 1,
      category: "danger",
      title: "Face Wall & Swap @ 2",
      detail: "MT faces boss into wall; OT swaps at {danger:2 Rotting Breath} stacks (-25% healing/stack).",
    },
    {
      step: 2,
      category: "dispel",
      title: "Walk to Star -> Cleanse",
      detail: "{disease:Mycosis} walks to left Star marker, gets Disease-cleansed, and avoids brown grass.",
    },
    {
      step: 3,
      category: "bomb",
      title: "Run Out on Putrefaction (5s)",
      detail: "5s cast spawns mushrooms under cast-start feet - move the instant cast begins!",
    },
    {
      step: 4,
      category: "passive",
      title: "Rotate Clockwise 90 Deg",
      detail: "Whole raid shifts clockwise into clean floor; slide Star left over old patches.",
    },
  ],
  abilities: [
    {
      id: "rotting-breath",
      name: "Rotting Breath (Tank Cone)",
      category: "danger",
      icon: "assets/icons/decay-breath.jpg",
      tags: [
        { text: "Frontal Cone", kind: "role-danger" },
        { text: "-25% Healing/Stack", kind: "school-nature" },
        { text: "Swap @ 2 Stacks", kind: "timing" },
      ],
      classTags: [
        { cls: "warrior", text: "Tanks: Face Wall · Swap @ 2" },
        { cls: "paladin", text: "Healers: Watch Tank Diseases" },
      ],
      see: "Frontal cone breath stacking an undispellable {danger:-25% healing taken} debuff on the tank.",
      doLines: [
        "1. {warrior:Tanks}: Face boss strictly into the wall; swap cleanly at {danger:2 stacks} so debuff drops.",
        "2. Raid: Never stand in front of boss; healers watch tanks if they also catch {disease:Mycosis}.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/ancient-of-decay/01-shot.jpg",
        alt: "Ancient of Decay frontal Rotting Breath cone and tank swap health frame",
        annotations: {
          spotlightMask: true,
          cones: [
            {
              category: "danger",
              origin: { x: 758, y: 266 },
              left: { x: 1016, y: 136 },
              right: { x: 1040, y: 395 },
            },
          ],
          ellipses: [],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "1.9x BOSS ANCHORED AT WALL",
              src: { x: 75, y: 105, w: 235, h: 120 },
              dest: { x: 45, y: 475, w: 400, h: 204 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 1005,
              y: 145,
              title: "ONLY 1 TANK IN CONE (-25% HEAL)",
              arrowTo: { x: 934, y: 201 },
            },
            {
              category: "adds",
              x: 315,
              y: 195,
              title: "SWAP @ 2 · STACK BEHIND",
              arrowTo: { x: 546, y: 248 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "mycosis-star-dispel",
      name: "Mycosis (Star Marker Cleanse)",
      category: "dispel",
      icon: "assets/icons/nature-abolish.jpg",
      tags: [
        { text: "Disease Debuff", kind: "disease" },
        { text: "Drops Fungus Patch", kind: "school-nature" },
        { text: "No Druid Cleanse", kind: "role-danger" },
      ],
      classTags: [
        { cls: "priest", text: "Priest: Abolish/Cure Disease" },
        { cls: "paladin", text: "Paladin / Shaman: Cleanse @ Star" },
      ],
      see: "{disease:Mycosis} disease debuff (top killer!) - cleansing drops a damaging brown grass patch at your feet.",
      doLines: [
        "1. Victim: Walk to the left {dispel:Star marker} BEFORE getting dispelled; step off brown grass fast.",
        "2. Cleansers: Assign {priest:Priests} / {paladin:Paladins} / {shaman:Shamans} in order ({druid:Druids} CANNOT cure Disease!).",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/ancient-of-decay/02-shot.jpg",
        alt: "Player stepping out from tight raid stack to left Star spot for Mycosis Disease cleanse",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [],
          circles: [
            { category: "dispel", cx: 316, cy: 389, r: 82, dashed: true },
          ],
          arrows: [
            {
              category: "dispel",
              from: { x: 675, y: 348 },
              to: { x: 399, y: 384 },
              dashed: true,
            },
          ],
          loupes: [
            {
              category: "dispel",
              label: "2x STEP TO STAR BEFORE DISPEL",
              src: { x: 681, y: 231, w: 259, h: 164 },
              dest: { x: 55, y: 120, w: 390, h: 247 },
            },
          ],
          pills: [
            {
              category: "dispel",
              x: 265,
              y: 545,
              title: "WALK TO STAR · THEN CLEANSE",
              arrowTo: { x: 316, y: 472 },
            },
            {
              category: "passive",
              x: 1015,
              y: 545,
              title: "DRUIDS CANNOT CURE DISEASE",
              arrowTo: { x: 864, y: 454 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "putrefaction-mushrooms",
      name: "Putrefaction (Mushrooms & Clockwise Shift)",
      category: "bomb",
      icon: "assets/icons/plague-cloud.jpg",
      tags: [
        { text: "5s Cast", kind: "timing" },
        { text: "Spawns Under Feet", kind: "role-danger" },
        { text: "90 Deg Clockwise", kind: "timing" },
      ],
      classTags: [
        { cls: "all", text: "Whole Raid: Move at Cast Start" },
        { cls: "warrior", text: "Tanks: Rotate Boss 90 Deg" },
      ],
      see: "5-second {bomb:Putrefaction} cast - spawns mushrooms where everyone stood when the cast began.",
      doLines: [
        "1. Everyone: Start moving the second {bomb:Putrefaction} begins casting (starts most wipes!).",
        "2. Whole Raid: Rotate {timing:one quarter-turn clockwise} onto clean green floor; slide Star behind you.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/ancient-of-decay/03-shot.jpg",
        alt: "Putrefaction mushroom clusters left behind as raid rotates clockwise onto clean floor",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "danger", cx: 1052, cy: 442, rx: 194, ry: 112 },
          ],
          circles: [],
          arrows: [
            {
              category: "adds",
              from: { x: 858, y: 442 },
              curve: { x: 640, y: 313 },
              to: { x: 452, y: 419 },
              dashed: true,
            },
          ],
          loupes: [
            {
              category: "danger",
              label: "2x MUSHROOMS + BROWN GRASS",
              src: { x: 875, y: 360, w: 294, h: 165 },
              dest: { x: 55, y: 115, w: 390, h: 218 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 1005,
              y: 175,
              title: "5S PUTREFACTION: MOVE NOW",
              arrowTo: { x: 1052, y: 331 },
            },
            {
              category: "adds",
              x: 275,
              y: 595,
              title: "ROTATE 90 DEG CLOCKWISE",
              arrowTo: { x: 434, y: 460 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "spore-scarred-space-enrage",
      name: "Spore-Scarred & Room Space Enrage",
      category: "passive",
      icon: "assets/icons/decay-acid.jpg",
      tags: [
        { text: "+20% Nature/Stack", kind: "school-nature" },
        { text: "Soft Enrage = Space", kind: "timing" },
        { text: "NR Aura / Totem", kind: "school-nature" },
      ],
      classTags: [
        { cls: "shaman", text: "Shaman: Nature Resist Totem" },
        { cls: "hunter", text: "Hunter: Aspect of the Wild" },
      ],
      see: "Stacking {nature:Spore-Scarred} debuff (+20% Nature dmg taken) as the room fills with old patches.",
      doLines: [
        "1. DPS: Keep single-target burn high - clean floor space IS the enrage timer.",
        "2. {nature:Spore-Scarred} Targets: Extra caution on {disease:Mycosis} & {bomb:Putrefaction}; keep NR up.",
      ],
      wide: false,
      tier: "core",
      screenshot: {
        image: "assets/fight/ancient-of-decay/04-shot.jpg",
        alt: "Ancient of Decay Putrefaction buff tracking and clean clockwise floor discipline",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 546, cy: 454, rx: 188, ry: 100 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "bomb",
              label: "1.9x MUSHROOMS + SPORE FLOOR",
              src: { x: 880, y: 375, w: 270, h: 150 },
              dest: { x: 45, y: 110, w: 400, h: 222 },
            },
          ],
          pills: [
            {
              category: "passive",
              x: 265,
              y: 575,
              title: "SPACE = ENRAGE · KEEP TIGHT",
              arrowTo: { x: 381, y: 495 },
            },
            {
              category: "bomb",
              x: 1025,
              y: 545,
              title: "SPORE-SCARRED = +20% NATURE",
              arrowTo: { x: 734, y: 460 },
            },
          ],
          badges: [],
        },
      },
    },
  ],
  roles: [
    {
      id: "tanks",
      title: "Tanks (MT + OT)",
      badge: "2 Tanks",
      icon: "assets/icons/role-tank.jpg",
      bullets: [
        {
          lead: "Wall:",
          text: "Tank Ancient facing directly into the wall so {danger:Rotting Breath} hits nobody else.",
        },
        {
          lead: "Swap:",
          text: "Trade boss cleanly at {danger:2 Rotting Breath stacks} (-25% healing taken per stack).",
        },
        {
          lead: "Rotate:",
          text: "Lead clockwise quarter-turns after {bomb:Putrefaction} to keep clean wall space.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior: Wall Anchor" },
        { cls: "druid", text: "Druid / Paladin: 2-Stack Swap" },
      ],
    },
    {
      id: "healers",
      title: "Healers",
      badge: "5 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        {
          lead: "Disease:",
          text: "{priest:Priests}, {paladin:Paladins}, and {shaman:Shamans} cleanse {disease:Mycosis} ONLY after player reaches Star!",
        },
        {
          lead: "Tanks:",
          text: "Watch tanks closely if they get {disease:Mycosis} or {nature:Spore-Scarred} stacks.",
        },
        {
          lead: "Druids:",
          text: "Remember {druid:Druids} CANNOT cure Disease - focus HoTs on Spore-Scarred victims.",
        },
      ],
      classTags: [
        { cls: "priest", text: "Priest: Abolish Disease" },
        { cls: "paladin", text: "Paladin / Shaman: Cleanse @ Star" },
        { cls: "druid", text: "Druid: Heal (No Disease Cure)" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "Single Target",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        {
          lead: "Behind:",
          text: "Stack tightly behind boss; NEVER step in front into {danger:Rotting Breath}.",
        },
        {
          lead: "Mycosis:",
          text: "Step out left to Star marker for Disease cleanse, then return off brown grass.",
        },
        {
          lead: "Move:",
          text: "Run immediately on 5s {bomb:Putrefaction} cast; follow boss clockwise 90 deg.",
        },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue / Warrior: Tight Stack Burn" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "Tight Stack",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        {
          lead: "Pack:",
          text: "Stack closely with melee behind boss so mushrooms waste minimal room space.",
        },
        { lead: "Star:", text: "Walk left to Star BEFORE calling for {disease:Mycosis} cleanse." },
        { lead: "Burn:", text: "Maximize single-target DPS to beat the room-space enrage." },
      ],
      classTags: [
        { cls: "hunter", text: "Hunter: Aspect of the Wild" },
        { cls: "mage", text: "Mage / Warlock: Single-Target Burn" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "Clear EVERY trash pack in the room before pulling so the full perimeter is available.",
      "Place a {dispel:Star marker} on the left wall for {disease:Mycosis} dispels and assign Cleanser order.",
      "{shaman:Nature Resistance Totem} / {hunter:Aspect of the Wild} + {nature:Nature Protection Potions}.",
    ],
    prepClassTags: [
      { cls: "priest", text: "Priest / Paladin / Shaman: Disease Order" },
      { cls: "shaman", text: "Shaman: Nature Resist Totem" },
      { cls: "hunter", text: "Hunter: Aspect of the Wild" },
      { cls: "all", text: "All: Clear Trash + Star Marker" },
    ],
    loot: [
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Seed of Unreason} (Physical Amulet) · {epic:Legguards of Forgotten Duty} (Leather Tank Legs) · {epic:Wyr'raendor, the Rotcleaver} (2H Axe)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Blightbark Hauberk} · {epic:Dynastic Breastplate} · {epic:Mask of Festering Madness} · {epic:Hood of Twisted Renewal}",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Fallen Grove Sabatons} · {epic:Gloves of Unbound Thought} · {epic:Grips of Fading Life} · {epic:Shawl of the Seventh Vision}",
      },
    ],
    lootNote: "No Tier token on Ancient of Decay; continue deeper into Verdant Labyrinth to Time-Lost Battalion.",
    footer: "WoW Forever · Hyjal Summit 20-Man · Dec 10, 2026 Post-Nerf Verified Guide",
  },
};
