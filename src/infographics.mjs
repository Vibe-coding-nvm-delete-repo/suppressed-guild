/**
 * Pure-ESM, zero-dependency inline SVG infographic generators for Suppressed Guild.
 * Safe for both Node unit tests and browser ES module imports.
 */

export {
  escapeXml,
  renderCoverageDonutSvg,
  renderMissingBySlotSvg,
} from './infographics-core.mjs';

export {
  renderCheapVsBisRoiSvg,
  renderTopImpactPlayersSvg,
  renderPlayerComparisonSvg,
} from './infographics-impact.mjs';
