import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUFF_CLASS,
  BUFF_ICONS,
  CLASS_META,
  FALLBACK_ICON,
  GUIDE_ICONS,
  ROLE_ICONS,
  SPEC_ICONS,
  SPELL_ICONS,
  WOW_ICON_BASE,
  classChipHtml,
  getBuffClass,
  getBuffIconUrl,
  getClassIconUrl,
  getClassSlug,
  getGuideIconUrl,
  getRoleIconUrl,
  getSpecIconUrl,
  getSpellIconUrl,
  linkifyPlayerNamesHtml,
  roleChipHtml,
  wowIconImg,
  wowIconUrl,
} from '../public/js/wow-visuals.js';
import { GUILD_GUIDELINES, RAID_BUFF_DEFINITIONS, RECRUITMENT_PRIORITIES } from '../src/raid-comp.mjs';

const FALLBACK_URL = `${WOW_ICON_BASE}${FALLBACK_ICON}.jpg`;
const CLASSES = ['Warrior', 'Paladin', 'Hunter', 'Rogue', 'Priest', 'Shaman', 'Mage', 'Warlock', 'Druid'];

describe('CLASS_META & class helpers', () => {
  it('covers all 9 WoW Classic classes with slug, icon and label', () => {
    assert.deepEqual(Object.keys(CLASS_META).sort(), [...CLASSES].sort());
    for (const cls of CLASSES) {
      const meta = CLASS_META[cls];
      assert.equal(meta.label, cls, cls);
      assert.equal(meta.slug, cls.toLowerCase(), cls);
      assert.equal(meta.icon, `classicon_${cls.toLowerCase()}`, cls);
    }
  });

  it('resolves slugs and class icons case-insensitively', () => {
    for (const cls of CLASSES) {
      assert.equal(getClassSlug(cls), cls.toLowerCase(), cls);
      assert.equal(getClassSlug(cls.toUpperCase()), cls.toLowerCase(), cls);
      assert.equal(getClassIconUrl(cls), `${WOW_ICON_BASE}classicon_${cls.toLowerCase()}.jpg`, cls);
    }
    assert.equal(getClassSlug('warrior'), 'warrior');
  });

  it('falls back for unknown or null classes', () => {
    assert.equal(getClassIconUrl('Death Knight'), FALLBACK_URL);
    assert.equal(getClassIconUrl(null), FALLBACK_URL);
    assert.equal(getClassIconUrl(undefined), FALLBACK_URL);
    assert.equal(getClassSlug(null), '');
    assert.equal(getClassSlug(''), '');
  });
});

describe('wowIconUrl', () => {
  it('builds medium icon URLs and falls back when empty', () => {
    assert.equal(wowIconUrl('inv_shield_06'), `${WOW_ICON_BASE}inv_shield_06.jpg`);
    assert.equal(wowIconUrl('inv_shield_06.jpg'), `${WOW_ICON_BASE}inv_shield_06.jpg`);
    assert.equal(wowIconUrl(FALLBACK_ICON), FALLBACK_URL);
    assert.equal(wowIconUrl(null), FALLBACK_URL);
    assert.equal(wowIconUrl(''), FALLBACK_URL);
    assert.equal(wowIconUrl(undefined), FALLBACK_URL);
  });
});

