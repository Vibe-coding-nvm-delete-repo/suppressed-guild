export const SYLVESTRIS = {
  id: "sylvestris",
  name: "Sylvestris Dusksong",
  wing: "East: Labyrinth",
  order: 7,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 7 OF 13 · EAST: VERDANT LABYRINTH",
  subtitle: "Verdant Labyrinth Finale (shared HP with Stormwraith) · Strict 10-yd spread + 10s Ruination decurses + 99% shield target swaps",
  pullRules: [
    "Spread {adds:10+ yds apart} ALL fight ({danger:Ricochet} bounces 20x if stacked; {nature:Storm Leap} slows 10y).",
    "{mage:Mages} / {druid:Druids} MUST {curse:decurse Ruination} inside 10s (or it hits for {shadow:~10,000 Shadow}!).",
    "OT holds {adds:Stormwraith} away from ranged; swap targets on {dispel:99% Shield} (HP is shared!).",
  ],
  statPills: [
    { label: "Raid Comp", value: "2 Tanks · 4-5 Healers · Multi-DoT & Spread", tone: "neutral" },
    { label: "Shared Pool", value: "Everlasting Bond (Sylvestris + Stormwraith)", tone: "neutral" },
    { label: "Curse Timer", value: "Ruination: 10s Decurse or ~10,000 Hit", tone: "crimson" },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "STACKED RICOCHET CHAINS & MISSED RUINATION DECURSES",
    detail: "Sylvestris & Stormwraith share ONE health bar. If players stack, {danger:Ricochet} chains up to 20 times through the raid; if {curse:Ruination} is not decursed within 10s, it blasts for {shadow:~10,000 Shadow}! Spread 10+ yds and assign dedicated party decursers.",
  },
  showcase: {
    image: "assets/fight/sylvestris/00-hero.jpg",
    alt: "Sylvestris Dusksong and Stormwraith sharing a health pool in Verdant Labyrinth",
    caption: "SYLVESTRIS DUSKSONG",
  },
  heroMap: {
    title: "1. Arena Positioning: Split Tanks, Melee Semicircle & 10-Yd Spread",
    subtitle: "MT anchors Sylvestris with melee in a loose semicircle (no stacking!). OT holds landed Stormwraith away from ranged/healers who spread 10+ yards wide across the courtyard.",
    image: "assets/fight/sylvestris/00-hero.jpg",
    alt: "Sylvestris and Stormwraith split tank spots and 10-yard raid spread map",
    annotations: {
      spotlightMask: true,
      cones: [],
      badges: [
        { category: "danger", x: 440, y: 225, text: "MT" },
        { category: "passive", x: 328, y: 136, text: "OT" },
      ],
      ellipses: [
        { category: "danger", cx: 445, cy: 245, rx: 125, ry: 78 },
        {
          category: "adds",
          cx: 640,
          cy: 485,
          rx: 495,
          ry: 175,
          dashed: true,
        },
      ],
      circles: [
        { category: "passive", cx: 316, cy: 107, r: 88, dashed: true },
      ],
      arrows: [],
      pills: [
        {
          category: "passive",
          x: 215,
          y: 100,
          title: "1. OT HOLDS STORMWRAITH AWAY",
          arrowTo: { x: 240, y: 135 },
        },
        {
          category: "danger",
          x: 965,
          y: 185,
          title: "2. MELEE SEMICIRCLE (NOT STACKED)",
          arrowTo: { x: 570, y: 240 },
        },
        {
          category: "adds",
          x: 1015,
          y: 595,
          title: "3. RANGED SPREAD 10+ YDS WIDE",
          arrowTo: { x: 1080, y: 540 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "passive",
        title: "OT Holds Stormwraith Away",
        detail: "When bird lands (~75-80%), OT tanks it away from ranged so lightning spares healers.",
      },
      {
        number: 2,
        category: "danger",
        title: "Loose Melee Semicircle",
        detail: "Space out around Sylvestris (especially <60% mounted) so {danger:Ricochet} & {nature:Storm Leap} miss.",
      },
      {
        number: 3,
        category: "adds",
        title: "Wide 10+ Yd Ranged Spread",
        detail: "Use full courtyard width to deny 20-bounce {danger:Ricochet} and walk out of {physical:Rain of Arrows}.",
      },
      {
        number: 4,
        category: "dispel",
        title: "Decurse Ruination (<10s)",
        detail: "{mage:Mages} & {druid:Druids} assign party decurses so {curse:Ruination} never hits for ~10K.",
      },
    ],
  },
  fightLoopTitle: "How the Fight Flows (Air -> 75% Landing -> 60% Mounted)",
  fightLoop: [
    {
      step: 1,
      category: "adds",
      title: "Spread 10y & Multi-DoT",
      detail: "Stormwraith flies at pull (DoT in air); spread 10+ yds to stop 20-bounce {danger:Ricochet}.",
    },
    {
      step: 2,
      category: "passive",
      title: "OT Grabs Bird & Shield Swap",
      detail: "Bird lands ~75-80% (hold off ranged); swap targets instantly when {dispel:Elune's Grace 99% shield} hits.",
    },
    {
      step: 3,
      category: "dispel",
      title: "Decurse Ruination (<10s)",
      detail: "{mage:Mages}/{druid:Druids} decurse {curse:Ruination} inside 10s (~10K hit!); tanks CD {danger:Charged Shot}.",
    },
    {
      step: 4,
      category: "bomb",
      title: "60% Mounted Burn",
      detail: "She mounts Stormwraith: melee loose semicircle, ranged far wide, pop ALL cooldowns!",
    },
  ],
  abilities: [
    {
      id: "ricochet-and-rain-of-arrows",
      name: "Ricochet & Rain of Arrows",
      category: "adds",
      icon: "assets/icons/aimed-shot.jpg",
      tags: [
        { text: "20 Bounces", kind: "role-danger" },
        { text: "10+ yd Spread", kind: "timing" },
        { text: "Physical AoE", kind: "school-physical" },
      ],
      classTags: [
        { cls: "all", text: "All: Stay 10+ yds Apart" },
        { cls: "warlock", text: "Warlock / Shadow: Multi-DoT Both" },
      ],
      see: "{danger:Ricochet} cast on Sylvestris or {physical:Rain of Arrows} volley falling onto a player zone.",
      doLines: [
        "1. Raid: Spread 10+ yards apart across the courtyard - {danger:Ricochet} bounces up to 20x if stacked!",
        "2. Arrows: Simply walk out of {physical:Rain of Arrows} immediately (tons of open floor).",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/sylvestris/01-shot.jpg",
        alt: "Raid spread 10 yards apart around Sylvestris to prevent 20-bounce Ricochet chains",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [],
          circles: [
            { category: "adds", cx: 228, cy: 419, r: 124, dashed: true },
            { category: "danger", cx: 605, cy: 260, r: 100 },
          ],
          arrows: [],
          loupes: [
            {
              category: "adds",
              label: "2x SHARED HP · SPREAD 10 YDS",
              src: { x: 528, y: 172, w: 218, h: 88 },
              dest: { x: 55, y: 115, w: 390, h: 158 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 995,
              y: 150,
              title: "RICOCHET BOUNCES 20X IF STACKED",
              arrowTo: { x: 705, y: 248 },
            },
            {
              category: "adds",
              x: 995,
              y: 485,
              title: "STAY 10+ YDS APART AT RANGE",
              arrowTo: { x: 352, y: 431 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "stormwraith-and-elunes-grace",
      name: "Stormwraith Landing & Elune's Grace (99% Shield)",
      category: "passive",
      icon: "assets/icons/spirit-owl.jpg",
      tags: [
        { text: "Lands @ 75-80%", kind: "timing" },
        { text: "99% Shield Swap", kind: "school-arcane" },
        { text: "Shared Health", kind: "adds" },
      ],
      classTags: [
        { cls: "paladin", text: "OT: Hold Bird Off Ranged" },
        { cls: "all", text: "DPS: Swap Off 99% Shield" },
      ],
      see: "{adds:Stormwraith} lands at 75-80% HP or {dispel:Elune's Grace} 99% shield buff appears on one target.",
      doLines: [
        "1. {paladin:OT}: Pick up Stormwraith away from ranged (zaps anyone standing close).",
        "2. DPS: The second one target gets the {dispel:99% shield}, swap immediately to the other - shared HP means zero DPS loss!",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/sylvestris/02-shot.jpg",
        alt: "Stormwraith target frame at 76 percent after landing with shield swap active",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "passive", cx: 511, cy: 266, rx: 159, ry: 106 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "passive",
              label: "2x 75-80%: SWAP TO STORMWRAITH",
              src: { x: 516, y: 0, w: 236, h: 75 },
              dest: { x: 55, y: 115, w: 390, h: 132 },
            },
          ],
          pills: [
            {
              category: "passive",
              x: 995,
              y: 215,
              title: "OT GRABS BIRD AWAY FROM RANGED",
              arrowTo: { x: 669, y: 248 },
            },
            {
              category: "dispel",
              x: 995,
              y: 515,
              title: "99% SHIELD? SWAP TARGETS FAST",
              arrowTo: { x: 640, y: 325 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "ruination-and-charged-shot",
      name: "Ruination (10s Curse) & Charged Shot",
      category: "dispel",
      icon: "assets/icons/sniper-shot.jpg",
      tags: [
        { text: "10s Curse -> ~10K", kind: "curse" },
        { text: "Tank Killer Shot", kind: "role-danger" },
        { text: "Rupture Bleed", kind: "school-physical" },
      ],
      classTags: [
        { cls: "mage", text: "Mage: Decurse Ruination" },
        { cls: "druid", text: "Druid: Party Decurse Duty" },
        { cls: "warrior", text: "MT: Big CD on Charged Shot" },
      ],
      see: "{curse:Ruination} curse debuff (harmless for 10s, then ~10,000 Shadow!) or {danger:Charged Shot} knockback on MT.",
      doLines: [
        "1. {mage:Mages} & {druid:Druids}: Assign party decurse duty - remove EVERY {curse:Ruination} inside 10s!",
        "2. {warrior:Tanks}: Pop a major defensive CD on {danger:Charged Shot}; healers keep MT topped through {physical:Rupture}.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/sylvestris/03-shot.jpg",
        alt: "Dual target frames of Stormwraith and Sylvestris at shared 67 percent health",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "danger", cx: 611, cy: 289, rx: 153, ry: 100 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "dispel",
              label: "2x SHARED 67% HP · CLEAVE BOTH",
              src: { x: 528, y: 0, w: 453, h: 145 },
              dest: { x: 55, y: 110, w: 420, h: 136 },
            },
          ],
          pills: [
            {
              category: "dispel",
              x: 255,
              y: 525,
              title: "DECURSE RUINATION <10S (~10K)",
              arrowTo: { x: 381, y: 407 },
            },
            {
              category: "danger",
              x: 1025,
              y: 315,
              title: "BIG TANK CD ON CHARGED SHOT",
              arrowTo: { x: 764, y: 289 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "mounted-phase-storm-leap",
      name: "60% Mounted Phase (Storm Leap & Lightning Aura)",
      category: "bomb",
      icon: "assets/icons/emerald-lightning.jpg",
      tags: [
        { text: "Starts ~60% HP", kind: "timing" },
        { text: "10 yd Leap Slow", kind: "school-nature" },
        { text: "Lightning Aura", kind: "school-nature" },
      ],
      classTags: [
        { cls: "rogue", text: "Melee: Loose Semicircle" },
        { cls: "hunter", text: "Hunter: Aspect of the Wild" },
        { cls: "shaman", text: "Shaman: Nature Resist Totem" },
      ],
      see: "Sylvestris mounts Stormwraith around {bomb:60% HP}, gaining {nature:Storm Leap} (10-yd slow) and {nature:Lightning Aura}.",
      doLines: [
        "1. Melee: Spread in a loose semicircle around mounted boss so {nature:Storm Leap} hits minimal targets.",
        "2. Ranged & Healers: Stay far wide; {nature:Lightning Aura} victims move clear of others; send ALL CDs!",
      ],
      wide: false,
      tier: "core",
      screenshot: {
        image: "assets/fight/sylvestris/04-shot.jpg",
        alt: "Final mounted phase below 60 percent with melee semicircle and wide ranged spread",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "bomb", cx: 446, cy: 331, rx: 129, ry: 82 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "bomb",
              label: "2x <60%: MOUNTED PHASE BURN",
              src: { x: 364, y: 9, w: 241, h: 132 },
              dest: { x: 55, y: 115, w: 390, h: 213 },
            },
          ],
          pills: [
            {
              category: "bomb",
              x: 985,
              y: 215,
              title: "MELEE SEMICIRCLE (10Y LEAP SLOW)",
              arrowTo: { x: 575, y: 319 },
            },
            {
              category: "adds",
              x: 985,
              y: 515,
              title: "RANGED FAR WIDE · SEND ALL CDS",
              arrowTo: { x: 546, y: 384 },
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
          lead: "Charged Shot:",
          text: "Use a major defensive cooldown on {danger:Charged Shot} (knockback + {physical:Rupture} bleed); OT ready.",
        },
        {
          lead: "Stormwraith:",
          text: "OT picks up landed bird (~75-80%) and holds it well away from ranged & healers.",
        },
        {
          lead: "Mounted:",
          text: "Both tanks keep mounted boss steady in <60% final burn while melee form a semicircle.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior: Shield Wall Charged Shot" },
        { cls: "paladin", text: "Paladin: Bird Off-Tank" },
      ],
    },
    {
      id: "healers",
      title: "Healers",
      badge: "4-5 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        {
          lead: "Spread:",
          text: "Stand 10+ yds apart across the courtyard; move clear if you get {nature:Lightning Aura}.",
        },
        {
          lead: "Tanks:",
          text: "Top MT before every {danger:Charged Shot} and heal through {physical:Rupture} bleed.",
        },
        {
          lead: "Decurse:",
          text: "{druid:Resto Druids} prioritize {curse:Ruination} decurses (10s window or ~10,000 hit).",
        },
      ],
      classTags: [
        { cls: "druid", text: "Druid: Ruination Decurse" },
        { cls: "shaman", text: "Shaman: Nature Resist Totem" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "Semicircle",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        {
          lead: "Spread:",
          text: "Form a loose semicircle around Sylvestris / mounted boss to stop {danger:Ricochet} & {nature:Storm Leap}.",
        },
        {
          lead: "Swap:",
          text: "Swap instantly off whichever target gains {dispel:Elune's Grace} (99% shield) - HP is shared!",
        },
        {
          lead: "Burn:",
          text: "Send all DPS cooldowns in <60% mounted phase; step out of {physical:Rain of Arrows}.",
        },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue / Warrior: Loose Semicircle" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "Decurse & DoT",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        {
          lead: "Decurse:",
          text: "{mage:Mages} & {druid:Druids} decurse {curse:Ruination} within 10s even at cost of DPS.",
        },
        {
          lead: "Multi-DoT:",
          text: "Keep DoTs on BOTH Sylvestris & airborne/landed Stormwraith (free double value!).",
        },
        {
          lead: "Spread:",
          text: "Stay 10+ yds apart far wide; move clear of {nature:Lightning Aura} and {physical:Rain of Arrows}.",
        },
      ],
      classTags: [
        { cls: "mage", text: "Mage: Party Ruination Decurse" },
        { cls: "hunter", text: "Hunter: Aspect of the Wild" },
        { cls: "warlock", text: "Warlock: DoT Both Targets" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "Assign {mage:Mages} and {druid:Druids} to specific raid parties for instant <10s {curse:Ruination} decurses.",
      "{shaman:Nature Resistance Totem} / {hunter:Aspect of the Wild} for Stormwraith lightning & Storm Leap.",
      "Mark wide 10+ yd spread quadrants so {danger:Ricochet} never chains across the raid.",
    ],
    prepClassTags: [
      { cls: "mage", text: "Mage / Druid: Party Decurse" },
      { cls: "shaman", text: "Shaman: Nature Resist Totem" },
      { cls: "hunter", text: "Hunter: Aspect of the Wild" },
      { cls: "all", text: "All: 10+ yd Spread" },
    ],
    loot: [
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Featherstorm Longbow} (Hunter Bow) · {epic:Stormwraith's Talon} (1H Fist) · {epic:Belt of Restorative Gales} (Healer Waist)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Cuirass of the Broken Oath} (Mail Chest) · {epic:Dusksong Dungarees} (Leather Legs) · {epic:Tempestwing Circlet} (Cloth Head)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Shockseed Amulet} (Neck) · {epic:Libram of the Wild Sky} (Paladin Relic)",
      },
    ],
    lootNote: "East: Verdant Labyrinth complete! Take the Summit Hippogryph back to The Rootspire for South: Peaks.",
    footer: "WoW Forever · Hyjal Summit 20-Man · Dec 10, 2026 Post-Nerf Verified Guide",
  },
};
