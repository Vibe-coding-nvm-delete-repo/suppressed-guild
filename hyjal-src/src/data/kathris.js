export const KATHRIS = {
  id: "kathris",
  name: "Kathris the Haunted",
  wing: "North: Undergrove",
  order: 4,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 4 OF 13 · NORTH: UNDERGROVE (TIER 1 SHOULDERS)",
  subtitle: "Undergrove Wing Finale (starts at 40% HP) · Hard DPS check with 6s Shriek interrupts & 30%/20%/10% Soul Tether ghosts",
  pullRules: [
    "Interrupt EVERY {danger:Shriek} (missed kick = 6s raid silence) and {curse:decurse} fast.",
    "Swap tanks on {shadow:Shrouding Bolt}; keep {shaman:Tremor Totem} / {priest:Fear Ward} up.",
    "At {bomb:30% / 20% / 10%}, melee exit center; marks drop puddles at wall, CC ghosts, drift {timing:clockwise}.",
  ],
  statPills: [
    { label: "Raid Comp", value: "1-2 Tanks · 4 Healers · Heavy AoE/CC DPS", tone: "neutral" },
    { label: "Tether Waves", value: "30% (5) · 20% (8) · 10% (10 Ghosts)", tone: "crimson" },
    { label: "Wing Finale Loot", value: "Drops Tier 1 Shoulder Tokens", tone: "gold" },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "SOUL TETHER GHOSTS REACHING KATHRIS (30% / 20% / 10%)",
    detail: "At 30%, 20%, and 10% HP Kathris teleports center and spawns {adds:5 / 8 / 10 Undead Ghosts} from marked wall puddles. If ANY ghost reaches her, {shadow:Malady} stacks raid-wide and wipes the raid - stun, slow, and {paladin:Holy Wrath} them fast!",
  },
  showcase: {
    image: "assets/fight/kathris/00-hero.jpg",
    alt: "Kathris the Haunted starting at 40 percent HP in the Undergrove chamber",
    caption: "KATHRIS THE HAUNTED",
  },
  heroMap: {
    title: "1. Arena Positioning: Edge Anchor & Clockwise Rotation",
    subtitle: "Tank anchors Kathris near the edge with raid in a loose slice behind. On Soul Tether (30/20/10%), marks drop puddles together at the back wall, then everyone rotates clockwise to clean floor.",
    image: "assets/fight/kathris/00-hero.jpg",
    alt: "Kathris edge positioning and clockwise Soul Tether puddle rotation",
    annotations: {
      spotlightMask: true,
      cones: [],
      badges: [
        { category: "danger", x: 640, y: 184, text: "MT" },
      ],
      ellipses: [
        { category: "danger", cx: 640, cy: 142, rx: 124, ry: 82 },
        { category: "adds", cx: 422, cy: 472, rx: 171, ry: 88 },
      ],
      circles: [
        { category: "bomb", cx: 105, cy: 236, r: 82, dashed: true },
      ],
      arrows: [
        {
          category: "passive",
          from: { x: 745, y: 525 },
          curve: { x: 495, y: 620 },
          to: { x: 225, y: 510 },
          dashed: true,
        },
      ],
      pills: [
        {
          category: "danger",
          x: 985,
          y: 165,
          title: "1. MT ANCHORS NEAR EDGE",
          arrowTo: { x: 758, y: 142 },
        },
        {
          category: "adds",
          x: 985,
          y: 315,
          title: "2. LOOSE SLICE BEHIND",
          arrowTo: { x: 593, y: 460 },
        },
        {
          category: "bomb",
          x: 245,
          y: 125,
          title: "3. TETHER DROP AT WALL",
          arrowTo: { x: 105, y: 154 },
        },
        {
          category: "passive",
          x: 245,
          y: 645,
          title: "4. DRIFT CLOCKWISE",
          arrowTo: { x: 225, y: 510 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "danger",
        title: "Tank Near Room Edge",
        detail: "Pull Kathris away from center so {adds:Soul Tether} ghosts have maximum walk distance.",
      },
      {
        number: 2,
        category: "adds",
        title: "Loose Slice Behind",
        detail: "Stay loosely grouped behind boss for {shaman:Tremor Totem} and easy AoE/CC coverage.",
      },
      {
        number: 3,
        category: "bomb",
        title: "Same Wall Corner Drop",
        detail: "Marked players run to the SAME wall corner behind raid - tight without overlapping puddles.",
      },
      {
        number: 4,
        category: "passive",
        title: "Rotate Clockwise",
        detail: "After each Tether wave, drift {timing:clockwise} to fresh stone leaving permanent puddles behind.",
      },
    ],
  },
  fightLoopTitle: "How the Fight Flows (30% / 20% / 10% Tether Phases)",
  fightLoop: [
    {
      step: 1,
      category: "danger",
      title: "Kick Every Shriek",
      detail: "Assign kick rotation on {danger:Shriek} (missed interrupt = 6s raid silence); {curse:decurse} fast.",
    },
    {
      step: 2,
      category: "dispel",
      title: "Swap Shrouding Bolt",
      detail: "OT/Feral ready on {shadow:Shrouding Bolt} (+100% stack); pump heals through 5s {shadow:Haunt}.",
    },
    {
      step: 3,
      category: "bomb",
      title: "Soul Tether (30 / 20 / 10%)",
      detail: "Melee exit center (fear); marks sprint to wall corner and drop puddles without overlap.",
    },
    {
      step: 4,
      category: "adds",
      title: "CC Ghosts & Drift Clockwise",
      detail: "Stun/slow/{paladin:Holy Wrath} ghosts before they touch boss; rotate clockwise to clean floor.",
    },
  ],
  abilities: [
    {
      id: "shriek-and-shrouding-bolt",
      name: "Shriek & Shrouding Bolt",
      category: "danger",
      icon: "assets/icons/shriek.jpg",
      tags: [
        { text: "6s AoE Silence", kind: "role-danger" },
        { text: "Must Interrupt", kind: "timing" },
        { text: "+100% Stack Bolt", kind: "school-shadow" },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue / Warrior: Kick Shriek" },
        { cls: "shaman", text: "Shaman: Earth Shock · Tremor" },
        { cls: "druid", text: "Feral/OT: Bolt Swap Ready" },
      ],
      see: "{danger:Shriek} cast bar on Kathris nameplate (6s raid silence) or {shadow:Shrouding Bolt} stack on MT.",
      doLines: [
        "1. Interrupters: Kick EVERY single {danger:Shriek} - missing one silences healers for 6s.",
        "2. Tanks: Swap on {shadow:Shrouding Bolt} if debuff stacks; keep {priest:Shadow Protection} up.",
        "3. {mage:Mages} / {druid:Druids}: Decurse fast throughout the fight.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/kathris/01-shot.jpg",
        alt: "Kathris casting Shriek interrupted on nameplate during melee stack",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "danger", cx: 595, cy: 235, rx: 135, ry: 85 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "2.0x CAST: SHRIEK INTERRUPT",
              src: { x: 475, y: 185, w: 245, h: 102 },
              dest: { x: 45, y: 110, w: 405, h: 168 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 265,
              y: 525,
              title: "KICK EVERY 6S SHRIEK",
              arrowTo: { x: 520, y: 295 },
            },
            {
              category: "dispel",
              x: 1035,
              y: 315,
              title: "SWAP ON SHROUDING BOLT",
              arrowTo: { x: 725, y: 245 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "soul-tether-marks",
      name: "Soul Tether (Center Jump & Wall Drop)",
      category: "bomb",
      icon: "assets/icons/soul-tether.jpg",
      tags: [
        { text: "30% / 20% / 10%", kind: "timing" },
        { text: "5 / 8 / 10 Marks", kind: "adds" },
        { text: "Center Fear", kind: "role-danger" },
      ],
      classTags: [
        { cls: "warrior", text: "Melee: Exit Center Fast" },
        { cls: "all", text: "Marks: Same Wall, Zero Overlap" },
      ],
      see: "Kathris teleports center casting {bomb:Soul Tether} (blue sky beam) and marks 5, 8, or 10 players.",
      doLines: [
        "1. Melee: Run out of center immediately at 30/20/10% or eat the center fear.",
        "2. Marked Players: Sprint together to the SAME wall corner behind raid; spread slightly so puddles never overlap!",
      ],
      wide: false,
      tier: "combo",
      comboGroup: {
        id: "kathris-tether-combo",
        badge: "#1 WIPE COMBO · STEP 1 -> STEP 2",
        title: "SOUL TETHER PUDDLES INTO UNDEAD GHOSTS",
        transition: "WHEN TETHER POPS ->",
        sharedDoLines: [
          "1. Marks run to the SAME wall corner behind raid (tight cluster, ZERO puddle overlap).",
          "2. Stun, slow & {paladin:Holy Wrath} all Undead ghosts before they reach Kathris; drift {timing:clockwise}!",
        ],
        classTags: [
          { cls: "paladin", text: "Paladin: Holy Wrath" },
          { cls: "mage", text: "Mage: Frost Nova" },
        ],
        stepLabel: "STEP 1 · WALL DROP",
      },
      screenshot: {
        image: "assets/fight/kathris/02-shot.jpg",
        alt: "Kathris teleporting to center casting Soul Tether under blue pillar beam",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [],
          circles: [
            { category: "danger", cx: 728, cy: 236, r: 100 },
            { category: "bomb", cx: 152, cy: 484, r: 88, dashed: true },
          ],
          arrows: [
            {
              category: "bomb",
              from: { x: 546, y: 336 },
              to: { x: 240, y: 460 },
              dashed: true,
            },
          ],
          loupes: [
            {
              category: "bomb",
              label: "2x CAST: SOUL TETHER (4.6S)",
              src: { x: 546, y: 119, w: 235, h: 100 },
              dest: { x: 55, y: 110, w: 390, h: 166 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 1030,
              y: 170,
              title: "MELEE OUT OF CENTER (FEAR)",
              arrowTo: { x: 828, y: 225 },
            },
            {
              category: "bomb",
              x: 245,
              y: 635,
              title: "MARKS RUN TO SAME WALL",
              arrowTo: { x: 152, y: 572 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "undead-ghosts-malady",
      name: "Tethered Ghosts & Clockwise Drift",
      category: "adds",
      icon: "assets/icons/tortured-mind.jpg",
      tags: [
        { text: "Undead Adds", kind: "adds" },
        { text: "Holy Wrath / Stuns", kind: "timing" },
        { text: "Malady Wipe", kind: "role-danger" },
      ],
      classTags: [
        { cls: "paladin", text: "Paladin: Holy Wrath AoE Stun" },
        { cls: "mage", text: "Mage / Warlock: Slow & AoE" },
      ],
      see: "5 / 8 / 10 Undead ghosts emerging from purple wall puddles and creeping slowly toward Kathris.",
      doLines: [
        "1. {paladin:Paladins}: Hit {paladin:Holy Wrath} (Undead!) + {mage:Frost Nova}/stuns/snares as ghosts leave puddles.",
        "2. Raid: Burn ghosts fast, then drift {timing:clockwise} around the room to keep old puddles behind.",
      ],
      wide: false,
      tier: "combo",
      comboGroup: { id: "kathris-tether-combo", stepLabel: "STEP 2 · CC & BURN" },
      screenshot: {
        image: "assets/fight/kathris/03-shot.jpg",
        alt: "Raid burning and crowd-controlling Tethered ghosts while drifting clockwise",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 611, cy: 325, rx: 159, ry: 106 },
          ],
          circles: [],
          arrows: [
            {
              category: "passive",
              from: { x: 440, y: 489 },
              curve: { x: 640, y: 572 },
              to: { x: 852, y: 466 },
              dashed: true,
            },
          ],
          loupes: [
            {
              category: "adds",
              label: "2x 30% / 20% / 10% GHOST WAVES",
              src: { x: 146, y: 21, w: 229, h: 85 },
              dest: { x: 55, y: 170, w: 390, h: 143 },
            },
          ],
          pills: [
            {
              category: "adds",
              x: 1015,
              y: 215,
              title: "STUN · SLOW · HOLY WRATH",
              arrowTo: { x: 769, y: 307 },
            },
            {
              category: "passive",
              x: 1015,
              y: 525,
              title: "DRIFT CLOCKWISE TO CLEAN FLOOR",
              arrowTo: { x: 852, y: 466 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "haunt-fear-and-10pct-burn",
      name: "Haunt Pulse, Aura of Fear & 10% Burn",
      category: "dispel",
      icon: "assets/icons/haunt.jpg",
      tags: [
        { text: "5s Raid Pulse", kind: "school-shadow" },
        { text: "Aura of Fear", kind: "school-shadow" },
        { text: "11% Hold Trick", kind: "timing" },
      ],
      classTags: [
        { cls: "priest", text: "Priest: Shadow Prot · Fear Ward" },
        { cls: "shaman", text: "Shaman: Tremor Totem" },
      ],
      see: "{shadow:Haunt} 5s raid-wide Shadow pulse, {shadow:Aura of Fear}, and the 10-ghost final wave at 10% HP.",
      doLines: [
        "1. Healers: Keep raid topped and pump throughput through the 5s {shadow:Haunt} pulse; keep {shaman:Tremor} down.",
        "2. 10% Strat: Hold Kathris at 11% until {shadow:Haunt} starts, then push <10% to delay the 10 ghosts & burn!",
      ],
      wide: false,
      tier: "core",
      screenshot: {
        image: "assets/fight/kathris/04-shot.jpg",
        alt: "Final sub-15 percent burn on Kathris during Haunt raid damage pulse",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "dispel", cx: 393, cy: 460, rx: 229, ry: 112 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "dispel",
              label: "2x HOLD 11% -> PUSH <10% ON HAUNT",
              src: { x: 381, y: 254, w: 194, h: 82 },
              dest: { x: 55, y: 120, w: 390, h: 165 },
            },
          ],
          pills: [
            {
              category: "dispel",
              x: 1005,
              y: 210,
              title: "DECURSE FAST · PUMP HAUNT",
              arrowTo: { x: 622, y: 431 },
            },
            {
              category: "bomb",
              x: 1005,
              y: 525,
              title: "10%: COOLDOWNS & BURN OR CC",
              arrowTo: { x: 581, y: 501 },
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
      title: "Tanks",
      badge: "1-2 Tanks",
      icon: "assets/icons/role-tank.jpg",
      bullets: [
        {
          lead: "Anchor:",
          text: "Tank Kathris near the edge (not center) and rotate {timing:clockwise} after each Tether.",
        },
        {
          lead: "Swap:",
          text: "Off-tank/Feral ready to swap on {shadow:Shrouding Bolt} (+100% Shadow dmg stack).",
        },
        {
          lead: "Fear:",
          text: "Keep {priest:Fear Ward} and {shaman:Tremor Totem} on tank; exit center at 30/20/10%.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior: Kick Shriek · Berserker Rage" },
        { cls: "druid", text: "Feral: Bolt Swap Ready" },
      ],
    },
    {
      id: "healers",
      title: "Healers",
      badge: "4 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        {
          lead: "Haunt:",
          text: "Keep everyone topped and pump raid healing through every 5s {shadow:Haunt} pulse.",
        },
        {
          lead: "Anti-Fear:",
          text: "Maintain {shaman:Tremor Totem} and {priest:Fear Ward} for {shadow:Aura of Fear}.",
        },
        {
          lead: "10% Wave:",
          text: "Save healing/defensive cooldowns if raid pushes boss during 10-ghost Tether.",
        },
      ],
      classTags: [
        { cls: "priest", text: "Priest: Shadow Prot · Fear Ward" },
        { cls: "shaman", text: "Shaman: Tremor Totem · Chain Heal" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "Interrupts",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        {
          lead: "Kick:",
          text: "NEVER miss a {danger:Shriek} interrupt (6s raid silence wipes healers).",
        },
        {
          lead: "Center:",
          text: "Run out of center instantly at 30%, 20%, and 10% so you do not get feared.",
        },
        {
          lead: "Ghosts:",
          text: "Stun and cleave Undead ghosts; {paladin:Paladins} drop {paladin:Holy Wrath} on cooldown.",
        },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue: Kick Rotation · Kidney" },
        { cls: "paladin", text: "Paladin: Holy Wrath Ghosts" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "Decurse & CC",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        {
          lead: "Decurse:",
          text: "{mage:Mages} and {druid:Druids} decurse rapidly throughout the fight.",
        },
        {
          lead: "Tether:",
          text: "Marked targets sprint to the SAME wall corner behind raid (zero puddle overlap).",
        },
        {
          lead: "10% Burn:",
          text: "Slow/root 10-ghost wave wide or use saved cooldowns to finish boss fast.",
        },
      ],
      classTags: [
        { cls: "mage", text: "Mage: Decurse · Frost Nova" },
        { cls: "hunter", text: "Hunter: Frost Trap Ghosts" },
        { cls: "druid", text: "Druid: Fast Decurse" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "Assign a strict 3-person {danger:Shriek} kick order + backup before pull.",
      "{priest:Shadow Protection} + {shaman:Tremor Totem} / {priest:Fear Ward} in every group.",
      "Agree on the first wall corner for 30% {bomb:Soul Tether} puddles and {timing:clockwise} rotation.",
    ],
    prepClassTags: [
      { cls: "rogue", text: "Rogue / Warrior / Shaman: Kick Order" },
      { cls: "paladin", text: "Paladin: Holy Wrath + Shadow Aura" },
      { cls: "mage", text: "Mage / Druid: Decurse + Slows" },
      { cls: "priest", text: "Priest: Shadow Prot + Fear Ward" },
    ],
    loot: [
      {
        badge: "TIER 1 SHOULDERS",
        badgeTone: "gold",
        text: "{epic:Corrupted Pauldrons of the Harbinger} · {epic:Corrupted Pauldrons of the Sentinel} · {epic:Corrupted Pauldrons of the Warden}",
      },
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Soulrip Staff} (2H Caster Staff) · {epic:Vambraces of Bound Spirit} (Plate Tank Bracers)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Phantomspeaker Mask} (Mail Head) · {epic:Tunic of the Restless} (Leather Chest) · {epic:Whisperchain Amulet} (Neck)",
      },
    ],
    lootNote: "North: Undergrove complete! Take the Summit Hippogryph back to The Rootspire for East: Verdant Labyrinth.",
    footer: "WoW Forever · Hyjal Summit 20-Man · Dec 10, 2026 Post-Nerf Verified Guide",
  },
};