describe('ROLE_ICONS & getRoleIconUrl', () => {
  it('maps Tank, Healer, Melee DPS and Ranged DPS', () => {
    assert.equal(ROLE_ICONS.Tank, 'inv_shield_06');
    assert.equal(ROLE_ICONS.Healer, 'spell_holy_flashheal');
    assert.equal(ROLE_ICONS['Melee DPS'], 'inv_sword_04');
    assert.equal(ROLE_ICONS.Melee, 'inv_sword_04');
    assert.equal(ROLE_ICONS['Ranged DPS'], 'spell_fire_flamebolt');
    assert.equal(ROLE_ICONS.Ranged, 'spell_fire_flamebolt');
    assert.equal(ROLE_ICONS.Caster, 'spell_fire_flamebolt');
    assert.equal(ROLE_ICONS.DPS, 'ability_dualwield');
  });

  it('resolves role icons by label and alias, with fallback', () => {
    assert.ok(getRoleIconUrl('Tank').endsWith('inv_shield_06.jpg'));
    assert.ok(getRoleIconUrl('Healer').endsWith('spell_holy_flashheal.jpg'));
    assert.ok(getRoleIconUrl('Melee DPS').endsWith('inv_sword_04.jpg'));
    assert.ok(getRoleIconUrl('Ranged DPS').endsWith('spell_fire_flamebolt.jpg'));
    assert.ok(getRoleIconUrl('Caster').endsWith('spell_fire_flamebolt.jpg'));
    assert.ok(getRoleIconUrl('DPS').endsWith('ability_dualwield.jpg'));
    assert.equal(getRoleIconUrl('Support'), FALLBACK_URL);
    assert.equal(getRoleIconUrl(null), FALLBACK_URL);
  });

  it('resolves underscore/uppercase and slash role keys from audit.json', () => {
    assert.equal(getRoleIconUrl('MELEE_DPS'), `${WOW_ICON_BASE}inv_sword_04.jpg`);
    assert.equal(getRoleIconUrl('CASTER_DPS'), `${WOW_ICON_BASE}spell_fire_flamebolt.jpg`);
    assert.equal(getRoleIconUrl('RANGED_DPS'), `${WOW_ICON_BASE}spell_fire_flamebolt.jpg`);
    assert.equal(getRoleIconUrl('HUNTER'), `${WOW_ICON_BASE}inv_weapon_bow_07.jpg`);
    assert.equal(getRoleIconUrl('TANK'), `${WOW_ICON_BASE}inv_shield_06.jpg`);
    assert.equal(getRoleIconUrl('HEALER'), `${WOW_ICON_BASE}spell_holy_flashheal.jpg`);
    assert.equal(getRoleIconUrl('DPS'), `${WOW_ICON_BASE}ability_dualwield.jpg`);
    assert.equal(getRoleIconUrl('DPS / Tank'), `${WOW_ICON_BASE}ability_dualwield.jpg`);
    for (const role of ['MELEE_DPS', 'CASTER_DPS', 'RANGED_DPS', 'HUNTER', 'TANK', 'HEALER', 'DPS', 'DPS / Tank']) {
      assert.notEqual(getRoleIconUrl(role), FALLBACK_URL, role);
    }
  });
});

