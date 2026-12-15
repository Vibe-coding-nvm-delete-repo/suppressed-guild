import { getCategoryToken, SEMANTIC_LEGEND_ITEMS, validateAndSanitizeBoss } from './schema.js';
import { createAnnotatedShotFrame } from './annotate-svg.js';

const INLINE_TOKEN_SET = new Set([
  'danger',
  'nature',
  'magic',
  'shadow',
  'frost',
  'fire',
  'arcane',
  'physical',
  'curse',
  'poison',
  'disease',
  'dispel',
  'adds',
  'timing',
  'hotfix',
  'bomb',
  'epic',
  'warrior',
  'paladin',
  'hunter',
  'rogue',
  'priest',
  'shaman',
  'mage',
  'warlock',
  'druid',
]);

const CANONICAL_WINGS = [
  'Gatekeeper',
  'North: Undergrove',
  'East: Labyrinth',
  'South: Peaks',
  'Finale',
];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export function renderTaggedText(parent, rawText) {
  const str = String(rawText ?? '');
  const re = /\{([a-z0-9_-]+):([^{}]+)\}/g;
  let lastIdx = 0;
  let match;
  while ((match = re.exec(str)) !== null) {
    if (match.index > lastIdx) {
      parent.appendChild(document.createTextNode(str.slice(lastIdx, match.index)));
    }
    const tokenKey = match[1];
    const innerText = match[2];
    if (INLINE_TOKEN_SET.has(tokenKey)) {
      const span = document.createElement('span');
      span.className = `inline-tok tok-${tokenKey}`;
      span.textContent = innerText;
      parent.appendChild(span);
    } else {
      parent.appendChild(document.createTextNode(match[0]));
    }
    lastIdx = re.lastIndex;
  }
  if (lastIdx < str.length) {
    parent.appendChild(document.createTextNode(str.slice(lastIdx)));
  }
  return parent;
}

function elTagged(tag, className, rawText) {
  const node = el(tag, className);
  renderTaggedText(node, rawText);
  return node;
}

function renderSemanticTagStrip(tags) {
  const wrap = el('div', 'ability-tags');
  for (const t of tags) {
    const pill = el('span', `semantic-tag kind-${t.kind}`);
    pill.appendChild(el('span', 'semantic-dot'));
    pill.lastChild.setAttribute('aria-hidden', 'true');
    pill.appendChild(el('span', 'semantic-tag-text', t.text));
    wrap.appendChild(pill);
  }
  return wrap;
}

function renderClassTagStrip(classTags, extraClass = '') {
  const wrap = el('div', extraClass ? `class-tag-strip ${extraClass}` : 'class-tag-strip');
  for (const ct of classTags) {
    const chip = el('span', `class-tag cls-${ct.cls}`);
    const dot = el('span', 'class-dot');
    dot.setAttribute('aria-hidden', 'true');
    chip.appendChild(dot);
    chip.appendChild(el('span', 'class-tag-text', ct.text));
    wrap.appendChild(chip);
  }
  return wrap;
}

