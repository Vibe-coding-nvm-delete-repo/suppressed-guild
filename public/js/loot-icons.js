const WOW_MEDIUM_ICON_BASE = 'https://wow.zamimg.com/images/wow/icons/medium/';

export const SLOT_FILTERS = [
  { key: 'HEAD', label: 'Head', icon: 'inv_helmet_03' },
  { key: 'NECK', label: 'Neck', icon: 'inv_jewelry_necklace_07' },
  { key: 'SHOULDER', label: 'Shoulder', icon: 'inv_shoulder_02' },
  { key: 'BACK', label: 'Back', icon: 'inv_misc_cape_18' },
  { key: 'CHEST', label: 'Chest', icon: 'inv_chest_plate04' },
  { key: 'WRIST', label: 'Wrist', icon: 'inv_bracer_07' },
  { key: 'HANDS', label: 'Hands', icon: 'inv_gauntlets_05' },
  { key: 'WAIST', label: 'Waist', icon: 'inv_belt_04' },
  { key: 'LEGS', label: 'Legs', icon: 'inv_pants_04' },
  { key: 'FEET', label: 'Feet', icon: 'inv_boots_05' },
  { key: 'FINGER', label: 'Ring', icon: 'inv_jewelry_ring_03' },
  { key: 'TRINKET', label: 'Trinket', icon: 'inv_jewelry_talisman_07' },
  { key: 'ONE_HAND', label: '1H/MH', icon: 'inv_sword_04' },
  { key: 'TWO_HAND', label: '2H', icon: 'inv_sword_39' },
  { key: 'OFF_HAND', label: 'Off-Hand', icon: 'inv_misc_book_09' },
  { key: 'RANGED', label: 'Ranged', icon: 'inv_weapon_bow_07' },
];

export const TYPE_FILTERS = [
  { key: 'Cloth', label: 'Cloth', icon: 'inv_chest_cloth_21' },
  { key: 'Leather', label: 'Leather', icon: 'inv_chest_leather_08' },
  { key: 'Mail', label: 'Mail', icon: 'inv_chest_chain_07' },
  { key: 'Plate', label: 'Plate', icon: 'inv_chest_plate02' },
  { key: 'Weapon', label: 'Weapon', icon: 'inv_sword_27' },
  { key: 'Jewelry', label: 'Jewelry/Trinket', icon: 'inv_jewelry_ring_23' },
  { key: 'Other', label: 'Other', icon: 'inv_misc_questionmark' },
];

export const BARROW_BOSS_IDS = new Set([
  'chillhowl', 'elder-tangleclaw', 'khalith-the-dreadspinner', 'well-of-sorrow',
  'amethrax', 'dellynar-songwood', 'ravus-and-darlissa', 'sonya-darkhallow',
]);

const BOSS_SHORT_NAMES = {
  bandalar: 'Bandalar',
  'old-gloomlurker': 'Gloomlurker',
  gharalis: 'Gharalis',
  kathris: 'Kathris',
  'ancient-of-decay': 'Ancient of Decay',
  'time-lost-battalion': 'Time-Lost',
  sylvestris: 'Sylvestris',
  anara: 'Anara',
  'elder-minderel': 'Minderel',
  'tracker-stillwind': 'Stillwind',
  'council-of-thorns': 'Council',
  nythus: 'Nythus',
  'the-wild-king': 'Wild King',
  chillhowl: 'Chillhowl',
  'elder-tangleclaw': 'Tangleclaw',
  'khalith-the-dreadspinner': 'Khalith',
  'well-of-sorrow': 'Well of Sorrow',
  amethrax: 'Amethrax',
  'dellynar-songwood': 'Dellynar',
  'ravus-and-darlissa': 'Ravus & Darlissa',
  'sonya-darkhallow': 'Sonya',
};

const ARMOR_TYPES = new Set(['Cloth', 'Leather', 'Mail', 'Plate']);
const WEAPON_SUBCLASSES = new Set([
  'Axe',
  'Bow',
  'Crossbow',
  'Dagger',
  'Fist Weapon',
  'Gun',
  'Mace',
  'Polearm',
  'Staff',
  'Sword',
  'Thrown',
  'Wand',
]);
const JEWELRY_SUBCLASSES = new Set(['Ring', 'Neck', 'Trinket']);

const SLOT_ICON_MAP = new Map(SLOT_FILTERS.map((s) => [s.key, s.icon]));
const TYPE_ICON_MAP = new Map(TYPE_FILTERS.map((t) => [t.key, t.icon]));

export function wowMediumIconUrl(iconName) {
  return `${WOW_MEDIUM_ICON_BASE}${iconName || 'inv_misc_questionmark'}.jpg`;
}

export function normalizeSlotFilterKey(slot) {
  return slot === 'MAIN_HAND' ? 'ONE_HAND' : slot || 'UNKNOWN';
}

export function getTypeFilterGroup(itemSubclass) {
  if (!itemSubclass) return 'Other';
  if (ARMOR_TYPES.has(itemSubclass)) return itemSubclass;
  if (WEAPON_SUBCLASSES.has(itemSubclass)) return 'Weapon';
  if (JEWELRY_SUBCLASSES.has(itemSubclass)) return 'Jewelry';
  return 'Other';
}

export function getSlotIconUrl(slot) {
  const key = normalizeSlotFilterKey(slot);
  return wowMediumIconUrl(SLOT_ICON_MAP.get(key) || 'inv_misc_questionmark');
}

export function getTypeIconUrl(typeKey) {
  return wowMediumIconUrl(TYPE_ICON_MAP.get(typeKey) || 'inv_misc_questionmark');
}

export function getShortBossName(boss) {
  return BOSS_SHORT_NAMES[boss?.id] || boss?.name || 'Boss';
}

const MONOGRAM_SKIP = new Set(['the', 'of', 'and']);

export function isBarrowDeepsBoss(boss) {
  return boss?.raidId === 'barrow-deeps' || BARROW_BOSS_IDS.has(boss?.id);
}

export function getBossMonogram(boss) {
  const name = typeof boss === 'string' ? boss : boss?.name || boss?.id || '?';
  const words = String(name).replace(/\(.*?\)/g, '').split(/[\s,]+/).filter((w) => w && !MONOGRAM_SKIP.has(w.toLowerCase()));
  const initials = words.slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  return initials || '?';
}

export function renderWowIconImg(iconName, alt = '', size = 18, className = 'loot-filter-icon') {
  const url = wowMediumIconUrl(iconName);
  return `<img class="${className}" src="${url}" alt="${alt}" width="${size}" height="${size}" loading="lazy" decoding="async" />`;
}
