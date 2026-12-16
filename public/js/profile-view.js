import { renderCoverageDonutSvg, renderPlayerComparisonSvg } from '/src/infographics.mjs';
import { renderProfilePrepSections, wireProfilePrepEvents } from './profile-prep-view.js';
import {
  escapeHtml,
  safeArmoryUrl,
  getPlayerSlug,
  getPlayerClassColor,
  formatDate,
  formatNum,
  formatInt,
  verdictClass,
  renderBadges,
  buildReminderText,
  copyText,
  formatSurvParts,
  survEquals,
  renderShoppingListHtml,
} from './dom-helpers.js';

function getAdjacentPlayers(players, slug) {
  const idx = players.findIndex((p) => getPlayerSlug(p) === slug);
  if (players.length <= 1 || idx === -1) return { prevPlayer: null, nextPlayer: null };
  return {
    prevPlayer: players[(idx - 1 + players.length) % players.length],
    nextPlayer: players[(idx + 1) % players.length],
  };
}

function buildProfileTopbar(player, slug, prevPlayer, nextPlayer) {
  const prevSlug = prevPlayer ? getPlayerSlug(prevPlayer) : '';
  const nextSlug = nextPlayer ? getPlayerSlug(nextPlayer) : '';
  return `
    <div class="profile-topbar">
      <div class="profile-nav-left">
        <a class="btn btn-subtle" href="/roster" data-route="/roster">&larr; Back to Roster</a>
        ${prevPlayer ? `<a class="btn btn-subtle" href="/${escapeHtml(prevSlug)}" data-route="/${escapeHtml(prevSlug)}">&larr; ${escapeHtml(prevPlayer.name)}</a>` : ''}
        ${nextPlayer ? `<a class="btn btn-subtle" href="/${escapeHtml(nextSlug)}" data-route="/${escapeHtml(nextSlug)}">${escapeHtml(nextPlayer.name)} &rarr;</a>` : ''}
      </div>
      <div class="profile-nav-right">
        <button type="button" class="btn btn-subtle copy-profile-link-btn" data-slug="${escapeHtml(slug)}">Copy Profile Link</button>
        <a class="btn btn-primary" href="${escapeHtml(safeArmoryUrl(player.armoryUrl))}" target="_blank" rel="noopener noreferrer">Forever Armoury &nearr;</a>
      </div>
    </div>
  `;
}

function buildHeroWidgets(player, applicableSlots, isVerify) {
  const tankParseHtml = player.tankAvg != null
    ? `<div class="parse-stat"><span class="parse-label">Tank Avg</span><span class="parse-value">${escapeHtml(player.tankAvg)}</span></div>`
    : '';
  return `
    <div class="profile-hero-widgets">
      <div class="profile-donut-box">
        <div class="kpi-label">Slot Coverage</div>
        ${renderCoverageDonutSvg({
          covered: isVerify ? 0 : player.equippedValidQty,
          missing: isVerify ? 0 : player.missingQty,
          upgradeable: isVerify ? 0 : player.upgradeQty,
          total: isVerify ? 0 : applicableSlots.length,
          size: 112,
        })}
      </div>
      <div class="profile-parses-box">
        <div class="kpi-label">Last 20-Man Hyjal Raid Parses</div>
        <div class="profile-parses-grid">
          <div class="parse-stat"><span class="parse-label">Log Avg</span><span class="parse-value">${player.logAvg ?? '&mdash;'}</span></div>
          <div class="parse-stat"><span class="parse-label">Bandalar 3:56</span><span class="parse-value">${player.bandalar ?? '&mdash;'}</span></div>
          <div class="parse-stat"><span class="parse-label">Old Gloomlurker 6:52</span><span class="parse-value">${player.oldGloor ?? '&mdash;'}</span></div>
          ${tankParseHtml}
        </div>
      </div>
    </div>
  `;
}

function buildProfileHero(player, applicableSlots, isVerify) {
  return `
    <section class="profile-hero-card">
      <div class="profile-hero-main">
        <div>
          <div class="profile-eyebrow">Suppressed Guild &middot; Level ${escapeHtml(player.level)} ${escapeHtml(player.className)} &middot; ${escapeHtml(player.roleLabel)}</div>
          <h2 class="profile-player-name" style="color:${escapeHtml(getPlayerClassColor(player))}">${escapeHtml(player.name)}</h2>
          <div class="profile-meta-line">
            Spec: <strong>${escapeHtml(player.specLabel)}</strong> &middot;
            Guild: <strong>${escapeHtml(player.guild || 'Suppressed')}</strong> &middot;
            Last Login: <strong>${escapeHtml(formatDate(player.lastLogin))}</strong>
          </div>
          <div class="profile-meta-line">
            Avg iLvl: <strong>${player.averageIlvl ?? '&mdash;'}</strong> &middot;
            GearScore: <strong>${player.gearscore ?? '&mdash;'}</strong> &middot;
            Weapon Group: <strong>${escapeHtml(player.weaponGroup)}</strong>
          </div>
          ${renderBadges(player)}
        </div>
        ${buildHeroWidgets(player, applicableSlots, isVerify)}
      </div>
    </section>
  `;
}

