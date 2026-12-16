import { playerSlug } from '/src/scoring.mjs';

export const MATRIX_SLOTS = [
  { key: 'NECK', label: 'Neck' },
  { key: 'BACK', label: 'Back' },
  { key: 'CHEST', label: 'Chest' },
  { key: 'WRIST', label: 'Wrist' },
  { key: 'HANDS', label: 'Hands' },
  { key: 'LEGS', label: 'Legs' },
  { key: 'FEET', label: 'Feet' },
  { key: 'MAIN_HAND', label: 'MH' },
  { key: 'OFF_HAND', label: 'OH' },
  { key: 'RANGED', label: 'Ranged' },
];

export const LIGHT_CLASS_COLORS = {
  Warrior: 'var(--class-warrior, #7C2D12)',
  Paladin: 'var(--class-paladin, #BE185D)',
  Hunter: 'var(--class-hunter, #15803D)',
  Rogue: 'var(--class-rogue, #A16207)',
  Priest: 'var(--class-priest, #334155)',
  Shaman: 'var(--class-shaman, #1D4ED8)',
  Mage: 'var(--class-mage, #0369A1)',
  Warlock: 'var(--class-warlock, #6D28D9)',
  Druid: 'var(--class-druid, #C2410C)',
};

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function safeArmoryUrl(url) {
  if (typeof url !== 'string') return '#';
  const trimmed = url.trim();
  if (
    !trimmed.startsWith('https://foreverarmoury.com/') &&
    !trimmed.startsWith('https://armorywowforever.com/')
  ) {
    return '#';
  }
  return trimmed;
}

export function getPlayerSlug(player) {
  return player?.slug || playerSlug(player?.name || '');
}

export function getPlayerClassColor(player) {
  if (player?.className && LIGHT_CLASS_COLORS[player.className]) {
    return LIGHT_CLASS_COLORS[player.className];
  }
  const color = player?.classColor;
  return typeof color === 'string' && /^#[0-9a-f]{3,6}$/i.test(color.trim()) ? color.trim() : '#334155';
}

export function renderPlayerProfileLink(player, extraClass = '') {
  const slug = getPlayerSlug(player);
  const href = `/${encodeURIComponent(slug)}`;
  const cls = extraClass ? `player-name player-profile-link ${extraClass}` : 'player-name player-profile-link';
  return `<a class="${cls}" href="${escapeHtml(href)}" data-route="/${escapeHtml(slug)}" style="color:${escapeHtml(
    getPlayerClassColor(player)
  )}">${escapeHtml(player.name)}</a>`;
}

export function formatDate(iso) {
  if (!iso) return 'Unknown';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatNum(n, decimals = 1) {
  if (!Number.isFinite(n)) return '0';
  return Number(n).toFixed(decimals);
}

export function formatInt(n) {
  if (!Number.isFinite(n)) return '0';
  return Math.round(n).toLocaleString();
}

export function getScoreBarColor(score) {
  if (score === null || score === undefined) return '#94A3B8';
  if (score >= 75) return '#DC2626';
  if (score >= 40) return '#D97706';
  return '#16A34A';
}

const VERDICT_CLASS_MAP = {
  OK: 'verdict-ok',
  UPGRADEABLE: 'verdict-upgradeable',
  MISSING: 'verdict-missing',
  NON_COMBAT: 'verdict-bad',
  WRONG_ROLE: 'verdict-bad',
  VERIFY: 'verdict-verify',
};

export function verdictClass(verdict) {
  return VERDICT_CLASS_MAP[verdict] || 'verdict-na';
}

const BADGE_CLASS_MAP = {
  VERIFY: 'badge-verify',
  SPEC_MISMATCH: 'badge-spec',
  LOW_ILVL_GEAR: 'badge-lowilvl',
};

export function renderBadges(player) {
  if (!player.badges || player.badges.length === 0) return '';
  return `<div class="badge-row">${player.badges
    .map((b) => `<span class="badge ${BADGE_CLASS_MAP[b.code] || 'badge-dual'}" title="${escapeHtml(b.detail)}">${escapeHtml(b.label)}</span>`)
    .join('')}</div>`;
}

export function buildReminderText(player) {
  if (player.status !== 'OK') {
    return `${player.name} (${player.className}, L${player.level}) — Armory blocked (HTTP 403). Please verify enchants in-game.`;
  }
  if (player.shoppingList.length === 0) {
    return `${player.name} — All audited affordable raid enchant slots are covered!`;
  }
  const items = player.shoppingList.map((s) => `${s.label} [${s.slots.join(', ')}]`).join('; ');
  return `@${player.name} (${player.roleLabel}) — Missing Score ${player.missingScore}/100 (${player.missingQty} missing, ${player.upgradeQty} upgradeable). Shopping list: ${items}`;
}

export async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    const orig = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = orig;
    }, 1500);
  } catch {
    btn.textContent = 'Copy Failed';
  }
}

export function formatSurvParts(surv) {
  if (!surv) return [];
  const parts = [];
  if (surv.defense > 0) parts.push(`+${formatInt(surv.defense)} Def`);
  if (surv.hp > 0) parts.push(`+${formatInt(surv.hp)} HP (${surv.stamina} Stam)`);
  if (surv.armor > 0) parts.push(`+${formatInt(surv.armor)} Armor`);
  if (surv.mana > 0) parts.push(`+${formatInt(surv.mana)} Mana (${surv.intellect} Int)`);
  if (surv.spirit > 0) parts.push(`+${formatInt(surv.spirit)} Spi`);
  if (surv.minorSpeed > 0) parts.push(surv.minorSpeed > 1 ? `${surv.minorSpeed}x Speed` : '+8% Speed');
  return parts;
}

export function survEquals(a, b) {
  if (!a || !b) return false;
  return (
    a.stamina === b.stamina &&
    a.armor === b.armor &&
    a.defense === b.defense &&
    a.intellect === b.intellect &&
    a.spirit === b.spirit &&
    a.minorSpeed === b.minorSpeed
  );
}

export function renderShoppingListHtml(shoppingList, emptyText = 'No affordable enchants needed.') {
  if (!shoppingList || shoppingList.length === 0) {
    return `<p class="section-sub">${escapeHtml(emptyText)}</p>`;
  }
  return `<ul class="shopping-list">${shoppingList
    .map(
      (item) => `
      <li class="shopping-item">
        <div class="shopping-title">${escapeHtml(item.label)}</div>
        <div class="shopping-meta">Slots: ${escapeHtml(item.slots.join(', '))} &middot; ${escapeHtml(item.effect)}</div>
        <div class="shopping-meta">${escapeHtml(item.source)}</div>
      </li>
    `
    )
    .join('')}</ul>`;
}

export function updateSortHeadersForTable(tableSelector, sortKey, sortDir) {
  const buttons = document.querySelectorAll(`${tableSelector} thead .sort-btn`);
  for (const btn of buttons) {
    const th = btn.closest('th');
    if (!th) continue;
    th.setAttribute('aria-sort', btn.dataset.sort === sortKey ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
  }
}
