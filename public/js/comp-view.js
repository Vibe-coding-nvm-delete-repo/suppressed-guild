import { escapeHtml, getPlayerSlug } from './dom-helpers.js';
import {
  CLASS_META,
  classChipHtml,
  getBuffClass,
  getBuffIconUrl,
  getClassIconUrl,
  getClassSlug,
  getGuideIconUrl,
  getRoleIconUrl,
  getSpecIconUrl,
  linkifyPlayerNamesHtml,
  wowIconImg,
  wowIconUrl,
} from './wow-visuals.js';

const BADGE_CLASS = {
  COVERED: 'comp-badge-covered',
  THIN: 'comp-badge-thin',
  MISSING: 'comp-badge-missing',
  AT_TARGET: 'comp-badge-covered',
  BELOW_TARGET: 'comp-badge-missing',
  ABOVE_TARGET: 'comp-badge-thin',
};

const STATUS_LABEL = {
  BELOW_TARGET: 'Below Target',
  ABOVE_TARGET: 'Above Target',
  AT_TARGET: 'On Target',
};

const BUFF_FILTERS = [
  ['ALL', 'All'],
  ['NEEDS', 'Missing & Thin'],
  ['COVERED', 'Covered'],
];

const FALLBACK_RECRUITMENT = [
  { spec: 'Protection Paladin', className: 'Paladin', priority: 'High', status: 'Open', note: '3rd tank for 20-man / 4th tank for 2x 10-man splits plus 2nd Paladin Blessing (Kings/Might/Wisdom)' },
  { spec: 'Holy Paladin', className: 'Paladin', priority: 'High', status: 'Open', note: '4th/5th healer for 20-man & 2x 10-man splits plus 2nd Paladin Blessing (Prot or Holy fills our 2nd Paladin slot)' },
  { spec: 'Warlock', className: 'Warlock', priority: 'High', status: 'Open', note: '2nd Warlock so we run both Curse of the Elements (+10% all magic) and Curse of Recklessness together' },
  { spec: 'Restoration Shaman', className: 'Shaman', priority: 'High', status: 'Open', note: '4th/5th healer plus Mana Tide Totem (currently missing; both current Shamans are Enhancement)' },
  { spec: 'Marksmanship Hunter', className: 'Hunter', priority: 'Medium', status: 'Open', note: 'Ranged DPS plus fills our missing raid-wide +90 Ranged AP Trueshot Aura' },
  { spec: 'Feral / Balance Druid', className: 'Druid', priority: 'Closed', status: 'Covered', note: '3% raid-wide crit aura (Leader of the Pack) and Druid slots are covered (5/3) - friendly Druids are always welcome to chat' },
];

const FALLBACK_GUIDE_SECTIONS = [
  {
    id: 'raid-prep-enchants',
    title: 'Raid Prep, Enchants & Consumables',
    points: [
      'Arrive with your best available enchants and consumables ready before raid time',
      'Bring buff food, potions and bandages so the raid starts smoothly together',
      'A quick gear check before the pull helps the whole team shine',
    ],
  },
  {
    id: 'spec-talent-rotation',
    title: 'Specs, Talents & Log Reviews',
    points: [
      'Play the talent spec you have practiced and keep your rotation comfortable and consistent',
      'Whisper an officer any time for friendly spec or rotation guidance',
      'Let the raid lead know early if a fight needs a helpful off-spec swap',
    ],
  },
  {
    id: 'mechanics-comms-addons',
    title: 'Mechanics, Voice & Addons',
    points: [
      'Mechanics first, always - a clean mechanic saves the whole raid',
      'Listen for callouts, step out of danger quickly, and help teammates learn the fight',
      'Keep chat encouraging and focused; we win together and learn together',
    ],
  },
  {
    id: 'loot-dispute-process',
    title: 'Loot Council & Respectful Dispute Process',
    points: [
      'Whisper an officer after raid and we will talk loot questions through together',
      'Never mid-raid drama: keep focus on the pull and resolve questions calmly after raid',
      'Every loot decision aims to help the whole team grow stronger',
    ],
  },
  {
    id: 'week-1-2-mindset',
    title: 'Trial Period & Week 1-2 Progression Mindset',
    points: [
      'Weeks 1-2 are for learning mechanics, building synergy, and finding our rhythm',
      'Patience and good humor go a long way while everyone learns the fights',
      'Celebrate every milestone together - steady progress is the goal',
    ],
  },
];

