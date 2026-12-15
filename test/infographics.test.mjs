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
  assert.match(raidDonut, /57\.1%/);
  assert.match(raidDonut, /93\/163/);
  assert.match(raidDonut, /#16A34A/);
  assert.match(raidDonut, /#DC2626/);
  assert.match(raidDonut, /#D97706/);

  const manaCheck = audit.players.find((p) => p.slug === 'mana-check');
  const manaApplicable = manaCheck.slots.filter((sl) => sl.applicable).length;
  const playerDonut = renderCoverageDonutSvg({
    covered: manaCheck.equippedValidQty,
    missing: manaCheck.missingQty,
    upgradeable: manaCheck.upgradeQty,
    total: manaApplicable,
    size: 112,
  });
  assertValidSvg(playerDonut, 'playerDonut');
  assert.match(playerDonut, /7\/9/);
  assert.match(playerDonut, /77\.8%/);

  const emptyDonut = renderCoverageDonutSvg({ covered: 0, missing: 0, upgradeable: 0, total: 0 });
  assertValidSvg(emptyDonut, 'emptyDonut');
  assert.match(emptyDonut, /0%/);
  assert.match(emptyDonut, /0\/0/);
});

test('renderMissingBySlotSvg sorts slots descending with exact missing + upgradeable counts', async () => {
  const audit = await loadAudit();
  const svg = renderMissingBySlotSvg(audit.players);
  assertValidSvg(svg, 'missingBySlot');

  assert.match(svg, />Neck</);
  assert.match(svg, />16</);
  assert.match(svg, />Legs</);
  assert.match(svg, />11/);
  assert.match(svg, />Back</);
  assert.match(svg, />11</);

  const neckIdx = svg.indexOf('>Neck<');
  const legsIdx = svg.indexOf('>Legs<');
  const handsIdx = svg.indexOf('>Hands<');
  assert.ok(neckIdx !== -1 && legsIdx !== -1 && handsIdx !== -1);
  assert.ok(neckIdx < legsIdx && legsIdx < handsIdx, 'Slots must be sorted descending');

  const emptySvg = renderMissingBySlotSvg([]);
  assertValidSvg(emptySvg, 'emptyMissingBySlot');
  assert.match(emptySvg, /0 missing/);
});

test('renderCheapVsBisRoiSvg renders raid DPS, eHPS, and gold savings', async () => {
  const audit = await loadAudit();
  const svg = renderCheapVsBisRoiSvg(audit.summary.impact);
  assertValidSvg(svg, 'cheapVsBisRoi');

  assert.match(svg, /\+63\.9 DPS/);
  assert.match(svg, /\+94\.2 DPS/);
  assert.match(svg, /67\.8% captured/);
  assert.match(svg, /\+13\.2 eHPS/);
  assert.match(svg, /\+43\.2 eHPS/);
  assert.match(svg, /30\.6% captured/);
  assert.match(svg, /~851g/);
  assert.match(svg, /~1,991g/);
  assert.match(svg, /42\.8% of BiS/);
  assert.match(svg, /Save ~1,140g/);

  const emptySvg = renderCheapVsBisRoiSvg(null);
  assertValidSvg(emptySvg, 'emptyRoi');
  assert.match(emptySvg, /\+0\.0 DPS/);
});

test('renderTopImpactPlayersSvg lists top 6 players with Cheap + BiS bars and profile links', async () => {
  const audit = await loadAudit();
  const svg = renderTopImpactPlayersSvg(audit.players);
  assertValidSvg(svg, 'topImpactPlayers');

  const links = svg.match(/<a href="\/[^"]+"/g) || [];
  assert.equal(links.length, 6, `Expected 6 top player links, got ${links.length}`);
  assert.match(svg, /Cornbob Porkbun/);
  assert.match(svg, /Jug Oathbrew/);
  assert.match(svg, /Tiny Smoke/);
  assert.match(svg, /~51g/);
  assert.match(svg, /~192g/);

  const emptySvg = renderTopImpactPlayersSvg([]);
  assertValidSvg(emptySvg, 'emptyTopPlayers');
  assert.match(emptySvg, /No recoverable DPS or eHPS/);
});

test('renderPlayerComparisonSvg handles DPS, Healer, Tank, zero-slot, and unverified players', async () => {
  const audit = await loadAudit();

  const manaCheck = audit.players.find((p) => p.slug === 'mana-check');
  const manaSvg = renderPlayerComparisonSvg(manaCheck);
  assertValidSvg(manaSvg, 'manaCheckComparison');
  assert.match(manaSvg, /\+2\.19 DPS/);
  assert.match(manaSvg, /~55g/);

  const lodie = audit.players.find((p) => p.name === 'Lodie Thunderbeard');
  const lodieSvg = renderPlayerComparisonSvg(lodie);
  assertValidSvg(lodieSvg, 'lodieComparison');
  assert.match(lodieSvg, /\+0\.63 DPS/);
  assert.match(lodieSvg, /~7g/);

  const tank = audit.players.find((p) => p.role === 'TANK');
  const tankSvg = renderPlayerComparisonSvg(tank);
  assertValidSvg(tankSvg, 'tankComparison');
  assert.match(tankSvg, /Mitigation Only/);
  assert.match(tankSvg, /~32g/);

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
