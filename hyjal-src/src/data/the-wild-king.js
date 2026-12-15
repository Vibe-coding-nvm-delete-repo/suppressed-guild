export const THE_WILD_KING = {
  id: "the-wild-king",
  name: "The Wild King (Valdrus Blackthorne)",
  wing: "Finale",
  order: 13,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 13 OF 13 · FINAL BOSS · NORDRASSIL SUMMIT",
  subtitle: "Final boss of Hyjal Summit (drops Tier 1 Chest) · Shapeshift cue fight + 60% Wisps + 45% Wild Form burn race",
  pullRules: [
    "Watch his {magic:current shapeshift form}: {shadow:Raven = Fear} (Tremor!), {danger:Lizard = Spread}, {adds:Spider = Stack Tight}!",
    "Swap tanks every {physical:Dire Laceration} (-50% healing); kite {bomb:60% Wisps} through boss to cleave before Raven Fear!",
    "At {danger:45% Wild Form}, MT stands ALONE at max melee ({shaman:Grounding} Chain Lightning) & burn before healers OOM.",
  ],
  statPills: [
    { label: "Raid Comp", value: "2 Tanks · 5-6 Healers · 12-13 DPS", tone: "neutral" },
    { label: "Phase Triggers", value: "Forms -> 60% Wisps -> 45% Wild Form", tone: "crimson" },
    { label: "Final Boss Loot", value: "Drops Tier 1 Chest + Candrus + Signet", tone: "gold" },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "CLEAR 60% WISPS BEFORE RAVEN FEAR & STACK TIGHT ON SPIDER COCOONS",
    detail: "Fixated {bomb:Wisps} explode for 20-yd raid damage if they reach you - kite them through the boss to cleave BEFORE {shadow:Raven Fear} runs players into them. In Spider form, stack tight behind him so {adds:5 Silken Tomb cocoons} melt to AoE!",
  },
  showcase: {
    image: "assets/fight/the-wild-king/00-hero.jpg",
    alt: "Valdrus Blackthorne, The Wild King standing at the head of the Nordrassil Summit root arena",
    caption: "THE WILD KING · TIER 1 CHEST",
  },
  heroMap: {
    title: "1. Arena Positioning: Shapeshift Formations & 45% MT Island",
    subtitle: "Positioning flips with every Valdrus Blackthorne shapeshift: loosely spread for Owl/Lizard/Raven, stack tightly behind him for Spider, and isolate the MT at max melee at 45%.",
    image: "assets/fight/the-wild-king/00-hero.jpg",
    alt: "The Wild King Nordrassil Summit root arena positioning overview",
    annotations: {
      spotlightMask: true,
      cones: [],
      badges: [
        { category: "danger", x: 640, y: 120, text: "VALDRUS" },
        { category: "danger", x: 560, y: 195, text: "MT 45%" },
      ],
      ellipses: [
        { category: "adds", cx: 640, cy: 435, rx: 95, ry: 60 },
        {
          category: "bomb",
          cx: 640,
          cy: 435,
          rx: 170,
          ry: 120,
          dashed: true,
        },
      ],
      circles: [
        { category: "danger", cx: 560, cy: 195, r: 42, dashed: true },
      ],
      arrows: [],
      pills: [
        {
          category: "danger",
          x: 225,
          y: 145,
          title: "1. 45%: MT ALONE MAX MELEE",
          arrowTo: { x: 520, y: 195 },
        },
        {
          category: "adds",
          x: 225,
          y: 435,
          title: "2. SPIDER: STACK TIGHT BEHIND",
          arrowTo: { x: 545, y: 435 },
        },
        {
          category: "bomb",
          x: 1055,
          y: 365,
          title: "3. OWL / LIZARD: LOOSE SPREAD",
          arrowTo: { x: 810, y: 405 },
        },
        {
          category: "dispel",
          x: 1055,
          y: 605,
          title: "4. TREMOR & GROUNDING TOTEMS",
          arrowTo: { x: 735, y: 495 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "danger",
        title: "45% MT Alone at Max Melee",
        detail: "In Wild Form (45%), MT stands alone at max melee so {nature:Chain Lightning} never jumps to raid.",
      },
      {
        number: 2,
        category: "adds",
        title: "Spider Form Tight Stack",
        detail: "Stack tightly behind Valdrus in Spider form so all {adds:5 Silken Tomb cocoons} die to AoE.",
      },
      {
        number: 3,
        category: "bomb",
        title: "Owl / Lizard / Raven Spread",
        detail: "Stay loosely spread for Owl/Raven and strictly spread for Lizard charge stuns.",
      },
      {
        number: 4,
        category: "dispel",
        title: "Tremor & Grounding Totems",
        detail: "{shaman:Shamans} pre-drop Tremor Totem for Raven Fear and Grounding Totem for 45% Chain Lightning.",
      },
    ],
  },
  fightLoopTitle: "How the Fight Flows (Forms -> 60% -> 45%)",
  fightLoop: [
    {
      step: 1,
      category: "danger",
      title: "Read Form Shifts",
      detail: "Swap on {physical:Dire Laceration} (Owl), drop {shaman:Tremor} (Raven), spread (Lizard), stack tight (Spider).",
    },
    {
      step: 2,
      category: "adds",
      title: "AoE 5 Silken Tombs",
      detail: "Stacked Spider form groups all {adds:5 Silken Tombs} behind boss - AoE + Sappers break them fast.",
    },
    {
      step: 3,
      category: "bomb",
      title: "60%: Cleave Wisps First",
      detail: "Kite fixated {bomb:Wisps} through Valdrus to cleave down BEFORE Raven Fear or Spider Cocoons!",
    },
    {
      step: 4,
      category: "dispel",
      title: "45% Wild Form Race",
      detail: "MT stands alone max melee; {shaman:Grounding + Tremor}, {poison:Cure Poison}, dodge green pools, burn!",
    },
  ],
  abilities: [
    {
      id: "shapeshift-forms-laceration",
      name: "Shapeshift Forms & Cosmic Wrath",
      category: "danger",
      icon: "assets/icons/wild-roar.jpg",
      tags: [
        { text: "Owl / Raven / Lizard", kind: "adds" },
        { text: "-50% Heal Tank Swap", kind: "school-physical" },
        { text: "1.1s Cosmic Wrath", kind: "school-arcane" },
      ],
      classTags: [
        { cls: "warrior", text: "Tanks: Swap Every Dire Laceration" },
        { cls: "shaman", text: "Shaman: Tremor Totem on Raven" },
      ],
      see: "Valdrus Blackthorne (`95% HP`) casting \"{arcane:Cosmic Wrath 1.1}\" on nameplate while cycling animal form icons.",
      doLines: [
        "1. Owl Form: Tanks swap on EVERY Dire Laceration (-50% healing taken); raid loosely spread.",
        "2. Raven Form: Drop Tremor Totem BEFORE fear lands; return to spots right after.",
        "3. Lizard Form: Spread apart - Valdrus charges a random player and stuns everyone nearby!",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/the-wild-king/01-shot.jpg",
        alt: "Valdrus Blackthorne casting Cosmic Wrath at 95 percent HP in Owl form",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "danger", cx: 652, cy: 366, rx: 112, ry: 88 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "1.9x CAST: COSMIC WRATH (1.1s)",
              src: { x: 516, y: 189, w: 277, h: 100 },
              dest: { x: 45, y: 68, w: 390, h: 141 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 1015,
              y: 220,
              title: "SWAP EVERY DIRE LACERATION",
              arrowTo: { x: 764, y: 342 },
            },
            {
              category: "dispel",
              x: 255,
              y: 470,
              title: "RAVEN: TREMOR · LIZARD: SPREAD",
              arrowTo: { x: 540, y: 384 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "spider-stack-wisps",
      name: "Spider Form & 60% Fixating Wisps",
      category: "bomb",
      icon: "assets/icons/starfall.jpg",
      tags: [
        { text: "Spider = Tight Stack", kind: "adds" },
        { text: "60% Fixate Wisps", kind: "timing" },
        { text: "20-yd Blast", kind: "role-danger" },
      ],
      classTags: [
        { cls: "all", text: "All: Kite Wisps Through Boss" },
        { cls: "mage", text: "DPS: Save Sappers for Later Cocoons" },
      ],
      see: "Valdrus in Spider Form (stack tightly inside red ring); below 60% kite outer Wisps along the green path through boss.",
      doLines: [
        "1. Spider Form: Stack tightly behind Valdrus so all 5 cocoons land together for easy AoE.",
        "2. 60% Wisps: Kite fixating Wisps through the boss to cleave down (20-yd explosion if touched!).",
        "3. Form Danger: Kill ALL leftover Wisps BEFORE Raven Fear runs players into them!",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/the-wild-king/02-shot.jpg",
        alt: "Raid stacked tightly behind Valdrus Blackthorne in Spider form",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 622, cy: 548, rx: 159, ry: 88 },
          ],
          circles: [],
          arrows: [
            {
              category: "adds",
              from: { x: 1040, y: 590 },
              curve: { x: 830, y: 515 },
              to: { x: 460, y: 525 },
              dashed: true,
            },
          ],
          loupes: [
            {
              category: "adds",
              label: "1.8x BOSS: SPIDER FORM (85%)",
              src: { x: 493, y: 278, w: 312, h: 80 },
              dest: { x: 45, y: 68, w: 390, h: 100 },
            },
          ],
          pills: [
            {
              category: "adds",
              x: 245,
              y: 420,
              title: "STACK TIGHT BEHIND SPIDER",
              arrowTo: { x: 469, y: 525 },
            },
            {
              category: "bomb",
              x: 1020,
              y: 440,
              title: "KITE 60% WISPS -> THROUGH BOSS",
              arrowTo: { x: 960, y: 548 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "wild-form-45-race",
      name: "45% Wild Form Burn Race",
      category: "passive",
      icon: "assets/icons/wild-berserk.jpg",
      tags: [
        { text: "45% Speech + Cast", kind: "timing" },
        { text: "MT Chain Lightning", kind: "school-nature" },
        { text: "Poison + Pools + Fear", kind: "poison" },
      ],
      classTags: [
        { cls: "shaman", text: "Shaman: Grounding + Tremor Totem" },
        { cls: "druid", text: "Druid / Paladin: Dispel Poison" },
      ],
      see: "Massive Wild Form ({danger:Valdrus Blackthorne 35% HP}) with green poison pools, Chain Lightning on raid, and Wild Spirits active.",
      doLines: [
        "1. 45% Prep: During his speech/Wild Form cast, clear Wisps, drop totems, top HP, & move MT out.",
        "2. MT Alone: Main Tank stands alone at max melee; Shamans drop Grounding Totem for Chain Lightning.",
        "3. OOM Race: Dispel Poison, avoid green pools, move out if feared near tank, & burn fast!",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/the-wild-king/03-shot.jpg",
        alt: "Valdrus Blackthorne in 45 percent Wild Form at 35 percent HP with green pools and raid spread",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "danger", cx: 435, cy: 255, rx: 145, ry: 120 },
            { category: "adds", cx: 615, cy: 485, rx: 220, ry: 110 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "1.9x WILD FORM: VALDRUS (35% HP)",
              src: { x: 285, y: 6, w: 320, h: 68 },
              dest: { x: 825, y: 110, w: 410, h: 105 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 245,
              y: 540,
              title: "45%: MT STANDS ALONE MAX MELEE",
              arrowTo: { x: 350, y: 360 },
            },
            {
              category: "dispel",
              x: 1020,
              y: 595,
              title: "GROUNDING + TREMOR + CURE POISON",
              arrowTo: { x: 825, y: 505 },
            },
          ],
        },
      },
    },
    {
      id: "silken-tomb-cocoons",
      name: "Silken Tomb (5-Player Cocoons)",
      category: "dispel",
      icon: "assets/icons/entangling-roots.jpg",
      tags: [
        { text: "5 Silken Tombs", kind: "adds" },
        { text: "13.6K HP Each", kind: "timing" },
        { text: "Sapper + AoE Break", kind: "school-fire" },
      ],
      classTags: [
        { cls: "mage", text: "Mage / Warlock: AoE Cocoons Fast" },
        { cls: "all", text: "All: Goblin Sappers If Wisp Active" },
      ],
      see: "Stacked \"{adds:Silken Tomb}\" nameplates (`13.3K-13.7K HP`) wrapping 5 players directly behind Valdrus.",
      doLines: [
        "1. Tight Stack: Staying stacked behind Spider groups all 5 Silken Tombs into one AoE pile.",
        "2. Instant AoE: Cleave & AoE all 5 cocoons down immediately to free trapped players.",
        "3. Wisp Safety: Save Goblin Sappers for Spider phase after 60% in case a Wisp chases a cocoon!",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/the-wild-king/04-shot.jpg",
        alt: "Five Silken Tomb cocoons stacked behind Valdrus Blackthorne for AoE cleave",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 687, cy: 360, rx: 171, ry: 141 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "dispel",
              label: "1.9x ADD: SILKEN TOMB (13.3K)",
              src: { x: 528, y: 13, w: 259, h: 76 },
              dest: { x: 45, y: 68, w: 390, h: 115 },
            },
          ],
          pills: [
            {
              category: "adds",
              x: 245,
              y: 355,
              title: "AOE ALL 5 SILKEN TOMBS",
              arrowTo: { x: 516, y: 360 },
            },
            {
              category: "bomb",
              x: 1020,
              y: 355,
              title: "SAPPERS IF WISP ON COCOON",
              arrowTo: { x: 858, y: 360 },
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
          lead: "Owl Swap:",
          text: "Taunt-swap on EVERY {physical:Dire Laceration} (-50% healing taken).",
        },
        { lead: "Spider:", text: "Hold Valdrus steady so the raid can stack tightly behind him." },
        {
          lead: "45% Solo:",
          text: "Main Tank stands ALONE at max melee away from raid for {nature:Chain Lightning}.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior: Laceration Swap" },
        { cls: "druid", text: "Druid: Bear Tank" },
      ],
    },
    {
      id: "healers",
      title: "Healers",
      badge: "5-6 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        { lead: "45% Prep:", text: "Top the entire raid during his 45% speech / Wild Form cast." },
        {
          lead: "Poison & Fear:",
          text: "Dispel {poison:Poison} in Wild Form and avoid standing near the MT.",
        },
        {
          lead: "Mana Race:",
          text: "Chain mana pots & runes - 45% Wild Form is a race before healers go OOM.",
        },
      ],
      classTags: [
        { cls: "shaman", text: "Shaman: Tremor + Grounding" },
        { cls: "druid", text: "Druid / Paladin: Cure Poison" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "Form Reactive",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        {
          lead: "Spread/Stack:",
          text: "Spread on Lizard charge stun; stack TIGHT behind Spider for {adds:Silken Tombs}.",
        },
        {
          lead: "60% Wisps:",
          text: "Kite fixated {bomb:Wisps} through Valdrus and cleave before Raven Fear!",
        },
        {
          lead: "45% Solo MT:",
          text: "Leave space at max melee so {nature:Chain Lightning} does not chain off the MT.",
        },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue: Sapper Cocoons / Sprint Wisps" },
        { cls: "warrior", text: "Warrior: Cleave Wisps & Tombs" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "Wisps & Burn",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        {
          lead: "Form Cues:",
          text: "Watch boss form icon: spread for Lizard, stack tight behind Spider.",
        },
        {
          lead: "Wisps:",
          text: "Prioritize {bomb:60% Wisps} immediately; never leave wisps alive into Raven Fear.",
        },
        {
          lead: "Burn:",
          text: "Save big cooldowns & potions to finish the 45% Wild Form OOM race fast.",
        },
      ],
      classTags: [
        { cls: "mage", text: "Mage: AoE Silken Tombs + Sappers" },
        { cls: "warlock", text: "Warlock: Burn 45% Wild Form" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "{shaman:Shamans} in melee/tank groups for {shaman:Tremor Totem} (Raven) + {shaman:Grounding Totem} (45% Chain Lightning)",
      "Goblin Sapper Charges saved for post-60% {adds:Spider Silken Tombs} when Wisps are active",
      "Full {poison:Poison} dispels, mana potions, and cooldowns for the 45% Wild Form OOM race",
    ],
    prepClassTags: [
      { cls: "shaman", text: "Shaman: Tremor + Grounding" },
      { cls: "druid", text: "Druid / Paladin: Cure Poison" },
      { cls: "all", text: "All: Goblin Sappers & Mana Pots" },
    ],
    loot: [
      {
        badge: "TIER 1 CHEST",
        badgeTone: "gold",
        text: "{epic:Tier 1 Chest Token} (Hyjal Summit Final Boss Drop)",
      },
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Candrus} (Feral Staff) · {epic:Healer Signet Ring} · {epic:Conqueror of the Wilds} (1 Legacy Point)",
      },
    ],
    lootNote: "Defeating all 13 Hyjal Summit bosses awards the Conqueror of the Wilds Legacy Challenge.",
    footer: "WoW Forever · Hyjal Summit 20-Man · Verified Post-Nerf Encounter Guide",
  },
};