function compOf(state) {
  return state?.audit?.raidComp || null;
}

function numOf(obj, key) {
  return Number(obj?.[key] ?? 0) || 0;
}

function entriesOf(obj) {
  return Object.entries(obj || {});
}

function namesHtml(names) {
  const list = (names || []).map((name) => escapeHtml(name));
  return list.join(', ') || 'None yet';
}

function badgeClass(status) {
  return BADGE_CLASS[status] || 'comp-badge-thin';
}

function statusLabel(status) {
  return STATUS_LABEL[status] || String(status || 'MISSING');
}

function badgeHtml(status) {
  const label = String(status || 'MISSING');
  return `<span class="comp-badge ${badgeClass(label)}">${escapeHtml(statusLabel(label))}</span>`;
}

function playerClassMapOf(state) {
  const map = new Map();
  for (const player of state?.audit?.players || []) {
    const className = player?.className || player?.class || '';
    if (player?.name && className) map.set(String(player.name), String(className));
  }
  return map;
}

function providersHtml(item, playerClassMap = new Map()) {
  const providers = item?.providers || [];
  if (providers.length === 0) return '<span class="comp-none">None yet</span>';
  const buffClass = getBuffClass(item.id || item.name);
  const chips = providers.map((name) => classChipHtml(name, playerClassMap.get(name) || buffClass || ''));
  return `<span class="comp-buff-providers">${chips.join(' ')}</span>`;
}

function classNameOfRecruit(item) {
  if (item?.className) return String(item.className);
  const spec = String(item?.spec || '');
  for (const label of Object.keys(CLASS_META)) {
    if (spec.includes(label)) return label;
  }
  return '';
}

function classBarHtml(className, entry) {
  const ideal = numOf(entry, 'ideal');
  const count = numOf(entry, 'count');
  const pct = ideal > 0 ? Math.min(100, Math.round((count / ideal) * 100)) : 0;
  const label = `${escapeHtml(className)} ${count} of ${ideal}`;
  return `<div class="wow-class-bar-track" role="img" aria-label="${label}"><div class="wow-class-bar-fill" style="width:${pct}%"></div></div>`;
}

function playerChipsHtml(names, className, playerClassMap = new Map()) {
  const list = names || [];
  if (list.length === 0) return '<span class="comp-none">None yet</span>';
  return list.map((name) => classChipHtml(name, playerClassMap.get(name) || className)).join(' ');
}

function providerRuleText(item) {
  if (typeof item?.providerRule === 'string' && item.providerRule) return item.providerRule;
  return (item?.aliases || []).join(' / ');
}

function matchesBuffFilter(item, filter) {
  if (filter === 'ALL') return true;
  if (filter === 'COVERED') return item.status === 'COVERED';
  return item.status !== 'COVERED';
}

function filteredBuffs(comp, filter) {
  const items = comp?.buffCoverage?.items || [];
  return items.filter((item) => matchesBuffFilter(item, filter));
}

function buffClassTagHtml(item) {
  const buffClass = getBuffClass(item.id || item.name);
  if (!buffClass) return '';
  return `<span class="wow-class-tag wow-cls-${getClassSlug(buffClass)}">${escapeHtml(buffClass)}</span>`;
}

function buffRowHtml(item, playerClassMap = new Map()) {
  const buffClass = getBuffClass(item.id || item.name);
  const icon = wowIconImg(getBuffIconUrl(item.id || item.name), item.name || item.id || '', 24);
  return `<tr class="comp-buff-row" data-status="${escapeHtml(item.status || 'MISSING')}">
    <td><div class="wow-buff-title wow-cls-${getClassSlug(buffClass || '')}">${icon}<span class="wow-buff-title-text"><strong>${escapeHtml(item.name || item.id || 'Buff')}</strong><span class="comp-cell-sub">${escapeHtml(providerRuleText(item))}</span></span></div>${buffClassTagHtml(item)}</td>
    <td>${escapeHtml(item.category || 'Raid Buff')}</td>
    <td>${escapeHtml(item.priority || 'High')}</td>
    <td>${badgeHtml(item.status)}</td>
    <td>${providersHtml(item, playerClassMap)}</td>
  </tr>`;
}

