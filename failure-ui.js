'use strict';
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs, content) {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, String(v)));
    if (content !== undefined)
        e.textContent = content;
    return e;
}
function draw() {
    const traffic = +$('traffic').value, capacity = +$('capacity').value, retries = +$('retries').value / 100;
    $('trafficOut').textContent = traffic.toLocaleString();
    $('capacityOut').textContent = capacity.toLocaleString();
    $('retriesOut').textContent = Math.round(retries * 100) + '%';
    const p = { traffic, capacity, retries, breaker: $('breaker').checked, outage: $('outage').checked, dropExpired: $('dropExpired').checked };
    const rows = simulateFailure(p), baseline = simulateFailure({ ...p, retries: 0, breaker: false, dropExpired: false });
    const max = Math.max(...rows.map(r => r.attempted), traffic, 1), x = t => 58 + t * 19, y = v => 222 - v / max * 180;
    const line = (data, key, stroke, dash) => svg('path', { d: data.map((r, i) => (i ? 'L' : 'M') + x(r.t) + ' ' + y(r[key])).join(' '), fill: 'none', stroke, 'stroke-width': 2.5, 'stroke-dasharray': dash });
    const plot = $('plot');
    plot.replaceChildren(...(p.outage ? [svg('rect', { x: x(5), y: 30, width: 133, height: 192, fill: 'currentColor', opacity: '.07' })] : []), svg('path', { d: 'M58 30 V222 H610', fill: 'none', stroke: 'currentColor', opacity: '.5' }), line(rows, 'attempted', 'currentColor', '3 5'), line(baseline, 'goodput', 'var(--warning)', '8 4'), line(rows, 'goodput', 'var(--accent)', 'none'));
    for (const [a, b, c] of [[58, 15, 'Requests / second'], [4, 43, max.toLocaleString()], [34, 226, '0'], [58, 243, '0s'], [285, 243, '12s'], [575, 243, '29s']])
        plot.append(svg('text', { x: a, y: b, fill: 'currentColor', 'font-size': 11 }, c));
    const total = data => data.reduce((n, r) => n + r.goodput, 0);
    $('totalGoodput').textContent = total(rows).toLocaleString();
    $('result').textContent = `${total(rows).toLocaleString()} unique requests completed in 30 s; baseline: ${total(baseline).toLocaleString()}. At second 22: ${rows[22].goodput.toLocaleString()} of ${traffic.toLocaleString()} new requests per second (rate comparison, not cohort success).`;
    $('wasted').textContent = `${rows.reduce((n, r) => n + r.wasted, 0).toLocaleString()} processing slots spent on expired or duplicate attempts.` + (p.dropExpired ? ` ${rows.reduce((n, r) => n + r.expired, 0).toLocaleString()} expired attempts dropped unprocessed.` : '');
    $('rows').replaceChildren(...rows.map(r => { const tr = document.createElement('tr'); for (const v of [r.t, r.attempted, r.goodput, r.wasted, r.expired, r.queued, r.state]) {
        const td = document.createElement('td');
        td.textContent = v;
        tr.append(td);
    } return tr; }));
}
for (const id of ['traffic', 'capacity', 'retries', 'breaker', 'outage', 'dropExpired'])
    $(id).addEventListener('input', draw);
$('reset').onclick = () => { $('traffic').value = 800; $('capacity').value = 1000; $('retries').value = 100; $('breaker').checked = false; $('dropExpired').checked = false; $('outage').checked = true; draw(); };
draw();