function buildThroughputKpiCard(imp, isTank, isHeal, unit) {
  if (isTank || !imp) {
    return '<article class="kpi-card"><div class="kpi-label">DPS / HPS Recoverable</div><div class="kpi-value kpi-value-sm">0 DPS (Mitigation)</div><div class="kpi-sub">Tank survivability &amp; threat mitigation slots only</div></article>';
  }
  const cheapVal = isHeal ? imp.cheap.hpsMid : imp.cheap.dpsMid;
  const bisVal = isHeal ? imp.bis.hpsMid : imp.bis.dpsMid;
  const fightCheap = isHeal ? imp.fightExtraHealCheapMid : imp.fightExtraDmgCheapMid;
  const fightBis = isHeal ? imp.fightExtraHealBisMid : imp.fightExtraDmgBisMid;
  const fightUnit = isHeal ? 'eHeal' : 'dmg';
  const main = `<span class="${isHeal ? 'impact-hps' : 'impact-dps'}">+${formatNum(cheapVal, 2)} ${unit}</span> <span class="kpi-muted">Cheap</span> vs +${formatNum(bisVal, 2)} ${unit} <span class="kpi-muted">BiS</span>`;
  const sub = `+${formatInt(fightCheap)} Cheap / +${formatInt(fightBis)} BiS ${fightUnit} over 10m 48s fight`;
  return `<article class="kpi-card"><div class="kpi-label">DPS / HPS Recoverable</div><div class="kpi-value kpi-value-sm">${main}</div><div class="kpi-sub">${sub}</div></article>`;
}

function buildSurvKpiCard(imp) {
  const zero = { stamina: 0, hp: 0, armor: 0, defense: 0, intellect: 0, mana: 0, spirit: 0, minorSpeed: 0 };
  const cheapSurv = imp?.cheap?.surv || zero;
  const bisSurv = imp?.bis?.surv || cheapSurv;
  const main = `+${formatInt(cheapSurv.armor)} Armor &middot; +${formatInt(cheapSurv.hp)} HP (+${formatInt(cheapSurv.stamina)} Stam)`;
  const bisDiff = !survEquals(cheapSurv, bisSurv) ? ` &middot; BiS: ${escapeHtml(formatSurvParts(bisSurv).join(' · ') || '0')}` : '';
  const sub = `+${formatInt(cheapSurv.mana)} Mana (+${formatInt(cheapSurv.intellect)} Int) &middot; +${formatInt(cheapSurv.spirit)} Spirit &middot; +${formatInt(cheapSurv.defense)} Def &middot; ${formatInt(cheapSurv.minorSpeed)} Minor Speed${bisDiff}`;
  return `<article class="kpi-card"><div class="kpi-label">Survivability &amp; Mana Lost</div><div class="kpi-value kpi-value-sm">${main}</div><div class="kpi-sub">${sub}</div></article>`;
}

function buildProfileKpis(player, imp, applicableSlots, isVerify, isTank, isHeal, unit) {
  const scoreMain = isVerify ? 'VERIFY (403)' : `${player.missingScore.toFixed(1)} / 100`;
  const scoreSub = isVerify
    ? 'Armory endpoint blocked; verify in-game'
    : `${player.equippedValidQty}/${applicableSlots.length} covered &middot; ${player.missingQty} missing &middot; ${player.upgradeQty} upgrades`;

  const goldMain = imp ? `<span class="impact-ok">~${formatNum(imp.cheap.goldMid, 1)}g</span> <span class="kpi-muted">Cheap</span> vs ~${formatNum(imp.bis.goldMid, 1)}g <span class="kpi-muted">BiS</span>` : '0g';
  const goldSub = imp
    ? `Cheap [${formatNum(imp.cheap.goldLow, 0)}&ndash;${formatNum(imp.cheap.goldHigh, 0)}g] &middot; BiS [${formatNum(imp.bis.goldLow, 0)}&ndash;${formatNum(imp.bis.goldHigh, 0)}g] &middot; Save ~${formatNum(imp.deltaGoldMid, 1)}g`
    : 'No missing slots';

  return `
    <section class="kpi-grid profile-kpi-grid" aria-label="Player Enchant Summary">
      <article class="kpi-card"><div class="kpi-label">Enchant Score</div><div class="kpi-value">${scoreMain}</div><div class="kpi-sub">${scoreSub}</div></article>
      ${buildThroughputKpiCard(imp, isTank, isHeal, unit)}
      ${buildSurvKpiCard(imp)}
      <article class="kpi-card"><div class="kpi-label">Estimated Gold Cost</div><div class="kpi-value kpi-value-sm">${goldMain}</div><div class="kpi-sub">${goldSub}</div></article>
    </section>
  `;
}

