export const TIME_LOST_BATTALION = {
  id: "time-lost-battalion",
  name: "Time-Lost Battalion",
  wing: "East: Labyrinth",
  order: 6,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 6 OF 13 · EAST: VERDANT LABYRINTH",
  subtitle: "Three-commander 2-round relay (Vaelorian -> Basaltus -> Astraea) · Cleave 3-troop waves & snap-taunt returning bosses",
  pullRules: [
    "{paladin:OT} grabs every {adds:3-troop wave} onto active boss to cleave; {nature:Poison-cleanse} Dryad spears.",
    "{warrior:Vaelorian}: spread 10-12y & kite clockwise; {danger:Basaltus}: face wall (1-shot boulder) & top Avalanche.",
    "{dispel:Astraea}: take {arcane:Arcane Bloom} to empty edge before dispel; break {bomb:100K shield} & snap-taunt Round 2!",
  ],
  statPills: [
    { label: "Raid Comp", value: "2 Tanks · 4-5 Healers · Multi-DoT & Cleave", tone: "neutral" },
    { label: "Relay Order", value: "Vaelorian -> Basaltus -> Astraea (x2)", tone: "neutral" },
    {
      label: "Round 2 Hazard",
      value: "Old Threat Tables Carry Over - Taunt Fast!",
      tone: "crimson",
    },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "UNTAUNTED ROUND 2 RETURNS, BOULDER TOSS & CENTER BLOOMS",
    detail: "In Round 2, returning bosses keep their old threat table and sprint straight at healers unless tanks {danger:taunt instantly}. Face {danger:Basaltus} strictly into the wall (Boulder Toss one-shots) and NEVER dispel {dispel:Arcane Bloom} inside the raid!",
  },
  showcase: {
    image: "assets/fight/time-lost-battalion/00-hero.jpg",
    alt: "Time-Lost Battalion courtyard in the Verdant Labyrinth with raid positioned for the relay",
    caption: "TIME-LOST BATTALION",
  },
  heroMap: {
    title: "1. Arena Positioning: Clockwise Kite Edge, Wall Giant & Bloom Drop",
    subtitle: "Kite Vaelorian clockwise along the outer rim away from Fel Fire, anchor Basaltus facing the wall, tank Astraea beside him (never in front), and run Arcane Bloom to the empty edge.",
    image: "assets/fight/time-lost-battalion/00-hero.jpg",
    alt: "Time-Lost Battalion perimeter kite path, giant wall anchor, and Arcane Bloom drop edge",
    annotations: {
      spotlightMask: true,
      cones: [],
      badges: [
        { category: "danger", x: 546, y: 201, text: "MT" },
      ],
      ellipses: [
        { category: "danger", cx: 546, cy: 166, rx: 171, ry: 88 },
        { category: "adds", cx: 499, cy: 366, rx: 171, ry: 94 },
      ],
      circles: [
        { category: "passive", cx: 865, cy: 165, r: 44, dashed: true },
        { category: "dispel", cx: 1087, cy: 589, r: 76, dashed: true },
      ],
      arrows: [
        {
          category: "bomb",
          from: { x: 350, y: 185 },
          curve: { x: 560, y: 80 },
          to: { x: 745, y: 175 },
          dashed: true,
        },
        {
          category: "passive",
          from: { x: 865, y: 170 },
          to: { x: 920, y: 95 },
          dashed: false,
        },
      ],
      pills: [
        {
          category: "danger",
          x: 245,
          y: 155,
          title: "1. KITE VAELORIAN CLOCKWISE",
          arrowTo: { x: 375, y: 175 },
        },
        {
          category: "adds",
          x: 245,
          y: 525,
          title: "2. OT STACKS 3 TROOPS ON BOSS",
          arrowTo: { x: 530, y: 190 },
        },
        {
          category: "passive",
          x: 1045,
          y: 265,
          title: "3. FACE BASALTUS INTO WALL",
          arrowTo: { x: 865, y: 175 },
        },
        {
          category: "dispel",
          x: 1015,
          y: 425,
          title: "4. BLOOM TO EMPTY EDGE",
          arrowTo: { x: 1085, y: 515 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "danger",
        title: "Vaelorian Clockwise Edge",
        detail: "Walk slowly clockwise along the perimeter so {fire:Fel Fire} trails stay out of the raid path.",
      },
      {
        number: 2,
        category: "adds",
        title: "OT Stacks 3 Troops",
        detail: "Pick up every 3-add wave (Archer, Dryad, Huntress, Druid, Sapling) onto the active boss.",
      },
      {
        number: 3,
        category: "passive",
        title: "Basaltus Wall Face",
        detail: "Face giant straight into wall for {danger:Boulder Toss}; tank {arcane:Astraea} beside him.",
      },
      {
        number: 4,
        category: "dispel",
        title: "Empty Edge Bloom Drop",
        detail: "{dispel:Arcane Bloom} runs to empty edge BEFORE Magic dispel (explodes into knock-up pool).",
      },
    ],
  },
  fightLoopTitle: "How the Fight Flows (2-Round Commander Relay)",
  fightLoop: [
    {
      step: 1,
      category: "bomb",
      title: "Vaelorian + 3 Troops",
      detail: "Spread 10-12y ({fire:Chaotic Attack}); kite {fire:Fel Fire} clockwise; OT stacks troops to cleave.",
    },
    {
      step: 2,
      category: "danger",
      title: "Basaltus (At 50% Vaelorian)",
      detail: "Face giant into wall ({danger:Boulder Toss}); top raid for {physical:Avalanche Wave}; {curse:decurse} root.",
    },
    {
      step: 3,
      category: "dispel",
      title: "Astraea (At 50% Basaltus)",
      detail: "Tank beside giant; edge-dispel {arcane:Arcane Bloom}; swap & burn {bomb:100K Prismatic Aegis}.",
    },
    {
      step: 4,
      category: "adds",
      title: "Round 2 Snap-Taunts",
      detail: "Taunt returning commanders IMMEDIATELY (old threat table!); pop all CDs for burn race.",
    },
  ],
  abilities: [
    {
      id: "vaelorian-fel-and-troops",
      name: "Vaelorian: Fel Fire, Chaotic Attack & 3 Troops",
      category: "bomb",
      icon: "assets/icons/felfire.jpg",
      tags: [
        { text: "10-12 yd Spread", kind: "timing" },
        { text: "Fire / Fel Trail", kind: "school-fire" },
        { text: "3-Add Waves", kind: "adds" },
        { text: "Magic / Poison", kind: "school-magic" },
      ],
      classTags: [
        { cls: "warrior", text: "MT: Kite Clockwise Edge" },
        { cls: "paladin", text: "OT: Stack 3 Troops + Poison" },
      ],
      see: "Vaelorian casting {fire:Metamorphosis} (2.2s) with 3-troop waves (Archer/Huntress/Dryad) spawning.",
      doLines: [
        "1. Ranged & Healers: Spread 10-12 yds apart for {fire:Chaotic Attack}; walk clockwise behind MT.",
        "2. {fire:Fel Kindling}: Step back toward fire trail away from raid and {magic:Magic-dispel} fast.",
        "3. {paladin:OT}: Scoop every 3-troop wave onto boss for cleave; {poison:Poison-cleanse} Dryad spears.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/time-lost-battalion/01-shot.jpg",
        alt: "Vaelorian casting Metamorphosis while 3 troop adds are gathered for cleave",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "bomb", cx: 764, cy: 213, rx: 135, ry: 100 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "bomb",
              label: "2x CAST: METAMORPHOSIS (2.2S)",
              src: { x: 611, y: 0, w: 205, h: 80 },
              dest: { x: 55, y: 115, w: 390, h: 160 },
            },
            {
              category: "adds",
              label: "2x OT STACKS 3 TROOPS TO CLEAVE",
              src: { x: 116, y: 289, w: 259, h: 142 },
              dest: { x: 55, y: 350, w: 390, h: 213 },
            },
          ],
          pills: [
            {
              category: "bomb",
              x: 1035,
              y: 165,
              title: "SPREAD 10-12Y (CHAOTIC ATTACK)",
              arrowTo: { x: 899, y: 201 },
            },
            {
              category: "adds",
              x: 1020,
              y: 495,
              title: "KITE FEL FIRE CLOCKWISE",
              arrowTo: { x: 852, y: 289 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "basaltus-boulder-toss",
      name: "Basaltus: Boulder Toss & Curse of the Mountain",
      category: "danger",
      icon: "assets/icons/shockwave.jpg",
      tags: [
        { text: "1-Shot Frontal", kind: "role-danger" },
        { text: "Joins @ 50% Vaelorian", kind: "timing" },
        { text: "Curse Root", kind: "curse" },
      ],
      classTags: [
        { cls: "paladin", text: "2nd Tank: Face Wall Only" },
        { cls: "mage", text: "Mage / Druid: Decurse Root" },
      ],
      see: "Giant {danger:Basaltus} joining at 50% Vaelorian (Vaelorian leaves at 35-40% HP).",
      doLines: [
        "1. 2nd Tank: Grab Basaltus at 50% Vaelorian and face him STRICTLY into the wall.",
        "2. Everyone: NEVER step in front of Basaltus ({danger:Boulder Toss} can one-shot) and {curse:decurse} roots fast.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/time-lost-battalion/02-shot.jpg",
        alt: "Basaltus the rock giant anchored facing the wall to protect the raid from Boulder Toss",
        annotations: {
          spotlightMask: true,
          cones: [
            {
              category: "danger",
              origin: { x: 422, y: 189 },
              left: { x: 640, y: 84 },
              right: { x: 640, y: 284 },
            },
          ],
          ellipses: [],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "2x BASALTUS: FACE WALL ONLY",
              src: { x: 446, y: 0, w: 229, h: 80 },
              dest: { x: 55, y: 115, w: 390, h: 139 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 995,
              y: 185,
              title: "BOULDER TOSS = 1-SHOT FRONT",
              arrowTo: { x: 640, y: 184 },
            },
            {
              category: "dispel",
              x: 995,
              y: 495,
              title: "DECURSE MOUNTAIN ROOT FAST",
              arrowTo: { x: 522, y: 248 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "avalanche-wave-overlap",
      name: "Avalanche Wave & Boss Overlap",
      category: "passive",
      icon: "assets/icons/warrior-cleave.jpg",
      tags: [
        { text: "Raid Knock-Up", kind: "school-physical" },
        { text: "Unavoidable AoE", kind: "timing" },
        { text: "50% Boss Handoff", kind: "adds" },
      ],
      classTags: [
        { cls: "priest", text: "Healers: Top Before Avalanche" },
        { cls: "warrior", text: "Tanks: Position Side-by-Side" },
      ],
      see: "{physical:Avalanche Wave} cast bar on Basaltus / `\"The mountain moves!\"` warning as Astraea activates at 50%.",
      doLines: [
        "1. Healers: Top the raid BEFORE every {physical:Avalanche Wave} launches everyone upward.",
        "2. Tanks: Park {arcane:Astraea} right BESIDE Basaltus (never in front of him!) so melee cleave cleanly.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/time-lost-battalion/03-shot.jpg",
        alt: "Basaltus casting Avalanche Wave as Astraea enters the fight during 50 percent overlap",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "passive", cx: 764, cy: 348, rx: 194, ry: 112 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "passive",
              label: "2x AVALANCHE WAVE + OVERLAP",
              src: { x: 540, y: 0, w: 471, h: 101 },
              dest: { x: 55, y: 115, w: 440, h: 100 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 265,
              y: 495,
              title: "TOP RAID FOR AVALANCHE KNOCKUP",
              arrowTo: { x: 569, y: 366 },
            },
            {
              category: "adds",
              x: 1025,
              y: 525,
              title: "TANK ASTRAEA BESIDE GIANT",
              arrowTo: { x: 934, y: 395 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "astraea-bloom-and-aegis",
      name: "Astraea: Arcane Bloom, 100K Aegis & Round 2 Taunts",
      category: "dispel",
      icon: "assets/icons/arcane-surge.jpg",
      tags: [
        { text: "Edge Magic Dispel", kind: "school-magic" },
        { text: "100K Absorb Shield", kind: "school-arcane" },
        { text: "Round 2 Snap-Taunt", kind: "role-danger" },
      ],
      classTags: [
        { cls: "priest", text: "Healers: Dispel Bloom at Edge" },
        { cls: "mage", text: "All DPS: Burn 100K Shield" },
        { cls: "warrior", text: "Tanks: Instant Round 2 Taunt" },
      ],
      see: "{arcane:Arcane Bloom} debuff icon (bursts into knock-up pool on dispel) or {arcane:Prismatic Aegis} 100K shield.",
      doLines: [
        "1. Bloom Victim: Run to an EMPTY room edge FIRST, then call for {magic:Magic-dispel} (never in raid!).",
        "2. {arcane:Prismatic Aegis}: Every DPS swaps to Astraea & pops CDs to shatter the 100K shield; avoid Arcane puddles.",
        "3. Round 2 Returns: Tanks TAUNT IMMEDIATELY (old threat tables persist!) and burn with final CDs.",
      ],
      wide: false,
      tier: "core",
      screenshot: {
        image: "assets/fight/time-lost-battalion/04-shot.jpg",
        alt: "Arcane Bloom debuff timer active while player moves toward empty edge for safe dispel",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [],
          circles: [
            { category: "dispel", cx: 699, cy: 628, r: 88, dashed: true },
          ],
          arrows: [],
          loupes: [
            {
              category: "dispel",
              label: "2x ARCANE BLOOM DEBUFF",
              src: { x: 281, y: 613, w: 124, h: 107 },
              dest: { x: 55, y: 135, w: 220, h: 198 },
            },
          ],
          pills: [
            {
              category: "dispel",
              x: 985,
              y: 535,
              title: "RUN TO EMPTY EDGE -> DISPEL",
              arrowTo: { x: 787, y: 636 },
            },
            {
              category: "bomb",
              x: 965,
              y: 215,
              title: "BREAK 100K AEGIS SHIELD FAST",
              arrowTo: { x: 640, y: 301 },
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
          lead: "Vaelorian:",
          text: "Kite slowly clockwise along room edge out of {fire:Fel Fire}; OT scoops 3-troop waves.",
        },
        {
          lead: "Basaltus:",
          text: "Face giant straight into the wall; tank {arcane:Astraea} beside him (never in front!).",
        },
        {
          lead: "Round 2:",
          text: "Taunt returning bosses INSTANTLY - they keep Round 1 threat and rush healers.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior: Instant Taunts" },
        { cls: "paladin", text: "Paladin: 3-Troop Add Pickup" },
      ],
    },
    {
      id: "healers",
      title: "Healers",
      badge: "4-5 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        {
          lead: "Dispels:",
          text: "ONLY {magic:Magic-dispel} {arcane:Arcane Bloom} after victim reaches empty edge; cleanse {fire:Kindling} & {poison:Poison}.",
        },
        {
          lead: "Burst:",
          text: "Top raid before {physical:Avalanche Wave}, during {arcane:Prismatic Aegis}, and on {arcane:Phasic Rend} pops.",
        },
        {
          lead: "Spread:",
          text: "Stay 10-12 yds apart during {fire:Vaelorian} so {fire:Chaotic Attack} never splashes multiple people.",
        },
      ],
      classTags: [
        { cls: "priest", text: "Priest / Paladin: Edge Bloom Dispel" },
        { cls: "shaman", text: "Shaman / Druid: Poison & Chain Heal" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "Cleave & Swap",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        {
          lead: "Troops:",
          text: "Cleave every 3-troop wave stacked by OT; step out of {fire:Fel Fire} trails.",
        },
        {
          lead: "Basaltus:",
          text: "Stay strictly behind/beside giant - NEVER cross front for {danger:Boulder Toss}.",
        },
        {
          lead: "Shield:",
          text: "Swap fast to {arcane:Astraea} beside giant and shatter {bomb:100K Prismatic Aegis}.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior / Rogue: Cleave Troops" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "Spread 10-12y",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        {
          lead: "Spread:",
          text: "Keep 10-12 yds spacing on {fire:Vaelorian} ({fire:Chaotic Attack}); move clockwise with raid.",
        },
        {
          lead: "Decurse:",
          text: "{mage:Mages} and {druid:Druids} decurse {curse:Curse of the Mountain} roots on Basaltus.",
        },
        {
          lead: "Burn:",
          text: "Run {arcane:Arcane Bloom} to empty edge first; save CDs for {bomb:100K Aegis} and Round 2.",
        },
      ],
      classTags: [
        { cls: "mage", text: "Mage / Druid: Decurse Mountain" },
        { cls: "warlock", text: "Warlock / Hunter: Multi-DoT Overlap" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "Assign Tank 1 (Vaelorian/Astraea), Tank 2 (Basaltus + 3-Troop pickups), and Round 2 snap-taunt calls.",
      "Confirm {magic:Magic}, {curse:Curse}, and {poison:Poison} dispellers; never dispel {arcane:Arcane Bloom} in raid.",
      "Save major DPS cooldowns & potions for Round 2 returns and {arcane:Prismatic Aegis} (100K absorb).",
    ],
    prepClassTags: [
      { cls: "priest", text: "Priest / Paladin: Magic & Poison" },
      { cls: "mage", text: "Mage / Druid: Decurse Mountain" },
      { cls: "warrior", text: "Tanks: Round 2 Snap-Taunts" },
      { cls: "all", text: "All: 10-12 yd Spread" },
    ],
    loot: [
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Rumination} (1H Sword) · {epic:Basaltus' Seal} (Tank Ring) · {epic:Legguards of the Last Stand} (Plate Tank Legs)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Vaelorian's Clutches} (Leather) · {epic:Pauldrons of Zin-Azshari} (Plate) · {epic:Phantom Commander Cloak}",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Belt of Endless Marches} · {epic:Moonscribe Trousers} · {epic:Starcaller Cord} · {epic:Wraithfang Knives}",
      },
    ],
    lootNote: "No Tier token here; head deeper into Verdant Labyrinth to face Sylvestris Dusksong.",
    footer: "WoW Forever · Hyjal Summit 20-Man · Dec 10, 2026 Post-Nerf Verified Guide",
  },
};
