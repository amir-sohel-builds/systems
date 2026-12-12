'use strict';
const assert = require('node:assert/strict');
const { estimate, fmtBytes } = require('./estimate');
const base = { users: 10e6, writesPerUser: 2, readsPerWrite: 10, objectBytes: 1000, years: 5, peak: 3, replicas: 3, serverRps: 1000 };
const r = estimate(base);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, b), `${a} != ${b}`);
near(r.writeRps, 20e6 / 86400);
near(r.readRps, r.writeRps * 10);
near(r.peakRps, (r.writeRps + r.readRps) * 3);
near(r.storagePerDay, 20e9);
near(r.storageTotal, 20e9 * 365 * 5 * 3);
assert.equal(r.serversForPeak, Math.ceil(r.peakRps / 1000));
assert.equal(r.servers, r.serversForPeak + 1, 'One spare server survives a failure');
assert.equal(r.working.length, 7);
assert.equal(r.working[6][2], '9');
// The capacity lesson's numbers: 2,400 req/s on 1,000 req/s servers needs 3 + 1.
const lesson = estimate({ ...base, users: 2400 * 86400, writesPerUser: 1, readsPerWrite: 0, peak: 1 });
near(lesson.peakRps, 2400);
assert.equal(lesson.servers, 4);
assert.equal(estimate({ ...base, writesPerUser: 0 }).servers, 1);
assert.equal(fmtBytes(999), '999 B');
assert.equal(fmtBytes(1500), '1.5 KB');
assert.equal(fmtBytes(109.5e12), '110 TB');
for (const key of Object.keys(base))
    for (const bad of [-1, NaN, Infinity, 1e20])
        assert.throws(() => estimate({ ...base, [key]: bad }), RangeError, key);
assert.throws(() => estimate({ ...base, replicas: 1.5 }), RangeError);
console.log('Estimates: formulas, lesson tie-in, units and invalid inputs passed');
