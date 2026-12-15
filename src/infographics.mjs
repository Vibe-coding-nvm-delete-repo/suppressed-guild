/**
 * Pure-ESM, zero-dependency inline SVG infographic generators for WoW Forever Raid Enchants.
 * Safe for both Node unit tests and browser ES module imports.
 */

const FONT_STACK = "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif";

const PALETTE = {
  bg: '#FFFFFF',
  track: '#F1F5F9',
  hairline: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#334155',
  textMuted: '#64748B',
  covered: '#16A34A',
  missing: '#DC2626',
  upgradeable: '#D97706',
  cheap: '#16A34A',
  bis: '#1D4ED8',
  bisExt: '#3B82F6',
};

/**
 * Escapes text for safe inclusion inside XML/SVG text nodes and attributes.
 */
export function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function toNonNeg(value, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

function formatInt(value) {
  const n = Math.round(toNonNeg(value, 0));
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatFixed(value, decimals = 1) {
  const n = toNonNeg(value, 0);
  return n.toFixed(decimals);
}

function truncateText(text, maxLen = 18) {
  const str = String(text ?? '');
  if (str.length <= maxLen) return str;
  return `${str.slice(0, Math.max(1, maxLen - 1))}\u2026`;
}

function playerSlugFallback(name) {
  return String(name ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function svgWrapper({ width, height, ariaLabel, className, content }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" class="viz-svg ${escapeXml(
    className
  )}" role="img" aria-label="${escapeXml(
    ariaLabel
  )}" style="display:block;max-width:100%;height:auto;font-family:${FONT_STACK};font-variant-numeric:tabular-nums;">${content}</svg>`;
}

/**
 * 1. Clean SVG Coverage Donut showing % Covered in the center with emerald/red/amber arcs + legend.
 */
export function renderCoverageDonutSvg({
  covered = 0,
  missing = 0,
  upgradeable = 0,
  total = null,
  size = 120,
} = {}) {
  const c = toNonNeg(covered, 0);
  const m = toNonNeg(missing, 0);
  const u = toNonNeg(upgradeable, 0);
  const sumParts = c + m + u;
  const rawTotal = total === null || total === undefined ? sumParts : toNonNeg(total, sumParts);
  const denom = Math.max(rawTotal, sumParts);

  const ringSize = Math.max(88, Math.round(toNonNeg(size, 120)));
  const svgHeight = Math.max(ringSize, 116);
  const legendWidth = 192;
  const svgWidth = ringSize + legendWidth;

  const cx = ringSize / 2;
  const cy = svgHeight / 2;
  const strokeWidth = Math.max(10, Math.round(ringSize * 0.115));
  const radius = Math.max(18, ringSize / 2 - strokeWidth / 2 - 4);
  const circumference = 2 * Math.PI * radius;

  const pct = denom > 0 ? (c / denom) * 100 : 0;
  const pctLabel =
    denom === 0 ? '0%' : pct >= 99.95 ? '100%' : `${pct.toFixed(1)}%`;

  const arcSegments = [];
  if (denom > 0) {
    const segments = [
      { value: c, color: PALETTE.covered },
      { value: u, color: PALETTE.upgradeable },
      { value: m, color: PALETTE.missing },
    ];
    let offset = 0;
    for (const seg of segments) {
      if (seg.value <= 0) continue;
      const len = (seg.value / denom) * circumference;
      arcSegments.push(
        `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${seg.color}" stroke-width="${strokeWidth}" stroke-dasharray="${len.toFixed(
          2
        )} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(
          2
        )}" stroke-linecap="butt" transform="rotate(-90 ${cx} ${cy})" />`
      );
      offset += len;
    }
  }

  const pctFontSize = Math.max(15, Math.round(ringSize * 0.165));
  const subFontSize = Math.max(10, Math.round(ringSize * 0.095));

  const legendX = ringSize + 18;
  const legendStartY = Math.round(svgHeight / 2 - 28);
  const legendRows = [
    { label: 'Covered', count: c, color: PALETTE.covered },
    { label: 'Missing', count: m, color: PALETTE.missing },
    { label: 'Upgradeable', count: u, color: PALETTE.upgradeable },
  ];

  const legendSvg = legendRows
    .map((row, i) => {
      const y = legendStartY + i * 26;
      const share = denom > 0 ? Math.round((row.count / denom) * 100) : 0;
      return `
        <g>
          <circle cx="${legendX + 5}" cy="${y - 4}" r="4.5" fill="${row.color}" />
          <text x="${legendX + 16}" y="${y}" font-size="12.5" font-weight="600" fill="${PALETTE.textSecondary}">${escapeXml(
        row.label
      )}</text>
          <text x="${svgWidth - 8}" y="${y}" text-anchor="end" font-size="12.5" font-weight="700" fill="${
        PALETTE.textPrimary
      }">${escapeXml(formatInt(row.count))} <tspan font-weight="500" font-size="11" fill="${
        PALETTE.textMuted
      }">(${share}%)</tspan></text>
        </g>
      `;
    })
    .join('');

  const content = `
    <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${PALETTE.hairline}" stroke-width="${strokeWidth}" />
    ${arcSegments.join('')}
    <text x="${cx}" y="${cy + Math.round(pctFontSize * 0.18)}" text-anchor="middle" font-size="${pctFontSize}" font-weight="800" fill="${
    PALETTE.textPrimary
  }">${escapeXml(pctLabel)}</text>
    <text x="${cx}" y="${cy + Math.round(pctFontSize * 0.18) + subFontSize + 5}" text-anchor="middle" font-size="${subFontSize}" font-weight="600" fill="${
    PALETTE.textMuted
  }">${escapeXml(`${formatInt(c)}/${formatInt(denom)}`)}</text>
    ${legendSvg}
  `;

  return svgWrapper({
    width: svgWidth,
    height: svgHeight,
    className: 'viz-donut-svg',
    ariaLabel: `Enchant coverage ${pctLabel}: ${formatInt(c)} covered, ${formatInt(m)} missing, ${formatInt(
      u
    )} upgradeable out of ${formatInt(denom)} slots`,
    content,
  });
}

/**
 * 2. Horizontal bar chart showing Missing + Upgradeable enchants by gear slot across the raid.
 */
export function renderMissingBySlotSvg(players) {
  const safePlayers = Array.isArray(players) ? players : [];
  const slotMap = new Map();

  for (const p of safePlayers) {
    if (p?.status !== 'OK' || !Array.isArray(p.slots)) continue;
    for (const s of p.slots) {
      if (!s || !s.applicable) continue;
      const isUpg = s.verdict === 'UPGRADEABLE';
      const isMiss = s.verdict === 'MISSING' || s.verdict === 'NON_COMBAT' || s.verdict === 'WRONG_ROLE';
      if (!isUpg && !isMiss) continue;

      const key = s.slot || s.slotLabel || 'UNKNOWN';
      const label = s.slotLabel || s.slot || 'Unknown';
      if (!slotMap.has(key)) {
        slotMap.set(key, { slot: key, label, missing: 0, upgradeable: 0, total: 0 });
      }
      const entry = slotMap.get(key);
      if (isUpg) entry.upgradeable += 1;
      else entry.missing += 1;
      entry.total += 1;
    }
  }

  const rows = [...slotMap.values()].sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    if (b.missing !== a.missing) return b.missing - a.missing;
    return a.label.localeCompare(b.label);
  });

  const width = 520;
  if (rows.length === 0) {
    return svgWrapper({
      width,
      height: 112,
      className: 'viz-slots-svg',
      ariaLabel: 'Missing enchants by slot: 0 missing slots',
      content: `
        <rect x="0.5" y="0.5" width="${width - 1}" height="111" rx="8" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" />
        <text x="${width / 2}" y="60" text-anchor="middle" font-size="13" font-weight="600" fill="${PALETTE.covered}">
          All applicable raid gear slots are covered (0 missing)
        </text>
      `,
    });
  }

  const maxCount = Math.max(...rows.map((r) => r.total), 1);
  const labelW = 92;
  const barX = labelW + 8;
  const barMaxW = 332;
  const rowH = 25;
  const topY = 34;
  const height = topY + rows.length * rowH + 6;

  const headerSvg = `
    <g>
      <circle cx="10" cy="12" r="4" fill="${PALETTE.missing}" />
      <text x="19" y="16" font-size="11.5" font-weight="600" fill="${PALETTE.textSecondary}">Missing</text>
      <circle cx="84" cy="12" r="4" fill="${PALETTE.upgradeable}" />
      <text x="93" y="16" font-size="11.5" font-weight="600" fill="${PALETTE.textSecondary}">Upgradeable</text>
      <text x="${width - 6}" y="16" text-anchor="end" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Players needing slot</text>
      <line x1="0" y1="25" x2="${width}" y2="25" stroke="${PALETTE.hairline}" stroke-width="1" />
    </g>
  `;

  const barsSvg = rows
    .map((r, i) => {
      const y = topY + i * rowH;
      const missW = (r.missing / maxCount) * barMaxW;
      const upgW = (r.upgradeable / maxCount) * barMaxW;
      const countText =
        r.upgradeable > 0 ? `${formatInt(r.total)} (${formatInt(r.upgradeable)} upg)` : formatInt(r.total);

      return `
        <g>
          <title>${escapeXml(`${r.label}: ${r.missing} missing, ${r.upgradeable} upgradeable (${r.total} total)`)}</title>
          <text x="4" y="${y + 13}" font-size="12.5" font-weight="600" fill="${PALETTE.textPrimary}">${escapeXml(
        r.label
      )}</text>
          <rect x="${barX}" y="${y + 2}" width="${barMaxW}" height="14" rx="4" fill="${PALETTE.track}" stroke="${
        PALETTE.hairline
      }" stroke-width="1" />
          ${
            missW > 0
              ? `<rect x="${barX}" y="${y + 2}" width="${Math.max(3, missW).toFixed(1)}" height="14" rx="3" fill="${
                  PALETTE.missing
                }" />`
              : ''
          }
          ${
            upgW > 0
              ? `<rect x="${(barX + missW).toFixed(1)}" y="${y + 2}" width="${Math.max(3, upgW).toFixed(
                  1
                )}" height="14" rx="3" fill="${PALETTE.upgradeable}" />`
              : ''
          }
          <text x="${barX + barMaxW + 10}" y="${y + 13}" font-size="12" font-weight="700" fill="${
        PALETTE.textPrimary
      }">${escapeXml(countText)}</text>
        </g>
      `;
    })
    .join('');

  return svgWrapper({
    width,
    height,
    className: 'viz-slots-svg',
    ariaLabel: `Missing and upgradeable enchants by slot, top slot ${rows[0].label} with ${rows[0].total}`,
    content: `${headerSvg}${barsSvg}`,
  });
}

/**
 * 3. Side-by-side comparison of Cheap Minimum vs Most Expensive BiS across Raid DPS, Raid eHPS, and Gold Cost.
 */
export function renderCheapVsBisRoiSvg(impactSummary) {
  const imp = impactSummary || {};
  const cheap = imp.cheap || {};
  const bis = imp.bis || {};

  const cheapDps = toNonNeg(cheap.dpsMid, 0);
  const bisDps = toNonNeg(bis.dpsMid, 0);
  const pctDps = bisDps > 0 ? toNonNeg(imp.cheapPctOfBisDps, (cheapDps / bisDps) * 100) : 0;

  const cheapHps = toNonNeg(cheap.hpsMid, 0);
  const bisHps = toNonNeg(bis.hpsMid, 0);
  const pctHps = bisHps > 0 ? toNonNeg(imp.cheapPctOfBisHps, (cheapHps / bisHps) * 100) : 0;

  const cheapGold = toNonNeg(cheap.goldMid, 0);
  const bisGold = toNonNeg(bis.goldMid, 0);
  const deltaGold = toNonNeg(imp.deltaGoldMid, Math.max(0, bisGold - cheapGold));
  const pctGold = bisGold > 0 ? toNonNeg(imp.cheapPctOfBisGold, (cheapGold / bisGold) * 100) : 0;

  const width = 540;
  const height = 246;
  const barX = 76;
  const barMaxW = 340;

  const groups = [
    {
      title: 'Raid DPS Gain',
      badge: `${formatFixed(pctDps, 1)}% captured`,
      badgeColor: PALETTE.covered,
      cheapVal: cheapDps,
      bisVal: bisDps,
      cheapLabel: `+${formatFixed(cheapDps, 1)} DPS`,
      bisLabel: `+${formatFixed(bisDps, 1)} DPS`,
    },
    {
      title: 'Raid eHPS Gain',
      badge: `${formatFixed(pctHps, 1)}% captured`,
      badgeColor: PALETTE.covered,
      cheapVal: cheapHps,
      bisVal: bisHps,
      cheapLabel: `+${formatFixed(cheapHps, 1)} eHPS`,
      bisLabel: `+${formatFixed(bisHps, 1)} eHPS`,
    },
    {
      title: 'Guild Gold Cost',
      badge: `${formatFixed(pctGold, 1)}% of BiS \u00b7 Save ~${formatInt(deltaGold)}g`,
      badgeColor: PALETTE.bis,
      cheapVal: cheapGold,
      bisVal: bisGold,
      cheapLabel: `~${formatInt(cheapGold)}g`,
      bisLabel: `~${formatInt(bisGold)}g`,
    },
  ];

  const legendSvg = `
    <g>
      <rect x="4" y="5" width="10" height="10" rx="2" fill="${PALETTE.cheap}" />
      <text x="19" y="14" font-size="11.5" font-weight="600" fill="${PALETTE.textSecondary}">Cheap Minimum</text>
      <rect x="128" y="5" width="10" height="10" rx="2" fill="${PALETTE.bis}" />
      <text x="143" y="14" font-size="11.5" font-weight="600" fill="${PALETTE.textSecondary}">Most Expensive BiS</text>
      <line x1="0" y1="24" x2="${width}" y2="24" stroke="${PALETTE.hairline}" stroke-width="1" />
    </g>
  `;

  const groupsSvg = groups
    .map((g, idx) => {
      const y0 = 34 + idx * 72;
      const maxVal = Math.max(g.cheapVal, g.bisVal, 0);
      const cheapW = maxVal > 0 ? Math.max(g.cheapVal > 0 ? 4 : 0, (g.cheapVal / maxVal) * barMaxW) : 0;
      const bisW = maxVal > 0 ? Math.max(g.bisVal > 0 ? 4 : 0, (g.bisVal / maxVal) * barMaxW) : 0;
      const divider =
        idx < groups.length - 1
          ? `<line x1="0" y1="${y0 + 64}" x2="${width}" y2="${y0 + 64}" stroke="${PALETTE.hairline}" stroke-width="1" />`
          : '';

      return `
        <g>
          <text x="4" y="${y0 + 11}" font-size="12.5" font-weight="700" fill="${PALETTE.textPrimary}">${escapeXml(
        g.title
      )}</text>
          <text x="${width - 4}" y="${y0 + 11}" text-anchor="end" font-size="12" font-weight="700" fill="${
        g.badgeColor
      }">${escapeXml(g.badge)}</text>

          <text x="4" y="${y0 + 31}" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Cheap Min</text>
          <rect x="${barX}" y="${y0 + 20}" width="${barMaxW}" height="13" rx="3" fill="${PALETTE.track}" stroke="${
        PALETTE.hairline
      }" stroke-width="1" />
          ${
            cheapW > 0
              ? `<rect x="${barX}" y="${y0 + 20}" width="${cheapW.toFixed(1)}" height="13" rx="3" fill="${
                  PALETTE.cheap
                }" />`
              : ''
          }
          <text x="${barX + barMaxW + 10}" y="${y0 + 31}" font-size="12" font-weight="700" fill="${
        PALETTE.textPrimary
      }">${escapeXml(g.cheapLabel)}</text>

          <text x="4" y="${y0 + 50}" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Exp. BiS</text>
          <rect x="${barX}" y="${y0 + 39}" width="${barMaxW}" height="13" rx="3" fill="${PALETTE.track}" stroke="${
        PALETTE.hairline
      }" stroke-width="1" />
          ${
            bisW > 0
              ? `<rect x="${barX}" y="${y0 + 39}" width="${bisW.toFixed(1)}" height="13" rx="3" fill="${
                  PALETTE.bis
                }" />`
              : ''
          }
          <text x="${barX + barMaxW + 10}" y="${y0 + 50}" font-size="12" font-weight="700" fill="${
        PALETTE.textSecondary
      }">${escapeXml(g.bisLabel)}</text>
          ${divider}
        </g>
      `;
    })
    .join('');

  return svgWrapper({
    width,
    height,
    className: 'viz-roi-svg',
    ariaLabel: `Cheap Minimum vs BiS ROI: +${formatFixed(cheapDps, 1)} vs +${formatFixed(
      bisDps,
      1
    )} DPS, +${formatFixed(cheapHps, 1)} vs +${formatFixed(bisHps, 1)} eHPS, ~${formatInt(
      cheapGold
    )}g vs ~${formatInt(bisGold)}g`,
    content: `${legendSvg}${groupsSvg}`,
  });
}

/**
 * 4. Horizontal bar chart of the Top 6 Highest-Impact Players (Cheap Min bar + BiS extension bar).
 */
export function renderTopImpactPlayersSvg(players) {
  const safePlayers = Array.isArray(players) ? players : [];
  const ranked = safePlayers
    .filter((p) => p?.status === 'OK' && p?.impact)
    .map((p) => {
      const imp = p.impact;
      const isHeal = imp.primaryMetric === 'HPS';
      const isTank = imp.primaryMetric === 'MITIGATION';
      const unit = isHeal ? 'eHPS' : 'DPS';
      const cheapVal = isTank ? 0 : toNonNeg(isHeal ? imp.cheap?.hpsMid : imp.cheap?.dpsMid, 0);
      const bisVal = isTank ? 0 : toNonNeg(isHeal ? imp.bis?.hpsMid : imp.bis?.dpsMid, 0);
      return {
        name: p.name || 'Unknown',
        slug: p.slug || playerSlugFallback(p.name || ''),
        roleLabel: p.roleLabel || '',
        unit,
        cheapVal,
        bisVal: Math.max(cheapVal, bisVal),
        cheapGold: toNonNeg(imp.cheap?.goldMid, 0),
        bisGold: toNonNeg(imp.bis?.goldMid, 0),
      };
    })
    .filter((item) => item.bisVal > 0)
    .sort((a, b) => {
      if (b.bisVal !== a.bisVal) return b.bisVal - a.bisVal;
      if (b.cheapVal !== a.cheapVal) return b.cheapVal - a.cheapVal;
      return a.name.localeCompare(b.name);
    })
    .slice(0, 6);

  const width = 560;
  if (ranked.length === 0) {
    return svgWrapper({
      width,
      height: 120,
      className: 'viz-top-players-svg',
      ariaLabel: 'Top 6 raid impact players: no throughput impact remaining',
      content: `
        <rect x="0.5" y="0.5" width="${width - 1}" height="119" rx="8" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" />
        <text x="${width / 2}" y="64" text-anchor="middle" font-size="13" font-weight="600" fill="${PALETTE.textMuted}">
          No recoverable DPS or eHPS impact across current roster
        </text>
      `,
    });
  }

  const maxVal = Math.max(...ranked.map((r) => r.bisVal), 0.1);
  const barX = 138;
  const barMaxW = 200;
  const rowH = 35;
  const topY = 34;
  const height = topY + ranked.length * rowH + 6;

  const headerSvg = `
    <g>
      <rect x="4" y="5" width="10" height="10" rx="2" fill="${PALETTE.cheap}" />
      <text x="19" y="14" font-size="11.5" font-weight="600" fill="${PALETTE.textSecondary}">Cheap Min</text>
      <rect x="96" y="5" width="10" height="10" rx="2" fill="${PALETTE.bisExt}" />
      <text x="111" y="14" font-size="11.5" font-weight="600" fill="${PALETTE.textSecondary}">BiS Extension</text>
      <text x="${width - 4}" y="14" text-anchor="end" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Throughput \u00b7 Gold (Cheap \u2192 BiS)</text>
      <line x1="0" y1="24" x2="${width}" y2="24" stroke="${PALETTE.hairline}" stroke-width="1" />
    </g>
  `;

  const rowsSvg = ranked
    .map((r, i) => {
      const y = topY + i * rowH;
      const cheapW = (r.cheapVal / maxVal) * barMaxW;
      const bisW = (r.bisVal / maxVal) * barMaxW;
      const extW = Math.max(0, bisW - cheapW);
      const slug = r.slug || playerSlugFallback(r.name);
      const gainText = `+${formatFixed(r.cheapVal, 1)} \u2192 +${formatFixed(r.bisVal, 1)} ${r.unit}`;
      const goldText = `~${formatInt(r.cheapGold)}g \u2192 ~${formatInt(r.bisGold)}g`;
      const href = `/${encodeURIComponent(slug)}`;

      return `
        <a href="${escapeXml(href)}" data-route="/${escapeXml(slug)}" class="viz-player-link">
          <title>${escapeXml(`${r.name} (${r.roleLabel}): ${gainText} | ${goldText}`)}</title>
          <text x="4" y="${y + 13}" font-size="12.5" font-weight="700" fill="${PALETTE.textPrimary}">${escapeXml(
        truncateText(r.name, 16)
      )}</text>
          <text x="4" y="${y + 26}" font-size="10.5" font-weight="500" fill="${PALETTE.textMuted}">${escapeXml(
        r.roleLabel
      )}</text>
          <rect x="${barX}" y="${y + 6}" width="${barMaxW}" height="14" rx="4" fill="${PALETTE.track}" stroke="${
        PALETTE.hairline
      }" stroke-width="1" />
          ${
            cheapW > 0
              ? `<rect x="${barX}" y="${y + 6}" width="${Math.max(3, cheapW).toFixed(1)}" height="14" rx="3" fill="${
                  PALETTE.cheap
                }" />`
              : ''
          }
          ${
            extW > 0
              ? `<rect x="${(barX + cheapW).toFixed(1)}" y="${y + 6}" width="${Math.max(3, extW).toFixed(
                  1
                )}" height="14" rx="2" fill="${PALETTE.bisExt}" />`
              : ''
          }
          <text x="${barX + barMaxW + 10}" y="${y + 13}" font-size="12" font-weight="700" fill="${
        PALETTE.textPrimary
      }">${escapeXml(gainText)}</text>
          <text x="${barX + barMaxW + 10}" y="${y + 26}" font-size="11" font-weight="500" fill="${
        PALETTE.textMuted
      }">${escapeXml(goldText)}</text>
        </a>
      `;
    })
    .join('');

  return svgWrapper({
    width,
    height,
    className: 'viz-top-players-svg',
    ariaLabel: `Top ${ranked.length} highest-impact players, led by ${ranked[0].name} (+${formatFixed(
      ranked[0].bisVal,
      1
    )} ${ranked[0].unit})`,
    content: `${headerSvg}${rowsSvg}`,
  });
}

function summarizeTankSurv(surv) {
  if (!surv) return [];
  const parts = [];
  if (toNonNeg(surv.defense, 0) > 0) parts.push(`+${formatInt(surv.defense)} Def`);
  if (toNonNeg(surv.hp, 0) > 0) parts.push(`+${formatInt(surv.hp)} HP`);
  if (toNonNeg(surv.armor, 0) > 0) parts.push(`+${formatInt(surv.armor)} Armor`);
  if (toNonNeg(surv.mana, 0) > 0) parts.push(`+${formatInt(surv.mana)} Mana`);
  if (toNonNeg(surv.spirit, 0) > 0) parts.push(`+${formatInt(surv.spirit)} Spi`);
  if (toNonNeg(surv.minorSpeed, 0) > 0) parts.push('+8% Speed');
  return parts;
}

/**
 * 5. Compact per-player SVG bar graphic inside /<player-slug> showing Cheap Min vs BiS throughput and gold cost.
 */
export function renderPlayerComparisonSvg(player) {
  const width = 680;
  const height = 116;
  const name = player?.name || 'Player';

  if (!player || player.status !== 'OK' || !player.impact) {
    return svgWrapper({
      width,
      height: 84,
      className: 'viz-player-comparison-svg',
      ariaLabel: `${name} comparison unavailable pending Armory verification`,
      content: `
        <rect x="0.5" y="0.5" width="${width - 1}" height="83" rx="8" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" />
        <text x="${width / 2}" y="46" text-anchor="middle" font-size="13" font-weight="600" fill="${PALETTE.textMuted}">
          ${escapeXml(name)}: Armory verification required (HTTP 403) before Cheap vs BiS impact can be charted.
        </text>
      `,
    });
  }

  const imp = player.impact;
  const isTank = imp.primaryMetric === 'MITIGATION';
  const isHeal = imp.primaryMetric === 'HPS';
  const unit = isHeal ? 'eHPS' : 'DPS';

  const cheapVal = isTank ? 0 : toNonNeg(isHeal ? imp.cheap?.hpsMid : imp.cheap?.dpsMid, 0);
  const bisVal = isTank ? 0 : toNonNeg(isHeal ? imp.bis?.hpsMid : imp.bis?.dpsMid, 0);
  const cheapGold = toNonNeg(imp.cheap?.goldMid, 0);
  const bisGold = toNonNeg(imp.bis?.goldMid, 0);
  const deltaGold = Math.max(0, bisGold - cheapGold);

  if ((imp.missingSlotsCount || 0) === 0 && cheapGold === 0 && bisGold === 0) {
    return svgWrapper({
      width,
      height: 84,
      className: 'viz-player-comparison-svg',
      ariaLabel: `${name}: all applicable slots covered, 0g needed`,
      content: `
        <rect x="0.5" y="0.5" width="${width - 1}" height="83" rx="8" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" />
        <text x="${width / 2}" y="46" text-anchor="middle" font-size="13" font-weight="700" fill="${PALETTE.covered}">
          ${escapeXml(name)}: All applicable enchant slots are covered (0g / +0.0 ${escapeXml(unit)})
        </text>
      `,
    });
  }

  const leftBarX = 76;
  const leftBarMaxW = 165;
  const rightX0 = 356;
  const rightBarX = rightX0 + 76;
  const rightBarMaxW = 165;

  let leftPanelSvg = '';
  if (isTank) {
    const survParts = summarizeTankSurv(imp.cheap?.surv);
    const survSummary = survParts.length > 0 ? survParts.join(' \u00b7 ') : 'Mitigation / Survivability slots';
    leftPanelSvg = `
      <text x="4" y="18" font-size="12.5" font-weight="700" fill="${PALETTE.textPrimary}">Tank Mitigation &amp; Survivability</text>
      <rect x="4" y="32" width="318" height="52" rx="6" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" stroke-width="1" />
      <text x="16" y="53" font-size="12.5" font-weight="700" fill="${PALETTE.bis}">0 DPS / 0 eHPS (Mitigation Only)</text>
      <text x="16" y="72" font-size="11.5" font-weight="600" fill="${PALETTE.textSecondary}">${escapeXml(
      survSummary
    )}</text>
      <text x="4" y="104" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">${escapeXml(
      `${formatInt(imp.missingSlotsCount)} missing/upgradeable tank slots`
    )}</text>
    `;
  } else {
    const maxTp = Math.max(cheapVal, bisVal, 0);
    const cheapTpW = maxTp > 0 ? Math.max(cheapVal > 0 ? 4 : 0, (cheapVal / maxTp) * leftBarMaxW) : 0;
    const bisTpW = maxTp > 0 ? Math.max(bisVal > 0 ? 4 : 0, (bisVal / maxTp) * leftBarMaxW) : 0;
    const tpPct = bisVal > 0 ? Math.round((cheapVal / bisVal) * 1000) / 10 : 100;
    const tpFootnote =
      bisVal === 0
        ? 'Utility / survivability slots only'
        : cheapVal >= bisVal
          ? `100% of BiS ${unit} captured by Cheap Min`
          : `${tpPct.toFixed(1)}% of BiS ${unit} captured by Cheap Min`;

    leftPanelSvg = `
      <text x="4" y="18" font-size="12.5" font-weight="700" fill="${PALETTE.textPrimary}">${escapeXml(
      `${unit} Gain (Cheap Min vs. BiS)`
    )}</text>

      <text x="4" y="45" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Cheap Min</text>
      <rect x="${leftBarX}" y="34" width="${leftBarMaxW}" height="14" rx="3" fill="${PALETTE.track}" stroke="${
      PALETTE.hairline
    }" stroke-width="1" />
      ${
        cheapTpW > 0
          ? `<rect x="${leftBarX}" y="34" width="${cheapTpW.toFixed(1)}" height="14" rx="3" fill="${PALETTE.cheap}" />`
          : ''
      }
      <text x="${leftBarX + leftBarMaxW + 8}" y="45" font-size="12" font-weight="700" fill="${
      PALETTE.textPrimary
    }">${escapeXml(`+${formatFixed(cheapVal, 2)} ${unit}`)}</text>

      <text x="4" y="71" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Exp. BiS</text>
      <rect x="${leftBarX}" y="60" width="${leftBarMaxW}" height="14" rx="3" fill="${PALETTE.track}" stroke="${
      PALETTE.hairline
    }" stroke-width="1" />
      ${
        bisTpW > 0
          ? `<rect x="${leftBarX}" y="60" width="${bisTpW.toFixed(1)}" height="14" rx="3" fill="${PALETTE.bis}" />`
          : ''
      }
      <text x="${leftBarX + leftBarMaxW + 8}" y="71" font-size="12" font-weight="700" fill="${
      PALETTE.textSecondary
    }">${escapeXml(`+${formatFixed(bisVal, 2)} ${unit}`)}</text>

      <text x="4" y="102" font-size="11.5" font-weight="600" fill="${PALETTE.covered}">${escapeXml(tpFootnote)}</text>
    `;
  }

  const maxGold = Math.max(cheapGold, bisGold, 0);
  const cheapGoldW = maxGold > 0 ? Math.max(cheapGold > 0 ? 4 : 0, (cheapGold / maxGold) * rightBarMaxW) : 0;
  const bisGoldW = maxGold > 0 ? Math.max(bisGold > 0 ? 4 : 0, (bisGold / maxGold) * rightBarMaxW) : 0;
  const goldPct = bisGold > 0 ? Math.round((cheapGold / bisGold) * 1000) / 10 : 100;
  const goldFootnote =
    deltaGold > 0
      ? `Save ~${formatInt(deltaGold)}g with Cheap (${goldPct.toFixed(1)}% of BiS cost)`
      : `Same gold cost for Cheap & BiS (~${formatInt(cheapGold)}g)`;

  const rightPanelSvg = `
    <text x="${rightX0}" y="18" font-size="12.5" font-weight="700" fill="${PALETTE.textPrimary}">Gold Cost (Cheap Min vs. BiS)</text>

    <text x="${rightX0}" y="45" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Cheap Min</text>
    <rect x="${rightBarX}" y="34" width="${rightBarMaxW}" height="14" rx="3" fill="${PALETTE.track}" stroke="${
    PALETTE.hairline
  }" stroke-width="1" />
    ${
      cheapGoldW > 0
        ? `<rect x="${rightBarX}" y="34" width="${cheapGoldW.toFixed(1)}" height="14" rx="3" fill="${PALETTE.cheap}" />`
        : ''
    }
    <text x="${rightBarX + rightBarMaxW + 8}" y="45" font-size="12" font-weight="700" fill="${
    PALETTE.textPrimary
  }">${escapeXml(`~${formatInt(cheapGold)}g`)}</text>

    <text x="${rightX0}" y="71" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Exp. BiS</text>
    <rect x="${rightBarX}" y="60" width="${rightBarMaxW}" height="14" rx="3" fill="${PALETTE.track}" stroke="${
    PALETTE.hairline
  }" stroke-width="1" />
    ${
      bisGoldW > 0
        ? `<rect x="${rightBarX}" y="60" width="${bisGoldW.toFixed(1)}" height="14" rx="3" fill="${PALETTE.bis}" />`
        : ''
    }
    <text x="${rightBarX + rightBarMaxW + 8}" y="71" font-size="12" font-weight="700" fill="${
    PALETTE.textSecondary
  }">${escapeXml(`~${formatInt(bisGold)}g`)}</text>

    <text x="${rightX0}" y="102" font-size="11.5" font-weight="600" fill="${PALETTE.bis}">${escapeXml(
    goldFootnote
  )}</text>
  `;

  const content = `
    ${leftPanelSvg}
    <line x1="338" y1="6" x2="338" y2="${height - 6}" stroke="${PALETTE.hairline}" stroke-width="1" />
    ${rightPanelSvg}
  `;

  return svgWrapper({
    width,
    height,
    className: 'viz-player-comparison-svg',
    ariaLabel: `${name} Cheap Minimum vs Most Expensive BiS comparison: ~${formatInt(
      cheapGold
    )}g vs ~${formatInt(bisGold)}g`,
    content,
  });
}