describe('BUFF_ICONS & BUFF_CLASS', () => {
  it('covers every raid buff ID from src/raid-comp.mjs', () => {
    assert.equal(RAID_BUFF_DEFINITIONS.length, 15);
    for (const def of RAID_BUFF_DEFINITIONS) {
      assert.ok(BUFF_ICONS[def.id], def.id);
      assert.ok(BUFF_CLASS[def.id], def.id);
      assert.ok(CLASSES.includes(BUFF_CLASS[def.id]), def.id);
      assert.equal(getBuffIconUrl(def.id), `${WOW_ICON_BASE}${BUFF_ICONS[def.id]}.jpg`, def.id);
      assert.equal(getBuffClass(def.id), BUFF_CLASS[def.id], def.id);
    }
  });

  it('uses the specified primary provider class per buff', () => {
    const expected = {
      'blessing-of-kings': 'Paladin', 'windfury-totem': 'Shaman', 'mana-spring-totem': 'Shaman', 'mana-tide-totem': 'Shaman',
      'mark-of-the-wild': 'Druid', 'crit-aura': 'Druid',
      'power-word-fortitude-spirit': 'Priest', 'vampiric-embrace': 'Priest', 'arcane-intellect': 'Mage',
      'curse-of-elements': 'Warlock', 'trueshot-aura': 'Hunter', 'battle-shout': 'Warrior',
      'faerie-fire': 'Druid', 'sanctity-aura': 'Paladin',
    };
    for (const [id, cls] of Object.entries(expected)) assert.equal(BUFF_CLASS[id], cls, id);
  });

  it('resolves buffs by display name and alias, with fallback', () => {
    assert.ok(getBuffIconUrl('Blessing of Kings').includes('spell_magic_greaterblessingofkings'));
    assert.ok(getBuffIconUrl('Windfury Totem').includes('spell_nature_windfury'));
    assert.ok(getBuffIconUrl('Mana Spring Totem').includes('spell_nature_manaregentotem'));
    assert.equal(BUFF_ICONS['mana-tide-totem'], 'spell_frost_summonwaterelemental');
    assert.ok(getBuffIconUrl('Mana Tide Totem').includes('spell_frost_summonwaterelemental'));
    assert.equal(getBuffClass('Mana Tide Totem'), 'Shaman');
    assert.equal(BUFF_ICONS['sanctity-aura'], 'spell_holy_auraoflight');
    assert.ok(getBuffIconUrl('Sanctity Aura').includes('spell_holy_auraoflight'));
    assert.equal(getBuffClass('Moonkin Aura'), 'Druid');
    assert.equal(getBuffClass('Leader of the Pack'), 'Druid');
    assert.equal(getBuffClass('3% Crit Aura'), 'Druid');
    assert.ok(getBuffIconUrl('crit-aura').includes('spell_nature_unyeildingstamina'));
    assert.ok(getBuffIconUrl('vampiric-embrace').includes('spell_shadow_blackplague'));
    assert.equal(getBuffClass('Vampiric Embrace'), 'Priest');
    assert.equal(getBuffClass('Sanctity Aura'), 'Paladin');
    assert.equal(getBuffClass('Retribution Aura'), 'Paladin');
    assert.equal(getBuffClass('Trueshot Aura'), 'Hunter');
    assert.equal(getBuffIconUrl('Not A Buff'), FALLBACK_URL);
    assert.equal(getBuffIconUrl(null), FALLBACK_URL);
    assert.equal(getBuffClass('Not A Buff'), null);
    assert.equal(getBuffClass(null), null);
  });

  it('rejects removed WoW Forever buffs (regression)', () => {
    for (const gone of ['leader-of-the-pack', 'moonkin-aura', 'shadow-weaving-vampiric-embrace', 'bloodlust-heroism', 'improved-sanctity-aura']) {
      assert.ok(!BUFF_ICONS[gone], gone);
      assert.ok(!BUFF_CLASS[gone], gone);
    }
    for (const gone of ['Blessing of Salvation', 'Bloodlust', 'Heroism', 'Curse of Shadow', 'Improved Sanctity Aura', 'Shadow Weaving']) {
      assert.equal(getBuffIconUrl(gone), FALLBACK_URL, gone);
      assert.equal(getBuffClass(gone), null, gone);
    }
    assert.ok(BUFF_ICONS['crit-aura'] && BUFF_ICONS['vampiric-embrace'] && BUFF_ICONS['sanctity-aura']);
  });
});

describe('SPEC_ICONS & getSpecIconUrl', () => {
  it('resolves every recruitment priority spec to a real icon', () => {
    for (const rec of RECRUITMENT_PRIORITIES) {
      const url = getSpecIconUrl(rec.spec, rec.className);
      assert.notEqual(url, FALLBACK_URL, rec.spec);
      assert.ok(url.startsWith(WOW_ICON_BASE), rec.spec);
    }
  });

  it('matches the specified spec icons', () => {
    const cases = [
      ['Retribution Paladin', 'Paladin', 'spell_holy_auraoflight'],
      ['Protection Paladin', 'Paladin', 'spell_holy_devotionaura'],
      ['Holy Paladin', 'Paladin', 'spell_holy_holybolt'],
      ['Warlock', 'Warlock', 'spell_shadow_deathcoil'],
      ['Shadow Priest', 'Priest', 'spell_shadow_shadowwordpain'],
      ['Holy Priest', 'Priest', 'spell_holy_guardianspirit'],
      ['Hunter', 'Hunter', 'ability_hunter_swiftstrike'],
      ['Marksmanship Hunter', 'Hunter', 'ability_trueshot'],
      ['Enhancement Shaman', 'Shaman', 'spell_nature_lightningshield'],
      ['Elemental Shaman', 'Shaman', 'spell_nature_lightning'],
      ['Restoration Shaman', 'Shaman', 'spell_nature_magicimmunity'],
      ['Balance Druid', 'Druid', 'spell_nature_starfall'],
      ['Feral Druid', 'Druid', 'ability_druid_catform'],
      ['Feral / Balance Druid', 'Druid', 'ability_druid_catform'],
      ['Guardian Druid', 'Druid', 'ability_racial_bearform'],
      ['Restoration Druid', 'Druid', 'spell_nature_healingtouch'],
      ['Arcane Mage', 'Mage', 'spell_holy_magicalsentry'],
      ['Subtlety Rogue', 'Rogue', 'ability_stealth'],
      ['Combat Rogue', 'Rogue', 'ability_backstab'],
      ['Fury Warrior', 'Warrior', 'ability_warrior_innerrage'],
      ['Protection Warrior', 'Warrior', 'ability_warrior_defensivestance'],
    ];
    for (const [spec, cls, icon] of cases) assert.equal(getSpecIconUrl(spec, cls), `${WOW_ICON_BASE}${icon}.jpg`, spec);
    assert.ok(Object.keys(SPEC_ICONS).length >= 19);
  });

  it('composes bare spec plus class and falls back when unknown', () => {
    assert.ok(getSpecIconUrl('Protection', 'Warrior').endsWith('ability_warrior_defensivestance.jpg'));
    assert.ok(getSpecIconUrl('Protection', 'Paladin').endsWith('spell_holy_devotionaura.jpg'));
    assert.equal(getSpecIconUrl('Bogus Spec', 'Warrior'), FALLBACK_URL);
    assert.equal(getSpecIconUrl(null, null), FALLBACK_URL);
  });
});

