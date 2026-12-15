/**
 * Boss-agnostic v2 schema validator, normalizer, and XSS sanitizer.
 * Handles 1280x720 screenshot annotation bounds, finite values, unique IDs,
 * and strict HTML/script neutralization.
 */

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

export const CATEGORY_TOKENS = {
  danger: {
    id: 'danger',
    label: 'Frontal / Lethal',
    color: '#ff3b3b',
    softBg: 'rgba(255, 59, 59, 0.16)',
    headerWash: 'rgba(255, 59, 59, 0.16)',
    tagColor: '#ff6b6b',
    border: 'rgba(255, 59, 59, 0.68)',
    hatchId: 'hatch-danger',
  },
  adds: {
    id: 'adds',
    label: 'Adds / Spread',
    color: '#10e89b',
    softBg: 'rgba(16, 232, 155, 0.14)',
    headerWash: 'rgba(16, 232, 155, 0.14)',
    tagColor: '#34f5b0',
    border: 'rgba(16, 232, 155, 0.65)',
  },
  dispel: {
    id: 'dispel',
    label: 'Dispel / CC',
    color: '#d946ef',
    softBg: 'rgba(217, 70, 239, 0.16)',
    headerWash: 'rgba(217, 70, 239, 0.16)',
    tagColor: '#f0abfc',
    border: 'rgba(217, 70, 239, 0.68)',
  },
  bomb: {
    id: 'bomb',
    label: 'Blast / Run Out',
    color: '#00d4ff',
    softBg: 'rgba(0, 212, 255, 0.15)',
    headerWash: 'rgba(0, 212, 255, 0.15)',
    tagColor: '#7ce8ff',
    border: 'rgba(0, 212, 255, 0.68)',
  },
  passive: {
    id: 'passive',
    label: 'Cleave / Aura',
    color: '#ffb81c',
    softBg: 'rgba(255, 184, 28, 0.15)',
    headerWash: 'rgba(255, 184, 28, 0.15)',
    tagColor: '#ffd966',
    border: 'rgba(255, 184, 28, 0.65)',
  },
};

const VALID_CATEGORIES = new Set(Object.keys(CATEGORY_TOKENS));
const VALID_TONES = new Set(['neutral', 'gold', 'crimson']);

export const SEMANTIC_TAG_KINDS = {
  'role-danger': { id: 'role-danger', label: 'Frontal / Wipe' },
  'school-nature': { id: 'school-nature', label: 'Nature Dmg' },
  'school-magic': { id: 'school-magic', label: 'Magic Dispel' },
  'school-shadow': { id: 'school-shadow', label: 'Shadow Dmg' },
  'school-frost': { id: 'school-frost', label: 'Frost Dmg' },
  'school-fire': { id: 'school-fire', label: 'Fire Dmg' },
  'school-arcane': { id: 'school-arcane', label: 'Arcane Dmg' },
  'school-physical': { id: 'school-physical', label: 'Physical Dmg' },
  curse: { id: 'curse', label: 'Curse' },
  poison: { id: 'poison', label: 'Poison' },
  disease: { id: 'disease', label: 'Disease' },
  adds: { id: 'adds', label: 'Adds' },
  timing: { id: 'timing', label: 'Timing / Range' },
  hotfix: { id: 'hotfix', label: 'Hotfix' },
};

export const WOW_CLASSES = new Set([
  'warrior',
  'paladin',
  'hunter',
  'rogue',
  'priest',
  'shaman',
  'mage',
  'warlock',
  'druid',
  'all',
]);

export const SEMANTIC_LEGEND_ITEMS = [
  { kind: 'role-danger', label: 'Frontal / Wipe' },
  { kind: 'school-nature', label: 'Nature Dmg' },
  { kind: 'school-magic', label: 'Magic Dispel' },
  { kind: 'adds', label: 'Adds' },
  { kind: 'class-utility', label: 'Class Utility' },
  { kind: 'epic', label: 'Epic Loot' },
];

const VALID_TAG_KINDS = new Set(Object.keys(SEMANTIC_TAG_KINDS));
const VALID_LOOT_BADGE_TONES = new Set(['gold', 'epic', 'neutral']);

function sanitizeTagKind(kind, fallback = 'timing') {
  const clean = sanitizeText(kind, 24, fallback).toLowerCase();
  return VALID_TAG_KINDS.has(clean) ? clean : fallback;
}

function sanitizeWowClass(cls, fallback = 'all') {
  const clean = sanitizeText(cls, 16, fallback).toLowerCase();
  return WOW_CLASSES.has(clean) ? clean : fallback;
}