function renderMasthead(boss) {
  const header = el('header', 'masthead');

  const topRow = el('div', 'masthead-top');
  const leftCol = el('div', 'masthead-left');

  const titleBlock = el('div', 'masthead-title-block');
  titleBlock.appendChild(el('div', 'masthead-eyebrow', boss.eyebrow));
  const h1 = el('h1', 'masthead-title', boss.name);
  titleBlock.appendChild(h1);
  if (boss.subtitle) {
    titleBlock.appendChild(elTagged('p', 'masthead-subtitle', boss.subtitle));
  }
  leftCol.appendChild(titleBlock);

  if (boss.statPills.length > 0) {
    const pillsRow = el('div', 'masthead-pills');
    for (const pill of boss.statPills) {
      const card = el('div', `stat-pill tone-${pill.tone}`);
      if (pill.label) card.appendChild(el('span', 'stat-pill-label', pill.label));
      if (pill.value) card.appendChild(el('span', 'stat-pill-value', pill.value));
      pillsRow.appendChild(card);
    }
    leftCol.appendChild(pillsRow);
  }

  topRow.appendChild(leftCol);

  if (boss.showcase && boss.showcase.image) {
    const figure = el('figure', 'masthead-showcase');
    const imgWrap = el('div', 'masthead-showcase-media');
    const img = document.createElement('img');
    img.src = boss.showcase.image;
    img.width = 420;
    img.height = 236;
    img.alt = boss.showcase.alt || boss.name;
    img.loading = 'eager';
    img.decoding = 'async';
    img.fetchPriority = 'high';
    img.className = 'masthead-showcase-img';
    imgWrap.appendChild(img);
    figure.appendChild(imgWrap);

    if (boss.showcase.caption) {
      figure.appendChild(el('figcaption', 'masthead-showcase-caption', boss.showcase.caption));
    }
    topRow.appendChild(figure);
  }

  header.appendChild(topRow);

  if (boss.wipeRule.title || boss.wipeRule.detail) {
    const banner = el('div', 'wipe-rule-banner');
    const badge = el('span', 'wipe-rule-badge', boss.wipeRule.badge || '#1 WIPE RULE');
    const copy = el('div', 'wipe-rule-copy');
    if (boss.wipeRule.title) copy.appendChild(elTagged('strong', 'wipe-rule-title', boss.wipeRule.title));
    if (boss.wipeRule.detail) copy.appendChild(elTagged('span', 'wipe-rule-detail', boss.wipeRule.detail));
    banner.appendChild(badge);
    banner.appendChild(copy);
    header.appendChild(banner);
  }

  if (boss.pullRules && boss.pullRules.length > 0) {
    const pullBox = el('div', 'pull-rules-box');
    const pullHeading =
      boss.pullRules.length === 1
        ? 'IF YOU ONLY REMEMBER 1 THING'
        : `IF YOU ONLY REMEMBER ${boss.pullRules.length} THINGS`;
    pullBox.appendChild(el('div', 'pull-rules-heading', pullHeading));
    const pullList = el('ol', 'pull-rules-list');
    boss.pullRules.forEach((rule, idx) => {
      const li = el('li', 'pull-rule-item');
      li.appendChild(el('span', 'pull-rule-num', String(idx + 1)));
      li.appendChild(elTagged('span', 'pull-rule-text', rule));
      pullList.appendChild(li);
    });
    pullBox.appendChild(pullList);
    header.appendChild(pullBox);
  }

  return header;
}

function createShotTriggerButton(shot, shotId, labelText, onOpenLightbox, frameShotId = shotId, { priority = false } = {}) {
  const btn = el('button', 'shot-trigger');
  btn.type = 'button';
  btn.setAttribute('data-lightbox-shot', shotId);
  btn.setAttribute('aria-label', `Enlarge ${labelText}`);

  const frame = createAnnotatedShotFrame(shot, frameShotId, { interactive: true, priority });
  btn.appendChild(frame);

  const metaBar = el('div', 'shot-caption-bar');
  metaBar.appendChild(el('span', 'shot-zoom-cue', 'Click screenshot to enlarge'));
  btn.appendChild(metaBar);

  btn.addEventListener('click', () => {
    if (typeof onOpenLightbox === 'function') {
      onOpenLightbox({ shot, shotId: frameShotId, title: labelText, triggerEl: btn });
    }
  });

  return btn;
}

function buildMobileCalloutKey(annotations) {
  const pills = annotations?.pills || [];
  if (pills.length === 0) return null;
  const list = el('ol', 'mobile-callout-key');
  pills.forEach((pill, idx) => {
    const item = el('li', 'mobile-callout-item');
    item.appendChild(el('span', 'mobile-callout-num', String(idx + 1)));
    const cleanTitle = pill.title.replace(/^\d+[A-Z]?\.\s*/i, '');
    const text = pill.sub ? `${cleanTitle} (${pill.sub})` : cleanTitle;
    item.appendChild(el('span', 'mobile-callout-text', text));
    list.appendChild(item);
  });
  return list;
}