function buffRowsHtml(comp, filter, playerClassMap) {
  const rows = filteredBuffs(comp, filter).map((item) => buffRowHtml(item, playerClassMap)).join('');
  return rows || '<tr class="comp-buff-row"><td colspan="5">No buffs match this filter yet.</td></tr>';
}

function filterPillHtml(activeFilter, id, label) {
  const active = id === activeFilter ? ' active' : '';
  return `<button type="button" class="comp-filter-pill${active}" data-comp-filter="${escapeHtml(id)}" aria-pressed="${id === activeFilter}">${escapeHtml(label)}</button>`;
}

function filterBarHtml(activeFilter) {
  return BUFF_FILTERS.map(([id, label]) => filterPillHtml(activeFilter, id, label)).join('');
}

function kpiCardHtml(label, value, sub) {
  return `<article class="comp-kpi-card"><div class="comp-kpi-label">${escapeHtml(label)}</div><div class="comp-kpi-value">${escapeHtml(value)}</div><div class="comp-kpi-sub">${escapeHtml(sub)}</div></article>`;
}

function coveragePctOf(comp) {
  const coverage = comp?.buffCoverage;
  if (!coverage) return '—';
  return `${numOf(coverage, 'coveragePct')}%`;
}

function fullCountOf(coverage) {
  if (coverage && typeof coverage.fullCount === 'number') return coverage.fullCount;
  return Math.max(0, numOf(coverage, 'coveredCount') - numOf(coverage, 'thinCount'));
}

function coverageSubOf(coverage) {
  const coveredCount = numOf(coverage, 'coveredCount');
  const totalCount = numOf(coverage, 'totalCount');
  const fullCount = fullCountOf(coverage);
  const thinCount = numOf(coverage, 'thinCount');
  const missingCount = numOf(coverage, 'missingCount');
  return `${coveredCount}/${totalCount} buffs covered · ${fullCount} full · ${thinCount} thin · ${missingCount} missing`;
}

function splitLabelOf(comp) {
  const split = comp?.tenManSplit;
  if (!split) return '—';
  return split.readyForTwoGroups ? 'Ready 2x 10-Man' : 'Building';
}

function recruitmentOf(comp) {
  const list = comp?.recruitment;
  if (Array.isArray(list) && list.length > 0) return list;
  return FALLBACK_RECRUITMENT;
}

function openRecruitment(list) {
  return list.filter((item) => item.status !== 'Covered');
}

function coveredRecruitment(list) {
  return list.filter((item) => item.status === 'Covered');
}

function priorityNeedsOf(comp) {
  return openRecruitment(recruitmentOf(comp)).length;
}

function roleCardHtml(pair) {
  const [role, entry] = pair;
  const icon = wowIconImg(getRoleIconUrl(role), '', 22);
  return `<article class="comp-role-card">
    <div class="comp-card-head"><span class="wow-inline-name">${icon}<h3>${escapeHtml(role)}</h3></span>${badgeHtml(entry.status)}</div>
    <p class="comp-card-meta">${numOf(entry, 'count')} current · ideal ${numOf(entry, 'min')}-${numOf(entry, 'ideal')} for 20-man</p>
    <p class="comp-card-players">${namesHtml(entry.players)}</p>
  </article>`;
}

function classCardHtml(pair, playerClassMap) {
  const [className, entry] = pair;
  const icon = wowIconImg(getClassIconUrl(className), '', 24);
  return `<article class="comp-class-card wow-class-card wow-cls-${getClassSlug(className)}">
    <div class="comp-card-head"><span class="wow-inline-name">${icon}<h3 class="wow-class-title">${escapeHtml(className)}</h3></span>${badgeHtml(entry.status)}</div>
    <p class="comp-card-meta">${numOf(entry, 'count')} current · target ${numOf(entry, 'ideal')}</p>
    ${classBarHtml(className, entry)}
    <p class="comp-card-note">${escapeHtml(entry.note || '')}</p>
    <p class="comp-card-players">${playerChipsHtml(entry.players, className, playerClassMap)}</p>
  </article>`;
}

