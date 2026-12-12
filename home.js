'use strict';
// Mark finished steps on the "Start here" path. Progress lives in this browser only.
for (const link of document.querySelectorAll('[data-step]')) {
    if (readCompletion().includes(link.dataset.step)) {
        link.parentElement.classList.add('done');
        link.querySelector('i').textContent += ' · done';
    }
}
