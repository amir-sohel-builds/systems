const assert = require('node:assert/strict');
const { simulate } = require('./builder');
const n = [{ id: 'c', type: 'client' }, { id: 'a', type: 'app', capacity: 10000 }, { id: 'k', type: 'cache', hit: 80 }, { id: 'd', type: 'db', capacity: 3000 }];
const e = [{ from: 'c', to: 'a' }, { from: 'a', to: 'k' }, { from: 'k', to: 'd' }];
assert.equal(simulate(n, e, 10000).success, 10000);
assert.equal(simulate(n, e, 10000, ['k']).success, 3000);
assert.equal(simulate(n, e, 10000, ['d']).success, 8000);
assert.equal(simulate(n, e, 10000, ['a']).success, 0);
assert.equal(simulate(n, [], 10000).dropped, 10000);
assert.equal(simulate(n, e, 12000).dropped, 2000);
assert.throws(() => simulate(n, [{ from: 'd', to: 'a' }], 100));
for (let t = 1; t < 100; t++)
    for (const f of [[], ['k'], ['d'], ['a']]) {
        const r = simulate(n, e, t, f);
        assert.equal(r.success + r.dropped, t);
    }
console.log('Builder model tests passed');
const pools = [{ id: 'c', type: 'client' }, { id: 'l', type: 'lb', capacity: 20000 }, { id: 'a', type: 'app', capacity: 10000 }, { id: 'b', type: 'app', capacity: 10000 }, { id: 'd', type: 'db', capacity: 20000 }];
const links = [{ from: 'c', to: 'l' }, { from: 'l', to: 'a' }, { from: 'l', to: 'b' }, { from: 'a', to: 'd' }, { from: 'b', to: 'd' }];
assert.equal(simulate(pools, links, 10000, ['b']).success, 10000);
assert.equal(simulate(pools, links, 10000, ['b']).stats.b.incoming, 0);
assert.equal(simulate(pools, links, 10000, ['b'], false).success, 5000);
assert.equal(simulate(n, [...e, { from: 'a', to: 'd' }], 10000).success, 10000);
assert.equal(simulate(n, [e[0], e[1], { from: 'a', to: 'd' }], 10000).success, 10000);
assert.throws(() => simulate(n, e, 10.5));
assert.throws(() => simulate(n, e, -1));
assert.throws(() => simulate(n.map(x => x.id === 'a' ? { ...x, capacity: -1 } : x), e, 100));
assert.equal(simulate(n.map(x => x.id === 'a' ? { ...x, capacity: 0 } : x), e, 100).success, 0);
assert.deepEqual(simulate(n, [], 100).unreachable, ['a', 'k', 'd']);
console.log('Health-aware routing, cache-aside, validation and disconnected nodes passed');
