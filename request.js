'use strict';
const $ = id => document.getElementById(id);
const stages = [['Browser', 'Parses the URL and determines the scheme, host and path.'], ['DNS', 'Resolves the hostname to an address, often using cached answers.'], ['TCP', 'Establishes a reliable byte stream to the edge.'], ['TLS', 'Authenticates the server and establishes encryption.'], ['WAF', 'Applies configured HTTP security rules at the edge.'], ['CDN', 'Checks whether a fresh cached response can satisfy the request.'], ['Load balancer', 'Selects a healthy origin target.'], ['API gateway', 'Applies API routing and policies; optional in this example.'], ['Application', 'Executes business logic and authorization.'], ['Application cache', 'Looks for a reusable data result.'], ['Database', 'Reads durable data on a cache miss.'], ['Response', 'Returns headers and the first response byte to the client.']];
function model(s) { for (const k of ['edge', 'origin', 'work'])
    if (!Number.isFinite(s[k]) || s[k] < 0 || s[k] > 10000)
        throw new RangeError('Invalid latency'); if (!['none', 'dns', 'tls', 'waf', 'origin', 'db'].includes(s.failure))
    throw new RangeError('Invalid failure'); let rows = [], path = [], error = ''; const add = (i, ms) => { path.push(i); if (ms)
    rows.push([stages[i][0], ms]); }; const fail = (msg) => { error = msg; return { rows, path, error, total: null }; }; add(0, 0); if (!s.reuse) {
    add(1, s.dns ? 0 : 20);
    if (!s.dns && s.failure === 'dns')
        return fail('DNS lookup failed; no connection established.');
    add(2, s.edge);
    add(3, s.edge);
    if (s.failure === 'tls')
        return fail('TLS validation failed; no HTTP request sent.');
} add(4, 0); if (s.failure === 'waf')
    return fail('WAF blocked the HTTP request.'); add(5, 5); rows.push(['Client HTTP round trip', s.edge]); if (!s.hit) {
    add(6, 0);
    rows.push(['Edge → origin round trip', s.origin]);
    if (s.failure === 'origin')
        return fail('Origin unavailable; edge cache miss.');
    if (s.gateway !== false)
        add(7, 0);
    add(8, s.work);
    add(9, s.apphit ? 2 : 1);
    if (!s.apphit) {
        add(10, 40);
        if (s.failure === 'db')
            return fail('Database unavailable; application cache miss.');
    }
} add(11, 0); return { rows, path, error, total: rows.reduce((a, r) => a + r[1], 0) }; }
if (typeof module !== 'undefined')
    module.exports = { model };
if (typeof document !== 'undefined') {
    let selected = 0, current;
    const read = () => ({ edge: +$('edge').value, origin: +$('origin').value, work: +$('work').value, dns: $('dns').checked, reuse: $('reuse').checked, hit: $('hit').checked, apphit: $('apphit').checked, gateway: $('gateway').checked, failure: $('failure').value });
    function inspect(i) { selected = i; const status = current.path.includes(i) ? 'On this path' : 'Bypassed or not reached'; $('inspector').replaceChildren(); for (const [tag, txt] of [['small', status], ['h3', stages[i][0]], ['p', stages[i][1]]]) {
        const el = document.createElement(tag);
        el.textContent = txt;
        $('inspector').append(el);
    } document.querySelectorAll('.stage').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); $('next').disabled = !current.path.some(j => j > i); }
    function update() { const s = read(); current = model(s); for (const k of ['edge', 'origin', 'work'])
        $(k + 'out').textContent = s[k] + ' ms'; $('resultlabel').textContent = current.error ? 'Request outcome' : 'Modeled TTFB'; $('result').textContent = current.error ? 'Failed' : current.total + ' ms'; const ignored = { dns: s.reuse ? 'DNS bypassed: connection reused.' : s.dns ? 'DNS failure bypassed: cached answer.' : '', tls: s.reuse ? 'TLS failure bypassed: connection already established.' : '', origin: s.hit ? 'Origin failure bypassed: edge cache hit.' : '', db: s.hit || s.apphit ? 'Database failure bypassed: cache hit.' : '' }; $('reason').textContent = current.error || ignored[s.failure] || (s.hit ? 'Edge cache hit: origin and database bypassed.' : s.apphit ? 'Origin reached; database bypassed.' : 'Full origin path.'); $('budget').replaceChildren(); if (!current.error)
        for (const [name, ms] of current.rows) {
            const row = document.createElement('div');
            row.className = 'budgetrow';
            const label = document.createElement('span');
            label.textContent = name;
            const bar = document.createElement('progress');
            bar.max = current.total;
            bar.value = ms;
            bar.setAttribute('aria-label', name);
            const val = document.createElement('span');
            val.textContent = ms + ' ms';
            row.append(label, bar, val);
            $('budget').append(row);
        } $('trace').replaceChildren(); stages.forEach(([name], i) => { const b = document.createElement('button'); b.className = 'stage' + (current.path.includes(i) ? ' active' : ' skipped'); b.textContent = (i + 1) + '. ' + name; b.onclick = () => inspect(i); $('trace').append(b); }); inspect(selected); }
    for (const k of ['edge', 'origin', 'work', 'dns', 'reuse', 'hit', 'apphit', 'gateway', 'failure'])
        $(k).addEventListener('input', update);
    $('next').onclick = () => { const next = current.path.find(i => i > selected); if (next !== undefined)
        inspect(next); };
    $('run').onclick = () => { try {
        const u = new URL($('url').value);
        if (u.protocol !== 'https:' || u.username || u.password)
            throw Error();
        $('urlstatus').textContent = 'Simulating HTTPS request to ' + u.hostname + ' — no network request sent.';
        selected = 0;
        update();
    }
    catch {
        $('urlstatus').textContent = 'Enter a valid HTTPS URL without credentials.';
    } };
    $('reset').onclick = () => { for (const [k, v] of Object.entries({ edge: 40, origin: 80, work: 60, failure: 'none' }))
        $(k).value = v; for (const k of ['dns', 'reuse', 'hit', 'apphit'])
        $(k).checked = false; $('gateway').checked = true; selected = 0; update(); };
    $('checkanswer').onclick = () => { const v = document.querySelector('input[name=quiz]:checked'); $('feedback').textContent = !v ? 'Choose an answer first.' : v.value === 'b' ? 'Correct. A fresh edge response does not require the origin.' : 'Not quite. DNS only locates a service; a cache miss still requires the origin.'; };
    update();
}
