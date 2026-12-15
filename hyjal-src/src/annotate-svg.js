import { getCategoryToken, STAGE_HEIGHT, STAGE_WIDTH } from './schema.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const HALO_STROKE = 'rgba(0, 0, 0, 0.88)';
let svgPatternUid = 0;

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val !== undefined && val !== null && val !== '') {
      node.setAttribute(key, String(val));
    }
  }
  return node;
}

function buildConePath(cone) {
  const { origin, left, right } = cone;
  const midX = (left.x + right.x) / 2;
  const midY = (left.y + right.y) / 2;
  const dx = midX - origin.x;
  const dy = midY - origin.y;
  const ctrlX = Math.round(midX + dx * 0.14);
  const ctrlY = Math.round(midY + dy * 0.14);
  return `M ${origin.x} ${origin.y} L ${left.x} ${left.y} Q ${ctrlX} ${ctrlY} ${right.x} ${right.y} Z`;
}

function buildDefs(svg, uid, annotations, { hasSpotlightCutouts }) {
  const defs = svgEl('defs');
  const hatchId = `hatch-danger-${uid}`;

  const hatch = svgEl('pattern', {
    id: hatchId,
    width: '14',
    height: '14',
    patternUnits: 'userSpaceOnUse',
    patternTransform: 'rotate(45)',
  });
  hatch.appendChild(
    svgEl('rect', {
      width: '14',
      height: '14',
      fill: 'rgba(255, 59, 59, 0.18)',
    })
  );
  hatch.appendChild(
    svgEl('line', {
      x1: '0',
      y1: '0',
      x2: '0',
      y2: '14',
      stroke: 'rgba(255, 59, 59, 0.45)',
      'stroke-width': '2.8',
    })
  );
  defs.appendChild(hatch);

  if (hasSpotlightCutouts) {
    const blurId = `spot-blur-${uid}`;
    const maskId = `spot-${uid}`;

    const filter = svgEl('filter', {
      id: blurId,
      x: '-40',
      y: '-40',
      width: String(STAGE_WIDTH + 80),
      height: String(STAGE_HEIGHT + 80),
      filterUnits: 'userSpaceOnUse',
    });
    filter.appendChild(svgEl('feGaussianBlur', { stdDeviation: '5' }));
    defs.appendChild(filter);

    const mask = svgEl('mask', {
      id: maskId,
      maskUnits: 'userSpaceOnUse',
      x: '0',
      y: '0',
      width: String(STAGE_WIDTH),
      height: String(STAGE_HEIGHT),
    });
    mask.appendChild(
      svgEl('rect', {
        x: '0',
        y: '0',
        width: String(STAGE_WIDTH),
        height: String(STAGE_HEIGHT),
        fill: '#ffffff',
      })
    );

    const cutoutGroup = svgEl('g', { filter: `url(#${blurId})` });
    for (const cone of annotations.cones || []) {
      cutoutGroup.appendChild(
        svgEl('path', {
          d: buildConePath(cone),
          fill: '#000000',
          stroke: '#000000',
          'stroke-width': '28',
          'stroke-linejoin': 'round',
        })
      );
    }
    for (const el of annotations.ellipses || []) {
      cutoutGroup.appendChild(
        svgEl('ellipse', {
          cx: el.cx,
          cy: el.cy,
          rx: el.rx + 14,
          ry: el.ry + 14,
          fill: '#000000',
        })
      );
    }
    for (const c of annotations.circles || []) {
      cutoutGroup.appendChild(
        svgEl('circle', {
          cx: c.cx,
          cy: c.cy,
          r: c.r + 14,
          fill: '#000000',
        })
      );
    }
    for (const l of annotations.loupes || []) {
      if (!l?.src) continue;
      cutoutGroup.appendChild(
        svgEl('rect', {
          x: Math.max(0, l.src.x - 14),
          y: Math.max(0, l.src.y - 14),
          width: l.src.w + 28,
          height: l.src.h + 28,
          rx: '8',
          fill: '#000000',
        })
      );
    }
    for (const b of annotations.badges || []) {
      cutoutGroup.appendChild(
        svgEl('circle', {
          cx: b.x,
          cy: b.y,
          r: '34',
          fill: '#000000',
        })
      );
    }
    mask.appendChild(cutoutGroup);
    defs.appendChild(mask);
  }

  const loupes = annotations.loupes || [];
  for (let i = 0; i < loupes.length; i++) {
    const loupe = loupes[i];
    if (!loupe?.dest) continue;
    const clip = svgEl('clipPath', { id: `loupe-clip-${uid}-${i}` });
    clip.appendChild(
      svgEl('rect', {
        x: loupe.dest.x,
        y: loupe.dest.y,
        width: loupe.dest.w,
        height: loupe.dest.h,
        rx: '8',
      })
    );
    defs.appendChild(clip);
  }

  svg.appendChild(defs);
  return { hatchId, maskId: hasSpotlightCutouts ? `spot-${uid}` : '' };
}

