'use strict';
const assert = require('node:assert/strict');
const simulate = require('./failure');
const defaults = { traffic: 800, capacity: 1000, retries: 1, breaker: false };
const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);
const base = simulate(defaults), noRetry = simulate({ ...defaults, retries: 0 });
const protectedRun = simulate({ ...defaults, retries: .1, breaker: true });
assert.ok(sum(base, 'goodput') < sum(noRetry, 'goodput'), 'Retries can reduce useful work');
assert.ok(sum(base, 'wasted') > sum(noRetry, 'wasted'));
assert.ok(base[22].goodput < 480, 'Default overload persists after recovery');
assert.ok(protectedRun[22].goodput >= 720, 'Protected scenario recovers');
assert.ok(protectedRun.some(r => r.state === 'Half-open'));
for (const retries of [0, .1, 1]) {
    const p = { ...defaults, retries, outage: false };
    const healthy = simulate(p);
    assert.equal(sum(healthy, 'goodput'), 24000);
    assert.deepEqual(healthy, simulate({ ...p, breaker: true }));
}
for (const traffic of [100, 800, 1500])
    for (const capacity of [200, 1000, 2000])
        for (const retries of [0, .2, 1])
            for (const breaker of [false, true]) {
                const r = simulate({ traffic, capacity, retries, breaker });
                assert.equal(r.length, 30);
                let queued = 0;
                for (const s of r) {
                    assert.equal(s.goodput + s.wasted, s.processed);
                    assert.equal(s.accepted + s.rejected, s.attempted);
                    assert.equal(queued + s.accepted - s.processed, s.queued);
                    assert.ok(s.processed <= s.available && s.queued <= capacity * 4);
                    assert.ok(s.retries <= Math.floor(traffic * retries));
                    assert.ok(s.goodput <= s.accepted);
                    queued = s.queued;
                }
                assert.ok(sum(r, 'goodput') <= traffic * 30);
            }
for (const p of [{ traffic: -1 }, { traffic: 1e6 }, { capacity: 0 }, { retries: 5 }, { traffic: 1.5 }])
    assert.throws(() => simulate({ ...defaults, ...p }));
console.log('Failure: 54 scenarios, teaching claims, healthy baseline, queue conservation and invalid inputs passed');
assert.ok(sum(simulate({ ...defaults, breaker: true }), 'goodput') > sum(base, 'goodput'));
