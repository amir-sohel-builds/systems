'use strict';
// Mark finished steps on the "Start here" path. Progress lives in this browser only.
for (const link of document.querySelectorAll('[data-step]')) {
    if (readCompletion().includes(link.dataset.step)) {
        link.parentElement.classList.add('done');
        link.querySelector('i').textContent += ' · done';
    }
}
// The hero seed grows in the order the rule places the seeds: centre first, spiralling out.
document.querySelectorAll('.hero-seed .s').forEach((c, i) => c.style.setProperty('--d', (i * 0.011).toFixed(3) + 's'));
