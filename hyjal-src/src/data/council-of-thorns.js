export const COUNCIL_OF_THORNS = {
  id: "council-of-thorns",
  name: "Council of Thorns",
  wing: "Finale",
  order: 11,
  eyebrow: "HYJAL SUMMIT · 20-MAN RAID · BOSS 11 OF 13 · NORDRASSIL SUMMIT / ROOTSPIRE FINALE",
  subtitle: "Four Druids sharing one 2.5M health pool · Cleave Baelin + Mave, kite Baelon by the pillar, and guard Starsong's tank",
  pullRules: [
    "Bring {warrior:4-5 Tanks}: stack & cleave {adds:Feral (Baelin) + Healer (Mave)}; kick EVERY {magic:Tranquility}.",
    "Tank {bomb:Baelon (Hurricane)} solo behind the LEFT pillar; rest of raid stays >40 yds past the line.",
    "Guard {danger:Lady Starsong's} tank through {arcane:Starsurge}, swap off {nature:Barkskin}, & {poison:Cure Poison} Insect Swarm fast.",
  ],
  statPills: [
    { label: "Raid Comp", value: "4-5 Tanks · 5-6 Healers · 9-11 DPS", tone: "neutral" },
    { label: "Shared HP", value: "4 Druids Share One 2.5M Pool", tone: "neutral" },
    { label: "Key Counter", value: "Stillwind Tome: Tranq Shot Enrage", tone: "gold" },
  ],
  wipeRule: {
    badge: "#1 WIPE RULE",
    title: "KICK EVERY TRANQUILITY + SEPARATE BAELON >40 YDS ON LEFT PILLAR",
    detail: "All four Druids share one health pool: any un-kicked {magic:Tranquility} from Mave heals the whole council, and {bomb:Baelon's Hurricane} shreds the raid if he isn't pinned >40 yds away behind the left pillar!",
  },
  showcase: {
    image: "assets/fight/council-of-thorns/00-hero.jpg",
    alt: "Council of Thorns encounter chamber inside the Rootspire before pull",
    caption: "COUNCIL OF THORNS (4 DRUIDS)",
  },
  heroMap: {
    title: "1. Arena Positioning: 4-Druid Split & Cleave",
    subtitle: "Pin Baelon behind the left pillar >40 yds from the raid, stack Baelin Ashleaf + Mave Whisperwind right for cleave, and anchor Lady Starsong solo with a dedicated tank.",
    image: "assets/fight/council-of-thorns/00-hero.jpg",
    alt: "Council of Thorns Rootspire positioning overview",
    annotations: {
      spotlightMask: true,
      cones: [],
      badges: [
        { category: "bomb", x: 193, y: 307, text: "BAELON" },
        { category: "adds", x: 769, y: 360, text: "CLEAVE" },
        { category: "danger", x: 1028, y: 431, text: "STARSONG" },
      ],
      ellipses: [
        {
          category: "bomb",
          cx: 181,
          cy: 360,
          rx: 112,
          ry: 82,
          dashed: true,
        },
        { category: "adds", cx: 764, cy: 407, rx: 135, ry: 76 },
        {
          category: "danger",
          cx: 1034,
          cy: 442,
          rx: 100,
          ry: 71,
          dashed: true,
        },
      ],
      circles: [],
      arrows: [],
      pills: [
        {
          category: "bomb",
          x: 255,
          y: 170,
          title: "1. BAELON LEFT PILLAR (>40Y)",
          arrowTo: { x: 181, y: 278 },
        },
        {
          category: "adds",
          x: 755,
          y: 170,
          title: "2. STACK FERAL + MAVE RIGHT",
          arrowTo: { x: 764, y: 331 },
        },
        {
          category: "danger",
          x: 1015,
          y: 585,
          title: "3. STARSONG SOLO TANK",
          arrowTo: { x: 1034, y: 513 },
        },
        {
          category: "passive",
          x: 260,
          y: 605,
          title: "4. OT SCOOPS CENTRAL TREANTS",
          arrowTo: { x: 546, y: 513 },
        },
      ],
      loupes: [],
    },
    legend: [
      {
        number: 1,
        category: "bomb",
        title: "Baelon Left Pillar (>40 yds)",
        detail: "1 Tank kites Baelon around the left pillar/terrain; raid stays behind a >40-yd world marker.",
      },
      {
        number: 2,
        category: "adds",
        title: "Stack & Cleave Baelin + Mave",
        detail: "Cleave Feral (Baelin) and Healer (Mave) together, kicking EVERY {magic:Tranquility}.",
      },
      {
        number: 3,
        category: "danger",
        title: "Guard Lady Starsong Tank",
        detail: "Dedicated tank holds Lady Starsong solo; healers shield & top tank before {arcane:Starsurge}.",
      },
      {
        number: 4,
        category: "passive",
        title: "CC & Cleave Treants",
        detail: "Let Baelon's {adds:Treants} run to center for 5th tank pickup + Mage {frost:Frost Nova}/Blizzard.",
      },
    ],
  },
  fightLoopTitle: "How the Fight Loops (4-Druid Split & Kick Cycle)",
  fightLoop: [
    {
      step: 1,
      category: "adds",
      title: "Split & Stack Pair",
      detail: "Baelon goes left pillar (>40y); Baelin + Mave stack right for cleave; Starsong held solo.",
    },
    {
      step: 2,
      category: "dispel",
      title: "Kick & Tranq Shot",
      detail: "Melee kick EVERY {magic:Tranquility}, swap off {nature:Barkskin}, & {hunter:Tranq Shot} Feral enrage.",
    },
    {
      step: 3,
      category: "passive",
      title: "Nova & Kite Treants",
      detail: "5th tank picks up central {adds:Treants} while Mages {frost:Nova/Blizzard} and Hunters trap.",
    },
    {
      step: 4,
      category: "danger",
      title: "Shield Starsurge & Cure",
      detail: "Shield/top {danger:Starsong's tank} for Starsurge; stay out of her circle; {poison:Cure Poison} Insect Swarm.",
    },
  ],
  abilities: [
    {
      id: "baelin-mave-cleave",
      name: "Baelin Ashleaf + Mave Whisperwind",
      category: "adds",
      icon: "assets/icons/tranquility-heal.jpg",
      tags: [
        { text: "Shared 2.5M HP", kind: "adds" },
        { text: "Kick Tranquility", kind: "school-magic" },
        { text: "Tranq Shot Enrage", kind: "hotfix" },
      ],
      classTags: [
        { cls: "rogue", text: "Melee: Kick Every Tranquility" },
        { cls: "hunter", text: "Hunter: Tranq Shot Feral Enrage" },
      ],
      see: "Feral {adds:Baelin Ashleaf} and healer {magic:Mave Whisperwind} stacked tightly together on the right (96% shared HP).",
      doLines: [
        "1. Cleave Pair: Pull Baelin & Mave together - cleave damage beats their minor stack buff.",
        "2. Kick Heals: Melee interrupt EVERY single Tranquility cast immediately.",
        "3. Swap & Tranq: Swap DPS onto the other target on Barkskin and Tranq-Shot Feral enrage.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/council-of-thorns/01-shot.jpg",
        alt: "Baelin Ashleaf and Mave Whisperwind stacked together for cleave at 96 percent HP",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 722, cy: 342, rx: 141, ry: 88 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "adds",
              label: "1.8x STACK: BAELIN + MAVE",
              src: { x: 552, y: 201, w: 306, h: 147 },
              dest: { x: 45, y: 68, w: 390, h: 187 },
            },
          ],
          pills: [
            {
              category: "adds",
              x: 1020,
              y: 215,
              title: "CLEAVE STACKED PAIR",
              arrowTo: { x: 858, y: 331 },
            },
            {
              category: "dispel",
              x: 1015,
              y: 585,
              title: "KICK TRANQ · SWAP BARKSKIN",
              arrowTo: { x: 781, y: 419 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "baelon-hurricane-separation",
      name: "Baelon Hurricane + Insect Swarm",
      category: "bomb",
      icon: "assets/icons/bramble-thorns.jpg",
      tags: [
        { text: ">40 yd Separation", kind: "timing" },
        { text: "Left Pillar Kite", kind: "school-nature" },
        { text: "Cure Insect Swarm", kind: "poison" },
      ],
      classTags: [
        { cls: "warrior", text: "Baelon Tank: Kite Left Pillar" },
        { cls: "druid", text: "Druid / Paladin: Cure Insect Swarm" },
      ],
      see: "Swirling {nature:Hurricane} winds around Baelon behind the left pillar and ticking {poison:Insect Swarm} poison debuffs on raid frames (while Baelin, Mave & Starsong stay right).",
      doLines: [
        "1. Left Pillar: 1 tank drags Baelon far left using the pillar/terrain; raid stays >40 yds away.",
        "2. World Marker: Drop a line marker so nobody walks into Baelon's Hurricane zone.",
        "3. Insect Swarm: Cleanse Poison DoT very fast across affected players.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/council-of-thorns/02-shot.jpg",
        alt: "Baelin Ashleaf, Mave Whisperwind, and Lady Starsong casting Arcane Wrath on the left",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 711, cy: 278, rx: 135, ry: 71 },
            { category: "passive", cx: 1140, cy: 413, rx: 135, ry: 76 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "bomb",
              label: "1.8x LEFT PILLAR: BAELON >40Y",
              src: { x: 110, y: 195, w: 250, h: 135 },
              dest: { x: 45, y: 75, w: 390, h: 210 },
            },
          ],
          pills: [
            {
              category: "bomb",
              x: 255,
              y: 390,
              title: "KEEP BAELON >40 YDS LEFT",
              arrowTo: { x: 105, y: 301 },
            },
            {
              category: "adds",
              x: 1015,
              y: 215,
              title: "CLEAVE RIGHT · CURE SWARM",
              arrowTo: { x: 834, y: 254 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "lady-starsong-starsurge",
      name: "Lady Starsong: Starsurge",
      category: "danger",
      icon: "assets/icons/lunar-starfire.jpg",
      tags: [
        { text: "2.7s Cast", kind: "timing" },
        { text: "Heavy Tank Buster", kind: "role-danger" },
        { text: "Stay Out of Circle", kind: "school-arcane" },
      ],
      classTags: [
        { cls: "priest", text: "Healers: Shield & Top Tank" },
        { cls: "all", text: "Ranged: Stay Out of Her Circle" },
      ],
      see: "{danger:Lady Starsong} (bottom-left, 70% HP) casting \"{arcane:Starsurge 2.7}\" on her solo tank.",
      doLines: [
        "1. Tank CDs: Keep Starsong's tank topped and cast shields/Swiftmend/CDs on every Starsurge.",
        "2. Ranged Circle: Keep all ranged DPS strictly outside Lady Starsong's ground circle.",
        "3. Keep Pressure: Melee/ranged keep burning the Baelin + Mave cleave pile.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/council-of-thorns/03-shot.jpg",
        alt: "Lady Starsong casting 2.7s Starsurge while Treants spawn on the left",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "danger", cx: 275, cy: 589, rx: 135, ry: 71 },
            { category: "adds", cx: 864, cy: 301, rx: 141, ry: 88 },
          ],
          circles: [],
          arrows: [],
          loupes: [
            {
              category: "danger",
              label: "2.0x CAST: STARSURGE (2.7s)",
              src: { x: 122, y: 519, w: 294, h: 100 },
              dest: { x: 45, y: 68, w: 390, h: 132 },
            },
          ],
          pills: [
            {
              category: "danger",
              x: 1010,
              y: 585,
              title: "SHIELD & TOP STARSONG TANK",
              arrowTo: { x: 411, y: 595 },
            },
            {
              category: "adds",
              x: 1015,
              y: 210,
              title: "KEEP CLEAVING RIGHT PAIR",
              arrowTo: { x: 999, y: 284 },
            },
          ],
          badges: [],
        },
      },
    },
    {
      id: "treants-cc-kite",
      name: "Baelon's Treant Waves (CC & Kite)",
      category: "passive",
      icon: "assets/icons/force-of-nature.jpg",
      tags: [
        { text: "Healer-Aggro Adds", kind: "adds" },
        { text: "Frost Nova / Trap", kind: "school-frost" },
        { text: "Spare Tank Pickup", kind: "timing" },
      ],
      classTags: [
        { cls: "mage", text: "Mages: Frost Nova & Blizzard" },
        { cls: "hunter", text: "Hunters: Frost Trap Slows" },
      ],
      see: "Packs of {adds:level 59 Treants} running into central healers while {danger:Starsurge 1.8} casts on the left.",
      doLines: [
        "1. Spare Tank: Let Treants run into central healers so the 5th tank can scoop them cleanly.",
        "2. CC & Kite: Mages Frost Nova/Blizzard and Hunters Frost Trap to reduce tank damage.",
        "3. Cleave Down: Burn Treants down with AoE while guarding Starsong's tank.",
      ],
      wide: false,
      screenshot: {
        image: "assets/fight/council-of-thorns/04-shot.jpg",
        alt: "Central Treant packs gathered for Nova and cleave while Lady Starsong casts Starsurge",
        annotations: {
          spotlightMask: true,
          cones: [],
          ellipses: [
            { category: "adds", cx: 728, cy: 254, rx: 171, ry: 182 },
            { category: "danger", cx: 316, cy: 413, rx: 135, ry: 65 },
          ],
          circles: [],
          arrows: [],
          loupes: [],
          pills: [
            {
              category: "adds",
              x: 245,
              y: 170,
              title: "NOVA / TRAP / CLEAVE TREANTS",
              arrowTo: { x: 564, y: 195 },
            },
            {
              category: "danger",
              x: 245,
              y: 585,
              title: "GUARD STARSONG TANK",
              arrowTo: { x: 299, y: 478 },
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
      title: "Tanks (4-5 Tanks)",
      badge: "4-5 Tanks",
      icon: "assets/icons/role-tank.jpg",
      bullets: [
        { lead: "Baelon (1):", text: "Kite Baelon far left around the pillar >40 yds from raid." },
        {
          lead: "Pair (2):",
          text: "Hold Baelin + Mave stacked together on right; keep taunt ready on enrage.",
        },
        {
          lead: "Starsong + OT:",
          text: "1 tank solos Starsong with defensives; 5th tank picks up central {adds:Treants}.",
        },
      ],
      classTags: [
        { cls: "warrior", text: "Warrior: Shield Wall Starsurge" },
        { cls: "paladin", text: "Paladin: Treant AoE Pickup" },
      ],
    },
    {
      id: "healers",
      title: "Healers",
      badge: "5-6 Healers",
      icon: "assets/icons/role-healer.jpg",
      bullets: [
        {
          lead: "Starsong:",
          text: "Keep Starsong's tank topped with shields/Swiftmend for every {arcane:Starsurge}.",
        },
        { lead: "Poison:", text: "Cure {poison:Insect Swarm} immediately across the raid." },
        {
          lead: "Position:",
          text: "Stand centrally past the >40-yd line; let spare tank grab incoming {adds:Treants}.",
        },
      ],
      classTags: [
        { cls: "priest", text: "Priest: Shield Starsong Tank" },
        { cls: "druid", text: "Druid: Swiftmend + Cure Poison" },
      ],
    },
    {
      id: "melee",
      title: "Melee DPS",
      badge: "Interrupts",
      icon: "assets/icons/role-melee.jpg",
      bullets: [
        {
          lead: "Cleave:",
          text: "Cleave Baelin + Mave together; swap targets immediately when {nature:Barkskin} activates.",
        },
        { lead: "Kick:", text: "Interrupt EVERY {magic:Tranquility} cast on Mave - zero missed kicks." },
        { lead: "Line:", text: "Never cross the >40-yd marker into {bomb:Baelon's Hurricane}." },
      ],
      classTags: [
        { cls: "rogue", text: "Rogue: Kick Tranquility" },
        { cls: "warrior", text: "Warrior: Cleave + Pummel" },
      ],
    },
    {
      id: "ranged",
      title: "Ranged DPS",
      badge: "CC & Tranq",
      icon: "assets/icons/role-ranged.jpg",
      bullets: [
        {
          lead: "Tranq Shot:",
          text: "Hunters immediately {hunter:Tranquilizing Shot} Feral enrages (use Stillwind Tome!).",
        },
        {
          lead: "CC Treants:",
          text: "Mages {frost:Frost Nova/Blizzard} and Hunters trap {adds:Treants} to ease tank damage.",
        },
        { lead: "Starsong:", text: "Stay strictly outside {danger:Lady Starsong's} circle." },
      ],
      classTags: [
        { cls: "hunter", text: "Hunter: Tranq Shot + Frost Trap" },
        { cls: "mage", text: "Mage: Nova & Blizzard Treants" },
      ],
    },
  ],
  prepLoot: {
    prep: [
      "Bring {warrior:4-5 Tanks} + drop a world marker >40 yds from {bomb:Baelon's} left pillar",
      "Learn {hunter:Tome of Tranquilizing Shot} (from Tracker Stillwind) for Feral enrages",
      "Assign melee kick rotation for {magic:Tranquility} and {poison:Cure Poison} for Insect Swarm",
    ],
    prepClassTags: [
      { cls: "hunter", text: "Hunter: Tranq Shot Enrage" },
      { cls: "rogue", text: "Melee: Kick Tranquility" },
      { cls: "mage", text: "Mage: Nova / Blizzard Treants" },
      { cls: "druid", text: "Druid / Paladin: Cure Poison" },
    ],
    loot: [
      {
        badge: "ilvl 75 CHASE",
        badgeTone: "gold",
        text: "{epic:Ancient Council Leggings} (Mail Caster Legs) · {epic:Rootbinder Boots} (Leather)",
      },
      {
        badge: "ilvl 65 EPIC",
        badgeTone: "epic",
        text: "{epic:Council of Thorns Shared Rootspire Drops} (4-Druid Encounter Chest)",
      },
    ],
    lootNote: "Nordrassil Summit / Rootspire Finale Boss 1 of 3 · Unlocks Nythus the Dreambound.",
    footer: "WoW Forever · Hyjal Summit 20-Man · Verified Post-Nerf Encounter Guide",
  },
};