function sanitizeClassTags(rawList, maxItems = 6) {
  return sanitizeArray(rawList)
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      cls: sanitizeWowClass(item.cls, 'all'),
      text: sanitizeText(item.text, 64, ''),
    }))
    .filter((item) => item.text)
    .slice(0, maxItems);
}

export function getCategoryToken(category) {
  return CATEGORY_TOKENS[category] || CATEGORY_TOKENS.danger;
}

export function sanitizeText(value, maxLen = 240, fallback = '') {
  if (value === null || value === undefined) return fallback;
  let str = String(value);
  str = str.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  str = str.replace(/<[^>]*>/g, '');
  str = str.replace(/on\w+\s*=/gi, '');
  str = str.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\u2014/g, '-').trim();
  if (!str) return fallback;
  if (str.length > maxLen) {
    return `${str.slice(0, maxLen - 3).trimEnd()}...`;
  }
  return str;
}

function clampNum(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function normalizeCoordX(val, fallback, normalized = false) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  const px = normalized ? num * STAGE_WIDTH : num;
  return Math.min(STAGE_WIDTH, Math.max(0, Math.round(px)));
}

function normalizeCoordY(val, fallback, normalized = false) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  const px = normalized ? num * STAGE_HEIGHT : num;
  return Math.min(STAGE_HEIGHT, Math.max(0, Math.round(px)));
}

function sanitizePoint(pt, fallback = { x: 640, y: 360 }, normalized = false) {
  if (!pt || typeof pt !== 'object') return { ...fallback };
  return {
    x: normalizeCoordX(pt.x, fallback.x, normalized),
    y: normalizeCoordY(pt.y, fallback.y, normalized),
  };
}

function sanitizeRect(rect, fallback = { x: 0, y: 0, w: 200, h: 80 }, normalized = false) {
  if (!rect || typeof rect !== 'object') return { ...fallback };
  const rawW = normalized ? Number(rect.w) * STAGE_WIDTH : rect.w;
  const rawH = normalized ? Number(rect.h) * STAGE_HEIGHT : rect.h;
  const w = Math.round(clampNum(rawW, 16, STAGE_WIDTH, fallback.w));
  const h = Math.round(clampNum(rawH, 16, STAGE_HEIGHT, fallback.h));
  const rawX = normalized ? Number(rect.x) * STAGE_WIDTH : rect.x;
  const rawY = normalized ? Number(rect.y) * STAGE_HEIGHT : rect.y;
  const maxX = Math.max(0, STAGE_WIDTH - w);
  const maxY = Math.max(0, STAGE_HEIGHT - h);
  const x = Math.round(clampNum(rawX, 0, maxX, Math.min(fallback.x, maxX)));
  const y = Math.round(clampNum(rawY, 0, maxY, Math.min(fallback.y, maxY)));
  return { x, y, w, h };
}

