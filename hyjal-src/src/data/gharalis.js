export const GHARALIS = {
  id: "gharalis",
  name: "Gharalis the Abyssal",
  wing: "North: Undergrove",
  order: 3,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 3 OF 13 · NORTH: UNDERGROVE",
  subtitle: "Undead diemetradon & Kathris possession cycle · Tank-swap bleed check + water-wash cleanse + 40% Phase 2 burn",
  pullRules: [
    "Kite lethal fish with {hunter:pet}/{mage:Blink}; place all {magic:3 Pearls} at once (~60s timer).",
    "Swap tanks EVERY {danger:Vicious Bite} and kite slowly in a circle off {nature:Rotting Spit} pools.",
    "Jump in water to wash {nature:Reeking Miasma} (exit fast!); nuke {dispel:Kathris} to 40% at 0%.",
  ],
  statPills: [
    { label: "Raid Comp", value: "2 Tanks · 4-5 Healers · Single-Target DPS", tone: "neutral" },
    { label: "Phase Loop", value: "Gharalis 0% -> Kathris to 40% (Carries Over)", tone: "neutral" },
    { label: "Round 2 Buff", value: "Unstable Possession: +20% Dmg Taken", tone: "gold" },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "MISSED BITE SWAPS & BOILING WATER / KATHRIS RESET",
    detail: "Gharalis stacks a lethal 20s {danger:Vicious Bite} bleed forcing a swap every bite. Wash {nature:Reeking Miasma} in the water and jump right back out before it boils. Burn {dispel:Kathris} to {bomb:40%} when he dies (her HP carries over if she re-possesses)!",
  },
  showcase: {
    image: "assets/fight/gharalis/00-hero.jpg",
    alt: "Gharalis the Abyssal on the central stone platform surrounded by water in Undergrove",
    caption: "GHARALIS THE ABYSSAL",
  },
  heroMap: {
    title: "1. Arena Positioning: Pedestal Platform & Water Wash",
    subtitle: "Tanks walk Gharalis in a slow circle around the center to leave 40s acid pools behind. Raid spreads near platform edges for instant Reeking Miasma water dips.",
    image: "assets/fight/gharalis/00-hero.jpg",
    alt: "Gharalis circular tank kite path and outer platform spread positions",
    annotations: {
      spotlightMask: true,
      cones: [],
      badges: [
        { category: "danger", x: 511, y: 131, text: "MT/OT" },
      ],
      ellipses: [
        { category: "danger", cx: 511, cy: 107, rx: 218, ry: 100 },
        { category: "adds", cx: 511, cy: 378, rx: 200, ry: 71 },
      ],
      circles: [
        { category: "bomb", cx: 1200, cy: 640, r: 76, dashed: true },
      ],
      arrows: [
        {
          category: "passive",
          from: { x: 681, y: 78 },
          curve: { x: 811, y: 148 },
          to: { x: 722, y: 225 },
          dashed: true,
        },
      ],
      pills: [
        {
          category: "danger",
          x: 235,
          y: 145,
          title: "1. KITE SLOW CIRCLE",
          arrowTo: { x: 299, y: 107 },
        },
        {
          category: "adds",
          x: 240,
          y: 445,
          title: "2. SPREAD ON PLATFORM",
          arrowTo: { x: 322, y: 389 },
        },
        {
          category: "bomb",
          x: 1010,
          y: 495,
          title: "3. DIP WATER FOR MIASMA",
          arrowTo: { x: 1152, y: 601 },
        },
        {
          category: "passive",
          x: 1005,
          y: 185,
          title: "4. SWAP EVERY BITE",
          arrowTo: { x: 722, y: 119 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "danger",
        title: "Slow Circular Boss Kite",
        detail: "Tanks walk Gharalis steadily around the stone floor away from {nature:40s Rotting Spit} pools.",
      },
      {
        number: 2,
        category: "adds",
        title: "Spread Near Platform Rim",
        detail: "Ranged & healers spread loosely near edges so {nature:Reeking Miasma} hits nobody else.",
      },
      {
        number: 3,
        category: "bomb",
        title: "Quick Water Dip Cleanse",
        detail: "Jump in surrounding water to wash {nature:Reeking Miasma}, then exit immediately before it boils.",
      },
      {
        number: 4,
        category: "passive",
        title: "Two-Tank Vicious Bite Swap",
        detail: "Taunt off after EVERY {danger:Vicious Bite} (20s Bleed); OT also grabs {dispel:Kathris} at 0%.",
      },
    ],
  },
  fightLoopTitle: "How the Fight Flows (Phase Transitions)",
  fightLoop: [
    {
      step: 1,
      category: "adds",
      title: "Kite Fish & Place 3 Pearls",
      detail: "{hunter:Pet}/{mage:Blink} pulls fish; 3 players place Pearls (~60s duration) together.",
    },
    {
      step: 2,
      category: "danger",
      title: "Swap Bites & Kite Acid",
      detail: "Swap EVERY {danger:Vicious Bite}; walk slow circle off {nature:Rotting Spit}; top for {physical:Scream}.",
    },
    {
      step: 3,
      category: "bomb",
      title: "Wash Miasma in Water",
      detail: "Slowed {nature:Reeking Miasma} targets dip water to cleanse, then hop out before boiling.",
    },
    {
      step: 4,
      category: "dispel",
      title: "Nuke Kathris to 40%",
      detail: "At 0% Gharalis, burn {dispel:Kathris} to 40% (HP carries over; Round 2 takes +20% dmg).",
    },
  ],
  abilities: [
    {
      id: "pearls-and-vicious-bite",
      name: "Pearls of Elune & Vicious Bite",
      category: "danger",
      icon: "assets/icons/vicious-bite.jpg",
      tags: [
        { text: "3 Pearls (~60s)", kind: "timing" },
        { text: "20s Bleed DoT", kind: "school-physical" },
        { text: "Mandatory Swap", kind: "role-danger" },
      ],
      classTags: [
        { cls: "hunter", text: "Hunter Pet / Mage: Kite Fish" },
        { cls: "druid", text: "Druid: Aquatic Form Pearls" },
        { cls: "warrior", text: "Tanks: Swap Every Bite" },
      ],
      see: "3 underwater Pearls guarded by lethal fish; {danger:Vicious Bite} leaves a 20s bleed icon on active tank.",
      doLines: [
        "1. Pull: {hunter:Hunter pet} or {mage:Mage Blink} kites fish (never tank/kill); 3 players place Pearls together.",
        "2. Combat: Off-tank taunts on EVERY single {danger:Vicious Bite} to clear the 20s bleed.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/gharalis/01-shot.jpg",
        alt: "Gharalis melee tank swap zone and boss cleave area during Vicious Bite phase",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "danger", cx: 760, cy: 225, rx: 170, ry: 115 },
          ],
          circles: [
            { category: "adds", cx: 495, cy: 155, r: 32, dashed: true },
            { category: "adds", cx: 878, cy: 115, r: 32, dashed: true },
            { category: "adds", cx: 718, cy: 616, r: 32, dashed: true },
          ],
          arrows: [
            {
              category: "adds",
              from: { x: 668, y: 616 },
              to: { x: 686, y: 616 },
              dashed: false,
            },
          ],
          badges: [
            { category: "adds", x: 495, y: 155, text: "P1" },
            { category: "adds", x: 878, y: 115, text: "P2" },
            { category: "adds", x: 645, y: 616, text: "P3" },
          ],
          loupes: [
            {
              category: "danger",
              label: "1.9x BOSS & TANK MELEE CLUSTER",
              src: { x: 600, y: 135, w: 295, h: 155 },
              dest: { x: 45, y: 105, w: 405, h: 213 },
            },
            {
              category: "danger",
              label: "1.6x TANK BLEED + CLEAVE",
              src: { x: 900, y: 125, w: 225, h: 136 },
              dest: { x: 45, y: 430, w: 360, h: 218 },
            },
          ],
          pills: [
            {
              category: "adds",
              x: 680,
              y: 46,
              title: "3 PEARLS AT ONCE TO SUMMON",
              arrowsTo: [
                { x: 525, y: 138 },
                { x: 848, y: 105 },
              ],
            },
            {
              category: "danger",
              x: 1015,
              y: 545,
              title: "SWAP ON EVERY VICIOUS BITE",
              arrowTo: { x: 870, y: 315 },
            },
          ],
        },
      },
    },
    {
      id: "rotting-spit",
      name: "Rotting Spit (Acid Pools)",
      category: "passive",
      icon: "assets/icons/rotting-spit.jpg",
      tags: [
        { text: "40s Pool", kind: "timing" },
        { text: "Nature Acid", kind: "school-nature" },
        { text: "Kite Circle", kind: "timing" },
      ],
      classTags: [
        { cls: "paladin", text: "Tanks: Walk Slow Perimeter" },
        { cls: "all", text: "Raid: Spread Off Pools" },
      ],
      see: "Green-brown {nature:Rotting Spit} pools lingering on the stone platform for ~40 seconds.",
      doLines: [
        "1. Tanks: Walk Gharalis in a steady slow circle so melee always have clean stone behind him.",
        "2. Raid: Spread around the platform and step out of acid immediately.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/gharalis/02-shot.jpg",
        alt: "Raid spread across the platform while Gharalis is kited in a slow circle",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [],
          circles: [
            { category: "passive", cx: 175, cy: 225, r: 106 },
          ],
          arrows: [
            {
              category: "passive",
              from: { x: 281, y: 219 },
              curve: { x: 546, y: 178 },
              to: { x: 758, y: 301 },
              dashed: true,
            },
          ],
          loupes: [
            {
              category: "adds",
              label: "2x SPREAD TO AVOID 40S ACID",
              src: { x: 287, y: 348, w: 259, h: 141 },
              dest: { x: 55, y: 130, w: 390, h: 212 },
            },
          ],
          pills: [
            {
              category: "passive",
              x: 970,
              y: 220,
              title: "WALK SLOW CIRCLE OFF ACID",
              arrowTo: { x: 758, y: 301 },
            },
            {
              category: "adds",
              x: 960,
              y: 540,
              title: "40S POOLS · SPREAD OUT",
              arrowTo: { x: 593, y: 442 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "boiling-scream-reeking-miasma",
      name: "Boiling Scream & Reeking Miasma",
      category: "bomb",
      icon: "assets/icons/reeking-miasma.jpg",
      tags: [
        { text: "30s Physical DoT", kind: "school-physical" },
        { text: "30% Slow + Aura", kind: "school-nature" },
        { text: "Undispellable", kind: "role-danger" },
      ],
      classTags: [
        { cls: "priest", text: "Healers: Top Before Scream" },
        { cls: "all", text: "Miasma: Water Dip & Exit" },
      ],
      see: "{danger:Boiling Scream} cast bar on boss frame or green {nature:Reeking Miasma} slowing you and pulsing aura damage.",
      doLines: [
        "1. Healers: Top the raid before every {danger:Boiling Scream} (leaves 30s ticking Physical DoT).",
        "2. Miasma Target: Cannot be dispelled - jump in water to wash it off, then jump out BEFORE water boils!",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/gharalis/03-shot.jpg",
        alt: "Gharalis casting Boiling Scream while players use platform water edge to cleanse Miasma",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "danger", cx: 758, cy: 301, rx: 171, ry: 129 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "2x CAST: BOILING SCREAM",
              src: { x: 807, y: 0, w: 229, h: 66 },
              dest: { x: 55, y: 115, w: 390, h: 135 },
            },
            {
              category: "bomb",
              label: "2x JUMP IN WATER FOR MIASMA",
              src: { x: 128, y: 536, w: 200, h: 136 },
              dest: { x: 55, y: 330, w: 320, h: 216 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 680,
              y: 160,
              title: "TOP RAID BEFORE SCREAM",
              arrowTo: { x: 807, y: 31 },
            },
            {
              category: "bomb",
              x: 1020,
              y: 555,
              title: "WASH MIASMA · EXIT FAST",
              arrowTo: { x: 328, y: 589 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "kathris-possession-cycle",
      name: "Kathris Emerges & Unstable Possession",
      category: "dispel",
      icon: "assets/icons/unstable-possess.jpg",
      tags: [
        { text: "At 0% Boss HP", kind: "timing" },
        { text: "Burn to 40%", kind: "adds" },
        { text: "+20% Dmg Taken (R2)", kind: "hotfix" },
      ],
      classTags: [
        { cls: "paladin", text: "OT: Grab Kathris Center" },
        { cls: "mage", text: "DPS: Save CDs for Round 2" },
      ],
      see: "At 0% Gharalis, {dispel:Kathris the Haunted} emerges in the center alongside Gharalis (burn Kathris to 40%; Round 2 adds +20% dmg taken).",
      doLines: [
        "1. {paladin:Off-Tank}: Pick up Kathris immediately in center; everyone swaps onto her.",
        "2. DPS: Nuke her to {bomb:40%} to win instantly (HP carries over to Round 2 if missed).",
        "3. Cooldowns: Save burst potions/CDs for Round 2 Gharalis (+20% damage taken) or final 40% push.",
      ],
      wide: false,
      tier: "core",
      screenshot: {
        image: "assets/fight/gharalis/04-shot.jpg",
        alt: "Kathris the Haunted emerging in the Undergrove center at 92 percent HP alongside Gharalis",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "dispel", cx: 740, cy: 295, rx: 145, ry: 105 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "dispel",
              label: "2.0x KATHRIS EMERGES (92% -> 40%)",
              src: { x: 655, y: 118, w: 235, h: 112 },
              dest: { x: 45, y: 115, w: 405, h: 193 },
            },
          ],
          pills: [
            {
              category: "dispel",
              x: 1015,
              y: 195,
              title: "0%: OT GRABS KATHRIS",
              arrowTo: { x: 860, y: 245 },
            },
            {
              category: "bomb",
              x: 1015,
              y: 500,
              title: "NUKE KATHRIS TO 40%",
              arrowTo: { x: 855, y: 345 },
            },
          ],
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
        { lead: "Swap:", text: "Taunt off on EVERY {danger:Vicious Bite} (20s lethal Bleed DoT)." },
        {
          lead: "Kite:",
          text: "Walk Gharalis in a slow circle around platform away from {nature:40s Rotting Spit} acid.",
        },
        {
          lead: "Phase 2:",
          text: "Off-tank grabs {dispel:Kathris} immediately in center whenever Gharalis hits 0%.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior / Bear: Bite Swap" },
        { cls: "paladin", text: "Paladin: Grab Kathris" },
      ],
    },
    {
      id: "healers",
      title: "Healers",
      badge: "4-5 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        {
          lead: "Scream:",
          text: "Top raid before every {danger:Boiling Scream} and heal through the 30s Physical DoT.",
        },
        { lead: "Tanks:", text: "Heavy single-target heals on bitten tank; Round 2 hits 5% harder." },
        {
          lead: "Miasma:",
          text: "Watch players dipping water for {nature:Reeking Miasma} - cannot be dispelled.",
        },
      ],
      classTags: [
        { cls: "shaman", text: "Shaman: Chain Heal Scream" },
        { cls: "priest", text: "Priest / Druid: 30s DoT HoTs" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "Single Target",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        {
          lead: "Acid:",
          text: "Follow boss tail slowly around the circle; step clear of {nature:Rotting Spit}.",
        },
        {
          lead: "Miasma:",
          text: "If hit by {nature:Reeking Miasma}, run straight to water edge, wash off, and hop back out.",
        },
        {
          lead: "Burn:",
          text: "Save DPS cooldowns for Round 2 (+20% dmg taken) and {dispel:Kathris} 40% push.",
        },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue: Sprint Water Wash" },
        { cls: "warrior", text: "Warrior: Burn Kathris to 40%" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "Edge Spread",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        {
          lead: "Summon:",
          text: "{hunter:Pet} or {mage:Blink} kites fish packs; 3 players place Pearls together.",
        },
        {
          lead: "Spread:",
          text: "Stand loosely near outer platform edge for fast water dips on {nature:Miasma}.",
        },
        {
          lead: "Kathris:",
          text: "Hard-swap at 0% Gharalis and push {dispel:Kathris} to 40% (stuns & flees).",
        },
      ],
      classTags: [
        { cls: "hunter", text: "Hunter: Kite Water Fish" },
        { cls: "mage", text: "Mage: Blink Pearl Kite" },
        { cls: "druid", text: "Druid: Aquatic Form Pearl" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "Assign 1 {hunter:Hunter} or {mage:Mage} to kite underwater fish + 3 Pearl runners (~60s timer).",
      "Stay near outer platform edges before pull so Gharalis does not body-aggro mid-summon.",
      "Bring DPS burst potions for Round 2 ({hotfix:Unstable Possession}: +20% damage taken) / Kathris 40%.",
    ],
    prepClassTags: [
      { cls: "hunter", text: "Hunter Pet: Fish Kite" },
      { cls: "mage", text: "Mage: Blink Pearl Kite" },
      { cls: "druid", text: "Druid: Aquatic Form" },
      { cls: "all", text: "All: Single-Target Burst" },
    ],
    loot: [
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Gharalis' Nightmare} (Amulet Neck) · {epic:Halberd of Regret} (2H Polearm)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Abysswalker Greathammer} (2H Mace) · {epic:Helm of the Empty Vessel} (Plate) · {epic:Pauldrons of the Hollow God} (Mail)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Monolith Sabatons} · {epic:Sunken Spaulders} · {epic:Cincture of Possession} · {epic:Dawnbloom Bracers}",
      },
    ],
    lootNote: "Kathris flees at 40% HP and awaits directly ahead as Boss 4 (drops Tier 1 Shoulders).",
    footer: "WoW Forever · Hyjal Summit 20-Man · Dec 10, 2026 Post-Nerf Verified Guide",
  },
};