function appendShotWithMobileKey(parent, shot, shotId, labelText, onOpenLightbox, frameShotId = shotId, opts = {}) {
  parent.appendChild(createShotTriggerButton(shot, shotId, labelText, onOpenLightbox, frameShotId, opts));
  const key = buildMobileCalloutKey(shot.annotations);
  if (key) parent.appendChild(key);
}

function renderHeroPositioning(boss, onOpenLightbox) {
  const section = el('section', 'editorial-section hero-map-section');
  section.id = 'hero-positioning-section';

  const head = el('div', 'section-head');
  head.appendChild(el('h2', 'hero-map-title', boss.heroMap.title));
  if (boss.heroMap.subtitle) {
    head.appendChild(elTagged('p', 'section-sub', boss.heroMap.subtitle));
  }
  section.appendChild(head);

  if (boss.heroMap.image) {
    const shotObj = {
      image: boss.heroMap.image,
      alt: boss.heroMap.alt,
      annotations: boss.heroMap.annotations,
    };
    appendShotWithMobileKey(
      section,
      shotObj,
      'hero-positioning',
      boss.heroMap.title,
      onOpenLightbox,
      `${boss.id}-hero`,
      { priority: true }
    );
  }

  if (boss.heroMap.legend.length > 0) {
    const legendGrid = el('div', 'hero-legend-strip');
    for (const item of boss.heroMap.legend) {
      const card = el('div', 'legend-item hero-key-item');

      const num = el('span', 'legend-num', String(item.number));
      const textWrap = el('div', 'legend-copy');
      textWrap.appendChild(elTagged('div', 'legend-title', item.title));
      if (item.detail) textWrap.appendChild(elTagged('div', 'legend-detail', item.detail));

      card.appendChild(num);
      card.appendChild(textWrap);
      legendGrid.appendChild(card);
    }
    section.appendChild(legendGrid);
  }

  return section;
}

function renderFightLoop(boss) {
  const section = el('section', 'editorial-section fight-loop-section');
  const head = el('div', 'section-head-compact');
  const titleText = String(boss.fightLoopTitle || 'How the Fight Loops');
  const h2 = el('h2', 'section-title');
  const parts = titleText.split('->');
  parts.forEach((part, idx) => {
    if (part) h2.appendChild(document.createTextNode(part));
    if (idx < parts.length - 1) {
      h2.appendChild(el('span', 'nowrap-tok', '->'));
    }
  });
  head.appendChild(h2);
  section.appendChild(head);

  const track = el('ol', 'fight-loop-bar');
  for (const step of boss.fightLoop) {
    const li = el('li', 'loop-step loop-card');

    const num = el('span', 'loop-step-num', String(step.step));
    const body = el('div', 'loop-step-body');
    body.appendChild(elTagged('div', 'loop-title', step.title));
    if (step.detail) body.appendChild(elTagged('div', 'loop-detail', step.detail));

    li.appendChild(num);
    li.appendChild(body);
    track.appendChild(li);
  }
  section.appendChild(track);
  return section;
}

function buildAbilityHeader(ability, token, index) {
  const top = el('div', 'ability-card-top');
  const idWrap = el('div', 'ability-identity');

  const numStamp = el('span', 'ability-num-stamp', String(index + 1).padStart(2, '0'));
  idWrap.appendChild(numStamp);

  if (ability.icon) {
    const iconBox = el('div', 'ability-icon-frame');
    const img = document.createElement('img');
    img.src = ability.icon;
    img.width = 48;
    img.height = 48;
    img.decoding = 'async';
    img.alt = `${ability.name} icon`;
    img.className = 'ability-icon-img';
    iconBox.appendChild(img);
    idWrap.appendChild(iconBox);
  }

  const nameBlock = el('div', 'ability-name-block');
  const isWipeCritical = /wipe\s*combo/i.test(ability.name);
  const catLabel = ability.categoryLabel || token.label;
  const tagText = isWipeCritical ? `WIPE COMBO · ${catLabel}` : catLabel;
  nameBlock.appendChild(
    el('span', `ability-cat-tag${isWipeCritical ? ' is-wipe-critical' : ''}`, tagText)
  );
  nameBlock.appendChild(el('h3', 'ability-name', ability.name));
  idWrap.appendChild(nameBlock);
  top.appendChild(idWrap);

  if (ability.tags && ability.tags.length > 0) {
    top.appendChild(renderSemanticTagStrip(ability.tags));
  }
  if (ability.classTags && ability.classTags.length > 0) {
    top.appendChild(renderClassTagStrip(ability.classTags, 'ability-class-strip'));
  }

  return top;
}

