/**
 * Core inline SVG infographic helpers and roster coverage charts.
 */

export const FONT_STACK = "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif";

export const PALETTE = {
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

export function toNonNeg(value, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return n;
}

export function formatInt(value) {
  const n = Math.round(toNonNeg(value, 0));
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatFixed(value, decimals = 1) {
  return toNonNeg(value, 0).toFixed(decimals);
}

export function truncateText(text, maxLen = 18) {
  const str = String(text ?? '');
  if (str.length <= maxLen) return str;
  return `${str.slice(0, Math.max(1, maxLen - 1))}\u2026`;
}

export function playerSlugFallback(name) {
  return String(name ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function svgWrapper({ width, height, ariaLabel, className, content }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" class="viz-svg ${escapeXml(
    className
  )}" role="img" aria-label="${escapeXml(
    ariaLabel
  )}" style="display:block;max-width:100%;height:auto;font-family:${FONT_STACK};font-variant-numeric:tabular-nums;">${content}</svg>`;
}

function buildDonutArcs({ segments, denom, cx, cy, radius, strokeWidth, circumference }) {
  if (denom <= 0) return '';
  const arcs = [];
  let offset = 0;
  for (const seg of segments) {
    if (seg.value <= 0) continue;
    const len = (seg.value / denom) * circumference;
    arcs.push(
      `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${seg.color}" stroke-width="${strokeWidth}" stroke-dasharray="${len.toFixed(
        2
      )} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(
        2
      )}" stroke-linecap="butt" transform="rotate(-90 ${cx} ${cy})" />`
    );
    offset += len;
  }
  return arcs.join('');
}

function buildDonutLegend(legendRows, denom, legendX, legendStartY, svgWidth) {
  return legendRows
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
  const svgWidth = ringSize + 192;
  const cx = ringSize / 2;
  const cy = svgHeight / 2;
  const strokeWidth = Math.max(10, Math.round(ringSize * 0.115));
  const radius = Math.max(18, ringSize / 2 - strokeWidth / 2 - 4);
  const circumference = 2 * Math.PI * radius;

  const pct = denom > 0 ? (c / denom) * 100 : 0;
  const pctLabel = denom === 0 ? '0%' : pct >= 99.95 ? '100%' : `${pct.toFixed(1)}%`;

  const arcs = buildDonutArcs({
    segments: [
      { value: c, color: PALETTE.covered },
      { value: u, color: PALETTE.upgradeable },
      { value: m, color: PALETTE.missing },
    ],
    denom,
    cx,
    cy,
    radius,
    strokeWidth,
    circumference,
  });

  const pctFontSize = Math.max(15, Math.round(ringSize * 0.165));
  const subFontSize = Math.max(10, Math.round(ringSize * 0.095));
  const legendSvg = buildDonutLegend(
    [
      { label: 'Covered', count: c, color: PALETTE.covered },
      { label: 'Missing', count: m, color: PALETTE.missing },
      { label: 'Upgradeable', count: u, color: PALETTE.upgradeable },
    ],
    denom,
    ringSize + 18,
    Math.round(svgHeight / 2 - 28),
    svgWidth
  );

  const content = `
    <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${PALETTE.hairline}" stroke-width="${strokeWidth}" />
    ${arcs}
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

function classifySlotDelta(s) {
  if (!s?.applicable) return null;
  if (s.verdict === 'UPGRADEABLE') return 'upgradeable';
  if (s.verdict === 'MISSING' || s.verdict === 'NON_COMBAT' || s.verdict === 'WRONG_ROLE') return 'missing';
  return null;
}

function recordSlotDelta(slotMap, s) {
  const kind = classifySlotDelta(s);
  if (!kind) return;
  const key = s.slot || s.slotLabel || 'UNKNOWN';
  const label = s.slotLabel || s.slot || 'Unknown';
  if (!slotMap.has(key)) slotMap.set(key, { slot: key, label, missing: 0, upgradeable: 0, total: 0 });
  const entry = slotMap.get(key);
  entry[kind] += 1;
  entry.total += 1;
}

function aggregateMissingBySlot(players) {
  const slotMap = new Map();
  for (const p of players) {
    if (p?.status !== 'OK' || !Array.isArray(p.slots)) continue;
    for (const s of p.slots) recordSlotDelta(slotMap, s);
  }
  return [...slotMap.values()].sort(
    (a, b) => b.total - a.total || b.missing - a.missing || a.label.localeCompare(b.label)
  );
}

function renderMissingSlotBarRow(r, i, maxCount) {
  const barX = 100;
  const barMaxW = 332;
  const y = 34 + i * 25;
  const missW = (r.missing / maxCount) * barMaxW;
  const upgW = (r.upgradeable / maxCount) * barMaxW;
  const countText = r.upgradeable > 0 ? `${formatInt(r.total)} (${formatInt(r.upgradeable)} upg)` : formatInt(r.total);

  return `
    <g>
      <title>${escapeXml(`${r.label}: ${r.missing} missing, ${r.upgradeable} upgradeable (${r.total} total)`)}</title>
      <text x="4" y="${y + 13}" font-size="12.5" font-weight="600" fill="${PALETTE.textPrimary}">${escapeXml(r.label)}</text>
      <rect x="${barX}" y="${y + 2}" width="${barMaxW}" height="14" rx="4" fill="${PALETTE.track}" stroke="${PALETTE.hairline}" stroke-width="1" />
      ${missW > 0 ? `<rect x="${barX}" y="${y + 2}" width="${Math.max(3, missW).toFixed(1)}" height="14" rx="3" fill="${PALETTE.missing}" />` : ''}
      ${upgW > 0 ? `<rect x="${(barX + missW).toFixed(1)}" y="${y + 2}" width="${Math.max(3, upgW).toFixed(1)}" height="14" rx="3" fill="${PALETTE.upgradeable}" />` : ''}
      <text x="${barX + barMaxW + 10}" y="${y + 13}" font-size="12" font-weight="700" fill="${PALETTE.textPrimary}">${escapeXml(countText)}</text>
    </g>
  `;
}

/**
 * 2. Horizontal bar chart showing Missing + Upgradeable enchants by gear slot across the raid.
 */
export function renderMissingBySlotSvg(players) {
  const rows = aggregateMissingBySlot(Array.isArray(players) ? players : []);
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
  const height = 34 + rows.length * 25 + 6;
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

  return svgWrapper({
    width,
    height,
    className: 'viz-slots-svg',
    ariaLabel: `Missing and upgradeable enchants by slot, top slot ${rows[0].label} with ${rows[0].total}`,
    content: `${headerSvg}${rows.map((r, i) => renderMissingSlotBarRow(r, i, maxCount)).join('')}`,
  });
}
