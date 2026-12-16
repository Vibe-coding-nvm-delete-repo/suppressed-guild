// Shared WoW Class Coloration & Contextual Icon helpers (browser + Node).
// Pure helpers only: no DOM access. escapeHtml / getPlayerSlug are loaded from
// ./dom-helpers.js at runtime; identical local fallbacks keep this module
// importable under plain Node (dom-helpers itself imports the browser-absolute
// '/src/scoring.mjs', which Node cannot resolve).

function fallbackEscapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function fallbackSlugOfName(name) {
  if (typeof name !== 'string') return '';
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function fallbackGetPlayerSlug(player) {
  return player?.slug || fallbackSlugOfName(player?.name || '');
}

let escapeHtmlImpl = fallbackEscapeHtml;
let getPlayerSlugImpl = fallbackGetPlayerSlug;

try {
  const helpers = await import('./dom-helpers.js');
  if (typeof helpers.escapeHtml === 'function') escapeHtmlImpl = helpers.escapeHtml;
  if (typeof helpers.getPlayerSlug === 'function') getPlayerSlugImpl = helpers.getPlayerSlug;
} catch {
  // Node fallback: local pure implementations above are used as-is.
}

export const WOW_ICON_BASE = 'https://wow.zamimg.com/images/wow/icons/medium/';
export const FALLBACK_ICON = 'inv_misc_questionmark';

export const CLASS_META = {
  Warrior: { slug: 'warrior', icon: 'classicon_warrior', label: 'Warrior' },
  Paladin: { slug: 'paladin', icon: 'classicon_paladin', label: 'Paladin' },
  Hunter: { slug: 'hunter', icon: 'classicon_hunter', label: 'Hunter' },
  Rogue: { slug: 'rogue', icon: 'classicon_rogue', label: 'Rogue' },
  Priest: { slug: 'priest', icon: 'classicon_priest', label: 'Priest' },
  Shaman: { slug: 'shaman', icon: 'classicon_shaman', label: 'Shaman' },
  Mage: { slug: 'mage', icon: 'classicon_mage', label: 'Mage' },
  Warlock: { slug: 'warlock', icon: 'classicon_warlock', label: 'Warlock' },
  Druid: { slug: 'druid', icon: 'classicon_druid', label: 'Druid' },
};

export const ROLE_ICONS = {
  Tank: 'inv_shield_06',
  Healer: 'spell_holy_flashheal',
  'Melee DPS': 'inv_sword_04',
  Melee: 'inv_sword_04',
  'Ranged DPS': 'spell_fire_flamebolt',
  Ranged: 'spell_fire_flamebolt',
  Caster: 'spell_fire_flamebolt',
  'Caster DPS': 'spell_fire_flamebolt',
  Hunter: 'inv_weapon_bow_07',
  DPS: 'ability_dualwield',
};

export const BUFF_ICONS = {
  'blessing-of-kings': 'spell_magic_magearmor',
  'windfury-totem': 'spell_nature_windfury',
  'mana-spring-totem': 'spell_nature_manaregentotem',
  'mark-of-the-wild': 'spell_nature_regeneration',
  'leader-of-the-pack': 'spell_nature_unyeildingstamina',
  'moonkin-aura': 'spell_nature_moonglow',
  'power-word-fortitude-spirit': 'spell_holy_wordfortitude',
  'shadow-weaving-vampiric-embrace': 'spell_shadow_blackplague',
  'arcane-intellect': 'spell_holy_magicalsentry',
  'curse-of-elements': 'spell_shadow_chilltouch',
  'trueshot-aura': 'ability_trueshot',
  'battle-shout': 'ability_warrior_battleshout',
  'sunder-armor-expose-armor': 'ability_warrior_sunder',
  'faerie-fire': 'spell_nature_faeriefire',
  'bloodlust-heroism': 'spell_nature_bloodlust',
  'improved-sanctity-aura': 'spell_holy_mindvision',
};

export const BUFF_CLASS = {
  'blessing-of-kings': 'Paladin',
  'windfury-totem': 'Shaman',
  'mana-spring-totem': 'Shaman',
  'mark-of-the-wild': 'Druid',
  'leader-of-the-pack': 'Druid',
  'moonkin-aura': 'Druid',
  'power-word-fortitude-spirit': 'Priest',
  'shadow-weaving-vampiric-embrace': 'Priest',
  'arcane-intellect': 'Mage',
  'curse-of-elements': 'Warlock',
  'trueshot-aura': 'Hunter',
  'battle-shout': 'Warrior',
  'sunder-armor-expose-armor': 'Warrior',
  'faerie-fire': 'Druid',
  'bloodlust-heroism': 'Shaman',
  'improved-sanctity-aura': 'Paladin',
};

export const SPEC_ICONS = {
  'Retribution Paladin': 'spell_holy_auraoflight',
  'Protection Paladin': 'spell_holy_devotionaura',
  'Holy Paladin': 'spell_holy_holybolt',
  Warlock: 'spell_shadow_deathcoil',
  'Affliction Warlock': 'spell_shadow_deathcoil',
  'Warlock Affliction': 'spell_shadow_deathcoil',
  Affliction: 'spell_shadow_deathcoil',
  'Shadow Priest': 'spell_shadow_shadowwordpain',
  'Holy Priest': 'spell_holy_guardianspirit',
  Hunter: 'ability_hunter_swiftstrike',
  'Survival Hunter': 'ability_hunter_swiftstrike',
  'Hunter Survival': 'ability_hunter_swiftstrike',
  Survival: 'ability_hunter_swiftstrike',
  'Enhancement Shaman': 'spell_nature_lightningshield',
  'Elemental Shaman': 'spell_nature_lightning',
  'Restoration Shaman': 'spell_nature_magicimmunity',
  'Balance Druid': 'spell_nature_starfall',
  'Feral Druid': 'ability_druid_catform',
  'Guardian Druid': 'ability_racial_bearform',
  'Restoration Druid': 'spell_nature_healingtouch',
  'Arcane Mage': 'spell_holy_magicalsentry',
  'Subtlety Rogue': 'ability_stealth',
  'Combat Rogue': 'ability_backstab',
  'Fury Warrior': 'ability_warrior_innerrage',
  'Protection Warrior': 'ability_warrior_defensivestance',
};

export const GUIDE_ICONS = {
  'raid-prep-enchants': 'inv_enchant_formulagood_01',
  'spec-talent-rotation': 'ability_marksmanship',
  'spec-talent-rotation-readiness': 'ability_marksmanship',
  'mechanics-team-first': 'inv_shield_06',
  'loot-dispute-process': 'inv_misc_coin_02',
  'respectful-loot-dispute-process': 'inv_misc_coin_02',
  'respectful-loot-dispute-guidelines': 'inv_misc_coin_02',
  'week-1-2-mindset': 'spell_holy_championsbond',
  'week-1-2-progression-mindset': 'spell_holy_championsbond',
  'progression-mindset': 'spell_holy_championsbond',
  'mechanics-comms-addons': 'inv_shield_06',
  'attendance-team-first': 'inv_misc_pocketwatch_01',
  'who-to-whisper': 'inv_crown_01',
};

export const SPELL_ICONS = {
  Malady: 'spell_shadow_plaguecloud',
  Haunt: 'spell_shadow_possession',
  'Shrouding Bolt': 'spell_shadow_shadowbolt',
  'Tortured Mind': 'spell_shadow_mindtwisting',
  'Fractured Soul': 'spell_shadow_soulgem',
  'Spore Explosion': 'spell_nature_abolishmagic',
  Mycosis: 'spell_nature_corrosivebreath',
  'Rotting Breath': 'spell_shadow_plaguecloud',
  'Putrid Strike': 'ability_gouge',
  'Boulder Toss': 'inv_stone_10',
  "Heaven's Wrath": 'spell_nature_callstorm',
  Melee: 'ability_meleedamage',
  'Arcane Missiles': 'spell_nature_starfall',
  'Arcane Blast': 'spell_arcane_blast',
  'Fire Blast': 'spell_fire_fireball',
  'Arcane Explosion': 'spell_nature_wispsplode',
  Pyroblast: 'spell_fire_fireball02',
  'Remove Lesser Curse': 'spell_nature_removecurse',
  'Shoot (Wand)': 'ability_shootwand',
  Stormstrike: 'ability_shaman_stormstrike',
  'Earth Shock': 'spell_nature_earthshock',
  'Flame Shock': 'spell_fire_flameshock',
  'Lightning Bolt': 'spell_nature_lightning',
  'Chain Lightning': 'spell_nature_chainlightning',
  'Fire Nova': 'spell_fire_sealoffire',
  'Searing Totem': 'spell_fire_searingtotem',
  'Magma Totem': 'spell_fire_selfdestruct',
  'Maelstrom Ready!': 'spell_shaman_maelstromweapon',
  Hemorrhage: 'spell_shadow_lifedrain',
  Shank: 'ability_backstab',
  'Death Mark': 'ability_rogue_shadowstrikes',
  Rupture: 'ability_rogue_rupture',
  Garrote: 'ability_rogue_garrote',
  'Ghostly Strike': 'spell_shadow_curse',
  Kick: 'ability_kick',
  'Mind Flay': 'spell_shadow_siphonmana',
  'Mind Blast': 'spell_shadow_unholyfrenzy',
  'Shadow Word: Pain': 'spell_shadow_shadowwordpain',
  'Power Word: Shield': 'spell_holy_powerwordshield',
  'Devouring Plague': 'spell_shadow_blackplague',
  'Vampiric Embrace': 'spell_shadow_unsummonbuilding',
  'Shadow Word: Death': 'spell_shadow_demonicfortitude',
  'Auto Shot': 'ability_whirlwind',
  'Arcane Shot': 'ability_impalingbolt',
  'Aimed Shot': 'inv_spear_07',
  'Serpent Sting': 'ability_hunter_quickshot',
  'Multi-Shot': 'ability_upgrademoonglaive',
  'Explosive Trap': 'spell_fire_selfdestruct',
  'Mongoose Bite': 'ability_hunter_swiftstrike',
  'Heroic Strike': 'ability_rogue_ambush',
  Execute: 'inv_sword_48',
  Whirlwind: 'ability_whirlwind',
  Bloodthirst: 'spell_nature_bloodlust',
  'Reckless Swings': 'ability_criticalstrike',
  'Berserker Rage': 'spell_nature_ancestralguardian',
  Cleave: 'ability_warrior_cleave',
  Judgement: 'spell_holy_righteousfury',
  'Holy Strike': 'spell_holy_searinglight',
  Consecration: 'spell_holy_innerfire',
  'Seal of Command': 'ability_warrior_innerrage',
  'Seal of Righteousness': 'ability_thunderbolt',
  'Hammer of Wrath': 'ability_thunderclap',
  Exorcism: 'spell_holy_excorcism_02',
  Shred: 'spell_shadow_vampiricaura',
  Rake: 'ability_druid_disembowel',
  Rip: 'ability_ghoulfrenzy',
  'Shifting Power': 'spell_nature_astralrecal',
  'Faerie Fire': 'spell_nature_faeriefire',
  Claw: 'ability_druid_rake',
  'Ferocious Bite': 'ability_druid_ferociousbite',
  Corruption: 'spell_shadow_abominationexplosion',
  'Bane of Agony': 'spell_shadow_curseofsargeras',
  'Life Tap': 'spell_shadow_burningspirit',
  'Siphon Life': 'spell_shadow_requiem',
  'Curse of the Elements': 'spell_shadow_chilltouch',
  Hellfire: 'spell_fire_incinerate',
  Wrack: 'spell_shadow_shadowbolt',
  'Missile Barrage': 'spell_arcane_arcane04',
  'Arcane Wrath': 'spell_nature_lightning',
};

const BUFF_NAME_TO_ID = {
  'blessing of kings': 'blessing-of-kings', 'blessing of might': 'blessing-of-kings',
  'blessing of wisdom': 'blessing-of-kings', 'blessing of salvation': 'blessing-of-kings',
  'blessing of kings / might / wisdom / salvation': 'blessing-of-kings',
  'windfury totem': 'windfury-totem', 'grace of air totem': 'windfury-totem',
  windfury: 'windfury-totem', 'grace of air': 'windfury-totem',
  'windfury / grace of air totem': 'windfury-totem',
  'mana spring totem': 'mana-spring-totem', 'mana tide totem': 'mana-spring-totem',
  'mana spring': 'mana-spring-totem', 'mana tide': 'mana-spring-totem',
  'mana spring / tide totem': 'mana-spring-totem',
  'mark of the wild': 'mark-of-the-wild',
  'leader of the pack': 'leader-of-the-pack',
  'moonkin aura': 'moonkin-aura',
  'power word: fortitude': 'power-word-fortitude-spirit',
  'power word: spirit': 'power-word-fortitude-spirit',
  'power word: fortitude and spirit': 'power-word-fortitude-spirit',
  'power word: fortitude & spirit': 'power-word-fortitude-spirit',
  'shadow weaving': 'shadow-weaving-vampiric-embrace',
  'vampiric embrace': 'shadow-weaving-vampiric-embrace',
  'shadow weaving / vampiric embrace': 'shadow-weaving-vampiric-embrace',
  'arcane intellect': 'arcane-intellect',
  'curse of elements': 'curse-of-elements', 'curse of recklessness': 'curse-of-elements',
  'curse of shadow': 'curse-of-elements', 'curse of the elements': 'curse-of-elements',
  'curse of elements / recklessness / shadow': 'curse-of-elements',
  'trueshot aura': 'trueshot-aura',
  'battle shout': 'battle-shout',
  'sunder armor': 'sunder-armor-expose-armor', 'expose armor': 'sunder-armor-expose-armor',
  'sunder armor / expose armor': 'sunder-armor-expose-armor',
  'faerie fire': 'faerie-fire',
  bloodlust: 'bloodlust-heroism', heroism: 'bloodlust-heroism',
  'bloodlust / heroism': 'bloodlust-heroism',
  'improved sanctity aura': 'improved-sanctity-aura',
  'retribution aura': 'improved-sanctity-aura', 'imp. sanctity': 'improved-sanctity-aura',
  'improved sanctity aura / retribution aura': 'improved-sanctity-aura',
};

function normKey(value) {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function normMapOf(mapObj) {
  const out = new Map();
  for (const [key, value] of Object.entries(mapObj)) out.set(normKey(key), value);
  return out;
}

const CLASS_BY_KEY = new Map();
for (const meta of Object.values(CLASS_META)) {
  CLASS_BY_KEY.set(normKey(meta.label), meta);
  CLASS_BY_KEY.set(normKey(meta.slug), meta);
}
const ROLE_BY_KEY = normMapOf(ROLE_ICONS);
const SPEC_BY_KEY = normMapOf(SPEC_ICONS);
const SPELL_BY_KEY = normMapOf(SPELL_ICONS);
const GUIDE_BY_KEY = normMapOf(GUIDE_ICONS);

export function wowIconUrl(iconName) {
  const raw = String(iconName ?? '').trim();
  if (!raw) return `${WOW_ICON_BASE}${FALLBACK_ICON}.jpg`;
  if (raw.startsWith('http')) return raw;
  const clean = raw.replace(/^\/+/, '').replace(/\.jpg$/i, '');
  return `${WOW_ICON_BASE}${clean}.jpg`;
}

function classMetaOf(className) {
  return CLASS_BY_KEY.get(normKey(className)) || null;
}

export function getClassSlug(className) {
  const meta = classMetaOf(className);
  if (meta) return meta.slug;
  return String(className ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function getClassIconUrl(className) {
  const meta = classMetaOf(className);
  return wowIconUrl(meta ? meta.icon : FALLBACK_ICON);
}

export function getRoleIconUrl(role) {
  const firstSegment = String(role ?? '').split('/')[0];
  const key = normKey(firstSegment.replaceAll('_', ' '));
  const upperAliases = { tank: 'Tank', healer: 'Healer', melee: 'Melee', caster: 'Caster', dps: 'DPS' };
  const icon = ROLE_BY_KEY.get(key) || ROLE_BY_KEY.get(normKey(upperAliases[key] || ''));
  return wowIconUrl(icon || FALLBACK_ICON);
}

function buffIdOf(buffIdOrName) {
  const key = normKey(buffIdOrName);
  if (!key) return null;
  if (Object.hasOwn(BUFF_ICONS, key)) return key;
  return BUFF_NAME_TO_ID[key] || null;
}

export function getBuffIconUrl(buffIdOrName) {
  const id = buffIdOf(buffIdOrName);
  return wowIconUrl(id ? BUFF_ICONS[id] : FALLBACK_ICON);
}

export function getBuffClass(buffIdOrName) {
  const id = buffIdOf(buffIdOrName);
  return id ? BUFF_CLASS[id] || null : null;
}

export function getSpecIconUrl(specLabel, className) {
  const spec = String(specLabel ?? '').trim();
  const cls = String(className ?? '').trim();
  const candidates = [spec, `${spec} ${cls}`.trim(), `${cls} ${spec}`.trim(), cls];
  for (const candidate of candidates) {
    const icon = SPEC_BY_KEY.get(normKey(candidate));
    if (icon) return wowIconUrl(icon);
  }
  return wowIconUrl(FALLBACK_ICON);
}

export function getSpellIconUrl(spellName) {
  const key = normKey(spellName);
  const icon = SPELL_BY_KEY.get(key) || SPELL_BY_KEY.get(key.replace(/!+$/, ''));
  return wowIconUrl(icon || FALLBACK_ICON);
}

function guideKeyOf(sectionId) {
  const raw = String(sectionId ?? '').trim().toLowerCase();
  if (!raw) return '';
  return raw.replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function getGuideIconUrl(sectionId) {
  const direct = GUIDE_BY_KEY.get(normKey(sectionId)) || GUIDE_BY_KEY.get(guideKeyOf(sectionId));
  return wowIconUrl(direct || FALLBACK_ICON);
}

export function wowIconImg(url, alt, size = 18, extraClass = '') {
  const px = Math.max(1, Math.round(Number(size) || 18));
  const src = url ? String(url) : wowIconUrl(FALLBACK_ICON);
  const cls = extraClass ? `wow-icon ${String(extraClass).trim()}` : 'wow-icon';
  const fallback = wowIconUrl(FALLBACK_ICON);
  return `<img class="${escapeHtmlImpl(cls)}" src="${escapeHtmlImpl(src)}" alt="${escapeHtmlImpl(alt ?? '')}" width="${px}" height="${px}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${fallback}'" />`;
}

export function classChipHtml(name, className, { link = true, size = 15 } = {}) {
  const display = typeof name === 'string' ? name : String(name?.name ?? '');
  const label = display.trim();
  if (!label) return '';
  const player = typeof name === 'object' && name !== null ? name : { name: label };
  const slug = getPlayerSlugImpl(player);
  const clsSlug = getClassSlug(className) || 'unknown';
  const inner = `${wowIconImg(getClassIconUrl(className), '', size)}<span>${escapeHtmlImpl(label)}</span>`;
  const chipClass = `wow-player-chip wow-cls-${clsSlug}`;
  if (!link) return `<span class="${chipClass}">${inner}</span>`;
  const href = `/${escapeHtmlImpl(slug)}`;
  return `<a class="${chipClass}" href="${href}" data-route="${href}">${inner}</a>`;
}

function escapeRegExpLiteral(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function playerNameEntries(playerClassMap) {
  const raw = playerClassMap instanceof Map ? [...playerClassMap.entries()] : Object.entries(playerClassMap || {});
  return raw
    .filter(([name]) => String(name ?? '').trim())
    .sort((a, b) => String(b[0]).length - String(a[0]).length);
}

export function linkifyPlayerNamesHtml(text, playerClassMap) {
  const escaped = escapeHtmlImpl(text ?? '');
  const entries = playerNameEntries(playerClassMap);
  if (entries.length === 0) return escaped;
  const byEscaped = new Map(entries.map(([name, cls]) => {
    const clean = String(name).trim();
    return [escapeHtmlImpl(clean), { name: clean, cls }];
  }));
  const pattern = entries.map(([name]) => escapeRegExpLiteral(escapeHtmlImpl(String(name).trim()))).join('|');
  return escaped.replace(new RegExp(`\\b(?:${pattern})\\b`, 'g'), (match) => {
    const entry = byEscaped.get(match);
    return entry ? classChipHtml(entry.name, entry.cls, { link: true, size: 14 }) : match;
  });
}

export function roleChipHtml(role, { size = 15 } = {}) {
  const label = String(role ?? '').trim();
  if (!label) return '';
  const inner = `${wowIconImg(getRoleIconUrl(label), '', size)}<span>${escapeHtmlImpl(label)}</span>`;
  return `<span class="wow-role-chip">${inner}</span>`;
}