function appendDoActionContent(doRow, lines, fallbackText) {
  const cleanLines = Array.isArray(lines) ? lines.filter(Boolean) : [];
  if (cleanLines.length > 1) {
    const list = el('div', 'do-lines-list');
    for (const line of cleanLines) {
      list.appendChild(elTagged('div', 'do-micro-line', line));
    }
    doRow.appendChild(list);
  } else {
    doRow.appendChild(elTagged('span', 'callout-do', cleanLines[0] || fallbackText || ''));
  }
}

function buildSeeDoStrip(ability) {
  const strip = el('div', 'see-do-strip');

  if (ability.see) {
    const seeRow = el('div', 'see-do-row is-see-line');
    seeRow.appendChild(el('span', 'see-do-tag is-see', 'WATCH FOR'));
    seeRow.appendChild(elTagged('span', 'callout-see', ability.see));
    strip.appendChild(seeRow);
  }
  const hasDo = (ability.doLines && ability.doLines.length > 0) || Boolean(ability.do);
  if (hasDo) {
    const doRow = el('div', 'see-do-row is-do-plate');
    doRow.appendChild(el('span', 'see-do-tag is-do', 'DO THIS'));
    appendDoActionContent(doRow, ability.doLines, ability.do);
    strip.appendChild(doRow);
  }

  return strip;
}

function renderComboStepColumn(ability, index, onOpenLightbox, bossId = 'boss') {
  const col = el('div', 'combo-step-col');

  const stepHead = el('div', 'combo-step-head');
  if (ability.icon) {
    const iconBox = el('div', 'ability-icon-frame');
    const img = document.createElement('img');
    img.src = ability.icon;
    img.width = 48;
    img.height = 48;
    img.decoding = 'async';
    img.alt = `${ability.name} icon`;
    img.className = 'ability-icon-img';
    iconBox.appendChild(img);
    stepHead.appendChild(iconBox);
  }

  const titleWrap = el('div', 'ability-name-block');
  const label = ability.comboGroup?.stepLabel || `STEP ${index + 1}`;
  titleWrap.appendChild(el('span', 'combo-step-kicker', label));
  titleWrap.appendChild(el('h4', 'combo-step-name', ability.name));
  if (ability.tags && ability.tags.length > 0) {
    titleWrap.appendChild(renderSemanticTagStrip(ability.tags));
  }
  stepHead.appendChild(titleWrap);
  col.appendChild(stepHead);

  if (ability.see) {
    const seeRow = el('div', 'see-do-row is-see-line');
    seeRow.appendChild(el('span', 'see-do-tag is-see', 'WATCH FOR'));
    seeRow.appendChild(elTagged('span', 'callout-see', ability.see));
    col.appendChild(seeRow);
  }

  if (ability.screenshot.image) {
    appendShotWithMobileKey(
      col,
      ability.screenshot,
      ability.id,
      ability.name,
      onOpenLightbox,
      `${bossId}-${ability.id}`
    );
  }

  return col;
}