function formatSlotTier(tierData, fallbackText, isTank, isHeal, unit) {
  if (!tierData) return `<span style="color:var(--text-muted)">${fallbackText}</span>`;
  const tagHtml = tierData.tag ? ` <span class="badge badge-spec">${escapeHtml(tierData.tag)}</span>` : '';
  const gainHtml = isTank
    ? '<span class="badge badge-mitigation">Mitigation</span>'
    : `<span class="${isHeal ? 'impact-hps' : 'impact-dps'}">+${formatNum(isHeal ? tierData.hpsMid : tierData.dpsMid, 2)} ${unit}</span>`;
  return `
    <div><strong>${escapeHtml(tierData.enchantName)}</strong>${tagHtml}</div>
    <div class="profile-slot-sub">${escapeHtml(tierData.statGain)}</div>
    <div class="profile-slot-metrics">${gainHtml} &middot; <strong>~${formatNum(tierData.goldMid, 0)}g</strong> <span style="color:var(--text-muted)">[${formatNum(tierData.goldLow, 0)}&ndash;${formatNum(tierData.goldHigh, 0)}g]</span></div>
  `;
}

function buildProfileSlotRow(s, impSlot, isTank, isHeal, unit) {
  const itemDisplay = s.itemName
    ? `<strong>${escapeHtml(s.itemName)}</strong>${s.itemIlvl ? ` <span style="color:var(--text-muted)">(iLvl ${escapeHtml(s.itemIlvl)})</span>` : ''}`
    : '<span style="color:var(--text-muted)">Empty</span>';
  const currentDisplay = s.currentEnchant ? escapeHtml(s.currentEnchant) : '<span style="color:var(--text-muted)">None</span>';
  const socketNote = s.socketBonus ? `<div class="socket-note">Coating (${escapeHtml(s.socketBonus)}) ignored</div>` : '';

  let cheapHtml = '<span style="color:var(--text-muted)">&mdash;</span>';
  let bisHtml = '<span style="color:var(--text-muted)">&mdash;</span>';
  if (impSlot) {
    cheapHtml = formatSlotTier(impSlot.cheap, '&mdash;', isTank, isHeal, unit);
    bisHtml = formatSlotTier(impSlot.bis, '&mdash;', isTank, isHeal, unit);
  } else if (s.verdict === 'OK') {
    cheapHtml = '<span style="color:var(--ok-text);font-weight:600">Covered (0g)</span>';
    bisHtml = '<span style="color:var(--ok-text);font-weight:600">Covered</span>';
  }

  return `
    <tr>
      <td><strong>${escapeHtml(s.slotLabel)}</strong><div style="font-size:11.5px;color:var(--text-muted)">${s.applicable ? `${s.weight} pts` : 'N/A'}</div></td>
      <td>${itemDisplay}</td>
      <td>${currentDisplay}${socketNote}</td>
      <td><span class="verdict-badge ${verdictClass(s.verdict)}" title="${escapeHtml(s.reason)}">${escapeHtml(s.verdict)}</span></td>
      <td>${cheapHtml}</td>
      <td>${bisHtml}</td>
    </tr>
  `;
}

function talentMatchTone(ta) {
  if (!ta || ta.status === 'UNVERIFIED') return 'is-unverified';
  if (ta.matchPct >= 90) return 'is-optimal';
  if (ta.matchPct >= 75) return 'is-minor';
  return 'is-respec';
}

function formatRotationList(value) {
  if (Array.isArray(value)) return value.map((v) => escapeHtml(String(v))).join(' · ');
  return value ? escapeHtml(String(value)) : '';
}