function drawArrowWithHalo(parent, { from, to, curve = null, color, dashed = false }) {
  const d = curve
    ? `M ${from.x} ${from.y} Q ${curve.x} ${curve.y} ${to.x} ${to.y}`
    : `M ${from.x} ${from.y} L ${to.x} ${to.y}`;

  const tangentFrom = curve || from;
  const angle = Math.atan2(to.y - tangentFrom.y, to.x - tangentFrom.x);
  const headLen = 18;
  const headHalfAngle = 0.48;

  // Shorten shaft slightly so arrowhead tip lands cleanly at `to`
  const shaftEndX = Math.round(to.x - Math.cos(angle) * (headLen * 0.55));
  const shaftEndY = Math.round(to.y - Math.sin(angle) * (headLen * 0.55));
  const shaftD = curve
    ? `M ${from.x} ${from.y} Q ${curve.x} ${curve.y} ${shaftEndX} ${shaftEndY}`
    : `M ${from.x} ${from.y} L ${shaftEndX} ${shaftEndY}`;

  const p1x = Math.round(to.x - Math.cos(angle - headHalfAngle) * headLen);
  const p1y = Math.round(to.y - Math.sin(angle - headHalfAngle) * headLen);
  const p2x = Math.round(to.x - Math.cos(angle + headHalfAngle) * headLen);
  const p2y = Math.round(to.y - Math.sin(angle + headHalfAngle) * headLen);
  const headPoints = `${to.x},${to.y} ${p1x},${p1y} ${p2x},${p2y}`;

  const haloAttrs = {
    d: shaftD || d,
    fill: 'none',
    stroke: HALO_STROKE,
    'stroke-width': '10',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
  const strokeAttrs = {
    d: shaftD || d,
    fill: 'none',
    stroke: color,
    'stroke-width': '5',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
  if (dashed) {
    haloAttrs['stroke-dasharray'] = '14 10';
    strokeAttrs['stroke-dasharray'] = '14 10';
  }

  parent.appendChild(svgEl('path', haloAttrs));
  parent.appendChild(svgEl('polygon', {
    points: headPoints,
    fill: HALO_STROKE,
    stroke: HALO_STROKE,
    'stroke-width': '6',
    'stroke-linejoin': 'round',
  }));
  parent.appendChild(svgEl('path', strokeAttrs));
  parent.appendChild(svgEl('polygon', {
    points: headPoints,
    fill: color,
    stroke: color,
    'stroke-width': '1.5',
    'stroke-linejoin': 'round',
  }));
}

function measurePillLayout(pill) {
  const hasSub = Boolean(pill.sub);
  const titleW = pill.title.length * 15.8;
  const subW = hasSub ? pill.sub.length * 11.2 : 0;
  const width = Math.min(720, Math.max(196, Math.round(Math.max(titleW, subW) + 44)));
  const height = hasSub ? 74 : 50;
  const pad = 8;

  const left = Math.max(pad, Math.min(STAGE_WIDTH - width - pad, Math.round(pill.x - width / 2)));
  const top = Math.max(pad, Math.min(STAGE_HEIGHT - height - pad, Math.round(pill.y - height / 2)));

  return {
    ...pill,
    left,
    top,
    width,
    height,
    cx: left + width / 2,
    cy: top + height / 2,
  };
}

function resolvePillCollisions(layouts) {
  // Deterministic gentle vertical separation if two pills ever overlap
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (let i = 0; i < layouts.length; i++) {
      for (let j = i + 1; j < layouts.length; j++) {
        const a = layouts[i];
        const b = layouts[j];
        const overlapX = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
        const overlapY = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
        if (overlapX > -4 && overlapY > -4) {
          const shift = Math.ceil((overlapY + 8) / 2);
          if (a.cy <= b.cy) {
            a.top = Math.max(8, a.top - shift);
            b.top = Math.min(STAGE_HEIGHT - b.height - 8, b.top + shift);
          } else {
            b.top = Math.max(8, b.top - shift);
            a.top = Math.min(STAGE_HEIGHT - a.height - 8, a.top + shift);
          }
          a.cy = a.top + a.height / 2;
          b.cy = b.top + b.height / 2;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  return layouts;
}

function computeBoxEdgeStart(layout, target) {
  const dx = target.x - layout.cx;
  const dy = target.y - layout.cy;
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
    return { x: layout.cx, y: layout.cy };
  }
  const halfW = layout.width / 2;
  const halfH = layout.height / 2;
  const scaleX = dx !== 0 ? halfW / Math.abs(dx) : Infinity;
  const scaleY = dy !== 0 ? halfH / Math.abs(dy) : Infinity;
  const t = Math.min(scaleX, scaleY);
  return {
    x: Math.round(layout.cx + dx * t),
    y: Math.round(layout.cy + dy * t),
  };
}

function computeClosestEdgePoints(rectA, rectB) {
  const ax = rectA.x + rectA.w / 2;
  const ay = rectA.y + rectA.h / 2;
  const bx = rectB.x + rectB.w / 2;
  const by = rectB.y + rectB.h / 2;

  const dx = bx - ax;
  const dy = by - ay;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const startX = dx >= 0 ? rectA.x + rectA.w : rectA.x;
    const endX = dx >= 0 ? rectB.x : rectB.x + rectB.w;
    return {
      from: { x: Math.round(startX), y: Math.round(ay) },
      to: { x: Math.round(endX), y: Math.round(by) },
    };
  }
  const startY = dy >= 0 ? rectA.y + rectA.h : rectA.y;
  const endY = dy >= 0 ? rectB.y : rectB.y + rectB.h;
  return {
    from: { x: Math.round(ax), y: Math.round(startY) },
    to: { x: Math.round(bx), y: Math.round(endY) },
  };
}

function computeCircleEdgeStart(cx, cy, r, target) {
  const dx = target.x - cx;
  const dy = target.y - cy;
  const dist = Math.hypot(dx, dy);
  if (dist < r + 2) return { x: cx, y: cy };
  return {
    x: Math.round(cx + (dx / dist) * r),
    y: Math.round(cy + (dy / dist) * r),
  };
}

export function buildAnnotationSvg(annotations, shotId = 'shot', imageUrl = '') {
  svgPatternUid += 1;
  const uid = `${String(shotId).replace(/[^a-z0-9_-]/gi, '-')}-${svgPatternUid}`;
  const hasShapes =
    (annotations.cones?.length || 0) +
      (annotations.ellipses?.length || 0) +
      (annotations.circles?.length || 0) +
      (annotations.badges?.length || 0) +
      (annotations.loupes?.length || 0) >
    0;
  const useSpotlight = annotations.spotlightMask !== false && hasShapes;

  const svg = svgEl('svg', {
    class: 'annotated-svg',
    viewBox: `0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`,
    preserveAspectRatio: 'xMidYMid meet',
    'pointer-events': 'none',
    'aria-hidden': 'true',
    'data-shot-id': shotId,
  });

  const { hatchId, maskId } = buildDefs(svg, uid, annotations, {
    hasSpotlightCutouts: useSpotlight,
  });

  // 0. Spotlight-Mask Dimming Scrim (dims combat noise outside cutouts, 100% brightness inside!)
  if (maskId) {
    svg.appendChild(
      svgEl('rect', {
        class: 'anno-spotlight-scrim',
        x: '0',
        y: '0',
        width: String(STAGE_WIDTH),
        height: String(STAGE_HEIGHT),
        fill: '#04060a',
        'fill-opacity': '0.38',
        mask: `url(#${maskId})`,
      })
    );
  }

  // 1. Cones
  const coneLayer = svgEl('g', { class: 'anno-layer-cones' });
  for (const cone of annotations.cones || []) {
    const token = getCategoryToken(cone.category);
    const d = buildConePath(cone);
    coneLayer.appendChild(
      svgEl('path', {
        d,
        fill: token.hatchId ? `url(#${hatchId})` : token.softBg,
        stroke: HALO_STROKE,
        'stroke-width': '8',
        'stroke-opacity': '0.75',
        'stroke-linejoin': 'round',
      })
    );
    coneLayer.appendChild(
      svgEl('path', {
        d,
        fill: 'none',
        stroke: token.color,
        'stroke-width': '4.5',
        'stroke-opacity': '0.95',
        'stroke-linejoin': 'round',
      })
    );
  }
  svg.appendChild(coneLayer);

  // 2. Ellipses & Circles
  const shapeLayer = svgEl('g', { class: 'anno-layer-shapes' });
  const allEllipses = [
    ...(annotations.ellipses || []),
    ...(annotations.circles || []).map((c) => ({
      category: c.category,
      cx: c.cx,
      cy: c.cy,
      rx: c.r,
      ry: c.r,
      dashed: c.dashed,
    })),
  ];

  for (const el of allEllipses) {
    const token = getCategoryToken(el.category);
    const haloAttrs = {
      cx: el.cx,
      cy: el.cy,
      rx: el.rx,
      ry: el.ry,
      fill: token.color,
      'fill-opacity': '0.08',
      stroke: HALO_STROKE,
      'stroke-width': '10',
    };
    const strokeAttrs = {
      cx: el.cx,
      cy: el.cy,
      rx: el.rx,
      ry: el.ry,
      fill: 'none',
      stroke: token.color,
      'stroke-width': el.dashed ? '3.5' : '4.5',
    };
    if (el.dashed) {
      haloAttrs['stroke-dasharray'] = '14 9';
      strokeAttrs['stroke-dasharray'] = '14 9';
    }
    shapeLayer.appendChild(svgEl('ellipse', haloAttrs));
    shapeLayer.appendChild(svgEl('ellipse', strokeAttrs));
  }
  svg.appendChild(shapeLayer);

  // 3. Standalone Arrows + Pill Leader Arrows (drawn BEFORE pills so pills never get crossed)
  const pillLayouts = resolvePillCollisions((annotations.pills || []).map(measurePillLayout));

  const arrowLayer = svgEl('g', { class: 'anno-layer-arrows' });
  for (const arr of annotations.arrows || []) {
    const token = getCategoryToken(arr.category);
    drawArrowWithHalo(arrowLayer, {
      from: arr.from,
      to: arr.to,
      curve: arr.curve,
      color: token.color,
      dashed: arr.dashed,
    });
  }
  svg.appendChild(arrowLayer);

  const pillArrowLayer = svgEl('g', { class: 'anno-layer-pill-arrows desktop-pill-layer' });
  for (const pill of pillLayouts) {
    const targets = [
      ...(pill.arrowTo ? [pill.arrowTo] : []),
      ...(Array.isArray(pill.arrowsTo) ? pill.arrowsTo : []),
    ];
    if (targets.length === 0) continue;
    const token = getCategoryToken(pill.category);
    for (const target of targets) {
      const startPt = computeBoxEdgeStart(pill, target);
      drawArrowWithHalo(pillArrowLayer, {
        from: startPt,
        to: target,
        color: token.color,
        dashed: false,
      });
    }
  }
  svg.appendChild(pillArrowLayer);

  // 3b. Compact Pin / Target Badges (e.g., MT shield or STACK HERE pin)
  const badges = annotations.badges || [];
  if (badges.length > 0) {
    const badgeLayer = svgEl('g', { class: 'anno-layer-badges' });
    for (const b of badges) {
      const token = getCategoryToken(b.category);
      const w = Math.max(46, Math.round(b.text.length * 11.5 + 22));
      const h = 32;
      const x = Math.max(6, Math.min(STAGE_WIDTH - w - 6, Math.round(b.x - w / 2)));
      const y = Math.max(6, Math.min(STAGE_HEIGHT - h - 6, Math.round(b.y - h / 2)));

      const g = svgEl('g', { class: 'anno-badge-group' });
      g.appendChild(
        svgEl('rect', {
          x: x - 2,
          y: y - 2,
          width: w + 4,
          height: h + 5,
          rx: '8',
          fill: 'rgba(0, 0, 0, 0.82)',
        })
      );
      g.appendChild(
        svgEl('rect', {
          class: 'anno-badge-bg',
          x,
          y,
          width: w,
          height: h,
          rx: '7',
          fill: token.color,
          stroke: '#07090d',
          'stroke-width': '2',
        })
      );
      const txt = svgEl('text', {
        class: 'anno-badge-text',
        x: x + w / 2,
        y: y + 22,
        'text-anchor': 'middle',
        fill: '#07090d',
        'font-family': 'Consolas, ui-monospace, SFMono-Regular, Menlo, monospace',
        'font-size': '16',
        'font-weight': '900',
        'letter-spacing': '0.5',
      });
      txt.textContent = b.text;
      g.appendChild(txt);
      badgeLayer.appendChild(g);
    }
    svg.appendChild(badgeLayer);
  }

  // 4. 2x Magnified Real-Pixel Inset Loupes
  const loupes = annotations.loupes || [];
  if (loupes.length > 0) {
    const loupeLayer = svgEl('g', { class: 'anno-layer-loupes loupe-layer' });
    for (let i = 0; i < loupes.length; i++) {
      const loupe = loupes[i];
      const token = getCategoryToken(loupe.category);
      const { src, dest } = loupe;
      const g = svgEl('g', { class: 'anno-loupe-group' });

      // Source box indicator
      g.appendChild(
        svgEl('rect', {
          x: src.x,
          y: src.y,
          width: src.w,
          height: src.h,
          rx: '6',
          fill: 'none',
          stroke: HALO_STROKE,
          'stroke-width': '7',
        })
      );
      g.appendChild(
        svgEl('rect', {
          x: src.x,
          y: src.y,
          width: src.w,
          height: src.h,
          rx: '6',
          fill: 'none',
          stroke: token.color,
          'stroke-width': '3',
          'stroke-dasharray': '8 5',
        })
      );

      // Connector line between loupe window and source box
      const conn = computeClosestEdgePoints(dest, src);
      drawArrowWithHalo(g, {
        from: conn.from,
        to: conn.to,
        color: token.color,
        dashed: false,
      });

      // Outer shadow halo behind zoom window
      g.appendChild(
        svgEl('rect', {
          x: dest.x - 4,
          y: dest.y - 4,
          width: dest.w + 8,
          height: dest.h + 8,
          rx: '10',
          fill: 'rgba(4, 6, 10, 0.94)',
        })
      );

      // Dark backing inside zoom window
      g.appendChild(
        svgEl('rect', {
          x: dest.x,
          y: dest.y,
          width: dest.w,
          height: dest.h,
          rx: '8',
          fill: '#05070a',
        })
      );

      // Zoomed 100% real-pixel image via SVG clipPath + centered scale transform
      if (imageUrl) {
        const scale = Math.max(dest.w / src.w, dest.h / src.h);
        const srcCx = src.x + src.w / 2;
        const srcCy = src.y + src.h / 2;
        const destCx = dest.x + dest.w / 2;
        const destCy = dest.y + dest.h / 2;

        const clippedGroup = svgEl('g', {
          'clip-path': `url(#loupe-clip-${uid}-${i})`,
        });
        clippedGroup.appendChild(
          svgEl('image', {
            href: imageUrl,
            x: '0',
            y: '0',
            width: String(STAGE_WIDTH),
            height: String(STAGE_HEIGHT),
            preserveAspectRatio: 'none',
            transform: `translate(${destCx}, ${destCy}) scale(${scale.toFixed(4)}) translate(${-srcCx}, ${-srcCy})`,
          })
        );
        g.appendChild(clippedGroup);
      }

      // Crisp border around zoom window
      g.appendChild(
        svgEl('rect', {
          class: 'anno-loupe-frame',
          x: dest.x,
          y: dest.y,
          width: dest.w,
          height: dest.h,
          rx: '8',
          fill: 'none',
          stroke: token.color,
          'stroke-width': '3.5',
        })
      );

      // High-contrast header pill seated on top edge of loupe window
      const labelText = loupe.label || 'ZOOM';
      const headerW = Math.min(dest.w, Math.max(225, Math.round(labelText.length * 10.2 + 28)));
      const headerH = 28;
      const headerX = dest.x;
      const headerY = Math.max(6, dest.y - 24);

      g.appendChild(
        svgEl('rect', {
          x: headerX - 2,
          y: headerY - 2,
          width: headerW + 4,
          height: headerH + 4,
          rx: '7',
          fill: 'rgba(4, 6, 10, 0.92)',
        })
      );
      g.appendChild(
        svgEl('rect', {
          class: 'anno-loupe-header',
          x: headerX,
          y: headerY,
          width: headerW,
          height: headerH,
          rx: '6',
          fill: token.color,
        })
      );
      const labelEl = svgEl('text', {
        class: 'anno-loupe-title',
        x: headerX + 12,
        y: headerY + 19,
        fill: '#05070a',
        'font-family': 'Consolas, ui-monospace, SFMono-Regular, Menlo, monospace',
        'font-size': '14.5',
        'font-weight': '900',
        'letter-spacing': '0.4',
      });
      labelEl.textContent = labelText;
      g.appendChild(labelEl);

      loupeLayer.appendChild(g);
    }
    svg.appendChild(loupeLayer);
  }

  // 5. High-contrast Callout Pills (Desktop & Lightbox)
  const pillLayer = svgEl('g', { class: 'anno-layer-pills desktop-pill-layer' });
  for (const pill of pillLayouts) {
    const token = getCategoryToken(pill.category);
    const g = svgEl('g', { class: 'anno-pill-group' });

    // Sharper offset drop shadow + outer halo behind physical enamel tag
    g.appendChild(
      svgEl('rect', {
        x: pill.left - 1,
        y: pill.top + 4,
        width: pill.width + 2,
        height: pill.height + 3,
        rx: '10',
        fill: 'rgba(0, 0, 0, 0.88)',
      })
    );
    g.appendChild(
      svgEl('rect', {
        x: pill.left - 2,
        y: pill.top - 2,
        width: pill.width + 4,
        height: pill.height + 4,
        rx: '11',
        fill: 'rgba(0, 0, 0, 0.72)',
      })
    );

    g.appendChild(
      svgEl('rect', {
        class: 'anno-pill-bg',
        x: pill.left,
        y: pill.top,
        width: pill.width,
        height: pill.height,
        rx: '9',
        fill: '#07090d',
        'fill-opacity': '0.96',
        stroke: token.color,
        'stroke-width': '2.5',
      })
    );

    // Subtle top inner specular highlight line
    g.appendChild(
      svgEl('line', {
        x1: pill.left + 9,
        y1: pill.top + 3,
        x2: pill.left + pill.width - 9,
        y2: pill.top + 3,
        stroke: 'rgba(255, 255, 255, 0.24)',
        'stroke-width': '1.2',
        'stroke-linecap': 'round',
      })
    );

    const titleY = pill.sub ? pill.top + 31 : pill.top + 34;
    const titleEl = svgEl('text', {
      class: 'anno-pill-title',
      x: pill.cx,
      y: titleY,
      'text-anchor': 'middle',
      fill: '#ffffff',
      'font-family': 'system-ui, -apple-system, "Segoe UI", sans-serif',
      'font-size': '25',
      'font-weight': '800',
      'letter-spacing': '0.2',
    });
    titleEl.textContent = pill.title;
    g.appendChild(titleEl);

    if (pill.sub) {
      const subEl = svgEl('text', {
        class: 'anno-pill-sub',
        x: pill.cx,
        y: pill.top + 59,
        'text-anchor': 'middle',
        fill: '#e2e8f0',
        'font-family': 'system-ui, -apple-system, "Segoe UI", sans-serif',
        'font-size': '16',
        'font-weight': '600',
      });
      subEl.textContent = pill.sub;
      g.appendChild(subEl);
    }

    pillLayer.appendChild(g);
  }
  svg.appendChild(pillLayer);

  // 6. Compact Numbered Pins (shown ONLY on <= 640px mobile inline shots, paired with Mobile Callout Key)
  if (pillLayouts.length > 0) {
    const mobilePinLayer = svgEl('g', { class: 'anno-layer-mobile-pins mobile-pin-layer' });
    const pinR = 32;
    pillLayouts.forEach((pill, idx) => {
      const token = getCategoryToken(pill.category);
      const px = Math.max(pinR + 8, Math.min(STAGE_WIDTH - pinR - 8, pill.cx));
      const py = Math.max(pinR + 8, Math.min(STAGE_HEIGHT - pinR - 8, pill.cy));
      const targets = [
        ...(pill.arrowTo ? [pill.arrowTo] : []),
        ...(Array.isArray(pill.arrowsTo) ? pill.arrowsTo : []),
      ];
      for (const target of targets) {
        const startPt = computeCircleEdgeStart(px, py, pinR, target);
        drawArrowWithHalo(mobilePinLayer, {
          from: startPt,
          to: target,
          color: token.color,
          dashed: false,
        });
      }

      const g = svgEl('g', { class: 'anno-mobile-pin-group' });
      g.appendChild(
        svgEl('circle', {
          cx: px,
          cy: py + 2,
          r: String(pinR + 4),
          fill: 'rgba(0, 0, 0, 0.85)',
        })
      );
      g.appendChild(
        svgEl('circle', {
          class: 'anno-mobile-pin-bg',
          cx: px,
          cy: py,
          r: String(pinR),
          fill: '#07090d',
          stroke: token.color,
          'stroke-width': '5',
        })
      );
      const numEl = svgEl('text', {
        class: 'anno-mobile-pin-num',
        x: px,
        y: py + 12,
        'text-anchor': 'middle',
        fill: '#ffffff',
        'font-family': 'system-ui, -apple-system, "Segoe UI", sans-serif',
        'font-size': '34',
        'font-weight': '900',
      });
      numEl.textContent = String(idx + 1);
      g.appendChild(numEl);
      mobilePinLayer.appendChild(g);
    });
    svg.appendChild(mobilePinLayer);
  }

  return svg;
}

export function createAnnotatedShotFrame(shot, shotId, { interactive = true, priority = false } = {}) {
  const frame = document.createElement('div');
  frame.className = 'annotated-shot-frame';

  const img = document.createElement('img');
  img.src = shot.image;
  img.width = STAGE_WIDTH;
  img.height = STAGE_HEIGHT;
  img.alt = shot.alt || 'Annotated boss mechanic screenshot';
  img.loading = 'eager';
  img.decoding = 'async';
  if (priority) img.fetchPriority = 'high';
  img.className = 'annotated-shot-img';

  const svg = buildAnnotationSvg(shot.annotations || {}, shotId, shot.image || '');

  frame.appendChild(img);
  frame.appendChild(svg);

  return frame;
}