function renderFlagshipComboPlate(entries, onOpenLightbox, bossId = 'boss') {
  const first = entries[0]?.ability;
  const second = entries[1]?.ability;
  const meta = first?.comboGroup || {};

  const plate = el('article', 'flagship-combo-card');

  const top = el('div', 'flagship-combo-top');
  const badge = el('span', 'flagship-combo-badge', meta.badge || '#1 WIPE COMBO · STEP 1 -> STEP 2');
  const title = el(
    'h3',
    'flagship-combo-title',
    meta.title || `${first?.name || 'Step 1'} -> ${second?.name || 'Step 2'}`
  );
  top.appendChild(badge);
  top.appendChild(title);
  if (meta.classTags && meta.classTags.length > 0) {
    top.appendChild(renderClassTagStrip(meta.classTags, 'combo-class-strip'));
  }
  plate.appendChild(top);

  const sharedLines = meta.sharedDoLines && meta.sharedDoLines.length > 0 ? meta.sharedDoLines : [];
  const sharedDoText = meta.sharedDo || [first?.do, second?.do].filter(Boolean).join(' ');
  if (sharedLines.length > 0 || sharedDoText) {
    const doRow = el('div', 'see-do-row is-do-plate flagship-combo-do');
    doRow.appendChild(el('span', 'see-do-tag is-do', 'DO THIS'));
    appendDoActionContent(doRow, sharedLines, sharedDoText);
    plate.appendChild(doRow);
  }

  const seqGrid = el('div', 'flagship-combo-grid');
  seqGrid.appendChild(renderComboStepColumn(first, entries[0].index, onOpenLightbox, bossId));

  const connector = el('div', 'flagship-combo-connector');
  const baseTransition = (meta.transition || 'THEN').replace(/\s*[-=]*>\s*$/, '').trim();
  const arrowBadge = el('span', 'flagship-combo-arrow');
  arrowBadge.appendChild(document.createTextNode(`${baseTransition} `));
  arrowBadge.appendChild(el('span', 'combo-arrow-wide', '->'));
  arrowBadge.appendChild(el('span', 'combo-arrow-stack', '\u2193'));
  connector.appendChild(arrowBadge);
  seqGrid.appendChild(connector);

  seqGrid.appendChild(renderComboStepColumn(second, entries[1].index, onOpenLightbox, bossId));
  plate.appendChild(seqGrid);

  return plate;
}

function renderAbilityCard(ability, index, onOpenLightbox, bossId = 'boss') {
  const token = getCategoryToken(ability.category);
  const card = el('article', `ability-card${ability.wide ? ' is-wide' : ''}`);
  const frameShotId = `${bossId}-${ability.id}`;

  if (ability.wide) {
    const infoCol = el('div', 'ability-wide-info');
    infoCol.appendChild(buildAbilityHeader(ability, token, index));
    infoCol.appendChild(buildSeeDoStrip(ability));
    card.appendChild(infoCol);

    if (ability.screenshot.image) {
      const mediaCol = el('div', 'ability-wide-media');
      appendShotWithMobileKey(mediaCol, ability.screenshot, ability.id, ability.name, onOpenLightbox, frameShotId);
      card.appendChild(mediaCol);
    }
  } else {
    card.appendChild(buildAbilityHeader(ability, token, index));
    const body = el('div', 'ability-card-body');
    body.appendChild(buildSeeDoStrip(ability));
    if (ability.screenshot.image) {
      appendShotWithMobileKey(body, ability.screenshot, ability.id, ability.name, onOpenLightbox, frameShotId);
    }
    card.appendChild(body);
  }

  return card;
}