function idealSectionHtml(comp, playerClassMap) {
  const coverage = comp?.buffCoverage || {};
  const kpis = [
    kpiCardHtml('Current Roster', `${numOf(comp, 'totalPlayers')} raiders`, 'Suppressed 20-man roster'),
    kpiCardHtml('Buff Coverage', coveragePctOf(comp), coverageSubOf(coverage)),
    kpiCardHtml('10-Man Split Readiness', splitLabelOf(comp), '2x 10-Man Barrow Deeps groups'),
    kpiCardHtml('Priority Needs', `${priorityNeedsOf(comp)} open`, 'Recruitment priorities below'),
  ].join('');
  return `<section class="comp-section" aria-label="Ideal 20-Man Comp">
    <div class="comp-section-head"><div><h2>Ideal 20-Man Comp vs. Suppressed Roster</h2>
    <p class="comp-sub">Current roster against the ideal 20-man target, role by role and class by class.</p></div></div>
    <div class="comp-kpi-grid">${kpis}</div>
    <div class="comp-role-grid">${entriesOf(comp?.roleBreakdown).map(roleCardHtml).join('')}</div>
    <h3 class="comp-subhead">Class Distribution</h3>
    <div class="comp-class-grid">${entriesOf(comp?.classBreakdown).map((pair) => classCardHtml(pair, playerClassMap)).join('')}</div>
  </section>`;
}

function buffSectionHtml(comp, filter, playerClassMap) {
  const coverage = comp?.buffCoverage || {};
  return `<section class="comp-section" aria-label="Raid Buff and Debuff Coverage Matrix">
    <div class="comp-section-head"><div><h2>Raid Buff &amp; Debuff Coverage Matrix</h2>
    <p class="comp-sub">${numOf(coverage, 'coveredCount')}/${numOf(coverage, 'totalCount')} covered (${coveragePctOf(comp)}) · ${numOf(coverage, 'thinCount')} THIN · ${numOf(coverage, 'missingCount')} MISSING. Click a provider to open their profile.</p></div>
    <div class="comp-filter-bar" role="group" aria-label="Filter buff coverage">${filterBarHtml(filter)}</div></div>
    <div class="comp-table-wrap"><table class="comp-table">
      <thead><tr><th scope="col">Buff / Debuff</th><th scope="col">Category</th><th scope="col">Priority</th><th scope="col">Status</th><th scope="col">Providers</th></tr></thead>
      <tbody>${buffRowsHtml(comp, filter, playerClassMap)}</tbody>
    </table></div>
  </section>`;
}

function recruitCardHtml(item) {
  const className = classNameOfRecruit(item);
  const icon = wowIconImg(getSpecIconUrl(item.spec, item.className || className), '', 24);
  return `<article class="comp-recruit-card wow-class-card wow-cls-${getClassSlug(item.className || className)}">
    <div class="comp-card-head"><span class="wow-inline-name">${icon}<h3 class="wow-class-title">${escapeHtml(item.spec || 'Recruit')}</h3></span><span class="comp-badge comp-badge-thin">${escapeHtml(item.priority || 'High')}</span></div>
    <p class="comp-card-note">${escapeHtml(item.note || '')}</p>
  </article>`;
}

function totalRaidersOf(split) {
  if (split && typeof split.totalRaiders === 'number') return split.totalRaiders;
  return numOf(split, 'tanks') + numOf(split, 'healers') + numOf(split, 'dps');
}

function shortfallsOf(split) {
  if (Array.isArray(split?.shortfalls) && split.shortfalls.length > 0) return split.shortfalls.join(' · ');
  if (split?.bottleneck) return String(split.bottleneck);
  return 'None';
}

