export const TRACKER_STILLWIND = {
  id: "tracker-stillwind",
  name: "Tracker Stillwind",
  wing: "South: Peaks",
  order: 10,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 10 OF 13 · SOUTHERN PEAKS FINALE",
  subtitle: "Southern Peaks wing finale (drops Tier 1 Boots) · Stay tight on the boss to survive Howling Wind & Multi-Shot cones",
  pullRules: [
    "Loose-stack CLOSE to Stillwind; falling off the cliff edge or entrance is {danger:instant death}.",
    "Walk INTO {frost:Howling Wind} immediately & stack on boss before the hard knockback hits.",
    "Swap tanks every {physical:Piercing Armor} (-75% armor), sidestep {danger:Multi-Shot}, & move off {frost:Freezing Arrow} traps in 3s.",
  ],
  statPills: [
    { label: "Raid Comp", value: "2 Tanks · 5 Healers · 13 DPS", tone: "neutral" },
    { label: "Platform Rule", value: "Tight Near Boss · Edge = Instant Death", tone: "crimson" },
    { label: "Wing Finale Loot", value: "Drops Tier 1 Boots + Tranquilizing Tome", tone: "gold" },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "HUG THE BOSS ON HOWLING WIND - EDGE OR ENTRANCE = INSTANT DEATH",
    detail: "{frost:Howling Wind} starts with a light push before a massive knockback. Walk INTO the wind and stand right on {danger:Tracker Stillwind} so neither the cliff edge nor the entrance kills you!",
  },
  showcase: {
    image: "assets/fight/tracker-stillwind/00-hero.jpg",
    alt: "Tracker Stillwind pulled on the snowy Southern Peaks cliffside platform",
    caption: "TRACKER STILLWIND · TIER 1 BOOTS",
  },
  heroMap: {
    title: "1. Arena Positioning: Snowy Cliff Platform",
    subtitle: "Keep the entire raid loosely stacked close to Tracker Stillwind in the platform center so Multi-Shot cones stay narrow and Howling Wind never knocks players off.",
    image: "assets/fight/tracker-stillwind/00-hero.jpg",
    alt: "Tracker Stillwind platform positioning overview",
    annotations: {
      spotlightMask: true,
      cones: [],
      badges: [
        { category: "danger", x: 552, y: 266, text: "BOSS" },
      ],
      ellipses: [
        { category: "adds", cx: 560, cy: 355, rx: 145, ry: 82 },
        {
          category: "danger",
          cx: 1035,
          cy: 195,
          rx: 145,
          ry: 68,
          dashed: true,
        },
      ],
      circles: [],
      arrows: [],
      pills: [
        {
          category: "adds",
          x: 245,
          y: 205,
          title: "1. STACK CLOSE TO BOSS",
          arrowTo: { x: 430, y: 325 },
        },
        {
          category: "danger",
          x: 1020,
          y: 345,
          title: "2. EDGE / ENTRANCE = DEATH",
          arrowTo: { x: 1035, y: 263 },
        },
        {
          category: "bomb",
          x: 245,
          y: 505,
          title: "3. NARROW MULTI-SHOT CLOSE",
          arrowTo: { x: 445, y: 405 },
        },
        {
          category: "passive",
          x: 1015,
          y: 545,
          title: "4. WALK INTO HOWLING WIND",
          arrowTo: { x: 645, y: 380 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "adds",
        title: "Stack Close to Stillwind",
        detail: "Loose-stack near the boss in center snow so knockbacks and traps stay manageable.",
      },
      {
        number: 2,
        category: "danger",
        title: "Cliff & Entrance Instant Death",
        detail: "Getting pushed off the outer edge or back into the entrance kills you instantly.",
      },
      {
        number: 3,
        category: "bomb",
        title: "Narrow Multi-Shot Cones",
        detail: "The closer you stand to Stillwind, the narrower his {danger:Multi-Shot} cone and shorter your dodge step.",
      },
      {
        number: 4,
        category: "passive",
        title: "Walk Into Howling Wind",
        detail: "Run straight INTO {frost:Howling Wind} onto Stillwind before the hard knockback launches you.",
      },
    ],
  },
  fightLoopTitle: "How the Fight Loops (Multi-Shot -> Traps -> Howling Wind)",
  fightLoop: [
    {
      step: 1,
      category: "adds",
      title: "Loose-Stack Center",
      detail: "Keep everyone close to Stillwind away from cliff edges and the entrance.",
    },
    {
      step: 2,
      category: "danger",
      title: "Swap Armor & Sidestep Cone",
      detail: "Tanks swap on {physical:Piercing Armor} (-75%); ping & sidestep {danger:Multi-Shot} cones.",
    },
    {
      step: 3,
      category: "passive",
      title: "Heal Barb & Dodge Traps",
      detail: "Instant-heal {physical:Serrated Barb} bleeds; step off {frost:Freezing Arrow} traps within 3s.",
    },
    {
      step: 4,
      category: "bomb",
      title: "Walk Into Howling Wind",
      detail: "Walk INTO the light push onto Stillwind before the hard knockback triggers.",
    },
  ],
  abilities: [
    {
      id: "piercing-armor-multishot",
      name: "Piercing Armor & Multi-Shot Cone",
      category: "danger",
      icon: "assets/icons/sniper-shot.jpg",
      tags: [
        { text: "-75% Tank Armor", kind: "school-physical" },
        { text: "Channeled Cone", kind: "role-danger" },
        { text: "Ping & Sidestep", kind: "timing" },
      ],
      classTags: [
        { cls: "warrior", text: "Tanks: Swap Every Piercing Armor" },
        { cls: "all", text: "All: Stand Close, Sidestep Cone" },
      ],
      see: "Stillwind (`72% HP`) turning toward a random player to channel {danger:Multi-Shot} and stripping tank armor.",
      doLines: [
        "1. Tanks: Swap immediately on EVERY Piercing Armor (strips 75% of tank armor!).",
        "2. Close Stack: Stand close to Stillwind so his Multi-Shot cone is narrow and fast to exit.",
        "3. Ping & Dodge: Call out his turn direction and sidestep out of the cone immediately.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/tracker-stillwind/01-shot.jpg",
        alt: "Tracker Stillwind engaged in center platform showing narrow Multi-Shot cone lane",
        annotations: {
          spotlightMask: true,
          cones: [
            {
              category: "danger",
              origin: { x: 581, y: 331 },
              left: { x: 181, y: 431 },
              right: { x: 299, y: 560 },
            },
          ],
          ellipses: [],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "1.8x BOSS: TRACKER STILLWIND",
              src: { x: 487, y: 184, w: 241, h: 80 },
              dest: { x: 850, y: 120, w: 390, h: 129 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 250,
              y: 215,
              title: "TANK SWAP PIERCING ARMOR",
              arrowTo: { x: 493, y: 319 },
            },
            {
              category: "bomb",
              x: 1020,
              y: 580,
              title: "STAND CLOSE = NARROW CONE",
              arrowTo: { x: 640, y: 366 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "serrated-barb-blades",
      name: "Serrated Barb & Burning Blades",
      category: "passive",
      icon: "assets/icons/swift-strike.jpg",
      tags: [
        { text: "Heavy Bleed DoT", kind: "school-physical" },
        { text: "Top Pre-Nerf Killer", kind: "role-danger" },
        { text: "Fire Burst", kind: "school-fire" },
      ],
      classTags: [
        { cls: "priest", text: "Healers: Instant-Heal Serrated Barb" },
        { cls: "paladin", text: "Paladin: BoP Bleed Emergency" },
      ],
      see: "\"{danger:Serrated Barb}\" + \"{frost:Biting Chill}\" debuff icons pulsing on frames while {fire:Burning Blades} hits nearby.",
      doLines: [
        "1. Healers: Focus-heal ANY player afflicted by Serrated Barb bleed immediately.",
        "2. Burning Blades: Watch melee and anyone near Stillwind during the big fire strike.",
        "3. Emergency: Use Blessing of Protection or healthstones if a bleed target dips low.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/tracker-stillwind/02-shot.jpg",
        alt: "Serrated Barb and Biting Chill debuff icons visible on HUD during Tracker Stillwind",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "2.2x DEBUFF: SERRATED BARB",
              src: { x: 289, y: 636, w: 163, h: 84 },
              dest: { x: 45, y: 360, w: 295, h: 208 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 240,
              y: 200,
              title: "INSTANT-HEAL SERRATED BARB",
              arrowTo: { x: 369, y: 636 },
            },
            {
              category: "passive",
              x: 1020,
              y: 240,
              title: "WATCH BURNING BLADES FIRE",
              arrowTo: { x: 599, y: 331 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "howling-wind",
      name: "Howling Wind (2-Stage Knockback)",
      category: "bomb",
      icon: "assets/icons/frost-breath.jpg",
      tags: [
        { text: "1.6s Cast", kind: "timing" },
        { text: "Light -> Hard Push", kind: "role-danger" },
        { text: "Walk Into Wind", kind: "school-frost" },
      ],
      classTags: [
        { cls: "all", text: "All: Walk Into Wind -> Hug Boss" },
      ],
      see: "Yell \"The winds call to me.\" + \"{frost:Howling Wind 1.6}\" cast bar on Stillwind as the light push begins.",
      doLines: [
        "1. Light Push: The instant you feel the light push, walk straight INTO the wind toward boss.",
        "2. Hug Boss: Stand as close to Stillwind as possible before the hard knockback hits.",
        "3. Platform Safe: Never stand with your back near the cliff edge or entrance.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/tracker-stillwind/03-shot.jpg",
        alt: "Tracker Stillwind yelling The winds call to me and casting Howling Wind",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [],
          circles: [],
          arrows: [
            {
              category: "bomb",
              from: { x: 181, y: 519 },
              to: { x: 511, y: 395 },
              dashed: true,
            },
          ],
          loupes: [
            {
              category: "bomb",
              label: "1.8x CAST: HOWLING WIND (1.6s)",
              src: { x: 475, y: 166, w: 265, h: 132 },
              dest: { x: 840, y: 120, w: 390, h: 195 },
            },
          ],
          pills: [
            {
              category: "bomb",
              x: 245,
              y: 240,
              title: "WALK INTO WIND TOWARD BOSS",
              arrowTo: { x: 346, y: 454 },
            },
            {
              category: "danger",
              x: 1020,
              y: 545,
              title: "HARD PUSH FOLLOWS LIGHT PUSH",
              arrowTo: { x: 646, y: 384 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "freezing-arrow-traps",
      name: "Freezing Arrow (Permanent Ice Traps)",
      category: "adds",
      icon: "assets/icons/frost-trap.jpg",
      tags: [
        { text: "3s Move Window", kind: "timing" },
        { text: "6s Ice Freeze", kind: "school-frost" },
        { text: "Never Despawns", kind: "adds" },
      ],
      classTags: [
        { cls: "all", text: "All: Step Off Trap Within 3s" },
      ],
      see: "Permanent swirling {frost:Freezing Arrow} ice pools filling the snow floor while Stillwind casts {danger:Serrated Barb}.",
      doLines: [
        "1. 3s Reaction: Move off any newly dropped Freezing Arrow trap within 3s (or freeze for 6s!).",
        "2. Permanent Traps: Traps NEVER disappear and gradually fill the platform - keep center tidy.",
        "3. Wing Unlock: Defeating Stillwind drops Tier 1 Boots & opens the final Rootspire door.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/tracker-stillwind/04-shot.jpg",
        alt: "Permanent Freezing Arrow ice traps covering the snow platform during Serrated Barb cast",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "bomb", cx: 334, cy: 342, rx: 49, ry: 31 },
            { category: "bomb", cx: 364, cy: 566, rx: 61, ry: 35 },
            { category: "bomb", cx: 922, cy: 548, rx: 76, ry: 65 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "adds",
              label: "1.9x CAST: SERRATED BARB",
              src: { x: 499, y: 225, w: 259, h: 84 },
              dest: { x: 840, y: 120, w: 390, h: 127 },
            },
          ],
          pills: [
            {
              category: "bomb",
              x: 235,
              y: 220,
              title: "MOVE OFF TRAPS IN 3s",
              arrowTo: { x: 293, y: 331 },
            },
            {
              category: "adds",
              x: 1020,
              y: 635,
              title: "TRAPS NEVER DESPAWN",
              arrowTo: { x: 993, y: 578 },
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
        { lead: "Swap:", text: "Taunt-swap on EVERY {physical:Piercing Armor} (-75% armor)." },
        { lead: "Anchor:", text: "Hold Stillwind safely away from cliff edges and the entrance." },
        {
          lead: "Wind:",
          text: "Keep him steady during {frost:Howling Wind} so raid has a safe anchor.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior: Armor Swap" },
        { cls: "druid", text: "Druid: Bear Off-Tank" },
      ],
    },
    {
      id: "healers",
      title: "Healers",
      badge: "5 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        {
          lead: "Bleed:",
          text: "Focus-heal {physical:Serrated Barb} targets instantly - #1 pre-nerf killer.",
        },
        {
          lead: "Fire Hit:",
          text: "Watch anyone standing near {fire:Burning Blades} for sudden spike damage.",
        },
        {
          lead: "Position:",
          text: "Stay close to Stillwind and walk INTO {frost:Howling Wind} immediately.",
        },
      ],
      classTags: [
        { cls: "priest", text: "Priest: Shield Bleed Targets" },
        { cls: "paladin", text: "Paladin: BoP + Holy Light" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "Hug Boss",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        {
          lead: "Dodge:",
          text: "Sidestep {danger:Multi-Shot} cones and watch {fire:Burning Blades} fire hits.",
        },
        {
          lead: "Traps:",
          text: "Step off {frost:Freezing Arrow} traps within 3s so you do not freeze.",
        },
        { lead: "Wind:", text: "Walk INTO {frost:Howling Wind} onto Stillwind before the hard push." },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue: Feint / Sprint Wind" },
        { cls: "warrior", text: "Warrior: Intercept Back if Pushed" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "Loose Close",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        {
          lead: "Stand Close:",
          text: "Stay close to Stillwind so {danger:Multi-Shot} cones are narrow and dodgeable.",
        },
        {
          lead: "Clean Floor:",
          text: "Bait {frost:Freezing Arrow} traps neatly and move off within 3s.",
        },
        {
          lead: "Wind:",
          text: "Walk INTO {frost:Howling Wind} immediately; never drift near the cliff.",
        },
      ],
      classTags: [
        { cls: "hunter", text: "Hunter: Loot Tranq Shot Tome!" },
        { cls: "mage", text: "Mage: Blink / Ice Block Wind" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "Stack-close platform discipline and {danger:Multi-Shot} directional callouts",
      "Bleed-alert raid frame highlight for {physical:Serrated Barb} + Fire Protection for {fire:Burning Blades}",
      "Hold {hunter:Tome of Tranquilizing Shot} drop for Council of Thorns next!",
    ],
    prepClassTags: [
      { cls: "hunter", text: "Hunter: Grab Tranq Tome" },
      { cls: "paladin", text: "Paladin: BoP Bleeds" },
      { cls: "all", text: "All: Fire Prot / Healthstones" },
    ],
    loot: [
      {
        badge: "TIER 1 BOOTS",
        badgeTone: "gold",
        text: "{epic:Tier 1 Boots Token} (Southern Peaks Wing Finale Drop)",
      },
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Tome of Tranquilizing Shot} (Hunter Utility for Council of Thorns) · {epic:Tracker Hunter Grip} · {epic:Caster Pants}",
      },
    ],
    lootNote: "Clearing all 3 wings (Undergrove, Labyrinth, Peaks) opens the final Rootspire chamber.",
    footer: "WoW Forever · Hyjal Summit 20-Man · Verified Post-Nerf Encounter Guide",
  },
};