function renderAbilitiesSection(boss, onOpenLightbox) {
  const section = el('section', 'editorial-section abilities-section');
  section.id = 'abilities-section';

  const head = el('div', 'section-head');
  head.appendChild(el('h2', 'section-title', '2. Mechanics & Survival Priority'));
  const subRow = el('div', 'section-sub-row');
  subRow.appendChild(
    el(
      'p',
      'section-sub',
      'Wipe combo first, core mechanics next, passive support below. Click any capture to enlarge.'
    )
  );
  const keyStrip = el('div', 'semantic-key-strip');
  keyStrip.setAttribute('aria-label', 'Semantic color legend');
  for (const item of SEMANTIC_LEGEND_ITEMS) {
    const entry = el('span', `semantic-key-item kind-${item.kind}`);
    const dot = el('span', 'semantic-key-dot');
    dot.setAttribute('aria-hidden', 'true');
    entry.appendChild(dot);
    entry.appendChild(el('span', 'semantic-key-label', item.label));
    keyStrip.appendChild(entry);
  }
  subRow.appendChild(keyStrip);
  head.appendChild(subRow);
  section.appendChild(head);

  const indexed = boss.abilities.map((ability, index) => ({ ability, index }));
  const comboMap = new Map();
  const comboOrder = [];
  const coreList = [];
  const passiveList = [];

  for (const entry of indexed) {
    const cg = entry.ability.comboGroup;
    if (cg && cg.id) {
      if (!comboMap.has(cg.id)) {
        comboMap.set(cg.id, []);
        comboOrder.push(cg.id);
      }
      comboMap.get(cg.id).push(entry);
    } else if (entry.ability.wide || entry.ability.tier === 'passive') {
      passiveList.push(entry);
    } else {
      coreList.push(entry);
    }
  }

  // 1. Flagship 2-Step Wipe Combo Sequence Plate(s)
  for (const groupId of comboOrder) {
    const groupEntries = comboMap.get(groupId) || [];
    if (groupEntries.length >= 2) {
      section.appendChild(renderFlagshipComboPlate(groupEntries, onOpenLightbox, boss.id));
    } else {
      coreList.push(...groupEntries);
    }
  }

  // 2. Core Mechanics (2-Column Subgrid Pair, sequential 01, 02, ...)
  let seqIndex = 0;
  if (coreList.length > 0) {
    const grid = el('div', 'abilities-grid is-subgrid-pair');
    for (const entry of coreList) {
      grid.appendChild(renderAbilityCard(entry.ability, seqIndex, onOpenLightbox, boss.id));
      seqIndex += 1;
    }
    section.appendChild(grid);
  }

  // 3. Passive Support (Compact Full-Width Horizontal Card(s), continuing 03...)
  if (passiveList.length > 0) {
    const passiveWrap = el('div', 'abilities-passive-stack');
    for (const entry of passiveList) {
      passiveWrap.appendChild(renderAbilityCard(entry.ability, seqIndex, onOpenLightbox, boss.id));
      seqIndex += 1;
    }
    section.appendChild(passiveWrap);
  }

  return section;
}

function renderRolesSection(boss) {
  const section = el('section', 'editorial-section roles-section');
  const head = el('div', 'section-head-compact');
  head.appendChild(el('h2', 'section-title', 'Role Cheat Sheet'));
  section.appendChild(head);

  const grid = el('div', 'roles-grid');
  for (const role of boss.roles) {
    const card = el('article', 'role-card');
    const top = el('div', 'role-card-head');

    if (role.icon) {
      const iconBox = el('div', 'role-icon-frame');
      const img = document.createElement('img');
      img.src = role.icon;
      img.width = 44;
      img.height = 44;
      img.decoding = 'async';
      img.alt = `${role.title} icon`;
      img.className = 'role-icon-img';
      iconBox.appendChild(img);
      top.appendChild(iconBox);
    }

    const titleWrap = el('div', 'role-title-wrap');
    titleWrap.appendChild(el('h3', 'role-title', role.title));
    if (role.badge) titleWrap.appendChild(el('span', 'role-badge', role.badge));
    top.appendChild(titleWrap);
    card.appendChild(top);

    const ul = el('ul', 'role-bullets');
    for (const b of role.bullets) {
      const li = el('li');
      if (b.lead) {
        const strong = elTagged('strong', 'bullet-lead', `${b.lead} `);
        li.appendChild(strong);
      }
      renderTaggedText(li, b.text);
      ul.appendChild(li);
    }
    card.appendChild(ul);
    if (role.classTags && role.classTags.length > 0) {
      card.appendChild(renderClassTagStrip(role.classTags, 'role-class-strip'));
    }
    grid.appendChild(card);
  }
  section.appendChild(grid);
  return section;
}

