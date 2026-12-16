'use strict';
const test = require('node:test');
const assert = require('node:assert');
const capacityScenario = require('./capacity.js');
const { SKILLS, QUESTIONS, nextLevel } = require('./drill-data.js');

const fmt = n => n.toLocaleString('en-US');

test('answers match the capacity model', () => {
    assert.deepStrictEqual(QUESTIONS.map(q => q.answer()), [400, 800, 4, 'False', 7]);
});

test('each diagram scenario shows the outcome the answer describes', () => {
    const [q1, q2, q3, q4, q5] = QUESTIONS.map(q => capacityScenario(...q.scenario).result);
    assert.strictEqual(q1.dropped, 400);
    assert.strictEqual(q2.dropped, 800);
    assert.strictEqual(q3.dropped, 0);
    assert.ok(q4.dropped > 0);
    assert.strictEqual(q5.dropped, 0);
    assert.strictEqual(capacityScenario(4800, 6, 2, true).result.dropped, 800, 'one fewer server must fail');
    assert.strictEqual(capacityScenario(2400, 3, 1, true).result.dropped > 0, true, 'one fewer server must fail');
});

test('the explanation quotes the answer', () => {
    for (const q of QUESTIONS) {
        const a = q.answer();
        if (typeof a === 'number') assert.ok(q.why.includes(fmt(a)) || q.why.includes(['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][a]), q.prompt);
    }
});

test('every question has smaller questions and a known skill', () => {
    const ids = new Set(SKILLS.map(s => s.id));
    for (const q of QUESTIONS) {
        assert.ok(ids.has(q.skill), q.skill);
        assert.ok(q.steps.length >= 1);
        for (const s of q.steps) assert.notStrictEqual(s.answer(), undefined);
    }
});

test('levels rise on first tries and need a later day past 3', () => {
    let r = {};
    for (let i = 0; i < 6; i++) r = nextLevel(r, true, '2026-12-16');
    assert.strictEqual(r.level, 3);
    r = nextLevel(r, true, '2026-12-17');
    assert.strictEqual(r.level, 4);
    r = nextLevel(r, true, '2026-12-17');
    assert.strictEqual(r.level, 4);
    r = nextLevel(r, false, '2026-12-20');
    assert.strictEqual(r.level, 3);
    assert.strictEqual(nextLevel({ level: 2 }, false, '2026-12-20').level, 2);
});
