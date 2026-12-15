import {
  FIGHT_DURATIONS,
  MARKET_PRICE_NOTE,
  SPEC_COEFFICIENTS,
  round2,
  round1,
  accumulateSurv,
  emptyTotals,
  accumulateTotals,
  detectSpecProfile,
} from './impact-tables.mjs';
import { computeSlotImpact } from './impact-slots.mjs';

export { FIGHT_DURATIONS, MARKET_PRICE_NOTE, SPEC_COEFFICIENTS, detectSpecProfile, computeSlotImpact };

function emptyPlayerImpact() {
  return {
    specKey: 'UNKNOWN',
    specProfileLabel: 'Unverified',
    primaryMetric: 'DPS',
    missingSlotsCount: 0,
    slotBreakdown: [],
    cheap: emptyTotals(),
    bis: emptyTotals(),
    deltaGoldLow: 0,
    deltaGoldMid: 0,
    deltaGoldHigh: 0,
    dpsPer100gCheap: 0,
    dpsPer100gBis: 0,
    hpsPer100gCheap: 0,
    hpsPer100gBis: 0,
    valuePer100gCheap: 0,
    valuePer100gBis: 0,
    fightExtraDmgCheapMid: 0,
    fightExtraDmgBisMid: 0,
    fightExtraHealCheapMid: 0,
    fightExtraHealBisMid: 0,
  };
}

function getPrimaryMetric(spec) {
  if (spec.isTank) return 'MITIGATION';
  return spec.isHealer ? 'HPS' : 'DPS';
}

function per100g(val, gold) {
  return gold > 0 ? round2((val / gold) * 100) : 0;
}

/**
 * Computes player-level Cheap vs BiS DPS/HPS & Gold Cost impact across missing/upgradeable slots ONLY.
 */
export function computePlayerImpact(player) {
  if (!player || player.status !== 'OK' || !Array.isArray(player.slots)) {
    return emptyPlayerImpact();
  }

  const spec = detectSpecProfile(player);
  const slotBreakdown = [];
  const cheap = emptyTotals();
  const bis = emptyTotals();

  for (const slotObj of player.slots) {
    const slotImpact = computeSlotImpact(slotObj, player, spec);
    if (!slotImpact) continue;
    slotBreakdown.push(slotImpact);
    accumulateTotals(cheap, slotImpact.cheap);
    accumulateTotals(bis, slotImpact.bis);
  }

  const dpsPer100gCheap = per100g(cheap.dpsMid, cheap.goldMid);
  const dpsPer100gBis = per100g(bis.dpsMid, bis.goldMid);
  const hpsPer100gCheap = per100g(cheap.hpsMid, cheap.goldMid);
  const hpsPer100gBis = per100g(bis.hpsMid, bis.goldMid);

  const primaryMetric = getPrimaryMetric(spec);
  const valuePer100gCheap = primaryMetric === 'HPS' ? hpsPer100gCheap : primaryMetric === 'DPS' ? dpsPer100gCheap : 0;
  const valuePer100gBis = primaryMetric === 'HPS' ? hpsPer100gBis : primaryMetric === 'DPS' ? dpsPer100gBis : 0;

  return {
    specKey: spec.key,
    specProfileLabel: spec.label,
    primaryMetric,
    missingSlotsCount: slotBreakdown.length,
    slotBreakdown,
    cheap,
    bis,
    deltaGoldLow: round1(Math.max(0, bis.goldLow - cheap.goldLow)),
    deltaGoldMid: round1(Math.max(0, bis.goldMid - cheap.goldMid)),
    deltaGoldHigh: round1(Math.max(0, bis.goldHigh - cheap.goldHigh)),
    dpsPer100gCheap,
    dpsPer100gBis,
    hpsPer100gCheap,
    hpsPer100gBis,
    valuePer100gCheap,
    valuePer100gBis,
    fightExtraDmgCheapMid: Math.round(cheap.dpsMid * FIGHT_DURATIONS.totalSec),
    fightExtraDmgBisMid: Math.round(bis.dpsMid * FIGHT_DURATIONS.totalSec),
    fightExtraHealCheapMid: Math.round(cheap.hpsMid * FIGHT_DURATIONS.totalSec),
    fightExtraHealBisMid: Math.round(bis.hpsMid * FIGHT_DURATIONS.totalSec),
  };
}

function addTierTotals(acc, tier) {
  acc.dpsLow = round2(acc.dpsLow + tier.dpsLow);
  acc.dpsMid = round2(acc.dpsMid + tier.dpsMid);
  acc.dpsHigh = round2(acc.dpsHigh + tier.dpsHigh);
  acc.hpsLow = round2(acc.hpsLow + tier.hpsLow);
  acc.hpsMid = round2(acc.hpsMid + tier.hpsMid);
  acc.hpsHigh = round2(acc.hpsHigh + tier.hpsHigh);
  acc.goldLow = round1(acc.goldLow + tier.goldLow);
  acc.goldMid = round1(acc.goldMid + tier.goldMid);
  acc.goldHigh = round1(acc.goldHigh + tier.goldHigh);
  accumulateSurv(acc.surv, tier.surv);
}

/**
 * Computes raid-wide totals strictly as the sum of verified per-player impacts.
 */