describe('SPELL_ICONS & getSpellIconUrl', () => {
  it('maps lethal abilities and top casts from raid analysis', () => {
    const cases = [
      ['Malady', 'spell_shadow_plaguecloud'], ['Haunt', 'spell_shadow_possession'],
      ['Shrouding Bolt', 'spell_shadow_shadowbolt'], ['Tortured Mind', 'spell_shadow_mindtwisting'],
      ['Fractured Soul', 'spell_shadow_soulgem'], ['Spore Explosion', 'spell_nature_abolishmagic'],
      ['Mycosis', 'spell_nature_corrosivebreath'], ['Rotting Breath', 'spell_shadow_plaguecloud'],
      ['Putrid Strike', 'ability_gouge'], ['Boulder Toss', 'inv_stone_10'],
      ["Heaven's Wrath", 'spell_nature_callstorm'], ['Melee', 'ability_meleedamage'],
      ['Arcane Missiles', 'spell_nature_starfall'], ['Arcane Blast', 'spell_arcane_blast'],
      ['Fire Blast', 'spell_fire_fireball'], ['Pyroblast', 'spell_fire_fireball02'],
      ['Stormstrike', 'ability_shaman_stormstrike'], ['Maelstrom Ready!', 'spell_shaman_maelstromweapon'],
      ['Mind Flay', 'spell_shadow_siphonmana'], ['Mind Blast', 'spell_shadow_unholyfrenzy'],
      ['Auto Shot', 'ability_whirlwind'], ['Aimed Shot', 'inv_spear_07'],
      ['Judgement', 'spell_holy_righteousfury'], ['Corruption', 'spell_shadow_abominationexplosion'],
      ['Hellfire', 'spell_fire_incinerate'], ['Wrack', 'spell_shadow_shadowbolt'],
    ];
    for (const [spell, icon] of cases) {
      assert.equal(SPELL_ICONS[spell], icon, spell);
      assert.equal(getSpellIconUrl(spell), `${WOW_ICON_BASE}${icon}.jpg`, spell);
    }
    assert.ok(Object.keys(SPELL_ICONS).length >= 70);
  });

  it('is case-insensitive and falls back for unknown spells', () => {
    assert.equal(getSpellIconUrl('mind flay'), getSpellIconUrl('Mind Flay'));
    assert.equal(getSpellIconUrl('Unknown Spell'), FALLBACK_URL);
    assert.equal(getSpellIconUrl(null), FALLBACK_URL);
    assert.equal(getSpellIconUrl(''), FALLBACK_URL);
  });
});

