export const OLD_GLOOMLURKER = {
  id: "old-gloomlurker",
  name: "Old Gloomlurker",
  wing: "North: Undergrove",
  order: 2,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 2 OF 13 · NORTH: UNDERGROVE",
  subtitle: "Guards the misty Undergrove pond · 24-yd visibility check & fast add-burn encounter (Foglurker + Mist-Forgotten Horror)",
  pullRules: [
    "{warrior:MT} pins Gloomlurker back against the left fallen tree; raid stacks inside {magic:24 yds}.",
    "{paladin:OT} holds the {adds:1.2M HP Foglurker} off to the side - ZERO DPS on it.",
    "Spread on {bomb:world markers} to find & nuke {adds:75K Horror} in <20s; move boss 30y if close.",
  ],
  statPills: [
    { label: "Raid Comp", value: "2 Tanks (3rd Optional) · 5 Healers · 13 DPS", tone: "neutral" },
    { label: "Fight Loop", value: "~40s Horror Spawns · <20s Burn Window", tone: "neutral" },
    { label: "Visibility Cap", value: "Unnerving Mist (20-24 yd Sight)", tone: "gold" },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "HORROR NEAR BOSS = 10% HP/SEC HEAL + RAID DRAIN",
    detail: "Every ~40s a {adds:Mist-Forgotten Horror} (75K HP) spawns in the fog channeling {nature:Writhing Agony}. Call its world marker, nuke it in <20s, and drag the boss {danger:30 yds away} if it spawns close or he heals {danger:10%/sec}!",
  },
  showcase: {
    image: "assets/fight/old-gloomlurker/00-hero.jpg",
    alt: "Old Gloomlurker in the misty Undergrove pond with raid stacked closely behind",
    caption: "OLD GLOOMLURKER",
  },
  heroMap: {
    title: "1. Arena Positioning: Misty Pond & Left Fallen Tree",
    subtitle: "MT anchors back against the fallen tree on the left so knockbacks cannot move him out of sight. Raid stays inside 24 yds; OT holds Foglurker off-side; DPS cover markers for Horror.",
    image: "assets/fight/old-gloomlurker/00-hero.jpg",
    alt: "Old Gloomlurker positioning inside the Undergrove misty pond",
    annotations: {
      spotlightMask: true,
      cones: [],
      badges: [
        { category: "danger", x: 693, y: 225, text: "MT" },
      ],
      ellipses: [
        { category: "danger", cx: 693, cy: 178, rx: 112, ry: 100 },
        { category: "adds", cx: 599, cy: 436, rx: 124, ry: 106 },
      ],
      circles: [
        { category: "passive", cx: 922, cy: 254, r: 82, dashed: true },
        { category: "bomb", cx: 899, cy: 554, r: 76, dashed: true },
      ],
      arrows: [],
      pills: [
        {
          category: "danger",
          x: 265,
          y: 170,
          title: "1. MT BACK TO LEFT TREE",
          arrowTo: { x: 581, y: 178 },
        },
        {
          category: "adds",
          x: 265,
          y: 505,
          title: "2. RAID STACK <24 YDS",
          arrowTo: { x: 475, y: 454 },
        },
        {
          category: "passive",
          x: 1060,
          y: 115,
          title: "3. OT HOLDS FOGLURKER",
          arrowTo: { x: 965, y: 184 },
        },
        {
          category: "bomb",
          x: 1060,
          y: 415,
          title: "4. PING HORROR MARKERS",
          arrowTo: { x: 945, y: 493 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "danger",
        title: "MT Anchors Left Fallen Tree",
        detail: "{warrior:MT} puts back against the left log to absorb tank knockback and keep boss stationary.",
      },
      {
        number: 2,
        category: "adds",
        title: "Raid Tight Behind Boss",
        detail: "Melee and Ranged stack within {magic:20-24 yds} behind boss so {magic:Unnerving Mist} never hides him.",
      },
      {
        number: 3,
        category: "passive",
        title: "OT Parks Foglurker Side",
        detail: "Off-tank holds {adds:Foglurker} (1.2M HP) to the side and stays {danger:2nd on boss threat}.",
      },
      {
        number: 4,
        category: "bomb",
        title: "World Markers Around Pond",
        detail: "DPS fan out to markers when {adds:Horror} spawns, ping/call it, burn <20s, and return.",
      },
    ],
  },
  fightLoopTitle: "How the Fight Loops (~40s Horror Spawns)",
  fightLoop: [
    {
      step: 1,
      category: "danger",
      title: "Anchor Left Tree",
      detail: "{warrior:MT} pulls first in pond (leaving water resets); back to left fallen log.",
    },
    {
      step: 2,
      category: "passive",
      title: "Ignore Foglurker",
      detail: "OT tanks {adds:1.2M Foglurker} off-side with dedicated healer; zero raid DPS.",
    },
    {
      step: 3,
      category: "dispel",
      title: "Heal Gruesome Wail",
      detail: "Top raid before {nature:30-yd Gruesome Wail}; nobody can outrange in mist.",
    },
    {
      step: 4,
      category: "bomb",
      title: "Call & Nuke Horror (~40s)",
      detail: "Spread to find {adds:75K Horror}, call marker, burn <20s; kite boss 30y if close.",
    },
  ],
  abilities: [
    {
      id: "unnerving-mist-knockback",
      name: "Unnerving Mist & Tank Knockback",
      category: "danger",
      icon: "assets/icons/unnerving-mist.jpg",
      tags: [
        { text: "20-24 yd Sight", kind: "timing" },
        { text: "Threat Wipe Knock", kind: "role-danger" },
        { text: "Water Reset Risk", kind: "role-danger" },
      ],
      classTags: [
        { cls: "warrior", text: "MT: Back to Left Log" },
        { cls: "paladin", text: "OT: Stay 2nd Threat" },
      ],
      see: "Fog limits vision to {magic:20-24 yds}; boss knockback wipes MT threat and punts backward.",
      doLines: [
        "1. {warrior:Main Tank}: Wait to pull inside pond (leaving water resets); pin back to left tree.",
        "2. {paladin:Off-Tank}: Stay close and hold 2nd on threat to taunt instantly after knockback.",
        "3. Raid: Stay stacked <24 yds behind boss so you never lose sight of him.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/old-gloomlurker/01-shot.jpg",
        alt: "Raid stacked tightly behind Old Gloomlurker inside Unnerving Mist visibility radius",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 681, cy: 442, rx: 141, ry: 129 },
          ],
          circles: [
            { category: "danger", cx: 840, cy: 178, r: 112 },
          ],
          arrows: [],
          loupes: [
            {
              category: "adds",
              label: "2x TIGHT STACK IN MIST",
              src: { x: 640, y: 348, w: 212, h: 141 },
              dest: { x: 55, y: 350, w: 390, h: 259 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 280,
              y: 160,
              title: "MT BACK TO TREE (THREAT WIPE)",
              arrowTo: { x: 728, y: 172 },
            },
            {
              category: "adds",
              x: 1030,
              y: 440,
              title: "STAY <24 YDS BEHIND",
              arrowTo: { x: 822, y: 442 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "gruesome-wail",
      name: "Gruesome Wail",
      category: "danger",
      categoryLabel: "AOE / HEAL CHECK",
      icon: "assets/icons/gruesome-wail.jpg",
      tags: [
        { text: "30 yd AoE", kind: "timing" },
        { text: "Nature Damage", kind: "school-nature" },
        { text: "Healer Check", kind: "role-danger" },
      ],
      classTags: [
        { cls: "shaman", text: "Shaman: Chain Heal · NR Totem" },
        { cls: "hunter", text: "Hunter: Aspect of the Wild" },
      ],
      see: "Red shockwave pulse around Gloomlurker hitting every player within {danger:30 yds}.",
      doLines: [
        "1. Healers: Keep raid topped before every Wail; 5 healers cover unavoidable damage.",
        "2. {shaman:Shaman} / {hunter:Hunter}: Maintain {nature:Nature Resistance} aura/totem at all times.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/old-gloomlurker/02-shot.jpg",
        alt: "Gruesome Wail 30-yard AoE pulse radiating across the stacked raid",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "danger", cx: 611, cy: 419, rx: 259, ry: 135 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "2x GRUESOME WAIL IMPACT",
              src: { x: 558, y: 195, w: 223, h: 136 },
              dest: { x: 55, y: 125, w: 390, h: 236 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 1030,
              y: 170,
              title: "30-YD UNAVOIDABLE AOE",
              arrowTo: { x: 799, y: 313 },
            },
            {
              category: "dispel",
              x: 1030,
              y: 555,
              title: "TOP RAID BEFORE WAIL",
              arrowTo: { x: 746, y: 507 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "foglurker-companion",
      name: "Foglurker (Companion Add)",
      category: "passive",
      icon: "assets/icons/mournful-blow.jpg",
      tags: [
        { text: "1.2M HP", kind: "adds" },
        { text: "Heavy Tank Dmg", kind: "school-physical" },
        { text: "Zero DPS Target", kind: "timing" },
      ],
      classTags: [
        { cls: "druid", text: "OT: Hold Side + 2nd Boss Threat" },
        { cls: "paladin", text: "Healer: Dedicated OT Spot" },
      ],
      see: "Second giant bog elemental ({adds:Foglurker}, 1.2M HP) beside Old Gloomlurker.",
      doLines: [
        "1. {druid:Off-Tank}: Tank Foglurker to the side of the boss; never drag out of pond.",
        "2. DPS: NEVER waste damage on Foglurker - ignore completely.",
        "3. Healers: Assign a dedicated healer to the Foglurker tank.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/old-gloomlurker/03-shot.jpg",
        alt: "Foglurker held off to the side near raid world markers",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "passive", cx: 922, cy: 484, rx: 100, ry: 135 },
          ],
          circles: [
            { category: "danger", cx: 905, cy: 213, r: 112, dashed: true },
          ],
          arrows: [],
          loupes: [
            {
              category: "adds",
              label: "2x MARKERS & FOGLURKER",
              src: { x: 640, y: 378, w: 271, h: 147 },
              dest: { x: 55, y: 125, w: 390, h: 211 },
            },
          ],
          pills: [
            {
              category: "passive",
              x: 265,
              y: 540,
              title: "OT HOLDS · ZERO DPS",
              arrowTo: { x: 822, y: 495 },
            },
            {
              category: "danger",
              x: 1045,
              y: 155,
              title: "KEEP BOSS STATIONARY",
              arrowTo: { x: 1011, y: 213 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "beseech-the-mists",
      name: "Beseech the Mists -> Mist-Forgotten Horror",
      category: "bomb",
      icon: "assets/icons/beseech-mists.jpg",
      tags: [
        { text: "30s / ~40s CD", kind: "timing" },
        { text: "75K HP Add", kind: "adds" },
        { text: "Writhing Agony", kind: "school-nature" },
        { text: "10%/s Boss Heal", kind: "role-danger" },
      ],
      classTags: [
        { cls: "mage", text: "DPS: Fan to Markers & Call" },
        { cls: "priest", text: "1-2 Healers Move w/ Burn" },
      ],
      see: "Raid health drains via {nature:Writhing Agony} at ~30s and every ~40s from an unseen {adds:Horror} in the fog.",
      doLines: [
        "1. DPS: Fan out to world markers, call/ping the {adds:75K Horror}, and nuke it in <20s.",
        "2. Healers: Send 1-2 healers with the kill group, then return straight to boss.",
        "3. {warrior:MT}: If Horror spawns near boss, drag Gloomlurker {danger:30 yds away} or fog heals him 10%/s!",
      ],
      wide: false,
      tier: "core",
      screenshot: {
        image: "assets/fight/old-gloomlurker/04-shot.jpg",
        alt: "Mist-Forgotten Horror casting Writhing Agony while raid burns it down",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "bomb", cx: 495, cy: 255, rx: 125, ry: 95 },
          ],
          circles: [],
          arrows: [
            {
              category: "danger",
              from: { x: 645, y: 255 },
              to: { x: 910, y: 215 },
              dashed: true,
            },
          ],
          loupes: [
            {
              category: "bomb",
              label: "2.0x HORROR: WRITHING AGONY",
              src: { x: 390, y: 95, w: 270, h: 95 },
              dest: { x: 45, y: 115, w: 405, h: 142 },
            },
          ],
          pills: [
            {
              category: "bomb",
              x: 255,
              y: 545,
              title: "CALL MARKER · BURN <20S",
              arrowTo: { x: 430, y: 340 },
            },
            {
              category: "danger",
              x: 1020,
              y: 170,
              title: "MOVE BOSS 30Y IF CLOSE",
              arrowTo: { x: 910, y: 215 },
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
      badge: "2-3 Tanks",
      icon: "assets/icons/role-tank.jpg",
      bullets: [
        {
          lead: "MT:",
          text: "Pull inside pond first; anchor back to left fallen tree so knockback cannot move you.",
        },
        {
          lead: "OT:",
          text: "Hold {adds:Foglurker} off-side and stay 2nd on Gloomlurker threat for instant taunt.",
        },
        {
          lead: "Kite:",
          text: "Drag Gloomlurker {danger:30 yds} away immediately if a Horror spawns close (prevents 10%/s heal).",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior: MT Left Tree" },
        { cls: "paladin", text: "Paladin / Druid: Foglurker OT" },
      ],
    },
    {
      id: "healers",
      title: "Healers",
      badge: "5 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        {
          lead: "Wail:",
          text: "Keep raid topped before every {nature:Gruesome Wail} (30-yd unavoidable AoE).",
        },
        { lead: "OT:", text: "Keep a dedicated healer assigned to the {adds:Foglurker} off-tank." },
        {
          lead: "Escort:",
          text: "Send 1-2 healers with DPS when running into fog to burn {adds:Horror}, then return.",
        },
      ],
      classTags: [
        { cls: "shaman", text: "Shaman: Chain Heal · NR Totem" },
        { cls: "priest", text: "Priest / Paladin: OT + Raid Top" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "Stack & Sprint",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        { lead: "Position:", text: "Stack behind Gloomlurker <24 yds; never hit {adds:Foglurker}." },
        {
          lead: "Horror:",
          text: "Fan out to assigned pond marker when {adds:Horror} spawns; ping/call and nuke <20s.",
        },
        { lead: "Return:", text: "Follow pings straight back behind boss after Horror dies." },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue: Sprint to Markers" },
        { cls: "druid", text: "Feral: Dash & Return" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "Marker Scouts",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        {
          lead: "Stack:",
          text: "Hug closely behind boss (<24 yds) during normal phases so he stays visible.",
        },
        {
          lead: "Scout:",
          text: "Spread toward outer world markers on {adds:Beseech the Mists}; call marker loud.",
        },
        { lead: "Burn:", text: "Burst {adds:75K Horror} within 20s to end {nature:Writhing Agony}." },
      ],
      classTags: [
        { cls: "hunter", text: "Hunter: Aspect of the Wild" },
        { cls: "mage", text: "Mage / Warlock: Blink & Nuke Horror" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "Place 4-6 world markers around the pond BEFORE pull so Horror callers have instant landmarks.",
      "{shaman:Nature Resistance Totem} / {hunter:Aspect of the Wild} + {nature:Nature Protection Potions}.",
      "Enable in-game minimap/world pings so separated players can relocate the main stack in {magic:Unnerving Mist}.",
    ],
    prepClassTags: [
      { cls: "shaman", text: "Shaman: Nature Resist Totem" },
      { cls: "hunter", text: "Hunter: Aspect of the Wild" },
      { cls: "warrior", text: "MT: Left Log Anchor" },
      { cls: "all", text: "All: World Markers + Pings" },
    ],
    loot: [
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Boots of Hidden Tracks} (Leather Feet - Rogue & Feral BIS)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Suffocating Gauntlets} (Plate Tank Hands) · {epic:Old Gloomlurker Eye} (Trinket) · {epic:Dreadmire Hatchet} (1H Axe)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Girdle of the Drowned} · {epic:Robe of Unseen Whispers} · {epic:Patient Terror Pauldrons} · {epic:Gloomrunner's Ring}",
      },
    ],
    lootNote: "Tier 1 tokens drop at wing ends (Kathris, Stillwind, The Wild King).",
    footer: "WoW Forever · Hyjal Summit 20-Man · Dec 10, 2026 Post-Nerf Verified Guide",
  },
};
