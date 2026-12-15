export const ELDER_MINDEREL = {
  id: "elder-minderel",
  name: "Elder Minderel",
  wing: "South: Peaks",
  order: 9,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 9 OF 13 · SOUTHERN PEAKS",
  subtitle: "Two-phase add gauntlet & heal check · Heal friendly polar bear Ala'ro to 100% ONLY after both Huntresses die",
  pullRules: [
    "Hold healing on {adds:Ala'ro} near 95% until BOTH {danger:Huntress Sylandris & Aelandra} are dead.",
    "Run {bomb:12 yds out} on 50% {arcane:Lunar Rage}; stun-lock & kite {danger:Druid of the Claw} (never tank!).",
    "Step off {danger:Elder Minderel's Cyclone} facing line and dump {fire:every Fire spell} when he ice-freezes.",
  ],
  statPills: [
    { label: "Raid Comp", value: "2-3 Tanks · 5 Healers · 12-13 DPS", tone: "neutral" },
    { label: "Phase Trigger", value: "Heal Ala'ro to 100% -> Boss Activates", tone: "neutral" },
    { label: "Weakness", value: "Ice Form Takes Bonus Fire Damage", tone: "gold" },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "NEVER FINISH HEALING ALA'RO WHILE HUNTRESSES LIVE",
    detail: "Elder Minderel drops his 99% Thorns shield the instant {adds:Ala'ro} hits 100% HP. Both {danger:Huntresses} buff all adds via Strength of the Moon and must die BEFORE Phase 2 starts!",
  },
  showcase: {
    image: "assets/fight/elder-minderel/00-hero.jpg",
    alt: "Elder Minderel standing beside sleeping polar bear Ala'ro on the snowy Southern Peaks",
    caption: "ELDER MINDEREL & ALA'RO",
  },
  heroMap: {
    title: "1. Arena Positioning: Polar Bear & Ice Platforms",
    subtitle: "Two tanks hold Huntress Sylandris & Aelandra apart while healers pace Ala'ro below 100% HP. Once both Huntresses fall, top Ala'ro to unlock Phase 2.",
    image: "assets/fight/elder-minderel/00-hero.jpg",
    alt: "Elder Minderel encounter overview showing Ala'ro and raid positioning",
    annotations: {
      spotlightMask: true,
      cones: [],
      badges: [
        { category: "passive", x: 685, y: 295, text: "ELDER" },
        { category: "adds", x: 845, y: 515, text: "ALA'RO" },
      ],
      ellipses: [
        { category: "passive", cx: 740, cy: 365, rx: 115, ry: 70 },
        { category: "adds", cx: 845, cy: 495, rx: 105, ry: 60 },
      ],
      circles: [],
      arrows: [],
      pills: [
        {
          category: "adds",
          x: 245,
          y: 170,
          title: "1. HEAL ALA'RO TO ~95% ONLY",
          arrowTo: { x: 745, y: 475 },
        },
        {
          category: "danger",
          x: 245,
          y: 360,
          title: "2. KILL BOTH HUNTRESSES FIRST",
          arrowTo: { x: 625, y: 375 },
        },
        {
          category: "passive",
          x: 1030,
          y: 195,
          title: "3. BOSS SHIELDED UNTIL P2",
          arrowTo: { x: 845, y: 345 },
        },
        {
          category: "bomb",
          x: 1020,
          y: 615,
          title: "4. SPREAD FOR GLAIVES & CYCLONE",
          arrowTo: { x: 1085, y: 495 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "adds",
        title: "Pace Ala'ro Healing",
        detail: "Heal friendly bear {adds:Ala'ro} steadily, pausing near 95% until both Huntresses die.",
      },
      {
        number: 2,
        category: "danger",
        title: "Split & Kill Huntresses",
        detail: "2 tanks hold {danger:Sylandris & Aelandra} apart; focus one at a time and leave 12 yds on {arcane:Lunar Rage}.",
      },
      {
        number: 3,
        category: "passive",
        title: "99% Thorns Shield",
        detail: "Elder Minderel takes 99% reduced damage until {adds:Ala'ro} reaches 100% HP.",
      },
      {
        number: 4,
        category: "bomb",
        title: "Glaive Gaps & Cyclone Line",
        detail: "Keep small gaps for bouncing glaives and step off Elder Minderel's {danger:Cyclone} facing line.",
      },
    ],
  },
  fightLoopTitle: "How the Fight Flows (Huntresses -> 100% Ala'ro -> Phase 2)",
  fightLoop: [
    {
      step: 1,
      category: "bomb",
      title: "Split Huntresses",
      detail: "Tank Sylandris & Aelandra apart; run 12 yds out at 50% {arcane:Lunar Rage}.",
    },
    {
      step: 2,
      category: "danger",
      title: "Stun Claw & Kill Talons",
      detail: "Stun-lock {danger:Druid of the Claw} (no tank!); ranged burn {adds:Talons} off ice ledges.",
    },
    {
      step: 3,
      category: "adds",
      title: "Top Ala'ro to 100%",
      detail: "Once both Huntresses die, finish healing {adds:Ala'ro} to drop Elder Minderel's shield.",
    },
    {
      step: 4,
      category: "passive",
      title: "Dodge Cyclone & Fire Burn",
      detail: "Swap on {nature:Faerie Fire}, dodge {danger:Cyclone} line, dispel {poison:Affliction}, burn ice with {fire:Fire}.",
    },
  ],
  abilities: [
    {
      id: "huntresses-lunar-rage",
      name: "Huntresses & Lunar Rage (50%)",
      category: "bomb",
      icon: "assets/icons/lunar-starfire.jpg",
      tags: [
        { text: "2 Named Huntresses", kind: "adds" },
        { text: "12-yd Out at 50%", kind: "timing" },
        { text: "Arcane / Bounce Glaive", kind: "school-arcane" },
      ],
      classTags: [
        { cls: "warrior", text: "2 Tanks: Hold Huntresses Apart" },
        { cls: "all", text: "All: 12 yds Out on Lunar Rage" },
      ],
      see: "Huntress Aelandra (44% HP) casting \"{arcane:Lunar Rage}\" on her nameplate bar while Sentinels spawn.",
      doLines: [
        "1. Split & Focus: Tank Sylandris & Aelandra apart and kill one at a time.",
        "2. 50% Lunar Rage: Run >12 yds out immediately and swap to the other Huntress.",
        "3. Lucent Beam & Glaives: Move out of Arcane rain and keep small gaps so glaives do not bounce.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/elder-minderel/02-shot.jpg",
        alt: "Huntress Aelandra casting Lunar Rage while Elder Minderel stands shielded nearby",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            {
              category: "adds",
              cx: 485,
              cy: 365,
              rx: 95,
              ry: 68,
              dashed: true,
            },
          ],
          circles: [
            { category: "bomb", cx: 905, cy: 300, r: 95, dashed: true },
          ],
          arrows: [
            {
              category: "danger",
              from: { x: 580, y: 350 },
              to: { x: 810, y: 315 },
              dashed: true,
            },
          ],
          loupes: [
            {
              category: "bomb",
              label: "2.0x CAST: LUNAR RAGE (1.2s)",
              src: { x: 805, y: 225, w: 265, h: 98 },
              dest: { x: 45, y: 68, w: 405, h: 150 },
            },
          ],
          pills: [
            {
              category: "bomb",
              x: 255,
              y: 315,
              title: "RUN >12 YDS ON LUNAR RAGE",
              arrowTo: { x: 810, y: 295 },
            },
            {
              category: "adds",
              x: 255,
              y: 580,
              title: "HOLD HUNTRESSES APART",
              arrowTo: { x: 485, y: 433 },
            },
          ],
        },
      },
    },
    {
      id: "druid-of-the-claw",
      name: "Druid of the Claw & Talons",
      category: "danger",
      icon: "assets/icons/wild-bear.jpg",
      tags: [
        { text: "Berserk Bear (No Tank)", kind: "role-danger" },
        { text: "Stun Rotation", kind: "timing" },
        { text: "Ice-Ledge Talons", kind: "adds" },
      ],
      classTags: [
        { cls: "rogue", text: "Rogues: Stun #1 & #2" },
        { cls: "paladin", text: "Paladin: Hammer of Justice #3" },
      ],
      see: "Multi-add wave around {adds:Ala'ro} with Sylandris (48%), Aelandra (96%), and Blackthorne Sentinels.",
      doLines: [
        "1. Druid of the Claw: NEVER tank it (berserk deletes tanks!) - stun-lock 100% to 0% & kite.",
        "2. Stun Order: Pre-assign Rogue 1 -> Rogue 2 -> Paladin Hammer of Justice before pull.",
        "3. Druid of the Talon: Ranged kill Talons on ice platforms channeling Debilitate into Ala'ro.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/elder-minderel/01-shot.jpg",
        alt: "Huntress Sylandris, Huntress Aelandra, and Blackthorne Sentinels around Ala'ro",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 1016, cy: 166, rx: 141, ry: 71 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "1.7x PRIORITY: SYLANDRIS (48%)",
              src: { x: 346, y: 213, w: 312, h: 132 },
              dest: { x: 45, y: 495, w: 390, h: 164 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 245,
              y: 185,
              title: "BLACKTHORNE SENTINEL / CLAW ADDS",
              arrowTo: { x: 455, y: 235 },
            },
            {
              category: "adds",
              x: 1020,
              y: 630,
              title: "KILL TALONS + OFF-TANK SENTINELS",
              arrowTo: { x: 1016, y: 236 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "ala-ro-phase-2",
      name: "Ala'ro 100% -> Phase 2 Debuffs",
      category: "adds",
      icon: "assets/icons/tranquility-heal.jpg",
      tags: [
        { text: "Heal Gate", kind: "school-nature" },
        { text: "Faerie Fire Tank Swap", kind: "role-danger" },
        { text: "Poison / Curse Dispel", kind: "poison" },
      ],
      classTags: [
        { cls: "priest", text: "Healers: Top Ala'ro After Huntresses" },
        { cls: "druid", text: "Druid / Paladin: Cleanse Affliction" },
      ],
      see: "Friendly polar bear {adds:Ala'ro} rising to join combat once healed to 100%, dropping Elder Minderel's shield.",
      doLines: [
        "1. Gate Timing: Top Ala'ro ONLY after both Huntresses are dead; Ala'ro then stuns adds.",
        "2. Tank Swap: Swap Elder Minderel on Faerie Fire armor-reduction debuff.",
        "3. Raid Debuffs: Heal through raid Moonfire and dispel Prismatic Affliction (Poison/Curse).",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/elder-minderel/03-shot.jpg",
        alt: "Ala'ro waking in combat beside Elder Minderel in Phase 2",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 693, cy: 472, rx: 118, ry: 65 },
            { category: "passive", cx: 475, cy: 360, rx: 118, ry: 59 },
          ],
          circles: [],
          arrows: [],
          loupes: [],
          pills: [
            {
              category: "adds",
              x: 1020,
              y: 200,
              title: "ALA'RO JOINS AT 100% HP",
              arrowTo: { x: 775, y: 436 },
            },
            {
              category: "dispel",
              x: 245,
              y: 200,
              title: "TANK SWAP FAERIE FIRE + DISPEL",
              arrowTo: { x: 428, y: 342 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "cyclone-ice-burn",
      name: "Cyclone Line & Ice Fire-Weakness",
      category: "danger",
      icon: "assets/icons/fire-incinerate.jpg",
      tags: [
        { text: "Directional Cyclone", kind: "role-danger" },
        { text: "Fire Weakness", kind: "school-fire" },
        { text: "Sappers & Immolation", kind: "hotfix" },
      ],
      classTags: [
        { cls: "mage", text: "Mages / Warlocks: Dump Fire Spells" },
        { cls: "all", text: "All: Goblin Sappers on Ice Freeze" },
      ],
      see: "Elder Minderel (`93% HP`) turning toward a player to fire {danger:Cyclone} (out & back!) and freezing in ice.",
      doLines: [
        "1. Cyclone: Watch which way Elder Minderel turns/focuses and step OFF that line (it returns!).",
        "2. Ice Freeze: When he freezes himself in ice, dump EVERY Fire spell for bonus damage.",
        "3. Consumables: Pop Goblin Sappers and Immolation effects during the ice-weakness window.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/elder-minderel/04-shot.jpg",
        alt: "Elder Minderel in Phase 2 combat showing Cyclone danger lane and raid positioning",
        annotations: {
          spotlightMask: true,
          cones: [
            {
              category: "danger",
              origin: { x: 758, y: 395 },
              left: { x: 522, y: 713 },
              right: { x: 722, y: 720 },
            },
          ],
          ellipses: [],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "1.8x BOSS: ELDER MINDEREL (93%)",
              src: { x: 652, y: 213, w: 241, h: 82 },
              dest: { x: 45, y: 70, w: 390, h: 134 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 245,
              y: 430,
              title: "STEP OFF CYCLONE LINE",
              arrowTo: { x: 611, y: 613 },
            },
            {
              category: "bomb",
              x: 1020,
              y: 215,
              title: "DUMP FIRE SPELLS IN ICE",
              arrowTo: { x: 811, y: 395 },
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
      title: "Tanks (2-3 Tanks)",
      badge: "2-3 Tanks",
      icon: "assets/icons/role-tank.jpg",
      bullets: [
        {
          lead: "Phase 1:",
          text: "2 tanks hold Sylandris & Aelandra apart; 3rd tank picks up Sentinels & Talons.",
        },
        {
          lead: "Claw Bear:",
          text: "NEVER try to tank {danger:Druid of the Claw} - it berserks and deletes tanks.",
        },
        {
          lead: "Phase 2:",
          text: "Swap Elder Minderel on every {nature:Faerie Fire} armor-reduction debuff.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior: Huntress / Boss Tank" },
        { cls: "paladin", text: "Paladin: Sentinel Add Tank" },
      ],
    },
    {
      id: "healers",
      title: "Healers",
      badge: "5 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        {
          lead: "Ala'ro Gate:",
          text: "Pause healing Ala'ro near 95% until both Huntresses are dead; conserve mana.",
        },
        {
          lead: "Phase 2:",
          text: "Heal through raid {arcane:Moonfire} DoTs and keep tanks up through {nature:Faerie Fire}.",
        },
        {
          lead: "Dispels:",
          text: "Cleanse {poison:Prismatic Affliction} (Poison/Curse) rapidly across the raid.",
        },
      ],
      classTags: [
        { cls: "priest", text: "Priest: Raid Moonfire Heals" },
        { cls: "druid", text: "Druid / Shaman: Cure Poison & Curse" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "Stun Order",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        {
          lead: "Huntresses:",
          text: "Kill one Huntress at a time; run >12 yds out at 50% {arcane:Lunar Rage} and swap.",
        },
        {
          lead: "Claw Stuns:",
          text: "Execute pre-set Rogue/Paladin stun chain on {danger:Druid of the Claw} 100% to 0%.",
        },
        {
          lead: "Cyclone:",
          text: "Keep small glaive gaps and step off {danger:Cyclone} line; pop Sappers in ice form.",
        },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue: Kidney / Cheap Shot Bear" },
        { cls: "paladin", text: "Paladin: Hammer of Justice" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "Talons & Fire",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        {
          lead: "Talons:",
          text: "Swap onto {adds:Druids of the Talon} on ice ledges channeling Debilitate into Ala'ro.",
        },
        {
          lead: "Claw Bear:",
          text: "Kite and burn {danger:Druid of the Claw} immediately when it spawns.",
        },
        {
          lead: "Ice Burn:",
          text: "Switch to {fire:Fire spells} whenever Elder Minderel freezes himself in ice.",
        },
      ],
      classTags: [
        { cls: "mage", text: "Mage: Fire Spells on Ice Phase" },
        { cls: "warlock", text: "Warlock: Hellfire / Immolate" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "Pre-assign Rogue -> Paladin stun rotation for {danger:Druid of the Claw}",
      "Goblin Sapper Charges, Immolation Oil, and {fire:Fire-damage} swap gear/consumables for ice phase",
      "Full {poison:Poison} / {curse:Curse} dispel coverage and long-fight mana potions",
    ],
    prepClassTags: [
      { cls: "rogue", text: "Rogue: Bear Stun #1 & #2" },
      { cls: "paladin", text: "Paladin: Hammer #3 + Cleanse" },
      { cls: "mage", text: "Mage / Warlock: Fire Spells" },
      { cls: "all", text: "All: Mana Pots & Sappers" },
    ],
    loot: [
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Headdress of Enduring Faith} (Cloth Healer) · {epic:Vest of Unshackled Beasts} · {epic:Waistband of Ala'ro} (Mail Caster)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Cowl of Winter's Grace} · {epic:Dreamsap Wristguards} · {epic:Foreststalker Treads} · {epic:Frozen Shoulderpads}",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Leggings of the White Summit} · {epic:Shroud of Vitality}",
      },
    ],
    lootNote: "Southern Peaks Boss 2 of 3 · Unlocks Tracker Stillwind (Southern Peaks Finale).",
    footer: "WoW Forever · Hyjal Summit 20-Man · Verified Post-Nerf Encounter Guide",
  },
};