function missingTalentsChipsHtml(ta) {
  const missing = ta.missingTalents || [];
  if (missing.length === 0) return '<span class="section-sub">No missing meta talents.</span>';
  return missing.map((m) => {
    const critNote = m.critical ? ' · Critical' : '';
    const label = `${m.name} ${m.playerRank}/${m.metaRank}${critNote}`;
    return `<span class="talent-chip${m.critical ? ' is-critical' : ''}" title="${escapeHtml(label)}">${escapeHtml(label)}</span>`;
  }).join('');
}

function rotationRowsHtml(rot) {
  const opener = formatRotationList(rot.opener);
  const priority = formatRotationList(rot.priority);
  const cooldowns = formatRotationList(rot.cooldowns);
  const notes = rot.notes ? escapeHtml(String(rot.notes)) : '';
  let html = '';
  if (opener) html += `<div class="talent-rotation-row"><strong>Opener:</strong> ${opener}</div>`;
  if (priority) html += `<div class="talent-rotation-row"><strong>Priority:</strong> ${priority}</div>`;
  if (cooldowns) html += `<div class="talent-rotation-row"><strong>Cooldowns:</strong> ${cooldowns}</div>`;
  if (notes) html += `<div class="talent-rotation-row"><strong>Notes:</strong> ${notes}</div>`;
  return html;
}

function rotationSectionHtml(ta) {
  const rot = ta.rotation;
  const isObjRot = Boolean(rot && typeof rot === 'object' && !Array.isArray(rot));
  const rows = isObjRot ? rotationRowsHtml(rot) : (rot ? formatRotationList(rot) : '');
  const courseUrl = isObjRot ? rot.courseUrl : null;
  const courseHtml = courseUrl
    ? `<div class="talent-rotation-row"><a href="${escapeHtml(courseUrl)}" target="_blank" rel="noopener noreferrer">TalentsForever class rotation course</a></div>`
    : '';
  const body = rows || '<span class="section-sub">Rotation guide unavailable for this spec.</span>';
  return `<div class="talent-rotation"><h4>Raid Rotation &amp; Priority</h4>${body}${courseHtml}</div>`;
}

function bossKillCountsOf(player) {
  const bk = player.bossKills;
  const hyjalMap = bk?.hyjal?.bosses;
  let hyjalCount = Number(bk?.hyjal?.clearedCount);
  if (!Number.isFinite(hyjalCount) && hyjalMap && typeof hyjalMap === 'object') {
    hyjalCount = Object.values(hyjalMap).filter((b) => b?.killed).length;
  }
  const barrowCount = Number(bk?.barrowDeeps?.clearedCount);
  return {
    hyjal: Number.isFinite(hyjalCount) ? hyjalCount : null,
    barrow: Number.isFinite(barrowCount) ? barrowCount : null,
  };
}

function bossKillsBadgeHtml(player) {
  const counts = bossKillCountsOf(player);
  const hyjalText = counts.hyjal === null ? '—/13' : `${counts.hyjal}/13`;
  const barrowText = counts.barrow === null ? '—/8' : `${counts.barrow}/8`;
  return `<span class="boss-kill-badge">Hyjal Summit: ${escapeHtml(hyjalText)} &middot; Barrow Deeps: ${escapeHtml(barrowText)}</span>`;
}

function buildTalentAuditCard(player) {
  const ta = player.talentAudit;
  if (!ta) return '';
  const matchText = ta.status === 'UNVERIFIED' ? 'Unverified' : `${ta.matchPct}%`;
  const metaLink = ta.metaUrl
    ? `<a href="${escapeHtml(ta.metaUrl)}" target="_blank" rel="noopener noreferrer">Open Meta Build on TalentsForever</a>`
    : '<span class="section-sub">Meta build unavailable</span>';
  const offSpecHtml = ta.offSpec
    ? `<div class="talent-offspec">Off-spec: <strong>${escapeHtml(ta.offSpec.primaryTree || 'Unknown')}</strong> (${escapeHtml(ta.offSpec.split || '')})</div>`
    : '';
  return `
    <section class="viz-card profile-talent-card" aria-label="Spec, Talents vs Top Meta and Raid Rotation">
      <div class="viz-card-head">
        <div>
          <h2 class="viz-card-title">Spec, Talents vs. Top Meta &amp; Raid Rotation</h2>
          <p class="viz-card-sub">Live split ${escapeHtml(ta.playerSplit || '')} (${escapeHtml(ta.playerTotalPoints ?? 0)} pts) vs. Top PvE Meta split ${escapeHtml(ta.metaSplit || '')} (${escapeHtml(ta.metaTotalPoints ?? 0)} pts) &middot; ${escapeHtml(ta.specLabel || '')}</p>
        </div>
        <span class="talent-match-badge ${talentMatchTone(ta)}">${escapeHtml(matchText)}</span>
      </div>
      <div class="talent-meta-line">${metaLink} ${bossKillsBadgeHtml(player)}</div>
      ${offSpecHtml}
      <div class="talent-missing">
        <h4>Missing / Diff Talents</h4>
        <div class="talent-missing-chips">${missingTalentsChipsHtml(ta)}</div>
      </div>
      ${rotationSectionHtml(ta)}
    </section>
  `;
}

