export const ANARA = {
  id: "anara",
  name: "Anara Chillwind",
  wing: "South: Peaks",
  order: 8,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 8 OF 13 · SOUTHERN PEAKS",
  subtitle: "First boss of the Southern Peaks · Alternating Lunar (Arcane) & Umbral (Shadow) phases in a tight clockwise raid column",
  pullRules: [
    "Anchor Anara on the inner ring; stack the {adds:whole raid in one tight column} behind her and step clockwise together.",
    "Run {magic:Lunar Mark} (edges) & {shadow:Umbral Mark} (far edge, spread!) out BEFORE healers {magic:Magic-dispel} them.",
    "Watch your back for {arcane:Lunar Cascade} (3x knockback) & sprint out immediately on {shadow:Singularity} pull-in.",
  ],
  statPills: [
    { label: "Raid Comp", value: "2 Tanks · 5 Healers · 13 DPS", tone: "neutral" },
    { label: "Formation", value: "Inner Ring · Clockwise Raid Column", tone: "neutral" },
    { label: "Post-Nerf Fix", value: "Pre-Nerf 94% Wipe Wall Tuned Down", tone: "gold" },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "NEVER DISPEL MARKS INSIDE THE RAID COLUMN",
    detail: "Dispelling {magic:Lunar Mark} or {shadow:Umbral Mark} drops a lethal {arcane:Collapsing Star} or {shadow:20-yd Singularity void} at your feet. Walk behind the column to the outer edge first!",
  },
  showcase: {
    image: "assets/fight/anara/00-hero.jpg",
    alt: "Anara Chillwind pulled on the Southern Peaks stone ring with the raid stacked behind her",
    caption: "ANARA CHILLWIND",
  },
  heroMap: {
    title: "1. Arena Positioning: Clockwise Stone Ring",
    subtitle: "Tanks hold Anara on the inner ring. Melee stack behind her; Ranged/Healers stack right behind melee in one tight column so everyone steps clockwise together.",
    image: "assets/fight/anara/00-hero.jpg",
    alt: "Anara Chillwind Southern Peaks stone ring positioning overview",
    annotations: {
      spotlightMask: true,
      cones: [],
      badges: [
        { category: "danger", x: 640, y: 307, text: "ANARA" },
      ],
      ellipses: [
        { category: "passive", cx: 499, cy: 531, rx: 141, ry: 85 },
        {
          category: "dispel",
          cx: 140,
          cy: 572,
          rx: 112,
          ry: 80,
          dashed: true,
        },
        {
          category: "adds",
          cx: 1087,
          cy: 501,
          rx: 129,
          ry: 88,
          dashed: true,
        },
      ],
      circles: [],
      arrows: [
        {
          category: "adds",
          from: { x: 634, y: 572 },
          curve: { x: 811, y: 625 },
          to: { x: 958, y: 542 },
          dashed: true,
        },
      ],
      pills: [
        {
          category: "danger",
          x: 245,
          y: 170,
          title: "1. ANARA ON INNER RING",
          arrowTo: { x: 599, y: 331 },
        },
        {
          category: "passive",
          x: 240,
          y: 385,
          title: "2. TIGHT RAID COLUMN",
          arrowTo: { x: 364, y: 519 },
        },
        {
          category: "dispel",
          x: 245,
          y: 660,
          title: "3. DROP MARKS BEHIND",
          arrowTo: { x: 140, y: 652 },
        },
        {
          category: "adds",
          x: 1030,
          y: 250,
          title: "4. STEP CLOCKWISE AS ONE",
          arrowTo: { x: 1087, y: 413 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "danger",
        title: "Anara on Inner Ring",
        detail: "{warrior:Tanks} hold Anara on the inner stone ring and swap every {arcane:Lunar/Umbral Fire}.",
      },
      {
        number: 2,
        category: "passive",
        title: "Tight Raid Column",
        detail: "Melee behind Anara, Ranged & Healers tight behind melee so {arcane:Starfall} lands in one patch.",
      },
      {
        number: 3,
        category: "dispel",
        title: "Outer Edge Mark Drops",
        detail: "{magic:Lunar Mark} groups on outer edge behind raid; {shadow:Umbral Mark} spreads on far edge before dispel.",
      },
      {
        number: 4,
        category: "adds",
        title: "Clockwise Rotation",
        detail: "When {arcane:Starfall} finishes, boss and entire raid step clockwise together onto clean stone.",
      },
    ],
  },
  fightLoopTitle: "How the Fight Flows (Lunar <-> Umbral Phase Shifts)",
  fightLoop: [
    {
      step: 1,
      category: "passive",
      title: "Form Tight Column",
      detail: "Anchor Anara on inner ring; stack whole raid behind her in one column.",
    },
    {
      step: 2,
      category: "bomb",
      title: "Step on Starfall",
      detail: "Wait for {arcane:Starfall} cast end, then step clockwise together onto clean floor.",
    },
    {
      step: 3,
      category: "dispel",
      title: "Edge Mark Dispels",
      detail: "Run {magic:Lunar}/{shadow:Umbral Marks} behind raid (far & spread for Umbral!) before dispelling.",
    },
    {
      step: 4,
      category: "danger",
      title: "Cascade & Singularity",
      detail: "Check behind for 3x {arcane:Lunar Cascade} knockback; sprint out fast on {shadow:Singularity}.",
    },
  ],
  abilities: [
    {
      id: "starfall-column",
      name: "Starfall (Clockwise Column)",
      category: "bomb",
      icon: "assets/icons/starfall.jpg",
      tags: [
        { text: "Arcane AoE", kind: "school-arcane" },
        { text: "Ground Snapshot", kind: "timing" },
        { text: "Top Killer", kind: "role-danger" },
      ],
      classTags: [
        { cls: "all", text: "All: Step Clockwise Together" },
        { cls: "paladin", text: "Paladin: Aura Mastery / BoP" },
      ],
      see: "Anara casting {arcane:Starfall} (92% HP) while the raid holds one tight column on the stone ring.",
      doLines: [
        "1. Hold: Stay stacked until the Starfall cast finishes so stars snapshot cleanly.",
        "2. Rotate: Whole raid + tanks step clockwise together immediately off the star patch.",
        "3. Rhythm: Keep all dropped pools strictly behind the moving column.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/anara/01-shot.jpg",
        alt: "Anara Chillwind encounter showing raid formation on the Southern Peaks stone ring",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "bomb", cx: 546, cy: 331, rx: 129, ry: 65 },
            {
              category: "adds",
              cx: 922,
              cy: 484,
              rx: 141,
              ry: 80,
              dashed: true,
            },
          ],
          circles: [],
          arrows: [
            {
              category: "adds",
              from: { x: 664, y: 366 },
              curve: { x: 769, y: 407 },
              to: { x: 816, y: 448 },
              dashed: true,
            },
          ],
          loupes: [
            {
              category: "bomb",
              label: "1.8x BOSS: ANARA CHILLWIND",
              src: { x: 505, y: 166, w: 235, h: 85 },
              dest: { x: 45, y: 70, w: 390, h: 141 },
            },
          ],
          pills: [
            {
              category: "bomb",
              x: 1020,
              y: 200,
              title: "HOLD UNTIL CAST ENDS",
              arrowTo: { x: 669, y: 307 },
            },
            {
              category: "adds",
              x: 1020,
              y: 630,
              title: "STEP CLOCKWISE TOGETHER",
              arrowTo: { x: 981, y: 560 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "lunar-umbral-marks",
      name: "Lunar Mark & Umbral Mark",
      category: "dispel",
      icon: "assets/icons/dispel-magic.jpg",
      tags: [
        { text: "6 Lunar / 3 Umbral", kind: "timing" },
        { text: "Magic Dispel", kind: "school-magic" },
        { text: "20-yd Void Pull", kind: "role-danger" },
      ],
      classTags: [
        { cls: "priest", text: "Priest: Edge Dispel Magic" },
        { cls: "paladin", text: "Paladin: Cleanse After Run-Out" },
      ],
      see: "Ticking {magic:Lunar Mark} (6 targets) or {shadow:Umbral Mark} (3 targets) debuffs while raid holds the ring.",
      doLines: [
        "1. Lunar Mark: Walk behind raid to the outer edge, group up, THEN dispel.",
        "2. Umbral Mark: Sprint to the FAR edge spread apart before dispel (void pulls 20 yds!).",
        "3. Return: Rejoin the column immediately after dispel drops the pool.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/anara/02-shot.jpg",
        alt: "Anara Chillwind at 67 percent HP showing outer edge drop zones behind the raid",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            {
              category: "dispel",
              cx: 128,
              cy: 554,
              rx: 118,
              ry: 76,
              dashed: true,
            },
            {
              category: "danger",
              cx: 1147,
              cy: 472,
              rx: 129,
              ry: 82,
              dashed: true,
            },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "dispel",
              label: "1.9x BOSS: ANARA (67% HP)",
              src: { x: 499, y: 231, w: 223, h: 80 },
              dest: { x: 45, y: 68, w: 390, h: 139 },
            },
          ],
          pills: [
            {
              category: "dispel",
              x: 245,
              y: 365,
              title: "LUNAR: GROUP EDGE",
              arrowTo: { x: 128, y: 478 },
            },
            {
              category: "danger",
              x: 1020,
              y: 240,
              title: "UMBRAL: FAR EDGE SPREAD",
              arrowTo: { x: 1169, y: 389 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "lunar-umbral-fire",
      name: "Lunar / Umbral Fire + Bulwark",
      category: "danger",
      icon: "assets/icons/arcane-blast.jpg",
      tags: [
        { text: "Tank Swap", kind: "role-danger" },
        { text: "20-yd Dispel Blast", kind: "school-arcane" },
        { text: "Stop Hit on Bulwark", kind: "timing" },
      ],
      classTags: [
        { cls: "warrior", text: "Tanks: Taunt Swap Each Fire" },
        { cls: "priest", text: "Assign 1 Tank Dispeller" },
      ],
      see: "Void pools glowing behind the ring while active tank takes {arcane:Lunar Fire} / {shadow:Umbral Fire} or Anara shields.",
      doLines: [
        "1. Off-Tank: Step in and taunt Anara immediately when Lunar or Umbral Fire lands.",
        "2. Tank Run-Out: Debuffed tank walks >20 yds clear with assigned dispeller before cleanse.",
        "3. Bulwark: Stop hitting Anara during Astral/Umbral Bulwark so mana is not drained.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/anara/03-shot.jpg",
        alt: "Umbral void zones glowing behind the raid while Anara drops to 30 percent HP",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "dispel", cx: 175, cy: 266, rx: 88, ry: 65 },
            {
              category: "danger",
              cx: 1016,
              cy: 478,
              rx: 112,
              ry: 76,
              dashed: true,
            },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "1.8x BOSS: ANARA (30% HP)",
              src: { x: 546, y: 189, w: 229, h: 80 },
              dest: { x: 45, y: 68, w: 390, h: 136 },
            },
          ],
          pills: [
            {
              category: "dispel",
              x: 245,
              y: 415,
              title: "AVOID UMBRAL VOID POOLS",
              arrowTo: { x: 175, y: 331 },
            },
            {
              category: "danger",
              x: 1010,
              y: 220,
              title: "TANK WALK >20 YDS TO DISPEL",
              arrowTo: { x: 1016, y: 401 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "cascade-singularity",
      name: "Lunar Cascade & Singularity",
      category: "bomb",
      icon: "assets/icons/void-hole.jpg",
      tags: [
        { text: "Phase Switch", kind: "timing" },
        { text: "3x Knockback / Pull", kind: "role-danger" },
        { text: "Center = Instant Death", kind: "school-shadow" },
      ],
      classTags: [
        { cls: "warrior", text: "Melee: Pre-Run on Pull-In" },
        { cls: "priest", text: "Priest: Shadow Resistance" },
      ],
      see: "Anara porting to center ring to cast {arcane:Lunar Cascade} (3x knockback) or {shadow:Singularity} (black hole pull).",
      doLines: [
        "1. Lunar Cascade: Look behind you so 3 knockbacks push onto clean stone, never into pools.",
        "2. Singularity: Melee start sprinting OUT immediately - touching the black hole is instant death.",
        "3. LoS Option: The ramp under the building behind Anara can LoS transition blasts.",
      ],
      wide: false,
      tier: "core",
      screenshot: {
        image: "assets/fight/anara/04-shot.jpg",
        alt: "Anara centered in the stone ring at 21 percent HP showing center Singularity danger",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [],
          circles: [
            { category: "danger", cx: 581, cy: 354, r: 100, dashed: true },
          ],
          arrows: [
            {
              category: "bomb",
              from: { x: 681, y: 354 },
              to: { x: 958, y: 419 },
              dashed: true,
            },
            {
              category: "bomb",
              from: { x: 481, y: 354 },
              to: { x: 205, y: 431 },
              dashed: true,
            },
          ],
          loupes: [],
          pills: [
            {
              category: "danger",
              x: 240,
              y: 210,
              title: "CENTER PULL = INSTANT DEATH",
              arrowTo: { x: 487, y: 319 },
            },
            {
              category: "bomb",
              x: 1015,
              y: 410,
              title: "MELEE RUN OUT IMMEDIATELY",
              arrowTo: { x: 958, y: 419 },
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
          lead: "Anchor:",
          text: "Hold Anara on the inner ring and step clockwise with the raid column.",
        },
        {
          lead: "Swap:",
          text: "Taunt immediately on every {arcane:Lunar Fire} or {shadow:Umbral Fire} DoT.",
        },
        {
          lead: "Clear:",
          text: "Walk >20 yds away from the raid with your assigned dispeller before cleansing.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior: Taunt Swap" },
        { cls: "druid", text: "Druid: Bear Tank" },
      ],
    },
    {
      id: "healers",
      title: "Healers",
      badge: "5 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        {
          lead: "Marks:",
          text: "NEVER dispel {magic:Lunar}/{shadow:Umbral Mark} inside the raid - wait until edge.",
        },
        {
          lead: "Tank:",
          text: "Assign 1 dispeller to follow the {arcane:Lunar/Umbral Fire} tank >20 yds out.",
        },
        {
          lead: "Top Off:",
          text: "Keep raid healthy before {arcane:Starfall} and {arcane:Lunar Cascade} bursts.",
        },
      ],
      classTags: [
        { cls: "priest", text: "Priest: Dispel + Shadow Prot" },
        { cls: "paladin", text: "Paladin: Cleanse + SR Aura" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "Column Front",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        {
          lead: "Stack:",
          text: "Stay tight on Anara in the column and step clockwise after {arcane:Starfall}.",
        },
        {
          lead: "Marks:",
          text: "Run {magic:Lunar}/{shadow:Umbral Marks} behind the raid before getting dispelled.",
        },
        {
          lead: "Singularity:",
          text: "Start running OUT the instant she ports center for {shadow:Singularity}.",
        },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue: Sprint Out on Pull" },
        { cls: "warrior", text: "Warrior: Hold DPS on Bulwark" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "Column Rear",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        { lead: "Column:", text: "Stack right behind melee so {arcane:Starfall} patches stay neat." },
        {
          lead: "Bulwark:",
          text: "Stop casting during {magic:Astral/Umbral Bulwark} so you do not drain mana.",
        },
        { lead: "Burn:", text: "Push DPS fast to minimize repeated {shadow:Singularity} cycles." },
      ],
      classTags: [
        { cls: "mage", text: "Mage: Blink Singularity" },
        { cls: "warlock", text: "Warlock: Stop Dots on Bulwark" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "Shadow Resistance ({priest:Shadow Protection} / {paladin:Shadow Resistance Aura})",
      "Dedicated tank dispeller assignment for {arcane:Lunar/Umbral Fire}",
      "Swiftness Potions & Shadow/Arcane Protection Potions for {shadow:Umbral Mark} & {shadow:Singularity}",
    ],
    prepClassTags: [
      { cls: "priest", text: "Priest: Shadow Prot + Dispel" },
      { cls: "paladin", text: "Paladin: Cleanse + SR Aura" },
      { cls: "all", text: "All: Swiftness / Prot Pots" },
    ],
    loot: [
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Eventide Blade} (1H Caster Sword) · {epic:Prism of Duality} (Hit Trinket)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Moon Guard Warhelm} (Mail Helm) · {epic:Crown of the Crescent Hunt} · {epic:Gauntlets of Lunar Resolve}",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Robe of Veiled Stars} · {epic:Starfall Leggings} · {epic:Ring of Last Light} · {epic:Wand of Pale Light}",
      },
    ],
    lootNote: "Southern Peaks Boss 1 of 3 · Defeating Anara opens the path to Elder Minderel.",
    footer: "WoW Forever · Hyjal Summit 20-Man · Verified Post-Nerf Encounter Guide",
  },
};