function dedupeId(rawId, seen, prefix, idx) {
  const base =
    sanitizeText(rawId, 64, `${prefix}-${idx + 1}`)
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || `${prefix}-${idx + 1}`;
  let candidate = base;
  let suffix = 2;
  while (seen.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  seen.add(candidate);
  return candidate;
}

function sanitizeArray(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter((item) => item !== null && item !== undefined);
}

function sanitizeDoLines(rawLines, rawText, joinedMaxLen = 360) {
  const lines = Array.isArray(rawLines)
    ? sanitizeArray(rawLines)
        .map((line) => sanitizeText(line, 220, ''))
        .filter(Boolean)
        .slice(0, 4)
    : (rawText === null || rawText === undefined ? '' : String(rawText))
        .split(/\r?\n/)
        .map((line) => sanitizeText(line, 220, ''))
        .filter(Boolean)
        .slice(0, 4);

  const rawProvided =
    rawText !== null && rawText !== undefined && String(rawText).trim()
      ? String(rawText).replace(/\r?\n/g, ' ')
      : '';
  const text = sanitizeText(rawProvided || lines.join(' '), joinedMaxLen, '');
  return { lines, text };
}

function sanitizeCategory(cat, fallback = 'danger') {
  const clean = sanitizeText(cat, 24, fallback).toLowerCase();
  return VALID_CATEGORIES.has(clean) ? clean : fallback;
}

export function sanitizeAssetPath(rawPath, fallback = '') {
  const clean = sanitizeText(rawPath, 240, fallback);
  if (!clean) return fallback;
  if (/^(javascript|data|vbscript):/i.test(clean)) return fallback;
  if (/^[a-z][a-z0-9+.-]*:/i.test(clean) || clean.startsWith('//')) return fallback;
  if (clean.includes('..') || !/^(?:\/hyjal\/)?assets\/[a-z0-9_./-]+$/i.test(clean)) return fallback;
  return clean;
}

function sanitizeAnnotations(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const norm = Boolean(src.normalized);
  const spotlightMask = src.spotlightMask === undefined ? true : Boolean(src.spotlightMask);

  const cones = sanitizeArray(src.cones)
    .filter((c) => typeof c === 'object')
    .map((c) => ({
      category: sanitizeCategory(c.category, 'danger'),
      origin: sanitizePoint(c.origin, { x: 640, y: 360 }, norm),
      left: sanitizePoint(c.left, { x: 520, y: 120 }, norm),
      right: sanitizePoint(c.right, { x: 760, y: 120 }, norm),
    }));

  const ellipses = sanitizeArray(src.ellipses)
    .filter((e) => typeof e === 'object')
    .map((e) => ({
      category: sanitizeCategory(e.category, 'danger'),
      cx: normalizeCoordX(e.cx, 640, norm),
      cy: normalizeCoordY(e.cy, 360, norm),
      rx: clampNum(norm ? Number(e.rx) * STAGE_WIDTH : e.rx, 4, 640, 80),
      ry: clampNum(norm ? Number(e.ry) * STAGE_HEIGHT : e.ry, 4, 360, 50),
      dashed: Boolean(e.dashed),
    }));

  const circles = sanitizeArray(src.circles)
    .filter((c) => typeof c === 'object')
    .map((c) => ({
      category: sanitizeCategory(c.category, 'bomb'),
      cx: normalizeCoordX(c.cx, 640, norm),
      cy: normalizeCoordY(c.cy, 360, norm),
      r: clampNum(norm ? Number(c.r) * STAGE_WIDTH : c.r, 4, 360, 60),
      dashed: Boolean(c.dashed),
    }));

  const arrows = sanitizeArray(src.arrows)
    .filter((a) => typeof a === 'object')
    .map((a) => ({
      category: sanitizeCategory(a.category, 'adds'),
      from: sanitizePoint(a.from, { x: 500, y: 360 }, norm),
      to: sanitizePoint(a.to, { x: 780, y: 360 }, norm),
      curve: a.curve && typeof a.curve === 'object' ? sanitizePoint(a.curve, { x: 640, y: 300 }, norm) : null,
      dashed: Boolean(a.dashed),
    }));

  const pills = sanitizeArray(src.pills)
    .filter((p) => typeof p === 'object')
    .map((p) => {
      const multiArrows = sanitizeArray(p.arrowsTo)
        .filter((pt) => pt && typeof pt === 'object')
        .map((pt) => sanitizePoint(pt, { x: 640, y: 360 }, norm));
      return {
        category: sanitizeCategory(p.category, 'danger'),
        x: normalizeCoordX(p.x, 300, norm),
        y: normalizeCoordY(p.y, 180, norm),
        title: sanitizeText(p.title, 72, 'CALLOUT'),
        sub: sanitizeText(p.sub, 84, ''),
        arrowTo:
          p.arrowTo && typeof p.arrowTo === 'object'
            ? sanitizePoint(p.arrowTo, { x: 640, y: 360 }, norm)
            : null,
        arrowsTo: multiArrows,
      };
    })
    .filter((p) => p.title);

  const badges = sanitizeArray(src.badges)
    .filter((b) => typeof b === 'object')
    .map((b) => ({
      category: sanitizeCategory(b.category, 'danger'),
      x: normalizeCoordX(b.x, 640, norm),
      y: normalizeCoordY(b.y, 360, norm),
      text: sanitizeText(b.text, 24, 'PIN'),
    }))
    .filter((b) => b.text);

  const loupes = sanitizeArray(src.loupes)
    .filter((l) => typeof l === 'object')
    .map((l) => ({
      category: sanitizeCategory(l.category, 'danger'),
      label: sanitizeText(l.label, 64, 'ZOOM'),
      src: sanitizeRect(l.src, { x: 600, y: 200, w: 220, h: 68 }, norm),
      dest: sanitizeRect(l.dest, { x: 55, y: 120, w: 380, h: 118 }, norm),
    }));

  return { spotlightMask, cones, ellipses, circles, arrows, pills, badges, loupes };
}

export function validateAndSanitizeBoss(rawConfig) {
  const errors = [];
  if (!rawConfig || typeof rawConfig !== 'object') {
    return { valid: false, errors: ['Config must be a non-null object.'], data: null };
  }

  const id = sanitizeText(rawConfig.id, 64, 'encounter');
  const name = sanitizeText(rawConfig.name, 120, 'Unnamed Encounter');
  if (!rawConfig.name || !sanitizeText(rawConfig.name, 120, '')) {
    errors.push('Encounter name is required.');
  }

  const rawWipe = rawConfig.wipeRule && typeof rawConfig.wipeRule === 'object' ? rawConfig.wipeRule : {};
  const rawHero = rawConfig.heroMap && typeof rawConfig.heroMap === 'object' ? rawConfig.heroMap : {};
  const rawShowcase = rawConfig.showcase && typeof rawConfig.showcase === 'object' ? rawConfig.showcase : {};

  const abilitySeen = new Set();
  const abilities = sanitizeArray(rawConfig.abilities)
    .filter((a) => typeof a === 'object')
    .map((a, i) => {
      const cat = sanitizeCategory(a.category, 'danger');
      const shot = a.screenshot && typeof a.screenshot === 'object' ? a.screenshot : {};
      const stats = sanitizeArray(a.stats).map((s) => sanitizeText(s, 48)).filter(Boolean).slice(0, 5);
      const rawTags = sanitizeArray(a.tags)
        .filter((t) => t && typeof t === 'object')
        .map((t) => ({
          text: sanitizeText(t.text, 48, ''),
          kind: sanitizeTagKind(t.kind, 'timing'),
        }))
        .filter((t) => t.text)
        .slice(0, 6);
      const tags = rawTags.length > 0 ? rawTags : stats.map((s) => ({ text: s, kind: 'timing' }));
      const doSanitized = sanitizeDoLines(a.doLines, a.do, 360);
      const cgRaw = a.comboGroup && typeof a.comboGroup === 'object' ? a.comboGroup : null;
      const sharedDoSanitized = cgRaw
        ? sanitizeDoLines(cgRaw.sharedDoLines, cgRaw.sharedDo, 400)
        : null;

      return {
        id: dedupeId(a.id, abilitySeen, 'ability', i),
        name: sanitizeText(a.name, 160, `Ability ${i + 1}`),
        category: cat,
        categoryLabel: sanitizeText(a.categoryLabel, 40, ''),
        icon: sanitizeAssetPath(a.icon, ''),
        stats,
        tags,
        classTags: sanitizeClassTags(a.classTags, 4),
        see: sanitizeText(a.see, 360, ''),
        do: doSanitized.text,
        doLines: doSanitized.lines,
        wide: Boolean(a.wide),
        tier: sanitizeText(a.tier, 24, a.wide ? 'passive' : 'core').toLowerCase(),
        comboGroup: cgRaw
          ? {
              id: sanitizeText(cgRaw.id, 48, 'wipe-combo'),
              badge: sanitizeText(cgRaw.badge, 64, '#1 WIPE COMBO · STEP 1 -> STEP 2'),
              title: sanitizeText(cgRaw.title, 120, ''),
              transition: sanitizeText(cgRaw.transition, 40, 'THEN ->'),
              sharedDo: sharedDoSanitized.text,
              sharedDoLines: sharedDoSanitized.lines,
              classTags: sanitizeClassTags(cgRaw.classTags, 4),
              stepLabel: sanitizeText(cgRaw.stepLabel, 32, ''),
            }
          : null,
        screenshot: {
          image: sanitizeAssetPath(shot.image, ''),
          alt: sanitizeText(shot.alt, 160, sanitizeText(a.name, 120, `Ability ${i + 1} screenshot`)),
          caption: sanitizeText(shot.caption, 180, ''),
          annotations: sanitizeAnnotations(shot.annotations),
        },
      };
    });

  const fightLoop = sanitizeArray(rawConfig.fightLoop)
    .filter((step) => typeof step === 'object')
    .map((step, i) => ({
      step: clampNum(step.step, 1, 12, i + 1),
      category: sanitizeCategory(step.category, 'danger'),
      title: sanitizeText(step.title, 64, `Step ${i + 1}`),
      detail: sanitizeText(step.detail, 240, ''),
    }));

  const roleSeen = new Set();
  const roles = sanitizeArray(rawConfig.roles)
    .filter((r) => typeof r === 'object')
    .map((r, i) => ({
      id: dedupeId(r.id, roleSeen, 'role', i),
      title: sanitizeText(r.title, 48, `Role ${i + 1}`),
      badge: sanitizeText(r.badge, 32, ''),
      icon: sanitizeAssetPath(r.icon, ''),
      bullets: sanitizeArray(r.bullets)
        .map((b) => {
          if (typeof b === 'string') {
            const clean = sanitizeText(b, 280);
            if (!clean) return null;
            const spaceIdx = clean.indexOf(' ');
            return spaceIdx > 0
              ? { lead: clean.slice(0, spaceIdx), text: clean.slice(spaceIdx + 1) }
              : { lead: clean, text: '' };
          }
          if (b && typeof b === 'object') {
            const lead = sanitizeText(b.lead, 48);
            const text = sanitizeText(b.text, 280);
            return lead || text ? { lead, text } : null;
          }
          return null;
        })
        .filter(Boolean)
        .slice(0, 4),
      classTags: sanitizeClassTags(r.classTags, 6),
    }));

  const rawPrepLoot = rawConfig.prepLoot && typeof rawConfig.prepLoot === 'object' ? rawConfig.prepLoot : {};
  const loot = sanitizeArray(rawPrepLoot.loot)
    .map((item) => {
      if (typeof item === 'string') {
        const text = sanitizeText(item, 320, '');
        return text ? { badge: '', badgeTone: 'epic', text } : null;
      }
      if (item && typeof item === 'object') {
        const text = sanitizeText(item.text, 320, '');
        if (!text) return null;
        const rawBadgeTone = sanitizeText(item.badgeTone, 16, 'epic').toLowerCase();
        return {
          badge: sanitizeText(item.badge, 32, ''),
          badgeTone: VALID_LOOT_BADGE_TONES.has(rawBadgeTone) ? rawBadgeTone : 'epic',
          text,
        };
      }
      return null;
    })
    .filter(Boolean);

  return {
    valid: errors.length === 0,
    errors,
    data: {
      id,
      name,
      wing: sanitizeText(rawConfig.wing, 48, ''),
      order: Math.round(clampNum(rawConfig.order, 1, 13, 1)),
      eyebrow: sanitizeText(rawConfig.eyebrow, 160, '20-MAN RAID ENCOUNTER GUIDE'),
      subtitle: sanitizeText(rawConfig.subtitle, 220, ''),
      pullRules: sanitizeArray(rawConfig.pullRules)
        .map((rule) => sanitizeText(rule, 160, ''))
        .filter(Boolean)
        .slice(0, 3),
      statPills: sanitizeArray(rawConfig.statPills)
        .filter((p) => typeof p === 'object')
        .map((p) => {
          const rawTone = sanitizeText(p.tone, 16, 'neutral').toLowerCase();
          return {
            label: sanitizeText(p.label, 32, ''),
            value: sanitizeText(p.value, 84, ''),
            tone: VALID_TONES.has(rawTone) ? rawTone : 'neutral',
          };
        })
        .filter((p) => p.label || p.value),
      wipeRule: {
        badge: sanitizeText(rawWipe.badge, 40, '#1 WIPE RULE'),
        title: sanitizeText(rawWipe.title, 120, ''),
        detail: sanitizeText(rawWipe.detail, 360, ''),
      },
      showcase: {
        image: sanitizeAssetPath(rawShowcase.image, ''),
        alt: sanitizeText(rawShowcase.alt, 160, `${name} encounter visual`),
        caption: sanitizeText(rawShowcase.caption, 96, name),
      },
      heroMap: {
        title: sanitizeText(rawHero.title, 96, 'Arena Positioning'),
        subtitle: sanitizeText(rawHero.subtitle, 240, ''),
        image: sanitizeAssetPath(rawHero.image, ''),
        alt: sanitizeText(rawHero.alt, 160, 'Encounter positioning screenshot'),
        annotations: sanitizeAnnotations(rawHero.annotations),
        legend: sanitizeArray(rawHero.legend)
          .filter((item) => typeof item === 'object')
          .map((item, idx) => ({
            number: clampNum(item.number, 1, 12, idx + 1),
            category: sanitizeCategory(item.category, 'danger'),
            title: sanitizeText(item.title, 64, ''),
            detail: sanitizeText(item.detail, 240, ''),
          }))
          .filter((item) => item.title),
      },
      fightLoopTitle: sanitizeText(rawConfig.fightLoopTitle, 120, 'How the Fight Loops'),
      fightLoop,
      abilities,
      roles,
      prepLoot: {
        prep: sanitizeArray(rawPrepLoot.prep).map((s) => sanitizeText(s, 320)).filter(Boolean),
        prepClassTags: sanitizeClassTags(rawPrepLoot.prepClassTags, 8),
        loot,
        lootNote: sanitizeText(rawPrepLoot.lootNote, 240, ''),
        footer: sanitizeText(rawPrepLoot.footer, 160, ''),
      },
    },
  };
}