function renderPrepLootFooter(boss) {
  const footer = el('footer', 'prep-loot-strip');

  const cols = el('div', 'prep-loot-cols');

  const prepBox = el('div', 'prep-loot-block');
  prepBox.appendChild(el('h3', 'prep-loot-heading', 'Raid Prep'));
  const prepList = el('ul', 'prep-loot-list');
  for (const item of boss.prepLoot.prep) {
    prepList.appendChild(elTagged('li', '', item));
  }
  prepBox.appendChild(prepList);
  if (boss.prepLoot.prepClassTags && boss.prepLoot.prepClassTags.length > 0) {
    prepBox.appendChild(renderClassTagStrip(boss.prepLoot.prepClassTags, 'prep-class-strip'));
  }
  cols.appendChild(prepBox);

  const lootBox = el('div', 'prep-loot-block');
  lootBox.appendChild(el('h3', 'prep-loot-heading', 'Verified Notable Loot'));
  const lootList = el('ul', 'prep-loot-list loot-list');
  for (const item of boss.prepLoot.loot) {
    const li = el('li', 'loot-list-item');
    if (item.badge) {
      li.appendChild(el('span', `loot-ilvl-badge tone-${item.badgeTone || 'epic'}`, item.badge));
    }
    li.appendChild(elTagged('span', 'loot-item-text', item.text));
    lootList.appendChild(li);
  }
  lootBox.appendChild(lootList);
  if (boss.prepLoot.lootNote) {
    lootBox.appendChild(elTagged('p', 'prep-loot-note', boss.prepLoot.lootNote));
  }
  cols.appendChild(lootBox);

  footer.appendChild(cols);

  if (boss.prepLoot.footer) {
    footer.appendChild(el('div', 'editorial-stamp', boss.prepLoot.footer));
  }

  return footer;
}

export function renderBossNav(navEl, bosses, activeId, onSelectBoss, onWarmBoss) {
  if (!navEl) return;
  const list = Array.isArray(bosses) ? bosses : [];
  navEl._onSelectBoss = onSelectBoss;
  navEl._onWarmBoss = onWarmBoss;
  if (!navEl._bossNavBound) {
    navEl.addEventListener('pointerdown', (e) => {
      if (e.isPrimary === false) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const btn = e.target?.closest?.('button.boss-nav-btn[data-boss-id]');
      if (btn && navEl.contains(btn) && typeof navEl._onSelectBoss === 'function') {
        const id = btn.getAttribute('data-boss-id');
        navEl._lastPointerId = id;
        navEl._lastPointerTs = performance.now();
        navEl._onSelectBoss(id);
      }
    });
    navEl.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('button.boss-nav-btn[data-boss-id]');
      if (btn && navEl.contains(btn) && typeof navEl._onSelectBoss === 'function') {
        const id = btn.getAttribute('data-boss-id');
        if (
          navEl._lastPointerId === id &&
          performance.now() - (navEl._lastPointerTs || 0) < 600
        ) {
          navEl._lastPointerId = null;
          return;
        }
        navEl._onSelectBoss(id);
      }
    });
    const warmFromEvent = (e) => {
      const btn = e.target?.closest?.('button.boss-nav-btn[data-boss-id]');
      if (btn && navEl.contains(btn) && typeof navEl._onWarmBoss === 'function') {
        navEl._onWarmBoss(btn.getAttribute('data-boss-id'));
      }
    };
    navEl.addEventListener('pointerenter', warmFromEvent, true);
    navEl.addEventListener('focusin', warmFromEvent);
    navEl._bossNavBound = true;
  }

  const bossKey = list.map((b) => `${b?.id ?? ''}:${b?.wing ?? ''}:${b?.order ?? ''}`).join('|');
  if (navEl.dataset?.bossNavKey === bossKey && navEl._btnById instanceof Map) {
    const prevBtn = navEl._activeBtn;
    const nextBtn = navEl._btnById.get(activeId) || null;
    if (prevBtn && prevBtn !== nextBtn) {
      prevBtn.classList.remove('is-active');
      prevBtn.removeAttribute('aria-current');
    }
    if (nextBtn) {
      nextBtn.classList.add('is-active');
      nextBtn.setAttribute('aria-current', 'page');
      navEl._activeBtn = nextBtn;
      if (window.innerWidth <= 640) {
        requestAnimationFrame(() => {
          if (navEl.scrollWidth > navEl.clientWidth + 4) {
            nextBtn.scrollIntoView?.({ block: 'nearest', inline: 'center' });
          }
        });
      }
    }
    return;
  }

  const byWing = new Map();
  for (const boss of list) {
    const wing = boss?.wing || 'Gatekeeper';
    if (!byWing.has(wing)) byWing.set(wing, []);
    byWing.get(wing).push(boss);
  }

  const orderedWings = [
    ...CANONICAL_WINGS.filter((w) => byWing.has(w)),
    ...Array.from(byWing.keys()).filter((w) => !CANONICAL_WINGS.includes(w)),
  ];

  const btnById = new Map();
  let initialActive = null;
  const frag = document.createDocumentFragment();
  for (const wingName of orderedWings) {
    const wingBosses = byWing.get(wingName).slice().sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    if (wingBosses.length === 0) continue;

    const wingEl = el('div', 'boss-nav-wing');
    wingEl.appendChild(el('span', 'boss-nav-wing-label', wingName));

    const row = el('div', 'boss-nav-btn-row');
    for (const boss of wingBosses) {
      const btn = el('button', 'boss-nav-btn');
      btn.type = 'button';
      btn.setAttribute('data-boss-id', boss.id);
      btn.title = boss.name || boss.id;
      if (boss.id === activeId) {
        btn.setAttribute('aria-current', 'page');
        btn.classList.add('is-active');
        initialActive = btn;
      }
      const orderStr = String(boss.order ?? 1).padStart(2, '0');
      const shortName = String(boss.name || boss.id).split(/[,(]/)[0].trim();
      btn.appendChild(el('span', 'boss-nav-order', orderStr));
      btn.appendChild(el('span', 'boss-nav-name', shortName));
      btnById.set(boss.id, btn);
      row.appendChild(btn);
    }
    wingEl.appendChild(row);
    frag.appendChild(wingEl);
  }

  navEl.textContent = '';
  navEl.appendChild(frag);
  navEl._btnById = btnById;
  navEl._activeBtn = initialActive;
  if (navEl.dataset) {
    navEl.dataset.bossNavKey = bossKey;
  }
  if (initialActive && navEl.scrollWidth > navEl.clientWidth + 4) {
    initialActive.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }
}