export function renderProfilePage(state, player) {
  const panel = document.getElementById('panel-profile');
  const slug = getPlayerSlug(player);
  const { prevPlayer, nextPlayer } = getAdjacentPlayers(state.audit.players || [], slug);

  const imp = player.impact;
  const isVerify = player.status !== 'OK';
  const applicableSlots = (player.slots || []).filter((s) => s.applicable);
  const impBySlot = new Map((imp?.slotBreakdown || []).map((s) => [s.slot, s]));
  const isHeal = imp?.primaryMetric === 'HPS';
  const isTank = imp?.primaryMetric === 'MITIGATION';
  const unit = isHeal ? 'eHPS' : 'DPS';

  const slotRowsHtml = isVerify
    ? `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px;">Armory returned HTTP 403 anti-bot gate for ${escapeHtml(player.name)}. Verify enchants in-game.</td></tr>`
    : (player.slots || []).map((s) => buildProfileSlotRow(s, impBySlot.get(s.slot), isTank, isHeal, unit)).join('');

  panel.innerHTML = `
    ${buildProfileTopbar(player, slug, prevPlayer, nextPlayer)}
    ${buildProfileHero(player, applicableSlots, isVerify)}
    ${buildProfileKpis(player, imp, applicableSlots, isVerify, isTank, isHeal, unit)}
    ${buildTalentAuditCard(player)}
    <section class="viz-card profile-comparison-card" aria-label="Cheap Minimum vs Most Expensive BiS Comparison">
      <div class="viz-card-head">
        <div>
          <h2 class="viz-card-title">Cheap Minimum vs. Most Expensive BiS</h2>
          <p class="viz-card-sub">Per-player throughput &amp; gold cost comparison across missing / upgradeable slots</p>
        </div>
      </div>
      <div class="viz-body">${renderPlayerComparisonSvg(player)}</div>
    </section>
    <div class="profile-content-grid">
      <div class="detail-panel profile-slots-panel">
        <h3>
          <span>Slot-by-Slot Gear &amp; Enchant Audit</span>
          <span class="section-sub">Weighted Penalty: ${escapeHtml(player.weightedMissingPoints ?? 0)} / ${escapeHtml(player.totalApplicableWeight ?? 0)} pts</span>
        </h3>
        <div class="table-scroll">
          <table class="audit-table profile-slot-table">
            <thead><tr><th scope="col">Slot</th><th scope="col">Equipped Item</th><th scope="col">Current Enchant</th><th scope="col">Verdict</th><th scope="col">Cheap Minimum</th><th scope="col">Most Expensive BiS</th></tr></thead>
            <tbody>${slotRowsHtml}</tbody>
          </table>
        </div>
      </div>
      <div class="detail-panel profile-shopping-panel">
        <h3>
          <span>Grouped Shopping List</span>
          <button type="button" class="btn btn-primary btn-sm copy-reminder-btn" data-player="${escapeHtml(player.name)}">Copy Whisper / Discord Reminder</button>
        </h3>
        ${renderShoppingListHtml(player.shoppingList, 'All applicable raid enchant slots are covered!')}
      </div>
    </div>
    ${renderProfilePrepSections(player, slug)}
  `;
}

export function wireProfileEvents(state) {
  wireProfilePrepEvents();
  const profilePanel = document.getElementById('panel-profile');
  profilePanel.addEventListener('click', (e) => {
    const copyLinkBtn = e.target.closest('.copy-profile-link-btn');
    if (copyLinkBtn) {
      copyText(`${window.location.origin}/${copyLinkBtn.dataset.slug}`, copyLinkBtn);
      return;
    }
    const copyReminderBtn = e.target.closest('.copy-reminder-btn');
    if (copyReminderBtn) {
      const player = state.audit.players.find((p) => p.name === copyReminderBtn.dataset.player);
      if (player) copyText(buildReminderText(player), copyReminderBtn);
    }
  });
}
