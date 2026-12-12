'use strict';
const types = { client: 'Traffic', lb: 'Load balancer', app: 'Application pool', cache: 'Cache', db: 'Database' };
const allowed = { client: ['lb', 'app'], lb: ['app'], app: ['cache', 'db'], cache: ['db'], db: [] };
function simulate(nodes, edges, traffic, failed = [], healthChecks = true) {
    if (!Number.isSafeInteger(traffic) || traffic < 0 || traffic > 100000)
        throw new RangeError('Invalid traffic');
    if (!Array.isArray(nodes) || nodes.length > 20 || !Array.isArray(edges))
        throw new Error('Invalid graph');
    const by = new Map();
    if (!Array.isArray(failed) || typeof healthChecks !== "boolean")
        throw new Error("Invalid routing policy");
    for (const n of nodes) {
        if (!/^([a-zA-Z][a-zA-Z0-9_-]{0,31})$/.test(n.id) || by.has(n.id) || !Object.hasOwn(types, n.type))
            throw new Error('Invalid component');
        if (['lb', 'app', 'db'].includes(n.type) && (!Number.isInteger(n.capacity) || n.capacity < 0 || n.capacity > 100000))
            throw new RangeError('Invalid capacity');
        if (n.type === 'cache' && (!Number.isInteger(n.hit) || n.hit < 0 || n.hit > 100))
            throw new RangeError('Invalid hit ratio');
        by.set(n.id, n);
    }
    const roots = nodes.filter(n => n.type === 'client');
    if (roots.length !== 1 || failed.some(id => !by.has(id) || id === roots[0].id))
        throw new Error('Invalid traffic source or outage');
    const out = new Map(nodes.map(n => [n.id, []]));
    for (const e of edges) {
        if (!by.has(e.from) || !by.has(e.to) || !allowed[by.get(e.from).type].includes(by.get(e.to).type))
            throw new Error('Unsupported connection');
        if (!out.get(e.from).includes(e.to))
            out.get(e.from).push(e.to);
    }
    // An app checks its cache before accessing data. Direct DB links supply a
    // fallback only when the cache has no explicit data targets. Conflicting
    // paths are rejected rather than silently interpreted as load splitting.
    for (const app of nodes.filter(n => n.type === 'app')) {
        const targets = out.get(app.id), caches = targets.filter(id => by.get(id).type === 'cache'), dbs = targets.filter(id => by.get(id).type === 'db');
        if (caches.length > 1)
            throw new Error('Use one cache per application pool in this model.');
        if (caches.length && dbs.length) {
            const existing = out.get(caches[0]);
            if (existing.length && (existing.length !== dbs.length || dbs.some(id => !existing.includes(id))))
                throw new Error('Cache and direct database targets must agree.');
            out.set(caches[0], dbs);
            out.set(app.id, caches);
        }
    }
    const flows = [];
    const demand = new Map([[roots[0].id, traffic]]), stats = Object.create(null);
    const reachable = new Set([roots[0].id]);
    let success = 0, dropped = 0;
    for (const type of Object.keys(types)) {
        for (const n of nodes.filter(n => n.type === type)) {
            const incoming = demand.get(n.id) || 0, offline = failed.includes(n.id);
            const cap = type === 'client' || type === 'cache' ? Infinity : offline ? 0 : n.capacity;
            const admitted = Math.min(incoming, cap);
            let next = admitted, hits = 0;
            dropped += incoming - admitted;
            if (type === 'cache') {
                hits = offline ? 0 : Math.floor(admitted * n.hit / 100);
                success += hits;
                next -= hits;
            }
            if (type === 'db') {
                success += admitted;
                next = 0;
            }
            const configured = out.get(n.id);
            if (reachable.has(n.id))
                configured.forEach(id => reachable.add(id));
            // Cache failure is a miss/bypass, not a failed routing destination.
            const targets = configured.filter(id => !healthChecks || by.get(id).type === 'cache' || !failed.includes(id));
            if (!targets.length)
                dropped += next;
            else
                targets.forEach((id, i) => {
                    const flow = Math.floor(next / targets.length) + (i < next % targets.length ? 1 : 0);
                    demand.set(id, (demand.get(id) || 0) + flow);
                    flows.push({ from: n.id, to: id, flow });
                });
            stats[n.id] = { incoming, admitted, hits, offline };
        }
    }
    return { success, dropped, stats, flows, ratio: traffic ? success / traffic : 1, unreachable: nodes.filter(n => !reachable.has(n.id)).map(n => n.id) };
}
if (typeof module !== 'undefined')
    module.exports = { simulate };
