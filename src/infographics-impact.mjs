import {
  PALETTE,
  escapeXml,
  toNonNeg,
  formatInt,
  formatFixed,
  truncateText,
  playerSlugFallback,
  svgWrapper,
} from './infographics-core.mjs';

function renderRoiGroup(g, idx, totalGroups, width) {
  const barX = 76;
  const barMaxW = 340;
  const y0 = 34 + idx * 72;
  const maxVal = Math.max(g.cheapVal, g.bisVal, 0);
  const cheapW = maxVal > 0 ? Math.max(g.cheapVal > 0 ? 4 : 0, (g.cheapVal / maxVal) * barMaxW) : 0;
  const bisW = maxVal > 0 ? Math.max(g.bisVal > 0 ? 4 : 0, (g.bisVal / maxVal) * barMaxW) : 0;
  const divider = idx < totalGroups - 1
    ? `<line x1="0" y1="${y0 + 64}" x2="${width}" y2="${y0 + 64}" stroke="${PALETTE.hairline}" stroke-width="1" />`
    : '';

  return `
    <g>
      <text x="4" y="${y0 + 11}" font-size="12.5" font-weight="700" fill="${PALETTE.textPrimary}">${escapeXml(g.title)}</text>
      <text x="${width - 4}" y="${y0 + 11}" text-anchor="end" font-size="12" font-weight="700" fill="${g.badgeColor}">${escapeXml(g.badge)}</text>
      <text x="4" y="${y0 + 31}" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Cheap Min</text>
      <rect x="${barX}" y="${y0 + 20}" width="${barMaxW}" height="13" rx="3" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" stroke-width="1" />
      ${cheapW > 0 ? `<rect x="${barX}" y="${y0 + 20}" width="${cheapW.toFixed(1)}" height="13" rx="3" fill="${PALETTE.cheap}" />` : ''}
      <text x="${barX + barMaxW + 10}" y="${y0 + 31}" font-size="12" font-weight="700" fill="${PALETTE.textPrimary}">${escapeXml(g.cheapLabel)}</text>
      <text x="4" y="${y0 + 50}" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Exp. BiS</text>
      <rect x="${barX}" y="${y0 + 39}" width="${barMaxW}" height="13" rx="3" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" stroke-width="1" />
      ${bisW > 0 ? `<rect x="${barX}" y="${y0 + 39}" width="${bisW.toFixed(1)}" height="13" rx="3" fill="${PALETTE.bis}" />` : ''}
      <text x="${barX + barMaxW + 10}" y="${y0 + 50}" font-size="12" font-weight="700" fill="${PALETTE.textSecondary}">${escapeXml(g.bisLabel)}</text>
      ${divider}
    </g>
  `;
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
  const groups = [
    {
      title: 'Raid DPS Gain', badge: `${formatFixed(pctDps, 1)}% captured`, badgeColor: PALETTE.covered,
      cheapVal: cheapDps, bisVal: bisDps, cheapLabel: `+${formatFixed(cheapDps, 1)} DPS`, bisLabel: `+${formatFixed(bisDps, 1)} DPS`,
    },
    {
      title: 'Raid eHPS Gain', badge: `${formatFixed(pctHps, 1)}% captured`, badgeColor: PALETTE.covered,
      cheapVal: cheapHps, bisVal: bisHps, cheapLabel: `+${formatFixed(cheapHps, 1)} eHPS`, bisLabel: `+${formatFixed(bisHps, 1)} eHPS`,
    },
    {
      title: 'Guild Gold Cost', badge: `${formatFixed(pctGold, 1)}% of BiS \u00b7 Save ~${formatInt(deltaGold)}g`, badgeColor: PALETTE.bis,
      cheapVal: cheapGold, bisVal: bisGold, cheapLabel: `~${formatInt(cheapGold)}g`, bisLabel: `~${formatInt(bisGold)}g`,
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

  return svgWrapper({
    width,
    height: 246,
    className: 'viz-roi-svg',
    ariaLabel: `Cheap Minimum vs BiS ROI: +${formatFixed(cheapDps, 1)} vs +${formatFixed(bisDps, 1)} DPS, +${formatFixed(cheapHps, 1)} vs +${formatFixed(bisHps, 1)} eHPS, ~${formatInt(cheapGold)}g vs ~${formatInt(bisGold)}g`,
    content: `${legendSvg}${groups.map((g, idx) => renderRoiGroup(g, idx, groups.length, width)).join('')}`,
  });
}

function rankTopImpactPlayers(players) {
  return players
    .filter((p) => p?.status === 'OK' && p?.impact && p.impact.primaryMetric !== 'MITIGATION')
    .map((p) => {
      const imp = p.impact;
      const isHeal = imp.primaryMetric === 'HPS';
      const cheapVal = toNonNeg(isHeal ? imp.cheap?.hpsMid : imp.cheap?.dpsMid, 0);
      const bisVal = toNonNeg(isHeal ? imp.bis?.hpsMid : imp.bis?.dpsMid, 0);
      return {
        name: p.name || 'Unknown',
        slug: p.slug || playerSlugFallback(p.name || ''),
        roleLabel: p.roleLabel || '',
        unit: isHeal ? 'eHPS' : 'DPS',
        cheapVal,
        bisVal: Math.max(cheapVal, bisVal),
        cheapGold: toNonNeg(imp.cheap?.goldMid, 0),
        bisGold: toNonNeg(imp.bis?.goldMid, 0),
      };
    })
    .filter((item) => item.bisVal > 0)
    .sort((a, b) => b.bisVal - a.bisVal || b.cheapVal - a.cheapVal || a.name.localeCompare(b.name))
    .slice(0, 6);
}

function renderTopPlayerRow(r, i, maxVal) {
  const barX = 138;
  const barMaxW = 200;
  const y = 34 + i * 35;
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
      <text x="4" y="${y + 13}" font-size="12.5" font-weight="700" fill="${PALETTE.textPrimary}">${escapeXml(truncateText(r.name, 16))}</text>
      <text x="4" y="${y + 26}" font-size="10.5" font-weight="500" fill="${PALETTE.textMuted}">${escapeXml(r.roleLabel)}</text>
      <rect x="${barX}" y="${y + 6}" width="${barMaxW}" height="14" rx="4" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" stroke-width="1" />
      ${cheapW > 0 ? `<rect x="${barX}" y="${y + 6}" width="${Math.max(3, cheapW).toFixed(1)}" height="14" rx="3" fill="${PALETTE.cheap}" />` : ''}
      ${extW > 0 ? `<rect x="${(barX + cheapW).toFixed(1)}" y="${y + 6}" width="${Math.max(3, extW).toFixed(1)}" height="14" rx="2" fill="${PALETTE.bisExt}" />` : ''}
      <text x="${barX + barMaxW + 10}" y="${y + 13}" font-size="12" font-weight="700" fill="${PALETTE.textPrimary}">${escapeXml(gainText)}</text>
      <text x="${barX + barMaxW + 10}" y="${y + 26}" font-size="11" font-weight="500" fill="${PALETTE.textMuted}">${escapeXml(goldText)}</text>
    </a>
  `;
}

/**
 * 4. Horizontal bar chart of the Top 6 Highest-Impact Players (Cheap Min bar + BiS extension bar).
 */
export function renderTopImpactPlayersSvg(players) {
  const ranked = rankTopImpactPlayers(Array.isArray(players) ? players : []);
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
  const height = 34 + ranked.length * 35 + 6;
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

  return svgWrapper({
    width,
    height,
    className: 'viz-top-players-svg',
    ariaLabel: `Top ${ranked.length} highest-impact players, led by ${ranked[0].name} (+${formatFixed(ranked[0].bisVal, 1)} ${ranked[0].unit})`,
    content: `${headerSvg}${ranked.map((r, i) => renderTopPlayerRow(r, i, maxVal)).join('')}`,
  });
}

function summarizeTankSurv(surv) {
  if (!surv) return [];
  const fields = [
    ['defense', (v) => `+${formatInt(v)} Def`],
    ['hp', (v) => `+${formatInt(v)} HP`],
    ['armor', (v) => `+${formatInt(v)} Armor`],
    ['mana', (v) => `+${formatInt(v)} Mana`],
    ['spirit', (v) => `+${formatInt(v)} Spi`],
    ['minorSpeed', () => '+8% Speed'],
  ];
  return fields.filter(([k]) => toNonNeg(surv[k], 0) > 0).map(([k, fmt]) => fmt(surv[k]));
}

function renderDualBarBlock({ x0, barX, barMaxW, title, cheapW, bisW, cheapLabel, bisLabel, footnote, footColor }) {
  return `
    <text x="${x0}" y="18" font-size="12.5" font-weight="700" fill="${PALETTE.textPrimary}">${escapeXml(title)}</text>
    <text x="${x0}" y="45" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Cheap Min</text>
    <rect x="${barX}" y="34" width="${barMaxW}" height="14" rx="3" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" stroke-width="1" />
    ${cheapW > 0 ? `<rect x="${barX}" y="34" width="${cheapW.toFixed(1)}" height="14" rx="3" fill="${PALETTE.cheap}" />` : ''}
    <text x="${barX + barMaxW + 8}" y="45" font-size="12" font-weight="700" fill="${PALETTE.textPrimary}">${escapeXml(cheapLabel)}</text>
    <text x="${x0}" y="71" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">Exp. BiS</text>
    <rect x="${barX}" y="60" width="${barMaxW}" height="14" rx="3" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" stroke-width="1" />
    ${bisW > 0 ? `<rect x="${barX}" y="60" width="${bisW.toFixed(1)}" height="14" rx="3" fill="${PALETTE.bis}" />` : ''}
    <text x="${barX + barMaxW + 8}" y="71" font-size="12" font-weight="700" fill="${PALETTE.textSecondary}">${escapeXml(bisLabel)}</text>
    <text x="${x0}" y="102" font-size="11.5" font-weight="600" fill="${footColor}">${escapeXml(footnote)}</text>
  `;
}

function renderPlayerLeftPanel(imp, isTank, unit, cheapVal, bisVal) {
  if (isTank) {
    const survParts = summarizeTankSurv(imp.cheap?.surv);
    const survSummary = survParts.length > 0 ? survParts.join(' \u00b7 ') : 'Mitigation / Survivability slots';
    return `
      <text x="4" y="18" font-size="12.5" font-weight="700" fill="${PALETTE.textPrimary}">Tank Mitigation &amp; Survivability</text>
      <rect x="4" y="32" width="318" height="52" rx="6" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" stroke-width="1" />
      <text x="16" y="53" font-size="12.5" font-weight="700" fill="${PALETTE.bis}">0 DPS / 0 eHPS (Mitigation Only)</text>
      <text x="16" y="72" font-size="11.5" font-weight="600" fill="${PALETTE.textSecondary}">${escapeXml(survSummary)}</text>
      <text x="4" y="104" font-size="11.5" font-weight="600" fill="${PALETTE.textMuted}">${escapeXml(`${formatInt(imp.missingSlotsCount)} missing/upgradeable tank slots`)}</text>
    `;
  }

  const maxTp = Math.max(cheapVal, bisVal, 0);
  const cheapTpW = maxTp > 0 && cheapVal > 0 ? Math.max(4, (cheapVal / maxTp) * 165) : 0;
  const bisTpW = maxTp > 0 && bisVal > 0 ? Math.max(4, (bisVal / maxTp) * 165) : 0;
  const tpPct = bisVal > 0 ? Math.round((cheapVal / bisVal) * 1000) / 10 : 100;
  const footnote = bisVal === 0
    ? 'Utility / survivability slots only'
    : cheapVal >= bisVal
      ? `100% of BiS ${unit} captured by Cheap Min`
      : `${tpPct.toFixed(1)}% of BiS ${unit} captured by Cheap Min`;

  return renderDualBarBlock({
    x0: 4, barX: 76, barMaxW: 165, title: `${unit} Gain (Cheap Min vs. BiS)`,
    cheapW: cheapTpW, bisW: bisTpW,
    cheapLabel: `+${formatFixed(cheapVal, 2)} ${unit}`, bisLabel: `+${formatFixed(bisVal, 2)} ${unit}`,
    footnote, footColor: PALETTE.covered,
  });
}

function renderPlayerRightPanel(cheapGold, bisGold) {
  const maxGold = Math.max(cheapGold, bisGold, 0);
  const cheapW = maxGold > 0 && cheapGold > 0 ? Math.max(4, (cheapGold / maxGold) * 165) : 0;
  const bisW = maxGold > 0 && bisGold > 0 ? Math.max(4, (bisGold / maxGold) * 165) : 0;
  const deltaGold = Math.max(0, bisGold - cheapGold);
  const goldPct = bisGold > 0 ? Math.round((cheapGold / bisGold) * 1000) / 10 : 100;
  const footnote = deltaGold > 0
    ? `Save ~${formatInt(deltaGold)}g with Cheap (${goldPct.toFixed(1)}% of BiS cost)`
    : `Same gold cost for Cheap & BiS (~${formatInt(cheapGold)}g)`;

  return renderDualBarBlock({
    x0: 356, barX: 432, barMaxW: 165, title: 'Gold Cost (Cheap Min vs. BiS)',
    cheapW, bisW,
    cheapLabel: `~${formatInt(cheapGold)}g`, bisLabel: `~${formatInt(bisGold)}g`,
    footnote, footColor: PALETTE.bis,
  });
}

function renderUnavailableComparison(name, width) {
  return svgWrapper({
    width, height: 84, className: 'viz-player-comparison-svg',
    ariaLabel: `${name} comparison unavailable pending Armory verification`,
    content: `
      <rect x="0.5" y="0.5" width="${width - 1}" height="83" rx="8" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" />
      <text x="${width / 2}" y="46" text-anchor="middle" font-size="13" font-weight="600" fill="${PALETTE.textMuted}">
        ${escapeXml(name)}: Armory verification required (HTTP 403) before Cheap vs BiS impact can be charted.
      </text>
    `,
  });
}

function renderCoveredComparison(name, unit, width) {
  return svgWrapper({
    width, height: 84, className: 'viz-player-comparison-svg',
    ariaLabel: `${name}: all applicable slots covered, 0g needed`,
    content: `
      <rect x="0.5" y="0.5" width="${width - 1}" height="83" rx="8" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" />
      <text x="${width / 2}" y="46" text-anchor="middle" font-size="13" font-weight="700" fill="${PALETTE.covered}">
        ${escapeXml(name)}: All applicable enchant slots are covered (0g / +0.0 ${escapeXml(unit)})
      </text>
    `,
  });
}

function extractComparisonValues(imp) {
  const isTank = imp.primaryMetric === 'MITIGATION';
  const isHeal = imp.primaryMetric === 'HPS';
  const unit = isHeal ? 'eHPS' : 'DPS';
  const cheapVal = isTank ? 0 : toNonNeg(isHeal ? imp.cheap?.hpsMid : imp.cheap?.dpsMid, 0);
  const bisVal = isTank ? 0 : toNonNeg(isHeal ? imp.bis?.hpsMid : imp.bis?.dpsMid, 0);
  const cheapGold = toNonNeg(imp.cheap?.goldMid, 0);
  const bisGold = toNonNeg(imp.bis?.goldMid, 0);
  return { isTank, unit, cheapVal, bisVal, cheapGold, bisGold };
}

/**
 * 5. Compact per-player SVG bar graphic inside /<player-slug> showing Cheap Min vs BiS throughput and gold cost.
 */
export function renderPlayerComparisonSvg(player) {
  const width = 680;
  const name = player?.name || 'Player';
  if (!player || player.status !== 'OK' || !player.impact) {
    return renderUnavailableComparison(name, width);
  }

  const imp = player.impact;
  const vals = extractComparisonValues(imp);
  if ((imp.missingSlotsCount || 0) === 0 && vals.cheapGold === 0 && vals.bisGold === 0) {
    return renderCoveredComparison(name, vals.unit, width);
  }

  const leftPanel = renderPlayerLeftPanel(imp, vals.isTank, vals.unit, vals.cheapVal, vals.bisVal);
  const rightPanel = renderPlayerRightPanel(vals.cheapGold, vals.bisGold);
  return svgWrapper({
    width, height: 116, className: 'viz-player-comparison-svg',
    ariaLabel: `${name} Cheap Minimum vs Most Expensive BiS comparison: ~${formatInt(vals.cheapGold)}g vs ~${formatInt(vals.bisGold)}g`,
    content: `${leftPanel}<line x1="338" y1="6" x2="338" y2="110" stroke="${PALETTE.hairline}" stroke-width="1" />${rightPanel}`,
  });
}
