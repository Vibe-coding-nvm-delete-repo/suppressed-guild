export const NYTHUS = {
  id: "nythus",
  name: "Nythus the Dreambound",
  wing: "Finale",
  order: 12,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 12 OF 13 · NORDRASSIL SUMMIT / ROOTSPIRE FINALE",
  subtitle: "Penultimate Rootspire dragon · Massive healer check (6-7 healers, no hard enrage) with Emerald Lightning & Crushing Brambles",
  pullRules: [
    "Tanks hold LEFT edge facing away (swap at {nature:2 Breath of Decay}); everyone else stays RIGHT.",
    "Melee form {adds:2 pods of 2-3} on Red/Blue markers; ranged spread {bomb:10-12 yds} so Emerald Lightning stops.",
    "Stun & burn {danger:Crushing Brambles} before the 12.5s cast kills; NEVER cross groups during lightning.",
  ],
  statPills: [
    { label: "Raid Comp", value: "2 Tanks · 6-7 Healers · 11-12 DPS", tone: "neutral" },
    { label: "Tank Swap", value: "2 Stacks Breath of Decay (Left)", tone: "neutral" },
    { label: "Burn Window", value: "Dream Mana Regen -> 10s 2x Dmg Stun", tone: "gold" },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "DON'T BRIDGE EMERALD LIGHTNING + KILL CRUSHING BRAMBLES IN TIME",
    detail: "{nature:Emerald Lightning} hits harder every bounce - keep melee in 2-3 player marker pods and ranged 10-12 yds apart. Wait for lightning to land BEFORE running to stun/kill {danger:Crushing Brambles}!",
  },
  showcase: {
    image: "assets/fight/nythus/00-hero.jpg",
    alt: "Nythus the Dreambound rising at the edge of the Rootspire arena with raid markers placed",
    caption: "NYTHUS THE DREAMBOUND",
  },
  heroMap: {
    title: "1. Arena Positioning: Left Tanks, Right Pods & Spread",
    subtitle: "Tanks anchor Nythus on the left facing away. Put 2-3 melee on Red and Blue right markers, and spread all ranged/healers 10-12 yds apart to cap Emerald Lightning bounces.",
    image: "assets/fight/nythus/00-hero.jpg",
    alt: "Nythus the Dreambound arena positioning overview",
    annotations: {
      spotlightMask: true,
      cones: [
        {
          category: "danger",
          origin: { x: 522, y: 284 },
          left: { x: 75, y: 301 },
          right: { x: 334, y: 478 },
        },
      ],
      badges: [
        { category: "danger", x: 495, y: 330, text: "TANKS" },
        { category: "adds", x: 815, y: 355, text: "MELEE POD 1" },
        { category: "adds", x: 1015, y: 335, text: "MELEE POD 2" },
      ],
      ellipses: [
        {
          category: "bomb",
          cx: 885,
          cy: 540,
          rx: 195,
          ry: 62,
          dashed: true,
        },
      ],
      circles: [
        { category: "adds", cx: 815, cy: 430, r: 64 },
        { category: "adds", cx: 1015, cy: 410, r: 64 },
      ],
      arrows: [],
      pills: [
        {
          category: "danger",
          x: 245,
          y: 170,
          title: "1. TANKS LEFT · FACE AWAY",
          arrowTo: { x: 435, y: 330 },
        },
        {
          category: "adds",
          x: 1005,
          y: 185,
          title: "2. MELEE 2-3 PER MARKER RIGHT",
          arrowsTo: [
            { x: 815, y: 366 },
            { x: 1015, y: 346 },
          ],
        },
        {
          category: "bomb",
          x: 965,
          y: 655,
          title: "3. RANGED SPREAD 10-12 YDS",
          arrowTo: { x: 910, y: 602 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "danger",
        title: "Tanks Left Facing Away",
        detail: "Point {nature:Breath of Decay} strictly left away from the raid; swap at 2 stacks.",
      },
      {
        number: 2,
        category: "adds",
        title: "Melee 2-3 Pods (Red / Blue)",
        detail: "Split melee into 2-3 player groups on Red & Blue right markers to cap lightning bounces.",
      },
      {
        number: 3,
        category: "bomb",
        title: "Ranged & Healers 10-12 yds",
        detail: "Stay 10-12 yds apart across the platform and freeze during {nature:Emerald Lightning} cast.",
      },
      {
        number: 4,
        category: "passive",
        title: "Dream -> 10s 2x Burn",
        detail: "Spam big heals in Dream (massive mana regen), then pop ALL CDs during his 10s 2x-dmg stun!",
      },
    ],
  },
  fightLoopTitle: "How the Fight Flows (Pods -> Lightning -> Dream 2x Burn)",
  fightLoop: [
    {
      step: 1,
      category: "danger",
      title: "Left Tanks / Right Pods",
      detail: "Swap tanks at 2 {nature:Breath of Decay}; melee 2-3 per marker; ranged spread 10-12 yds.",
    },
    {
      step: 2,
      category: "bomb",
      title: "Cap Emerald Lightning",
      detail: "Hold position during {nature:Emerald Lightning} so bounces cap at 2-3; never bridge groups.",
    },
    {
      step: 3,
      category: "dispel",
      title: "Burn & Stun Brambles",
      detail: "Kill {danger:Crushing Brambles} before the 12.5s cast ends; stun late to buy extra seconds.",
    },
    {
      step: 4,
      category: "passive",
      title: "Dream -> 10s 2x Burn",
      detail: "Spam biggest heals in Dream (massive mana regen), then pop ALL CDs on his 10s 2x-dmg stun!",
    },
  ],
  abilities: [
    {
      id: "breath-of-decay",
      name: "Breath of Decay & Marker Pods",
      category: "danger",
      icon: "assets/icons/decay-breath.jpg",
      tags: [
        { text: "2-Stack Tank Swap", kind: "role-danger" },
        { text: "6-7 Healers", kind: "timing" },
        { text: "2-3 Melee Pods", kind: "adds" },
      ],
      classTags: [
        { cls: "warrior", text: "Tanks: Swap at 2 Stacks Left" },
        { cls: "shaman", text: "Healers: Heavy Sustained Raid Healing" },
      ],
      see: "Nythus (`90% HP`) anchored at platform edge facing away from the stacked melee marker pod.",
      doLines: [
        "1. Tanks: Hold Nythus left facing away and taunt-swap strictly at 2 Breath of Decay stacks.",
        "2. Melee Pods: Keep 2-3 melee on Red and 2-3 on Blue markers on the right.",
        "3. Ranged Spread: Stay 10-12 yds apart; bring 6-7 healers (no hard enrage).",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/nythus/01-shot.jpg",
        alt: "Nythus the Dreambound at 90 percent HP with melee pod stacked and ranged spread",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 1052, cy: 107, rx: 135, ry: 82 },
            {
              category: "bomb",
              cx: 493,
              cy: 284,
              rx: 88,
              ry: 65,
              dashed: true,
            },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "1.8x BOSS: NYTHUS (90% HP)",
              src: { x: 640, y: 13, w: 265, h: 76 },
              dest: { x: 45, y: 68, w: 390, h: 113 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 245,
              y: 260,
              title: "SWAP AT 2 BREATH STACKS",
              arrowTo: { x: 652, y: 72 },
            },
            {
              category: "adds",
              x: 1020,
              y: 360,
              title: "2-3 MELEE POD ON MARKER",
              arrowTo: { x: 1052, y: 189 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "crushing-brambles",
      name: "Crushing Brambles (Lethal Root)",
      category: "dispel",
      icon: "assets/icons/crushing-brambles.jpg",
      tags: [
        { text: "12.5s Lethal Cast", kind: "timing" },
        { text: "Stun Near End", kind: "role-danger" },
        { text: "Top Priority Kill", kind: "adds" },
      ],
      classTags: [
        { cls: "rogue", text: "Melee: Stun Bramble Late to Buy Time" },
        { cls: "mage", text: "Ranged: Switch & Burst Instantly" },
      ],
      see: "\"{adds:Crushing Bramble}\" (`16K HP`, casting `12.5s`) rooting a player in center while Nythus holds edge.",
      doLines: [
        "1. Kill Fast: Switch DPS to Crushing Brambles immediately - finishing the cast kills the target.",
        "2. Stun Late: Stun the Bramble near the end of its cast to buy extra seconds if needed.",
        "3. Wait to Move: NEVER run between pods during Emerald Lightning to reach a Bramble!",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/nythus/02-shot.jpg",
        alt: "Crushing Bramble add casting 12.5s lethal root on a player in the center arena",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [],
          circles: [
            { category: "danger", cx: 493, cy: 307, r: 100 },
          ],
          arrows: [],
          loupes: [
            {
              category: "dispel",
              label: "2.0x ADD: CRUSHING BRAMBLE (12.5s)",
              src: { x: 346, y: 225, w: 270, h: 115 },
              dest: { x: 45, y: 68, w: 390, h: 166 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 1015,
              y: 250,
              title: "KILL & STUN BEFORE CAST ENDS",
              arrowTo: { x: 593, y: 289 },
            },
            {
              category: "bomb",
              x: 265,
              y: 590,
              title: "WAIT FOR LIGHTNING BEFORE MOVING",
              arrowTo: { x: 411, y: 366 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "emerald-lightning",
      name: "Emerald Lightning (Chain Bounce)",
      category: "danger",
      categoryLabel: "CHAIN / HOLD SPREAD",
      icon: "assets/icons/emerald-lightning.jpg",
      tags: [
        { text: "0.4s Cast", kind: "timing" },
        { text: "Scaling Bounce Dmg", kind: "school-nature" },
        { text: "10-12 yd Spread", kind: "role-danger" },
      ],
      classTags: [
        { cls: "all", text: "All: Freeze Positions During Cast" },
        { cls: "shaman", text: "Shaman: Nature Resist Totem" },
      ],
      see: "Nythus casting \"{nature:Emerald Ligh... 0.4}\" on nameplate (`75% HP`) while ranged hold 10-12 yd spacing.",
      doLines: [
        "1. Cap Bounces: Melee in 2-3 pods + ranged 10-12 yds apart stops lightning at 2-3 hits.",
        "2. Do Not Cross: Never run between melee/ranged groups while Emerald Lightning is casting.",
        "3. Move After: Wait for the bolt to land first, THEN reposition for Crushing Brambles.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/nythus/03-shot.jpg",
        alt: "Nythus casting Emerald Lightning with raid spread across the platform",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 964, cy: 101, rx: 124, ry: 76 },
            {
              category: "bomb",
              cx: 469,
              cy: 301,
              rx: 88,
              ry: 65,
              dashed: true,
            },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "bomb",
              label: "2.0x CAST: EMERALD LIGHTNING",
              src: { x: 499, y: 1, w: 306, h: 94 },
              dest: { x: 45, y: 68, w: 395, h: 122 },
            },
          ],
          pills: [
            {
              category: "bomb",
              x: 255,
              y: 260,
              title: "10-12 YD SPREAD STOPS CHAIN",
              arrowTo: { x: 393, y: 284 },
            },
            {
              category: "danger",
              x: 1020,
              y: 450,
              title: "NEVER CROSS GROUPS ON CAST",
              arrowTo: { x: 911, y: 178 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "dream-phase-burn",
      name: "Dream Phase & 10s Double-Damage Stun",
      category: "passive",
      icon: "assets/icons/dream-sleep.jpg",
      tags: [
        { text: "Sky-High Mana Regen", kind: "school-magic" },
        { text: "10s Stun = 2x Dmg", kind: "hotfix" },
        { text: "Brambles Still Active", kind: "adds" },
      ],
      classTags: [
        { cls: "priest", text: "Healers: Spam Biggest Heals!" },
        { cls: "mage", text: "DPS: Send ALL CDs on 10s Stun" },
      ],
      see: "Emerald lightning crackling across the room (`63% HP`) as Dream Phase raises raid damage & mana regen.",
      doLines: [
        "1. Dream Heals: Raid damage rises, but mana regen skyrockets - spam your biggest heals!",
        "2. 10s Burn: Right after Dream, Nythus is stunned for 10s taking DOUBLE damage - pop every CD!",
        "3. Keep Freeing: Crushing Brambles can still spawn during burn - keep killing and stunning them.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/nythus/04-shot.jpg",
        alt: "Nythus Dream Phase with green dream arcs surging across the raid",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "passive",
              label: "1.8x BOSS: DREAM PHASE (63%)",
              src: { x: 569, y: 1, w: 271, h: 80 },
              dest: { x: 45, y: 68, w: 390, h: 115 },
            },
          ],
          pills: [
            {
              category: "dispel",
              x: 245,
              y: 260,
              title: "SPAM BIG HEALS (HIGH MANA)",
              arrowTo: { x: 440, y: 301 },
            },
            {
              category: "adds",
              x: 1020,
              y: 560,
              title: "SEND ALL CDS ON 10s 2X STUN",
              arrowTo: { x: 769, y: 78 },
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
        { lead: "Position:", text: "Stand on the left mark and face Nythus away from the raid." },
        { lead: "Swap:", text: "Swap strictly at 2 stacks of {nature:Breath of Decay}." },
        {
          lead: "Off-Spec OK:",
          text: "No hard enrage - prioritize clean survival and steady positioning.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior: 2-Stack Breath Swap" },
        { cls: "druid", text: "Druid: Bear Tank" },
      ],
    },
    {
      id: "healers",
      title: "Healers (6-7 Healers)",
      badge: "6-7 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        {
          lead: "Spread:",
          text: "Hold 10-12 yds spacing on the right side so {nature:Emerald Lightning} never chains.",
        },
        {
          lead: "Dream Phase:",
          text: "Spam your biggest, fastest heals - Dream mana regen goes through the roof!",
        },
        { lead: "Tanks:", text: "Keep both tanks high through 2-stack {nature:Breath of Decay} swaps." },
      ],
      classTags: [
        { cls: "priest", text: "Priest: Prayer / Flash Spam" },
        { cls: "shaman", text: "Shaman: NR Totem + Healing Wave" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "2-3 Pods",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        { lead: "Pods:", text: "Stay in 2-3 player groups on Red and Blue right markers." },
        {
          lead: "Brambles:",
          text: "Wait for {nature:Emerald Lightning} to land BEFORE running to stun/kill {danger:Brambles}.",
        },
        { lead: "10s Stun:", text: "Save big DPS cooldowns for the post-Dream 10s double-damage stun." },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue: Kidney Shot Brambles Late" },
        { cls: "warrior", text: "Warrior: Recklessness on 2x Stun" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "10-12 yd Spread",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        {
          lead: "Spread:",
          text: "Stay 10-12 yds apart across the right side; never cross between groups mid-cast.",
        },
        {
          lead: "Brambles:",
          text: "Swap instantly onto {danger:Crushing Brambles} so no rooted player dies.",
        },
        {
          lead: "Burn:",
          text: "Unleash all trinkets and CDs during his 10s post-Dream double-damage window.",
        },
      ],
      classTags: [
        { cls: "mage", text: "Mage: Instant Switch to Brambles" },
        { cls: "warlock", text: "Warlock: DoTs + 2x Stun Burn" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "Stack {priest:6-7 Healers} (no hard enrage - extra healers make Dream Phase effortless)",
      "Place Red & Blue melee markers on the right (2-3 melee each) + {shaman:Nature Resistance Totem}",
      "Assign late-cast stuns for {danger:Crushing Brambles} and save DPS cooldowns for the 10s 2x-dmg stun",
    ],
    prepClassTags: [
      { cls: "priest", text: "Healers: Bring 6-7 Total" },
      { cls: "shaman", text: "Shaman: Nature Resist Totem" },
      { cls: "rogue", text: "Melee: Stun Brambles Late" },
      { cls: "mage", text: "DPS: Save CDs for 2x Stun" },
    ],
    loot: [
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Dreambound Husk} (Feral Tank) · {epic:Root Pauldrons} (Plate Tank Shoulders) · {epic:Despair's End} (Healer Off-Hand)",
      },
      {
        badge: "NO TIER",
        badgeTone: "neutral",
        text: "{epic:No Tier Token} drops from Nythus (Tier 1 Chest drops next on The Wild King).",
      },
    ],
    lootNote: "Nordrassil Summit / Rootspire Finale Boss 2 of 3 · Unlocks The Wild King (Final Boss).",
    footer: "WoW Forever · Hyjal Summit 20-Man · Verified Post-Nerf Encounter Guide",
  },
};
