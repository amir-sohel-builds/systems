'use strict';
// A single diagram vocabulary for the homepage, lessons and Studio.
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
    const positions = new Map();
    const lanes = ['client', 'lb', 'app', 'cache', 'db'];
    const width = 640, boxWidth = 142, boxHeight = 60;
    let y = 18;
    for (const type of lanes) {
        const group = nodes.filter(n => n.type === type);
        for (let offset = 0; offset < group.length; offset += 4) {
            const row = group.slice(offset, offset + 4);
            row.forEach((n, i) => positions.set(n.id, { x: (width - (row.length * boxWidth + (row.length - 1) * 14)) / 2 + i * (boxWidth + 14), y }));
            y += 100;
        }
    }
    const svg = make('svg', { viewBox: `0 0 ${width} ${Math.max(100, y - 22)}`, class: 'system-graph', role: 'img', 'aria-label': 'Architecture flow. ' + nodes.map(n => `${labelFor(n)}: ${result.stats[n.id].incoming} incoming, ${result.stats[n.id].admitted} admitted${result.stats[n.id].offline ? ', offline' : ''}`).join('; ') });
    const effective = new Map(result.flows.map(e => [`${e.from}:${e.to}`, e]));
    const all = new Map(edges.map(e => [`${e.from}:${e.to}`, e]));
    for (const [key, e] of effective)
        all.set(key, e);
    for (const [key, e] of all) {
        const a = positions.get(e.from), b = positions.get(e.to), flow = effective.get(key)?.flow ?? 0;
        if (!a || !b)
            continue;
        const x1 = a.x + boxWidth / 2, x2 = b.x + boxWidth / 2, y1 = a.y + boxHeight, y2 = b.y;
        const mid = (y1 + y2) / 2;
        const path = make('path', { d: `M${x1} ${y1} C${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`, class: flow ? 'edge-flow' : 'edge-idle', 'stroke-width': flow ? 1.5 + Math.min(4, flow / 2000) : 1.2 });
        path.append(make('title', {}, `${e.from} to ${e.to}: ${flow.toLocaleString()} requests/s`));
        svg.append(path);
    }
    for (const n of nodes) {
        const { x, y } = positions.get(n.id), s = result.stats[n.id];
        const state = s.offline ? 'Offline' : result.unreachable.includes(n.id) ? 'Disconnected' : s.incoming > s.admitted ? 'Saturated' : 'Ready';
        const group = make('g', { class: `graph-node ${state.toLowerCase()}${selected === n.id ? ' selected' : ''}` });
        group.append(make('rect', { x, y, width: boxWidth, height: boxHeight, rx: 6 }), make('path', { d: `M${x + 10} ${y + 12}v12`, class: 'tier-tick' }), make('text', { x: x + 20, y: y + 18, class: 'node-name' }, labelFor(n).replace('Application pool', 'App pool').replace('Load balancer', 'Balancer')), make('text', { x: x + 10, y: y + 35, class: 'node-number' }, `${s.incoming.toLocaleString()} / ${s.admitted.toLocaleString()}`), make('text', { x: x + 10, y: y + 50, class: 'node-status' }, state));
        if (onSelect) {
            group.classList.add('selectable');
            group.addEventListener('click', () => onSelect(n.id));
        }
        svg.append(group);
    }
    container.replaceChildren(svg);
}
