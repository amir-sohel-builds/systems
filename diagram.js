'use strict';
// One diagram vocabulary for the homepage, lessons and Studio.
// Each component is a tile with an icon, its load and its state. Arrows carry
// their traffic as a label, and moving dots show requests (skipped when the
// reader prefers reduced motion). Requests a component cannot take spill off
// it in red.
const ICONS = {
    client: [['circle', { cx: 9, cy: 8, r: 3.2 }], ['path', { d: 'M3 19c0-3.3 2.7-5.6 6-5.6s6 2.3 6 5.6' }], ['circle', { cx: 17, cy: 9, r: 2.6 }], ['path', { d: 'M16.5 13.6c2.6.2 4.5 2.3 4.5 5' }]],
    lb: [['circle', { cx: 12, cy: 5, r: 2.4 }], ['path', { d: 'M12 7.4v4.2M12 11.6 5 17.2M12 11.6v5.6M12 11.6l7 5.6' }], ['circle', { cx: 5, cy: 19, r: 1.8 }], ['circle', { cx: 12, cy: 19, r: 1.8 }], ['circle', { cx: 19, cy: 19, r: 1.8 }]],
    app: [['rect', { x: 4, y: 3.5, width: 16, height: 7, rx: 1.6 }], ['rect', { x: 4, y: 13.5, width: 16, height: 7, rx: 1.6 }], ['path', { d: 'M7.5 7h.01M7.5 17h.01M11 7h5.5M11 17h5.5' }]],
    cache: [['path', { d: 'M13 2.5 5 13.5h6l-1 8 8-11h-6z' }]],
    db: [['ellipse', { cx: 12, cy: 5.5, rx: 7, ry: 2.6 }], ['path', { d: 'M5 5.5v13c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-13' }], ['path', { d: 'M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6' }]]
};
const TIER = { client: 'edge', lb: 'edge', app: 'compute', cache: 'cache', db: 'data' };
function drawGraph(container, nodes, edges, result, labelFor, onSelect, selected) {
    const ns = 'http://www.w3.org/2000/svg';
    const make = (tag, attrs, text) => {
        const e = document.createElementNS(ns, tag);
        for (const [k, v] of Object.entries(attrs))
            e.setAttribute(k, String(v));
        if (text !== undefined)
            e.textContent = text;
        return e;
    };
    const icon = (type, x, y) => {
        const g = make('g', { class: 'node-icon', transform: `translate(${x},${y})`, 'aria-hidden': 'true' });
        for (const [tag, attrs] of ICONS[type])
            g.append(make(tag, attrs));
        return g;
    };
    const fmt = n => n.toLocaleString('en-US');
    // Narrow screens get a narrower drawing, not a smaller one, so text stays readable.
    const room = container.clientWidth || 760, compact = room < 600;
    const width = compact ? Math.max(330, room - 2) : 760, H = 88, GAP = compact ? 10 : 18, ROW = compact ? 132 : 146;
    container._graphArgs = [container, nodes, edges, result, labelFor, onSelect, selected];
    if (!container._graphWatch) {
        container._graphWatch = compact;
        addEventListener('resize', () => {
            const now = (container.clientWidth || 760) < 600;
            if (now !== container._graphWatch) {
                container._graphWatch = now;
                drawGraph(...container._graphArgs);
            }
        });
    }
    const positions = new Map();
    let y = 16;
    for (const type of ['client', 'lb', 'app', 'cache', 'db']) {
        const group = nodes.filter(n => n.type === type);
        for (let offset = 0; offset < group.length; offset += 4) {
            const row = group.slice(offset, offset + 4);
            const w = Math.min(168, (width - 8 - (row.length - 1) * GAP) / row.length);
            const left = (width - (row.length * w + (row.length - 1) * GAP)) / 2;
            row.forEach((n, i) => positions.set(n.id, { x: left + i * (w + GAP), y, w }));
            y += ROW;
        }
    }
    const height = Math.max(120, y - ROW + H + 30);
    const svg = make('svg', { viewBox: `0 0 ${width} ${height}`, class: 'system-graph' + (compact ? ' compact' : ''), role: 'img', 'aria-label': 'Architecture flow. ' + nodes.map(n => `${labelFor(n)}: ${fmt(result.stats[n.id].incoming)} incoming, ${fmt(result.stats[n.id].admitted)} admitted${result.stats[n.id].offline ? ', offline' : ''}`).join('; ') });
    const defs = make('defs', {});
    for (const [id, cls] of [['arrow', 'arrow-flow'], ['arrowIdle', 'arrow-idle']]) {
        const m = make('marker', { id: container.id + '-' + id, viewBox: '0 0 10 10', refX: 7, refY: 5, markerUnits: 'userSpaceOnUse', markerWidth: 9, markerHeight: 9, orient: 'auto' });
        m.append(make('path', { d: 'M0 0L10 5L0 10z', class: cls }));
        defs.append(m);
    }
    svg.append(defs);
    const motion = !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const traffic = Math.max(1, ...nodes.filter(n => n.type === 'client').map(n => result.stats[n.id].incoming));
    const effective = new Map(result.flows.map(e => [`${e.from}:${e.to}`, e]));
    const all = new Map(edges.map(e => [`${e.from}:${e.to}`, e]));
    for (const [key, e] of effective)
        all.set(key, e);
    const labelEdges = all.size <= 12;
    const edgeLayer = make('g', {}), labelLayer = make('g', {}), dotLayer = make('g', { 'aria-hidden': 'true' }), nodeLayer = make('g', {});
    let pathId = 0;
    for (const [key, e] of all) {
        const a = positions.get(e.from), b = positions.get(e.to), flow = effective.get(key)?.flow ?? 0;
        if (!a || !b)
            continue;
        const x1 = a.x + a.w / 2, x2 = b.x + b.w / 2, y1 = a.y + H, y2 = b.y - 4, mid = (y1 + y2) / 2;
        const target = result.stats[e.to];
        const dead = !flow && target?.offline;
        const id = `${container.id}-p${pathId++}`;
        const path = make('path', { id, d: `M${x1} ${y1} C${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`, class: flow ? 'edge-flow' : dead ? 'edge-dead' : 'edge-idle', 'stroke-width': flow ? 1.6 + 3.4 * flow / traffic : 1.4, 'marker-end': `url(#${container.id}-${flow ? 'arrow' : 'arrowIdle'})` });
        path.append(make('title', {}, `${labelFor(nodes.find(n => n.id === e.from))} to ${labelFor(nodes.find(n => n.id === e.to))}: ${fmt(flow)} requests/s`));
        edgeLayer.append(path);
        if (labelEdges && (flow || dead)) {
            // On narrow screens, put the label at the end that isn't shared, so labels don't collide.
            const sharedTarget = [...all.values()].filter(o => o.to === e.to).length > 1;
            const text = fmt(flow) + '/s', w = text.length * 7 + 14;
            const lx = !compact ? (x1 + x2) / 2 : sharedTarget ? x1 : x2, ly = !compact ? mid : sharedTarget ? y1 + 15 : y2 - 17;
            labelLayer.append(make('rect', { x: lx - w / 2, y: ly - 11, width: w, height: 22, rx: 11, class: 'edge-chip' + (dead ? ' dead' : '') }), make('text', { x: lx, y: ly + 4, 'text-anchor': 'middle', class: 'edge-label' + (dead ? ' dead' : '') }, text));
        }
        if (motion && flow) {
            const dots = Math.max(1, Math.min(5, Math.round(5 * flow / traffic)));
            for (let i = 0; i < dots; i++) {
                const dot = make('circle', { r: 3.2, class: 'request-dot' });
                const anim = make('animateMotion', { dur: '1.8s', begin: `${(-1.8 * i / dots).toFixed(2)}s`, repeatCount: 'indefinite', rotate: 'auto' });
                anim.append(make('mpath', { href: '#' + id }));
                dot.append(anim);
                dotLayer.append(dot);
            }
        }
    }
    for (const n of nodes) {
        const { x, y, w: W } = positions.get(n.id), s = result.stats[n.id], narrow = W < 140;
        const spill = s.incoming - s.admitted;
        const state = s.offline ? 'Offline' : result.unreachable.includes(n.id) ? 'Disconnected' : spill > 0 ? 'At limit' : 'Ready';
        const tier = s.offline || state === 'Disconnected' ? 'down' : TIER[n.type];
        const group = make('g', { class: `graph-node tier-${tier} ${state.toLowerCase().replace(' ', '-')}${selected === n.id ? ' selected' : ''}` });
        group.append(make('rect', { x, y, width: W, height: H, rx: 12, class: 'node-tile' }));
        if (s.offline)
            group.append(make('rect', { x, y, width: W, height: H, rx: 12, class: 'node-hatch' }));
        group.append(icon(n.type, x + (narrow ? 8 : 12), y + 11), make('text', { x: x + (narrow ? 36 : 44), y: y + 28, class: 'node-name' }, labelFor(n).replace('Application pool', narrow ? 'App' : 'App pool')));
        const big = make('text', { x: x + (narrow ? 9 : 12), y: y + 58, class: 'node-number' }, fmt(s.admitted));
        const unit = n.type === 'client' ? ' req/s' : n.type === 'cache' ? ` · ${n.hit}% hits` : n.capacity ? ` / ${fmt(n.capacity)}` : '';
        if (!narrow)
            big.append(make('tspan', { class: 'node-unit' }, unit));
        group.append(big);
        const pill = spill > 0 && !s.offline ? (narrow ? `−${fmt(spill)}/s` : `Dropping ${fmt(spill)}/s`) : state;
        group.append(make('rect', { x: x + (narrow ? 9 : 12), y: y + 65, width: pill.length * 6.3 + 14, height: 16, rx: 8, class: 'node-pill' }), make('text', { x: x + (narrow ? 16 : 19), y: y + 77, class: 'node-status' }, pill));
        if (motion && spill > 0 && !s.offline)
            for (let i = 0; i < 3; i++) {
                const cx = x + W - 22 - i * 14;
                const drop = make('circle', { cx, cy: y + H, r: 3, class: 'spill-dot', 'aria-hidden': 'true' });
                const begin = `${(-0.5 * i).toFixed(1)}s`;
                drop.append(make('animate', { attributeName: 'cy', values: `${y + H - 6};${y + H + 30}`, dur: '1.5s', begin, repeatCount: 'indefinite' }), make('animate', { attributeName: 'opacity', values: '1;0', dur: '1.5s', begin, repeatCount: 'indefinite' }));
                dotLayer.append(drop);
            }
        if (onSelect) {
            group.classList.add('selectable');
            group.addEventListener('click', () => onSelect(n.id));
        }
        nodeLayer.append(group);
    }
    svg.append(edgeLayer, dotLayer, nodeLayer, labelLayer);
    container.replaceChildren(svg);
}
