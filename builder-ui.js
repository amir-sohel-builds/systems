'use strict';
(() => {
    const $ = id => document.getElementById(id);
    let nodes = [], edges = [], failed = [], selected = '', serial = 1;
    const fmt = n => n.toLocaleString();
    const name = n => n.type === 'client' ? 'Traffic' : `${types[n.type]} ${nodes.filter(x => x.type === n.type).indexOf(n) + 1}`;
    const nodeName = id => name(nodes.find(n => n.id === id));
    function options(select, list, prefer = select.value) {
        const items = list.map(n => { const o = document.createElement('option'); o.value = n.id; o.textContent = name(n); return o; });
        select.replaceChildren(...items);
        if (list.some(n => n.id === prefer))
            select.value = prefer;
    }
    function updateTargets() {
        const from = nodes.find(n => n.id === $('from').value);
        options($('to'), nodes.filter(n => from && allowed[from.type].includes(n.type) && !edges.some(e => e.from === from.id && e.to === n.id)));
        $('connect').disabled = !$('to').value;
    }
    function select(id) { selected = id; render(); }
    function reset() {
        if ($('scenario').value === 'capacity') {
            const s = capacityScenario(2400, 3, 1);
            ({ nodes, edges, failed } = s);
            $('traffic').value = 2400;
        }
        else {
            nodes = [{ id: 'client', type: 'client' }, { id: 'lb', type: 'lb', capacity: 20000 }, { id: 'app', type: 'app', capacity: 10000 }, { id: 'cache', type: 'cache', hit: 80 }, { id: 'db', type: 'db', capacity: 3000 }];
            edges = nodes.slice(1).map((n, i) => ({ from: nodes[i].id, to: n.id }));
            failed = [];
            $('traffic').value = 10000;
        }
        serial = 1;
        selected = nodes.find(n => n.type === 'app').id;
        $('health').checked = true;
        $('graphError').textContent = '';
        render();
    }
    function render() {
        const traffic = +$('traffic').value, result = simulate(nodes, edges, traffic, failed, $('health').checked);
        $('trafficOut').textContent = fmt(traffic);
        $('success').textContent = (result.ratio * 100).toFixed(2) + '%';
        $('served').textContent = fmt(result.success);
        $('lost').textContent = fmt(result.dropped);
        const ok = result.ratio >= .999;
        $('verdict').dataset.ok = String(ok);
        $('verdict').textContent = (ok ? 'Capacity target met.' : 'Capacity target missed. Inspect saturated or offline components.') + (result.unreachable.length ? ` ${result.unreachable.length} disconnected component(s).` : '');
        $('limit').textContent = `${nodes.length} / 20 components${nodes.length === 20 ? ' · limit reached' : ''}`;
        $('add').disabled = nodes.length >= 20;
        drawGraph($('canvas'), nodes, edges, result, name, select, selected);
        $('links').replaceChildren(...edges.map(e => { const b = document.createElement('button'); b.textContent = `${nodeName(e.from)} → ${nodeName(e.to)} ×`; b.setAttribute('aria-label', `Remove connection from ${nodeName(e.from)} to ${nodeName(e.to)}`); b.onclick = () => commit(nodes, edges.filter(x => x !== e), failed); return b; }));
        options($('from'), nodes.filter(n => n.type !== 'db'));
        updateTargets();
        options($('componentSelect'), nodes, selected);
        const n = nodes.find(n => n.id === selected);
        $('selected').textContent = name(n);
        $('capacityRow').hidden = !['lb', 'app', 'db'].includes(n.type);
        $('hitRow').hidden = n.type !== 'cache';
        $('capacity').value = n.capacity ?? 1000;
        $('hit').value = n.hit ?? 0;
        $('offline').checked = failed.includes(n.id);
        $('offline').disabled = n.type === 'client';
        $('remove').disabled = n.type === 'client';
    }
    function commit(nextNodes, nextEdges, nextFailed, nextSelected = selected) {
        try {
            simulate(nextNodes, nextEdges, +$('traffic').value, nextFailed, $('health').checked);
            nodes = nextNodes;
            edges = nextEdges;
            failed = nextFailed;
            selected = nextSelected;
            $('graphError').textContent = '';
            render();
        }
        catch (e) {
            $('graphError').textContent = e.message;
        }
    }
    $('from').onchange = updateTargets;
    $('connect').onclick = () => commit(nodes, [...edges, { from: $('from').value, to: $('to').value }], failed);
    $('add').onclick = () => { if (nodes.length >= 20)
        return; const id = 'custom' + serial++; commit([...nodes, { id, type: $('kind').value, capacity: 3000, hit: 80 }], edges, failed, id); };
    $('remove').onclick = () => { if (nodes.find(n => n.id === selected).type === 'client')
        return; commit(nodes.filter(n => n.id !== selected), edges.filter(e => e.from !== selected && e.to !== selected), failed.filter(id => id !== selected), nodes.find(n => n.type === 'client').id); };
    function edit(key, id, min, max) { const value = Number($(id).value); if ($(id).value === '' || !Number.isInteger(value) || value < min || value > max) {
        $('graphError').textContent = `Enter a whole number from ${min} to ${max}.`;
        return;
    } commit(nodes.map(n => n.id === selected ? { ...n, [key]: value } : n), edges, failed); }
    $('capacity').onchange = () => edit('capacity', 'capacity', 0, 100000);
    $('hit').onchange = () => edit('hit', 'hit', 0, 100);
    $('offline').onchange = () => commit(nodes, edges, $('offline').checked ? [...failed.filter(x => x !== selected), selected] : failed.filter(x => x !== selected));
    $('componentSelect').onchange = () => select($('componentSelect').value);
    $('health').onchange = render;
    $('traffic').oninput = render;
    $('reset').onclick = reset;
    $('scenario').onchange = reset;
    if (new URLSearchParams(location.search).get('scenario') === 'cache')
        $('scenario').value = 'cache';
    reset();
})();