describe('GUIDE_ICONS & getGuideIconUrl', () => {
  it('covers every guild guideline section', () => {
    for (const section of GUILD_GUIDELINES.sections) {
      assert.notEqual(getGuideIconUrl(section.id), FALLBACK_URL, section.id);
    }
    assert.equal(GUIDE_ICONS['raid-prep-enchants'], 'inv_enchant_formulagood_01');
    assert.equal(GUIDE_ICONS['spec-talent-rotation'], 'ability_marksmanship');
    assert.equal(GUIDE_ICONS['mechanics-team-first'], 'inv_shield_06');
    assert.equal(GUIDE_ICONS['loot-dispute-process'], 'inv_misc_coin_02');
    assert.equal(GUIDE_ICONS['week-1-2-mindset'], 'spell_holy_championsbond');
    assert.equal(GUIDE_ICONS['mechanics-comms-addons'], 'inv_shield_06');
    assert.equal(GUIDE_ICONS['attendance-team-first'], 'inv_misc_pocketwatch_01');
    assert.equal(GUIDE_ICONS['who-to-whisper'], 'inv_crown_01');
    assert.ok(getGuideIconUrl('mechanics-comms-addons').includes('inv_shield_06'));
    assert.ok(getGuideIconUrl('attendance-team-first').includes('inv_misc_pocketwatch_01'));
    assert.ok(getGuideIconUrl('who-to-whisper').includes('inv_crown_01'));
  });

  it('accepts section titles and falls back when unknown', () => {
    assert.ok(getGuideIconUrl('Raid Prep & Enchants').includes('inv_enchant_formulagood_01'));
    assert.equal(getGuideIconUrl('nope'), FALLBACK_URL);
    assert.equal(getGuideIconUrl(null), FALLBACK_URL);
  });
});

describe('wowIconImg', () => {
  it('renders a lazy icon img with crisp class, size and onerror fallback', () => {
    const html = wowIconImg(`${WOW_ICON_BASE}inv_shield_06.jpg`, 'Tank shield', 22);
    assert.ok(html.startsWith('<img '));
    assert.ok(html.includes('class="wow-icon"'));
    assert.ok(html.includes(`src="${WOW_ICON_BASE}inv_shield_06.jpg"`));
    assert.ok(html.includes('alt="Tank shield"'));
    assert.ok(html.includes('width="22"'));
    assert.ok(html.includes('height="22"'));
    assert.ok(html.includes('loading="lazy"'));
    assert.ok(html.includes('decoding="async"'));
    assert.ok(html.includes(`onerror="this.onerror=null;this.src='${FALLBACK_URL}'"`));
    assert.ok(html.includes('inv_misc_questionmark.jpg'));
  });

  it('adds extra classes, defaults size and falls back on empty url', () => {
    const html = wowIconImg('', '', 18, 'wow-icon-lg');
    assert.ok(html.includes('class="wow-icon wow-icon-lg"'));
    assert.ok(html.includes(`src="${FALLBACK_URL}"`));
    assert.ok(wowIconImg(null, '').includes('width="18"'));
  });

  it('escapes XSS in url, alt and extra class', () => {
    const html = wowIconImg('https://x.test/a.jpg" onerror="alert(1)', '"><script>alert(1)</script>', 18, 'x" onclick="evil()');
    assert.ok(!html.includes('<script>'));
    assert.ok(!html.includes('onclick="evil()'));
    assert.ok(html.includes('&lt;script&gt;'));
    assert.ok(html.includes('&quot;'));
  });
});

