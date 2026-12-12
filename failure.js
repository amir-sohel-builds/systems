'use strict';
// A deterministic, discrete-time FIFO model, not a production performance forecast.
// Each request has a three-tick end-to-end deadline and at most two retries.
function simulateFailure({ traffic, capacity, retries, breaker, outage = true, dropExpired = false }) {
    for (const [name, value, min, max] of [['traffic', traffic, 1, 1500], ['capacity', capacity, 1, 2000]]) {
        if (!Number.isInteger(value) || value < min || value > max)
            throw new RangeError(name);
    }
    if (!Number.isFinite(retries) || retries < 0 || retries > 1 || typeof breaker !== 'boolean' || typeof outage !== 'boolean' || typeof dropExpired !== 'boolean')
        throw new RangeError('Invalid policy');
    const queue = [];
    let head = 0, retryCandidates = [], streak = 0, reopen = -1;
    const rows = [];
    for (let t = 0; t < 30; t++) {
        const down = outage && t >= 5 && t < 12;
        const available = down ? Math.floor(capacity * .2) : capacity;
        const state = !breaker || reopen < 0 ? 'Closed' : t < reopen ? 'Open' : 'Half-open';
        const newRequests = Array.from({ length: traffic }, () => ({ deadline: t + 3, attempts: 0, done: false }));
        const retryLimit = Math.floor(traffic * retries);
        const eligible = retryCandidates.filter(r => !r.done && r.deadline > t && r.attempts < 3);
        const offered = [...newRequests, ...eligible.slice(0, retryLimit)];
        for (const request of offered)
            request.attempts++;
        const admitted = state === 'Open' ? [] : state === 'Half-open' ? offered.slice(0, Math.max(1, Math.floor(capacity * .1))) : offered;
        const rejected = offered.length - admitted.length;
        // A bounded queue rejects overflow. Timed-out work already enqueued is not cancelled.
        const accepted = admitted.slice(0, Math.max(0, capacity * 2 - (queue.length - head)));
        for (const request of accepted)
            queue.push({ request, submitted: t, finished: false });
        const start = queue.length - accepted.length;
        let goodput = 0, wasted = 0, processed = 0, expired = 0;
        while (processed < available && head < queue.length) {
            const attempt = queue[head++];
            const r = attempt.request;
            attempt.finished = true;
            // The individual attempt times out at the end of its submission tick.
            const stale = r.done || r.deadline <= t || attempt.submitted < t;
            // A deadline-aware server discards work nobody is waiting for, at no cost.
            if (stale && dropExpired) {
                expired++;
                continue;
            }
            processed++;
            if (stale)
                wasted++;
            else {
                r.done = true;
                goodput++;
            }
        }
        const timeouts = queue.slice(start).filter(a => !a.finished).length;
        const overflow = admitted.length - accepted.length;
        // Clients retry timeouts and fast rejections alike, if the deadline allows.
        retryCandidates = offered.filter(r => !r.done && r.attempts < 3 && r.deadline > t + 1);
        const errorRate = admitted.length ? (timeouts + overflow) / admitted.length : 0;
        if (breaker && state !== 'Open') {
            if (state === 'Half-open') {
                if (errorRate > .2)
                    reopen = t + 3;
                else {
                    reopen = -1;
                    streak = 0;
                }
            }
            else {
                streak = errorRate > .2 ? streak + 1 : 0;
                if (streak >= 2) {
                    reopen = t + 3;
                    streak = 0;
                }
            }
        }
        rows.push({ t, down, available, state, attempted: offered.length, accepted: accepted.length, rejected: rejected + overflow, goodput, wasted, expired, processed, queued: queue.length - head, timeouts, retries: offered.length - traffic });
        // Keep storage bounded without changing FIFO order.
        queue.splice(0, head);
        head = 0;
    }
    return rows;
}
if (typeof module !== 'undefined')
    module.exports = simulateFailure;
