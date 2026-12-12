'use strict';
const assert = require('node:assert/strict');
const scenario = require('./capacity');
assert.equal(scenario(2400, 3, 0).result.success, 2400);
assert.equal(scenario(2400, 3, 1).result.dropped, 400);
assert.equal(scenario(2400, 4, 1).result.success, 2400);
assert.equal(scenario(2400, 4, 1, false).result.success, 1800);
assert.equal(scenario(4800, 7, 2).result.success, 4800);
assert.equal(scenario(4800, 6, 2).result.success, 4000);
assert.equal(scenario(2400, 3, 3).result.success, 0);
for (let n = 1; n <= 10; n++)
    for (let f = 0; f <= n; f++)
        for (const traffic of [0, 1, 999, 2400, 10000]) {
            const { result } = scenario(traffic, n, f);
            assert.equal(result.success, Math.min(traffic, (n - f) * 1000));
            assert.equal(result.success + result.dropped, traffic);
            for (const flow of result.flows)
                assert.ok(Number.isSafeInteger(flow.flow) && flow.flow >= 0);
        }
assert.throws(() => scenario(2400, 3, 4));
console.log('Capacity: shared solver, 325 scenario combinations and lesson claims passed');
