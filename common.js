'use strict';
const root = document.documentElement;
const themeButton = document.getElementById('theme');
function updateThemeButton() { themeButton.setAttribute('aria-pressed', String(root.dataset.theme === 'dark')); }
updateThemeButton();
themeButton.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
        localStorage.setItem('systems-theme', root.dataset.theme);
    }
    catch { }
    updateThemeButton();
});
function readCompletion() { try {
    const x = JSON.parse(localStorage.getItem('systems-done') || '[]');
    return Array.isArray(x) ? x : [];
}
catch {
    return [];
} }
const doneButton = document.querySelector('[data-lesson]');
if (doneButton) {
    const id = doneButton.dataset.lesson;
    const refresh = () => { doneButton.textContent = readCompletion().includes(id) ? 'Completed ✓' : 'Mark lesson complete'; };
    doneButton.addEventListener('click', () => { try {
        localStorage.setItem('systems-done', JSON.stringify([...new Set([...readCompletion(), id])]));
        refresh();
    }
    catch {
        doneButton.textContent = 'Storage unavailable';
    } });
    refresh();
}
for (const link of document.querySelectorAll('.chapter')) {
    const id = link.getAttribute('href').split('.')[0];
    if (readCompletion().includes(id)) {
        const tag = document.createElement('small');
        tag.textContent = 'Completed ✓';
        link.querySelector('div').append(tag);
    }
}