export function computeRaidImpact(players) {
  const safePlayers = Array.isArray(players) ? players : [];
  const cheap = emptyTotals();
  const bis = emptyTotals();
  let totalMissingSlots = 0;

  for (const p of safePlayers) {
    if (p?.status !== 'OK' || !p.impact) continue;
    totalMissingSlots += p.impact.missingSlotsCount || 0;
    addTierTotals(cheap, p.impact.cheap);
    addTierTotals(bis, p.impact.bis);
  }

  return {
    totalMissingSlots,
    minorSpeedCount: cheap.surv.minorSpeed,
    cheap,
    bis,
    deltaGoldLow: round1(Math.max(0, bis.goldLow - cheap.goldLow)),
    deltaGoldMid: round1(Math.max(0, bis.goldMid - cheap.goldMid)),
    deltaGoldHigh: round1(Math.max(0, bis.goldHigh - cheap.goldHigh)),
    cheapPctOfBisDps: bis.dpsMid > 0 ? round1((cheap.dpsMid / bis.dpsMid) * 100) : 0,
    cheapPctOfBisHps: bis.hpsMid > 0 ? round1((cheap.hpsMid / bis.hpsMid) * 100) : 0,
    cheapPctOfBisGold: bis.goldMid > 0 ? round1((cheap.goldMid / bis.goldMid) * 100) : 0,
    fightDurations: FIGHT_DURATIONS,
    projections: {
      bandalarExtraDmgCheap: Math.round(cheap.dpsMid * FIGHT_DURATIONS.bandalarSec),
      bandalarExtraDmgBis: Math.round(bis.dpsMid * FIGHT_DURATIONS.bandalarSec),
      oldGloomlurkerExtraDmgCheap: Math.round(cheap.dpsMid * FIGHT_DURATIONS.oldGloomlurkerSec),
      oldGloomlurkerExtraDmgBis: Math.round(bis.dpsMid * FIGHT_DURATIONS.oldGloomlurkerSec),
      totalFightExtraDmgCheap: Math.round(cheap.dpsMid * FIGHT_DURATIONS.totalSec),
      totalFightExtraDmgBis: Math.round(bis.dpsMid * FIGHT_DURATIONS.totalSec),
      totalFightExtraHealCheap: Math.round(cheap.hpsMid * FIGHT_DURATIONS.totalSec),
      totalFightExtraHealBis: Math.round(bis.hpsMid * FIGHT_DURATIONS.totalSec),
    },
    marketNote: MARKET_PRICE_NOTE,
  };
}

const tpBis = (imp) => (imp?.bis?.dpsMid || 0) + (imp?.bis?.hpsMid || 0);
const tpCheap = (imp) => (imp?.cheap?.dpsMid || 0) + (imp?.cheap?.hpsMid || 0);
const survScore = (s) =>
  (s?.armor || 0) + (s?.hp || 0) + (s?.mana || 0) + (s?.defense || 0) * 20 + (s?.spirit || 0) * 2 + (s?.minorSpeed || 0) * 15;

const IMPACT_SORT_HANDLERS = {
  name: (a, b, dir) => String(a?.name || '').localeCompare(String(b?.name || '')) * dir,
  role: (a, b, dir) => String(a?.roleLabel || '').localeCompare(String(b?.roleLabel || '')) * dir,
  missingSlots: (a, b, dir) => ((a?.impact?.missingSlotsCount || 0) - (b?.impact?.missingSlotsCount || 0)) * dir,
  cheapImpact: (a, b, dir) => (tpCheap(a?.impact) - tpCheap(b?.impact)) * dir,
  bisImpact: (a, b, dir) => (tpBis(a?.impact) - tpBis(b?.impact)) * dir,
  cheapGold: (a, b, dir) => ((a?.impact?.cheap?.goldMid || 0) - (b?.impact?.cheap?.goldMid || 0)) * dir,
  bisGold: (a, b, dir) => ((a?.impact?.bis?.goldMid || 0) - (b?.impact?.bis?.goldMid || 0)) * dir,
  deltaGold: (a, b, dir) => ((a?.impact?.deltaGoldMid || 0) - (b?.impact?.deltaGoldMid || 0)) * dir,
  valuePer100g: (a, b, dir) => ((a?.impact?.valuePer100gCheap || 0) - (b?.impact?.valuePer100gCheap || 0)) * dir,
  surv: (a, b, dir) => (survScore(a?.impact?.cheap?.surv) - survScore(b?.impact?.cheap?.surv)) * dir,
};

function compareDefaultImpact(a, b) {
  const diff = tpBis(b?.impact) - tpBis(a?.impact);
  if (diff !== 0) return diff;
  const cheapDiff = tpCheap(b?.impact) - tpCheap(a?.impact);
  if (cheapDiff !== 0) return cheapDiff;
  return String(a?.name || '').localeCompare(String(b?.name || ''));
}

/**
 * Deterministic comparator for the DPS/HPS & Gold Cost table.
 */
export function compareImpactPlayers(a, b, sortKey = 'default', sortDir = 'desc') {
  const aOk = a?.status === 'OK';
  const bOk = b?.status === 'OK';
  if (aOk !== bOk) return aOk ? -1 : 1;
  if (sortKey === 'default') return compareDefaultImpact(a, b);

  const handler = IMPACT_SORT_HANDLERS[sortKey];
  const cmp = handler ? handler(a, b, sortDir === 'asc' ? 1 : -1) : 0;
  return cmp !== 0 ? cmp : String(a?.name || '').localeCompare(String(b?.name || ''));
}
