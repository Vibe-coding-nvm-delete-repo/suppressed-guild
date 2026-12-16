import { escapeHtml, getPlayerSlug } from './dom-helpers.js';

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
  { spec: 'Retribution Paladin', priority: 'High', status: 'Open', note: 'Strong melee damage and raid support for our paladin team' },
  { spec: 'Protection Paladin', priority: 'High', status: 'Open', note: 'Third tank flexibility for the 20-man and both 10-man groups' },
  { spec: 'Warlock', priority: 'High', status: 'Open', note: 'Growing toward 2 Mages and 2 Warlocks for steady ranged damage' },
  { spec: 'Shadow Priest', priority: 'High', status: 'Open', note: 'Shadow Weaving and support for our caster team' },
  { spec: 'Hunter', priority: 'High', status: 'Open', note: 'Reliable ranged damage and Trueshot Aura' },
  { spec: 'Enhancement Shaman', priority: 'High', status: 'Open', note: 'Windfury Totem support that lifts our melee groups' },
  { spec: 'Balance Druid', priority: 'High', status: 'Open', note: 'Moonkin Aura support for our caster groups' },
  { spec: 'Feral Druid', priority: 'Closed', status: 'Covered', note: 'Bear/Cat covered with a flexible off-spec' },
];

const FALLBACK_GUIDE_SECTIONS = [
  {
    title: 'Raid Prep & Enchants',
    points: [
      'Arrive with your best available enchants, gems and consumables ready before raid time',
      'Bring buff food, potions and bandages so the raid starts smoothly together',
      'A quick gear check before the pull helps the whole team shine',
    ],
  },
  {
    title: 'Spec/Talent & Rotation Readiness',
    points: [
      'Play the talent spec you have practiced and keep your rotation comfortable and consistent',
      'Whisper an officer any time for friendly spec or rotation guidance',
      'Let the raid lead know early if a fight needs a helpful off-spec swap',
    ],
  },
  {
    title: 'Mechanics & Team-First Culture',
    points: [
      'Mechanics first, always - a clean mechanic saves the whole raid',
      'Listen for callouts, step out of danger quickly, and help teammates learn the fight',
      'Keep chat encouraging and focused; we win together and learn together',
    ],
  },
  {
    title: 'Respectful Loot Dispute Guidelines',
    points: [
      'Whisper an officer after raid and we will talk loot questions through together',
      'Never mid-raid drama: keep focus on the pull and resolve questions calmly after raid',
      'Every loot decision aims to help the whole team grow stronger',
    ],
  },
  {
    title: 'Week 1-2 Progression Mindset',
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

function providerLinkHtml(name) {
  const slug = getPlayerSlug({ name });
  return `<a class="comp-provider-link" href="/${escapeHtml(slug)}" data-route="/${escapeHtml(slug)}">${escapeHtml(name)}</a>`;
}

function providersHtml(item) {
  const providers = item?.providers || [];
  if (providers.length === 0) return '<span class="comp-none">None yet</span>';
  return providers.map(providerLinkHtml).join(', ');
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

function buffRowHtml(item) {
  return `<tr class="comp-buff-row" data-status="${escapeHtml(item.status || 'MISSING')}">
    <td><strong>${escapeHtml(item.name || item.id || 'Buff')}</strong><div class="comp-cell-sub">${escapeHtml(providerRuleText(item))}</div></td>
    <td>${escapeHtml(item.category || 'Raid Buff')}</td>
    <td>${escapeHtml(item.priority || 'High')}</td>
    <td>${badgeHtml(item.status)}</td>
    <td>${providersHtml(item)}</td>
  </tr>`;
}

function buffRowsHtml(comp, filter) {
  const rows = filteredBuffs(comp, filter).map(buffRowHtml).join('');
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
  return `<article class="comp-role-card">
    <div class="comp-card-head"><h3>${escapeHtml(role)}</h3>${badgeHtml(entry.status)}</div>
    <p class="comp-card-meta">${numOf(entry, 'count')} current · ideal ${numOf(entry, 'min')}-${numOf(entry, 'ideal')} for 20-man</p>
    <p class="comp-card-players">${namesHtml(entry.players)}</p>
  </article>`;
}

function classCardHtml(pair) {
  const [className, entry] = pair;
  return `<article class="comp-class-card">
    <div class="comp-card-head"><h3>${escapeHtml(className)}</h3>${badgeHtml(entry.status)}</div>
    <p class="comp-card-meta">${numOf(entry, 'count')} current · target ${numOf(entry, 'ideal')}</p>
    <p class="comp-card-note">${escapeHtml(entry.note || '')}</p>
    <p class="comp-card-players">${namesHtml(entry.players)}</p>
  </article>`;
}

function idealSectionHtml(comp) {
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
    <div class="comp-class-grid">${entriesOf(comp?.classBreakdown).map(classCardHtml).join('')}</div>
  </section>`;
}

function buffSectionHtml(comp, filter) {
  const coverage = comp?.buffCoverage || {};
  return `<section class="comp-section" aria-label="Raid Buff and Debuff Coverage Matrix">
    <div class="comp-section-head"><div><h2>Raid Buff &amp; Debuff Coverage Matrix</h2>
    <p class="comp-sub">${numOf(coverage, 'coveredCount')}/${numOf(coverage, 'totalCount')} covered (${coveragePctOf(comp)}) · ${numOf(coverage, 'thinCount')} THIN · ${numOf(coverage, 'missingCount')} MISSING. Click a provider to open their profile.</p></div>
    <div class="comp-filter-bar" role="group" aria-label="Filter buff coverage">${filterBarHtml(filter)}</div></div>
    <div class="comp-table-wrap"><table class="comp-table">
      <thead><tr><th scope="col">Buff / Debuff</th><th scope="col">Category</th><th scope="col">Priority</th><th scope="col">Status</th><th scope="col">Providers</th></tr></thead>
      <tbody>${buffRowsHtml(comp, filter)}</tbody>
    </table></div>
  </section>`;
}

function recruitCardHtml(item) {
  return `<article class="comp-recruit-card">
    <div class="comp-card-head"><h3>${escapeHtml(item.spec || 'Recruit')}</h3><span class="comp-badge comp-badge-thin">${escapeHtml(item.priority || 'High')}</span></div>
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
      <li>Tanks: ${numOf(split, 'tanks')} / 4 needed (2 per 10-man group)</li>
      <li>Healers: ${numOf(split, 'healers')} / 4 needed</li>
      <li>DPS: ${numOf(split, 'dps')} / 12 needed</li>
      <li>Shortfalls: ${escapeHtml(shortfallsOf(split))}</li>
      <li>Bottleneck: ${escapeHtml(split.bottleneck || shortfallsOf(split))}</li>
    </ul>
    <p class="comp-card-note">Tank bottleneck watch: ${numOf(split, 'tanks')} tanks ready now - alt-run readiness builds as tanks and healers join.</p>
  </article>`;
}

function coveredCalloutHtml(list) {
  const covered = coveredRecruitment(list);
  const names = covered.map((item) => escapeHtml(item.spec || 'Feral Druid')).join(', ');
  return `<div class="comp-covered-callout"><strong>Covered role:</strong> Feral Bear/Cat covered${names ? ` — ${names}` : ''}. Friendly feral players are always welcome to chat with us.</div>`;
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

function guideCardHtml(section) {
  const points = (section.points || []).map((point) => `<li>${escapeHtml(point)}</li>`).join('');
  return `<article class="comp-guide-card"><h3>${escapeHtml(section.title || 'Guidelines')}</h3><ul>${points}</ul></article>`;
}

function guidelinesSectionHtml(comp) {
  const guidelines = comp?.guidelines || {};
  const title = guidelines.title || 'Guild Guidelines - Hyjal Summit 20-Man Raid';
  const cards = guideSectionsOf(comp).map(guideCardHtml).join('');
  return `<section class="comp-section comp-onepager-section" aria-label="Guild Expectations and Loot Guidelines 1-Pager">
    <div class="comp-onepager">
      <div class="comp-section-head"><div><h2>Guild Expectations &amp; Loot Guidelines (Recruit 1-Pager)</h2>
      <p class="comp-sub">${escapeHtml(title)} — ${escapeHtml(guidelines.welcome || 'Welcome aboard! These friendly guidelines help everyone arrive prepared, play as a team, and enjoy steady progress together.')}</p>
      <p class="comp-sub">Loot questions: whisper an officer after raid — never mid-raid drama. Week 1-2 progression mindset: learn together.</p></div>
      <button type="button" id="compPrintBtn" class="btn btn-primary comp-print-btn">Print / Save 1-Pager</button></div>
      <div class="comp-guide-grid">${cards}</div>
    </div>
  </section>`;
}

export function renderCompView(state) {
  const panel = document.getElementById('panel-comp');
  if (!panel) return;
  const comp = compOf(state);
  const filter = state?.compBuffFilter || 'ALL';
  panel.innerHTML = `<div class="comp-stack">
    ${idealSectionHtml(comp)}
    ${buffSectionHtml(comp, filter)}
    ${recruitmentSectionHtml(comp)}
    ${guidelinesSectionHtml(comp)}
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