export function buildBossPanel(rawBossConfig, { onOpenLightbox } = {}) {
  const validated = validateAndSanitizeBoss(rawBossConfig);
  if (!validated.valid || !validated.data) {
    const errNode = el('div', 'render-error', `Invalid encounter data: ${validated.errors.join('; ')}`);
    return { valid: false, panel: errNode, boss: null };
  }

  const boss = validated.data;
  const panel = el('div', 'boss-panel');
  panel.setAttribute('data-boss-panel', boss.id);

  panel.appendChild(renderMasthead(boss));
  if (boss.fightLoop.length > 0) {
    panel.appendChild(renderFightLoop(boss));
  }
  if (boss.heroMap.image || boss.heroMap.legend.length > 0) {
    panel.appendChild(renderHeroPositioning(boss, onOpenLightbox));
  }
  if (boss.abilities.length > 0) {
    panel.appendChild(renderAbilitiesSection(boss, onOpenLightbox));
  }
  if (boss.roles.length > 0) {
    panel.appendChild(renderRolesSection(boss));
  }
  panel.appendChild(renderPrepLootFooter(boss));

  return { valid: true, panel, boss };
}

export function renderInfographic(rootEl, rawBossConfig, { onOpenLightbox } = {}) {
  const start = performance.now();
  const built = buildBossPanel(rawBossConfig, { onOpenLightbox });
  if (!built.valid || !built.boss) {
    rootEl.replaceChildren(built.panel);
    rootEl.setAttribute('data-rendered', 'false');
    return performance.now() - start;
  }

  rootEl.replaceChildren(built.panel);
  rootEl.setAttribute('data-boss-id', built.boss.id);
  rootEl.setAttribute('data-rendered', 'true');

  return performance.now() - start;
}