function splitCardHtml(comp) {
  const split = comp?.tenManSplit || {};
  const readyText = split.readyForTwoGroups ? 'Ready: two groups of 10 can form' : 'Building toward two groups of 10';
  const neededRaiders = numOf(split, 'neededRaiders') || 20;
  return `<article class="comp-split-card">
    <div class="comp-card-head"><h3>2x 10-Man Barrow Deeps Split</h3>${badgeHtml(split.readyForTwoGroups ? 'COVERED' : 'THIN')}</div>
    <p class="comp-card-meta">${escapeHtml(readyText)} · ${splitLabelOf(comp)}</p>
    <ul class="comp-split-list">
      <li>Headcount: ${totalRaidersOf(split)} / ${neededRaiders} needed</li>
      <li><span class="wow-inline-name">${wowIconImg(getRoleIconUrl('Tank'), '', 22)}<span>Tanks: ${numOf(split, 'tanks')} / 4 needed (2 per 10-man group)</span></span></li>
      <li><span class="wow-inline-name">${wowIconImg(getRoleIconUrl('Healer'), '', 22)}<span>Healers: ${numOf(split, 'healers')} / 4 needed</span></span></li>
      <li><span class="wow-inline-name">${wowIconImg(getRoleIconUrl('DPS'), '', 22)}<span>DPS: ${numOf(split, 'dps')} / 12 needed</span></span></li>
      <li>Shortfalls: ${escapeHtml(shortfallsOf(split))}</li>
      <li>Bottleneck: ${escapeHtml(split.bottleneck || shortfallsOf(split))}</li>
    </ul>
    <p class="comp-card-note">Tank bottleneck watch: ${numOf(split, 'tanks')} tanks ready now - alt-run readiness builds as tanks and healers join.</p>
  </article>`;
}

function coveredCalloutHtml(list) {
  const covered = coveredRecruitment(list);
  const names = covered.map((item) => escapeHtml(item.spec || '')).filter(Boolean).join(', ');
  const roleText = names ? `${names}. ` : '';
  return `<div class="comp-covered-callout"><strong>Covered role:</strong> ${roleText}Friendly players are always welcome to chat with us.</div>`;
}

function recruitmentSectionHtml(comp) {
  const list = recruitmentOf(comp);
  const cards = openRecruitment(list).map(recruitCardHtml).join('');
  return `<section class="comp-section" aria-label="Recruitment Priorities and 2x 10-Man Split">
    <div class="comp-section-head"><div><h2>Active Recruitment &amp; 2x 10-Man Split Readiness</h2>
    <p class="comp-sub">Priority recruiting for the 20-man ideal comp and both Barrow Deeps 10-man groups.</p></div></div>
    <h3 class="comp-subhead">Recruitment Priorities</h3>
    <div class="comp-recruit-grid">${cards}</div>
    ${coveredCalloutHtml(list)}
    ${splitCardHtml(comp)}
  </section>`;
}

function guideSectionsOf(comp) {
  const sections = comp?.guidelines?.sections;
  if (Array.isArray(sections) && sections.length > 0) return sections;
  return FALLBACK_GUIDE_SECTIONS;
}

function onePagerPlayerMapOf(guidelines, playerClassMap) {
  const map = new Map(playerClassMap || []);
  for (const card of guidelines?.contacts || []) {
    for (const player of card.players || []) {
      if (player?.name && player?.className && !map.has(String(player.name))) map.set(String(player.name), String(player.className));
    }
  }
  return map;
}

function contactPlayerHtml(player, playerClassMap) {
  const cls = player?.className || playerClassMap?.get(player?.name) || '';
  const chip = classChipHtml(player?.name || '', cls, { link: true, size: 16 });
  const note = player?.note ? `<span class="comp-onepager-contact-note">${escapeHtml(player.note)}</span>` : '';
  return `<div class="comp-onepager-contact-player">${chip}${note}</div>`;
}

function contactCardHtml(card, playerClassMap) {
  const players = (card.players || []).map((player) => contactPlayerHtml(player, playerClassMap)).join('');
  const fallback = card.fallbackText ? `<p class="comp-onepager-contact-fallback">${linkifyPlayerNamesHtml(card.fallbackText, playerClassMap)}</p>` : '';
  const badge = card.roleBadge ? `<span class="comp-badge comp-badge-thin">${escapeHtml(card.roleBadge)}</span>` : '';
  const icon = wowIconImg(wowIconUrl(card.icon || ''), '', 22);
  return `<article class="comp-onepager-contact"><div class="comp-card-head"><span class="wow-inline-name">${icon}<h3>${escapeHtml(card.roleTitle || 'Contact')}</h3></span>${badge}</div>${players}${fallback}</article>`;
}

