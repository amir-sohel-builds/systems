'use strict';
// Drill questions for the capacity lesson. Every answer is computed by the
// same capacity model the lesson and Studio use, never typed in by hand.
const drillScenario = typeof module === 'undefined' ? capacityScenario : require('./capacity.js');
const run = (t, s, f, h = true) => drillScenario(t, s, f, h);
const lost = (t, s, f, h) => run(t, s, f, h).result.dropped;
const fewest = (t, f) => { for (let s = f + 1; s <= 10; s++) if (!lost(t, s, f)) return s; return 10; };

const SKILLS = [
    { id: 'math', name: 'Capacity math' },
    { id: 'health', name: 'Health checks' },
    { id: 'headroom', name: 'N+1 headroom' },
    { id: 'growth', name: 'Planning for growth' }
];

const QUESTIONS = [
    {
        skill: 'math', kind: 'number', unit: 'req/s',
        prompt: '2,400 requests a second. Three servers, 1,000 each. One goes offline. How many requests a second are lost?',
        scenario: [2400, 3, 1, true], answer: () => lost(2400, 3, 1),
        steps: [
            { prompt: 'How many servers are still serving?', kind: 'number', answer: () => 2 },
            { prompt: 'Together, how many requests a second can those two serve?', kind: 'number', unit: 'req/s', answer: () => 2000 }
        ],
        why: 'Two survivors serve 2,000. 2,400 arrive. The other 400 have nowhere to go.'
    },
    {
        skill: 'health', kind: 'number', unit: 'req/s',
        prompt: 'Same system, but the load balancer has no health checks. It keeps splitting traffic three ways. How many requests a second are lost now?',
        scenario: [2400, 3, 1, false], answer: () => lost(2400, 3, 1, false),
        steps: [
            { prompt: 'Split three ways, how much traffic does each server get?', kind: 'number', unit: 'req/s', answer: () => 800 },
            { prompt: 'The offline server still gets its share. Can the other two take it back?', kind: 'choice', options: ['Yes', 'No'], answer: () => 'No' }
        ],
        why: 'Without health checks the dead server keeps its 800 and serves none of it. Losing 800 is worse than the 400 you lose with health checks.'
    },
    {
        skill: 'headroom', kind: 'number', unit: 'servers',
        prompt: 'At 2,400 requests a second, what is the fewest servers that lose nothing when one goes offline?',
        scenario: [2400, fewest(2400, 1), 1, true], answer: () => fewest(2400, 1),
        steps: [
            { prompt: 'How much capacity must still be there after the failure?', kind: 'number', unit: 'req/s', answer: () => 2400 },
            { prompt: 'How many 1,000 req/s servers is that, rounded up?', kind: 'number', unit: 'servers', answer: () => 3 }
        ],
        why: 'You need 2,400 after the failure, so three survivors. Add the one that fails: four.'
    },
    {
        skill: 'headroom', kind: 'choice', options: ['True', 'False'], devil: true,
        prompt: 'A colleague says: four servers survive one failure, so they survive two. True or false?',
        scenario: [2400, 4, 2, true], answer: () => (lost(2400, 4, 2) ? 'False' : 'True'),
        steps: [
            { prompt: 'With two of four offline, how much can the rest serve?', kind: 'number', unit: 'req/s', answer: () => 2000 }
        ],
        why: 'Two survivors serve 2,000 of 2,400. Headroom for one failure says nothing about two.'
    },
    {
        skill: 'growth', kind: 'number', unit: 'servers',
        prompt: 'Traffic doubles to 4,800 requests a second. What is the fewest servers that survive losing two?',
        scenario: [4800, fewest(4800, 2), 2, true], answer: () => fewest(4800, 2),
        steps: [
            { prompt: 'After losing two, how much capacity must remain?', kind: 'number', unit: 'req/s', answer: () => 4800 },
            { prompt: 'How many survivors is that?', kind: 'number', unit: 'servers', answer: () => 5 }
        ],
        why: 'Five survivors serve 5,000. Add the two that fail: seven. Six would leave 4,000.'
    }
];

// Levels run 0 to 5. A first-try answer raises the level by one. Past 3 it
// rises only on a later day than the last rise, so level 4 needs a return
// visit. A miss above 3 drops one level: a failed review costs something.
function nextLevel(rec, firstTry, today) {
    const r = { level: 0, day: '', ...rec };
    const cap = r.day === today ? 3 : 5;
    if (firstTry && r.level < cap) r.level++;
    if (!firstTry && r.level > 3) r.level--;
    r.seen = today;
    if (firstTry) r.day = today;
    return r;
}

if (typeof module !== 'undefined')
    module.exports = { SKILLS, QUESTIONS, nextLevel };
