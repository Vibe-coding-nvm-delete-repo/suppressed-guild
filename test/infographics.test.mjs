import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  escapeXml,
  renderCoverageDonutSvg,
  renderMissingBySlotSvg,
  renderCheapVsBisRoiSvg,
  renderTopImpactPlayersSvg,
  renderPlayerComparisonSvg,
} from '../src/infographics.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AUDIT_PATH = path.resolve(__dirname, '..', 'public', 'data', 'audit.json');

async function loadAudit() {
  const raw = await fs.readFile(AUDIT_PATH, 'utf8');
  return JSON.parse(raw);
}

function assertValidSvg(svg, label) {
  assert.equal(typeof svg, 'string', `${label}: expected string`);
  assert.ok(svg.startsWith('<svg '), `${label}: must start with <svg`);
  assert.ok(svg.endsWith('</svg>'), `${label}: must end with </svg>`);
  assert.ok(!svg.includes('NaN'), `${label}: must not contain NaN`);
  assert.ok(!svg.includes('Infinity'), `${label}: must not contain Infinity`);
}

// Expected-string helpers mirror the renderers' formatting (infographics-core/-impact)
// so assertions derive from the live audit snapshot instead of frozen numbers.
function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function fmtInt(value) {
  return String(Math.round(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function fixed(value, decimals) {
  return (Number(value) || 0).toFixed(decimals);
}

function donutPctLabel(covered, total) {
  if (!total) return '0%';
  const pct = (covered / total) * 100;
  if (pct >= 99.95) return '100%';
  return `${pct.toFixed(1)}%`;
}

function donutDenom(covered, missing, upgradeable, total) {
  return Math.max(Number(total) || 0, covered + missing + upgradeable);
}

const SLOT_KIND = new Map([
  ['UPGRADEABLE', 'upgradeable'],
  ['MISSING', 'missing'],
  ['NON_COMBAT', 'missing'],
  ['WRONG_ROLE', 'missing'],
]);

function slotKindOf(slot) {
  return SLOT_KIND.get(slot.verdict) || null;
}

function slotEntryFor(bySlot, slot) {
  const key = slot.slot || slot.slotLabel;
  if (bySlot.has(key)) return bySlot.get(key);
  const entry = { label: slot.slotLabel || slot.slot, missing: 0, upgradeable: 0, total: 0 };
  bySlot.set(key, entry);
  return entry;
}

function addSlotToAggregate(bySlot, slot) {
  const kind = slotKindOf(slot);
  if (!kind) return;
  const entry = slotEntryFor(bySlot, slot);
  entry[kind] += 1;
  entry.total += 1;
}

function compareSlotRows(a, b) {
  return b.total - a.total || b.missing - a.missing || a.label.localeCompare(b.label);
}

function aggregateSlots(players) {
  const bySlot = new Map();
  for (const p of players) {
    if (p.status !== 'OK' || !Array.isArray(p.slots)) continue;
    for (const s of p.slots) {
      if (s.applicable) addSlotToAggregate(bySlot, s);
    }
  }
  return [...bySlot.values()].sort(compareSlotRows);
}

function rankTopPlayers(players) {
  return players
    .filter((p) => p.status === 'OK' && p.impact && p.impact.primaryMetric !== 'MITIGATION')
    .map((p) => {
      const isHeal = p.impact.primaryMetric === 'HPS';
      const cheapVal = Number(isHeal ? p.impact.cheap?.hpsMid : p.impact.cheap?.dpsMid) || 0;
      const bisVal = Math.max(cheapVal, Number(isHeal ? p.impact.bis?.hpsMid : p.impact.bis?.dpsMid) || 0);
      return {
        name: p.name,
        unit: isHeal ? 'eHPS' : 'DPS',
        cheapVal,
        bisVal,
        cheapGold: Number(p.impact.cheap?.goldMid) || 0,
        bisGold: Number(p.impact.bis?.goldMid) || 0,
      };
    })
    .filter((r) => r.bisVal > 0)
    .sort((a, b) => b.bisVal - a.bisVal || b.cheapVal - a.cheapVal || a.name.localeCompare(b.name))
    .slice(0, 6);
}

function truncate18(text) {
  const str = String(text ?? '');
  return str.length <= 16 ? str : `${str.slice(0, 15)}\u2026`;
}

function expectedComparisonLabels(player) {
  const imp = player.impact;
  const isTank = imp.primaryMetric === 'MITIGATION';
  const isHeal = imp.primaryMetric === 'HPS';
  const unit = isHeal ? 'eHPS' : 'DPS';
  const cheapVal = isTank ? 0 : Number(isHeal ? imp.cheap?.hpsMid : imp.cheap?.dpsMid) || 0;
  return {
    isTank,
    unit,
    throughput: isTank ? null : `+${fixed(cheapVal, 2)} ${unit}`,
    cheapGold: `~${fmtInt(imp.cheap?.goldMid)}g`,
  };
}

test('renderCoverageDonutSvg renders raid and per-player coverage accurately', async () => {
  const audit = await loadAudit();
  const s = audit.summary;

  const raidDonut = renderCoverageDonutSvg({
    covered: s.totalEquippedValid,
    missing: s.totalMissingEnchants,
    upgradeable: s.totalUpgradeableEnchants,
    total: s.totalApplicableSlots,
    size: 120,
  });
  assertValidSvg(raidDonut, 'raidDonut');
  const raidDenom = donutDenom(s.totalEquippedValid, s.totalMissingEnchants, s.totalUpgradeableEnchants, s.totalApplicableSlots);
  assert.equal(raidDenom, Math.max(s.totalApplicableSlots, s.totalEquippedValid + s.totalMissingEnchants + s.totalUpgradeableEnchants));
  assert.match(raidDonut, new RegExp(escapeRegExp(donutPctLabel(s.totalEquippedValid, raidDenom))));
  assert.match(raidDonut, new RegExp(escapeRegExp(`${fmtInt(s.totalEquippedValid)}/${fmtInt(raidDenom)}`)));
  assert.match(raidDonut, /#16A34A/);
  assert.match(raidDonut, /#DC2626/);
  assert.match(raidDonut, /#D97706/);

  const samplePlayer = audit.players.find((p) => p.slug === 'jug-oathbrew');
  assert.ok(samplePlayer, 'jug-oathbrew missing from live audit');
  const sampleApplicable = samplePlayer.slots.filter((sl) => sl.applicable).length;
  assert.equal(
    sampleApplicable,
    samplePlayer.equippedValidQty + samplePlayer.missingQty + samplePlayer.upgradeQty,
    'Jug Oathbrew applicable slots must equal covered + missing + upgradeable'
  );
  const playerDonut = renderCoverageDonutSvg({
    covered: samplePlayer.equippedValidQty,
    missing: samplePlayer.missingQty,
    upgradeable: samplePlayer.upgradeQty,
    total: sampleApplicable,
    size: 112,
  });
  assertValidSvg(playerDonut, 'playerDonut');
  const sampleDenom = donutDenom(samplePlayer.equippedValidQty, samplePlayer.missingQty, samplePlayer.upgradeQty, sampleApplicable);
  assert.match(playerDonut, new RegExp(escapeRegExp(`${fmtInt(samplePlayer.equippedValidQty)}/${fmtInt(sampleDenom)}`)));
  assert.match(playerDonut, new RegExp(escapeRegExp(donutPctLabel(samplePlayer.equippedValidQty, sampleDenom))));

  const emptyDonut = renderCoverageDonutSvg({ covered: 0, missing: 0, upgradeable: 0, total: 0 });
  assertValidSvg(emptyDonut, 'emptyDonut');
  assert.match(emptyDonut, /0%/);
  assert.match(emptyDonut, /0\/0/);
});

test('renderMissingBySlotSvg sorts slots descending with exact missing + upgradeable counts', async () => {
  const audit = await loadAudit();
  const svg = renderMissingBySlotSvg(audit.players);
  assertValidSvg(svg, 'missingBySlot');

  const rows = aggregateSlots(audit.players);
  assert.ok(rows.length >= 3, 'Expected at least 3 slots needing work in live audit');
  assert.ok(rows[0].total >= rows[1].total && rows[1].total >= rows[2].total, 'Slot totals must sort descending');

  let lastIdx = -1;
  for (const row of rows.slice(0, 3)) {
    const countText = row.upgradeable > 0 ? `${row.total} (${row.upgradeable} upg)` : `${row.total}`;
    assert.match(svg, new RegExp(`>${escapeRegExp(row.label)}<`));
    assert.match(svg, new RegExp(escapeRegExp(`>${countText}<`)));
    const idx = svg.indexOf(`>${row.label}<`);
    assert.ok(idx > lastIdx, `${row.label} must appear in descending-total order`);
    lastIdx = idx;
  }

  const emptySvg = renderMissingBySlotSvg([]);
  assertValidSvg(emptySvg, 'emptyMissingBySlot');
  assert.match(emptySvg, /0 missing/);
});

test('renderCheapVsBisRoiSvg renders raid DPS, eHPS, and gold savings', async () => {
  const audit = await loadAudit();
  const imp = audit.summary.impact;
  const svg = renderCheapVsBisRoiSvg(imp);
  assertValidSvg(svg, 'cheapVsBisRoi');

  const deltaGold = imp.deltaGoldMid ?? Math.max(0, imp.bis.goldMid - imp.cheap.goldMid);
  const expected = [
    `+${fixed(imp.cheap.dpsMid, 1)} DPS`,
    `+${fixed(imp.bis.dpsMid, 1)} DPS`,
    `${fixed(imp.cheapPctOfBisDps, 1)}% captured`,
    `+${fixed(imp.cheap.hpsMid, 1)} eHPS`,
    `+${fixed(imp.bis.hpsMid, 1)} eHPS`,
    `${fixed(imp.cheapPctOfBisHps, 1)}% captured`,
    `~${fmtInt(imp.cheap.goldMid)}g`,
    `~${fmtInt(imp.bis.goldMid)}g`,
    `${fixed(imp.cheapPctOfBisGold, 1)}% of BiS`,
    `Save ~${fmtInt(deltaGold)}g`,
  ];
  for (const text of expected) {
    assert.match(svg, new RegExp(escapeRegExp(text)), `ROI svg must contain ${text}`);
  }
  assert.ok(imp.bis.goldMid >= imp.cheap.goldMid, 'BiS gold must be >= Cheap gold');
  assert.ok(imp.bis.dpsMid >= imp.cheap.dpsMid, 'BiS DPS must be >= Cheap DPS');

  const emptySvg = renderCheapVsBisRoiSvg(null);
  assertValidSvg(emptySvg, 'emptyRoi');
  assert.match(emptySvg, /\+0\.0 DPS/);
});

test('renderTopImpactPlayersSvg lists top 6 players with Cheap + BiS bars and profile links', async () => {
  const audit = await loadAudit();
  const svg = renderTopImpactPlayersSvg(audit.players);
  assertValidSvg(svg, 'topImpactPlayers');

  const ranked = rankTopPlayers(audit.players);
  assert.ok(ranked.length >= 1, 'Expected at least one ranked impact player in live audit');
  const links = svg.match(/<a href="\/[^"]+"/g) || [];
  assert.equal(links.length, ranked.length, `Expected ${ranked.length} top player links, got ${links.length}`);

  for (const r of ranked) {
    assert.match(svg, new RegExp(escapeRegExp(truncate18(r.name))), `Top svg must list ${r.name}`);
  }
  const top = ranked[0];
  assert.match(svg, new RegExp(escapeRegExp(`+${fixed(top.cheapVal, 1)}`)));
  assert.match(svg, new RegExp(escapeRegExp(`~${fmtInt(top.cheapGold)}g`)));
  assert.match(svg, new RegExp(escapeRegExp(`~${fmtInt(top.bisGold)}g`)));

  const emptySvg = renderTopImpactPlayersSvg([]);
  assertValidSvg(emptySvg, 'emptyTopPlayers');
  assert.match(emptySvg, /No recoverable DPS or eHPS/);
});

function isCoveredComparison(player) {
  return (player.impact.missingSlotsCount || 0) === 0
    && (Number(player.impact.cheap?.goldMid) || 0) === 0
    && (Number(player.impact.bis?.goldMid) || 0) === 0;
}

function assertComparisonThroughput(svg, player) {
  const exp = expectedComparisonLabels(player);
  if (isCoveredComparison(player)) {
    assert.match(svg, /0g/);
    return;
  }
  if (exp.throughput) assert.match(svg, new RegExp(escapeRegExp(exp.throughput)));
  assert.match(svg, new RegExp(escapeRegExp(exp.cheapGold)));
}

function assertComparisonSvgFor(svg, player, label) {
  assertValidSvg(svg, label);
  assertComparisonThroughput(svg, player);
}

function findAuditPlayer(audit, predicate, label) {
  const player = audit.players.find(predicate);
  assert.ok(player, `${label} missing from live audit`);
  return player;
}

function assertTankComparison(svg, tank) {
  assertValidSvg(svg, 'tankComparison');
  if (isCoveredComparison(tank)) return;
  assert.match(svg, /Mitigation Only/);
  assert.match(svg, new RegExp(escapeRegExp(`~${fmtInt(tank.impact.cheap.goldMid)}g`)));
}

test('renderPlayerComparisonSvg handles DPS, Healer, Tank, zero-slot, and unverified players', async () => {
  const audit = await loadAudit();

  for (const slug of ['jug-oathbrew']) {
    const player = findAuditPlayer(audit, (p) => p.slug === slug, slug);
    assertComparisonSvgFor(renderPlayerComparisonSvg(player), player, `${slug}Comparison`);
  }

  const lodie = findAuditPlayer(audit, (p) => p.name === 'Lodie Thunderbeard', 'Lodie Thunderbeard');
  assertComparisonSvgFor(renderPlayerComparisonSvg(lodie), lodie, 'lodieComparison');

  const tank = findAuditPlayer(audit, (p) => p.role === 'TANK', 'Expected at least one TANK player in live audit');
  assertTankComparison(renderPlayerComparisonSvg(tank), tank);
  assert.equal(Number(tank.impact.cheap.dpsMid) || 0, 0, 'Tank cheap DPS must be 0');
  assert.equal(Number(tank.impact.cheap.hpsMid) || 0, 0, 'Tank cheap HPS must be 0');

  const coveredPlayer = {
    name: 'Covered Hero',
    status: 'OK',
    impact: {
      primaryMetric: 'DPS',
      missingSlotsCount: 0,
      cheap: { dpsMid: 0, hpsMid: 0, goldMid: 0, surv: {} },
      bis: { dpsMid: 0, hpsMid: 0, goldMid: 0, surv: {} },
    },
  };
  const coveredSvg = renderPlayerComparisonSvg(coveredPlayer);
  assertValidSvg(coveredSvg, 'coveredComparison');
  assert.match(coveredSvg, /0g/);

  const verifySvg = renderPlayerComparisonSvg({ name: 'Blocked Hero', status: 'VERIFY' });
  assertValidSvg(verifySvg, 'verifyComparison');
  assert.match(verifySvg, /HTTP 403/);
});

test('all SVG renderers escape XML/XSS payloads safely', () => {
  const xss = '<script>alert("xss")</script>&';
  assert.equal(escapeXml(xss), '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;&amp;');

  const hostilePlayers = [
    {
      name: xss,
      slug: 'xss-hero',
      roleLabel: xss,
      status: 'OK',
      slots: [
        { slot: 'NECK', slotLabel: xss, applicable: true, verdict: 'MISSING' },
      ],
      impact: {
        primaryMetric: 'DPS',
        missingSlotsCount: 1,
        cheap: { dpsMid: 5, hpsMid: 0, goldMid: 10, surv: {} },
        bis: { dpsMid: 10, hpsMid: 0, goldMid: 20, surv: {} },
      },
    },
  ];

  const svgs = [
    renderMissingBySlotSvg(hostilePlayers),
    renderTopImpactPlayersSvg(hostilePlayers),
    renderPlayerComparisonSvg(hostilePlayers[0]),
  ];

  for (const svg of svgs) {
    assert.ok(!svg.includes('<script>'), 'Unescaped <script> tag found in SVG output');
    assert.ok(svg.includes('&lt;script&gt;'), 'Expected XML-escaped payload in SVG output');
  }
});