function contactsSectionHtml(guidelines, playerClassMap) {
  const list = guidelines?.contacts;
  if (!Array.isArray(list) || list.length === 0) return '';
  const cards = list.map((card) => contactCardHtml(card, playerClassMap)).join('');
  return `<h3 class="comp-onepager-subhead">Leadership &amp; Role Mentors</h3><div class="comp-onepager-contacts">${cards}</div>`;
}

function quickLinkHtml(link) {
  const route = String(link?.route || '/');
  const icon = wowIconImg(wowIconUrl(link?.icon || ''), '', 20);
  return `<a class="comp-onepager-quicklink" href="${escapeHtml(route)}" data-route="${escapeHtml(route)}">${icon}<span class="comp-onepager-quicklink-text"><strong>${escapeHtml(link?.label || route)}</strong><span>${escapeHtml(link?.sub || '')}</span></span></a>`;
}

function quickLinksSectionHtml(guidelines) {
  const list = guidelines?.quickLinks;
  if (!Array.isArray(list) || list.length === 0) return '';
  return `<h3 class="comp-onepager-subhead">Quick-Link Hub</h3><div class="comp-onepager-quicklinks">${list.map(quickLinkHtml).join('')}</div>`;
}

function guideCardHtml(section, playerClassMap) {
  const points = (section.points || []).map((point) => `<li>${linkifyPlayerNamesHtml(point, playerClassMap)}</li>`).join('');
  const summary = section.summary ? `<p class="comp-onepager-summary">${escapeHtml(section.summary)}</p>` : '';
  const icon = wowIconImg(getGuideIconUrl(section.id || section.title || ''), '', 20);
  return `<article class="comp-guide-card"><div class="wow-inline-name">${icon}<h3>${escapeHtml(section.title || 'Guidelines')}</h3></div>${summary}<ul>${points}</ul></article>`;
}

function guidelinesSectionHtml(comp, playerClassMap) {
  const guidelines = comp?.guidelines || {};
  const title = guidelines.title || 'Guild Expectations & Loot Guidelines (Recruit 1-Pager)';
  const mentorMap = onePagerPlayerMapOf(guidelines, playerClassMap);
  const cards = guideSectionsOf(comp).map((section) => guideCardHtml(section, mentorMap)).join('');
  const welcome = guidelines.welcome || 'Welcome to Suppressed! We help everyone arrive prepared and progress together.';
  return `<section class="comp-section comp-onepager-section" aria-label="Guild Expectations and Loot Guidelines 1-Pager">
    <div class="comp-onepager">
      <div class="comp-section-head"><div><h2>${escapeHtml(title)}</h2>
      <p class="comp-sub">${escapeHtml(welcome)}</p></div>
      <button type="button" id="compPrintBtn" class="btn btn-primary comp-print-btn">Print / Save 1-Pager</button></div>
      ${contactsSectionHtml(guidelines, mentorMap)}
      ${quickLinksSectionHtml(guidelines)}
      <div class="comp-guide-grid">${cards}</div>
    </div>
  </section>`;
}

export function renderCompView(state) {
  const panel = document.getElementById('panel-comp');
  if (!panel) return;
  const comp = compOf(state);
  const filter = state?.compBuffFilter || 'ALL';
  const playerClassMap = playerClassMapOf(state);
  panel.innerHTML = `<div class="comp-stack">
    ${idealSectionHtml(comp, playerClassMap)}
    ${buffSectionHtml(comp, filter, playerClassMap)}
    ${recruitmentSectionHtml(comp)}
    ${guidelinesSectionHtml(comp, playerClassMap)}
  </div>`;
}

export function wireCompEvents(state) {
  const panel = document.getElementById('panel-comp');
  if (!panel) return;
  panel.addEventListener('click', (event) => {
    const filterBtn = event.target.closest('[data-comp-filter]');
    if (filterBtn) {
      state.compBuffFilter = filterBtn.dataset.compFilter || 'ALL';
      renderCompView(state);
      return;
    }
    const printBtn = event.target.closest('.comp-print-btn');
    if (printBtn) window.print();
  });
}
