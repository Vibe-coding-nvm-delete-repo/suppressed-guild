import { escapeHtml } from './dom-helpers.js';

let tooltipEl = null;
let dropsById = new Map();
let activeTipId = null;
let activeTarget = null;
let wired = false;

function ensureTooltipEl() {
  if (tooltipEl) return tooltipEl;
  tooltipEl = document.getElementById('loot-tooltip');
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'loot-tooltip';
    tooltipEl.className = 'loot-tooltip';
    tooltipEl.setAttribute('role', 'tooltip');
    tooltipEl.hidden = true;
    document.body.appendChild(tooltipEl);
  }
  return tooltipEl;
}

function buildTooltipStatsHtml(drop) {
  const lines = [];
  if (drop.weaponDps) {
    const spd = drop.weaponSpeed ? ` &middot; Speed ${Number(drop.weaponSpeed).toFixed(2)}` : '';
    lines.push(`${escapeHtml(drop.weaponDps)} DPS${spd}`);
  }
  for (const st of drop.keyStats || []) {
    if (drop.weaponDps && /DPS$/i.test(st)) continue;
    lines.push(escapeHtml(st));
  }
  return lines.length ? `<div class="lt-stats">${lines.map((l) => `<div>${l}</div>`).join('')}</div>` : '';
}

function buildTooltipHtml(drop) {
  const qCls = drop.quality === 'EPIC' ? 'lt-name-epic' : 'lt-name-rare';
  const sub = drop.itemSubclass ? ` &middot; ${escapeHtml(drop.itemSubclass)}` : '';
  const slotLabel = escapeHtml((drop.slot || '').replace('_', ' '));
  const ilvlStr = drop.ilvl ? `Item Level ${escapeHtml(drop.ilvl)}` : 'Item Level ?';
  const classesHtml = drop.classes?.length
    ? `<div class="lt-classes">Classes: ${escapeHtml(drop.classes.join(', '))}</div>`
    : '';
  const effectsHtml = drop.equipEffects?.length
    ? `<div class="lt-effects">${drop.equipEffects.map((ef) => `<div>${escapeHtml(ef)}</div>`).join('')}</div>`
    : '';

  return `
    <div class="lt-head">
      <img class="lt-icon" src="${escapeHtml(drop.icon || '')}" alt="" width="34" height="34" />
      <div class="lt-title-wrap">
        <div class="lt-name ${qCls}">${escapeHtml(drop.name)}</div>
        <div class="lt-meta">${ilvlStr} &middot; ${slotLabel}${sub}</div>
      </div>
    </div>
    ${buildTooltipStatsHtml(drop)}
    ${classesHtml}
    ${effectsHtml}
    <div class="lt-source">Drops from #${escapeHtml(drop.bossOrder)} ${escapeHtml(drop.bossName)} (${escapeHtml(drop.wing || '')})</div>
  `;
}

function positionTooltip(x, y) {
  const el = ensureTooltipEl();
  const pad = 12;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rect = el.getBoundingClientRect();
  let left = x + 16;
  let top = y + 16;
  if (left + rect.width + pad > vw) left = Math.max(pad, x - rect.width - 14);
  if (top + rect.height + pad > vh) top = Math.max(pad, vh - rect.height - pad);
  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
}

function showTooltipForTarget(target, clientX, clientY) {
  const id = target?.getAttribute('data-loot-tip');
  const drop = id ? dropsById.get(id) : null;
  if (!drop) return hideLootTooltip();
  const el = ensureTooltipEl();
  activeTarget = target;
  if (activeTipId !== id) {
    el.innerHTML = buildTooltipHtml(drop);
    activeTipId = id;
  }
  el.hidden = false;
  if (typeof clientX === 'number' && typeof clientY === 'number') {
    positionTooltip(clientX, clientY);
  } else {
    const r = target.getBoundingClientRect();
    positionTooltip(r.left, r.bottom);
  }
}

export function hideLootTooltip() {
  if (!tooltipEl || tooltipEl.hidden) return;
  tooltipEl.hidden = true;
  activeTipId = null;
  activeTarget = null;
}

function wireTooltipListeners() {
  if (wired) return;
  wired = true;

  document.addEventListener('mouseover', (e) => {
    const target = e.target.closest?.('[data-loot-tip]');
    if (target) showTooltipForTarget(target, e.clientX, e.clientY);
  });

  document.addEventListener('mousemove', (e) => {
    if (activeTipId && tooltipEl && !tooltipEl.hidden) positionTooltip(e.clientX, e.clientY);
  });

  document.addEventListener('mouseout', (e) => {
    const fromTip = e.target.closest?.('[data-loot-tip]');
    const toTip = e.relatedTarget?.closest?.('[data-loot-tip]');
    if (fromTip && toTip !== fromTip) hideLootTooltip();
  });

  document.addEventListener('focusin', (e) => {
    const target = e.target.closest?.('[data-loot-tip]');
    if (target) showTooltipForTarget(target);
  });

  document.addEventListener('focusout', (e) => {
    if (e.target.closest?.('[data-loot-tip]')) hideLootTooltip();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideLootTooltip();
  });
  window.addEventListener('scroll', () => {
    if (activeTarget && !activeTarget.matches(':hover') && document.activeElement !== activeTarget) {
      hideLootTooltip();
    }
  }, { passive: true });
}

export function initLootTooltip(drops) {
  dropsById = new Map((drops || []).map((d) => [String(d.id), d]));
  ensureTooltipEl();
  wireTooltipListeners();
}