describe('classChipHtml & roleChipHtml', () => {
  it('renders a clickable class-tinted chip with class icon and profile link', () => {
    const html = classChipHtml('Mana Check', 'Warrior');
    assert.ok(html.startsWith('<a '));
    assert.ok(html.includes('wow-player-chip wow-cls-warrior'));
    assert.ok(html.includes('href="/mana-check"'));
    assert.ok(html.includes('data-route="/mana-check"'));
    assert.ok(html.includes('classicon_warrior.jpg'));
    assert.ok(html.includes('width="15"'));
    assert.ok(html.includes('Mana Check'));
  });

  it('renders a non-link chip and folds accented names into slugs', () => {
    const chip = classChipHtml('Fällën Lëäf', 'Druid', { link: false, size: 20 });
    assert.ok(chip.startsWith('<span '));
    assert.ok(!chip.includes('href='));
    assert.ok(chip.includes('wow-cls-druid'));
    assert.ok(chip.includes('width="20"'));
    assert.ok(classChipHtml('Fällën Lëäf', 'Druid').includes('href="/fallen-leaf"'));
  });

  it('escapes XSS in player names', () => {
    const html = classChipHtml('<img src=x onerror=alert(1)>', 'Mage');
    assert.ok(!html.includes('<img src=x'));
    assert.ok(html.includes('&lt;img'));
    assert.ok(html.includes('wow-cls-mage'));
  });

  it('falls back to the question-mark icon for unknown classes and empty names', () => {
    assert.ok(classChipHtml('Somebody', 'Death Knight').includes('inv_misc_questionmark.jpg'));
    assert.equal(classChipHtml('', 'Mage'), '');
    assert.equal(classChipHtml(null, 'Mage'), '');
  });

  it('renders role chips with the role icon', () => {
    const tank = roleChipHtml('Tank');
    assert.ok(tank.includes('wow-role-chip'));
    assert.ok(tank.includes('inv_shield_06.jpg'));
    assert.ok(tank.includes('Tank'));
    assert.ok(roleChipHtml('Healer', { size: 22 }).includes('spell_holy_flashheal.jpg'));
    assert.ok(roleChipHtml('Healer', { size: 22 }).includes('width="22"'));
    assert.ok(roleChipHtml('Support').includes('inv_misc_questionmark.jpg'));
    assert.equal(roleChipHtml(''), '');
    assert.equal(roleChipHtml(null), '');
  });
});

describe('linkifyPlayerNamesHtml', () => {
  const mentorMap = new Map([
    ['Aoe Ceo', 'Druid'],
    ['Cloud Bane', 'Warlock'],
    ['Cytokine Stormz', 'Warrior'],
  ]);

  it('turns known player names into clickable class-colored chips', () => {
    const html = linkifyPlayerNamesHtml('Whisper Aoe Ceo or Cloud Bane for help', mentorMap);
    assert.ok(html.includes('href="/aoe-ceo"'), html);
    assert.ok(html.includes('data-route="/aoe-ceo"'));
    assert.ok(html.includes('wow-cls-druid'));
    assert.ok(html.includes('width="14"'));
    assert.ok(html.includes('href="/cloud-bane"'));
    assert.ok(html.includes('wow-cls-warlock'));
    assert.ok(html.startsWith('Whisper '));
    assert.ok(html.includes(' for help'));
  });

  it('accepts a plain object map and every guild guideline mentor name', () => {
    const html = linkifyPlayerNamesHtml('Cytokine Stormz leads', { 'Cytokine Stormz': 'Warrior' });
    assert.ok(html.includes('href="/cytokine-stormz"'));
    assert.ok(html.includes('wow-cls-warrior'));
    for (const section of GUILD_GUIDELINES.sections) {
      assert.ok(section.summary, section.id);
      const linked = linkifyPlayerNamesHtml(section.points.join(' '), mentorMap);
      assert.ok(typeof linked === 'string' && linked.length > 0, section.id);
    }
  });

  it('escapes HTML first and leaves unknown names and empty maps untouched', () => {
    const html = linkifyPlayerNamesHtml('Ask Aoe Ceo <script>alert(1)</script> & Unknown Hero', mentorMap);
    assert.ok(!html.includes('<script>'));
    assert.ok(html.includes('&lt;script&gt;'));
    assert.ok(html.includes('&amp; Unknown Hero'));
    assert.ok(html.includes('href="/aoe-ceo"'));
    assert.equal(linkifyPlayerNamesHtml('Plain & simple', new Map()), 'Plain &amp; simple');
    assert.equal(linkifyPlayerNamesHtml('Plain', null), 'Plain');
    assert.equal(linkifyPlayerNamesHtml('', mentorMap), '');
    assert.equal(linkifyPlayerNamesHtml(null, mentorMap), '');
  });

  it('prefers the longest matching name and links each mention once', () => {
    const html = linkifyPlayerNamesHtml('Aoe Ceo and Aoe Ceo again', new Map([['Aoe', 'Mage'], ['Aoe Ceo', 'Druid']]));
    assert.equal((html.match(/wow-player-chip/g) || []).length, 2);
    assert.ok(html.includes('wow-cls-druid'));
    assert.ok(!html.includes('wow-cls-mage'));
    assert.ok(!html.includes('<a <a'));
  });
});
