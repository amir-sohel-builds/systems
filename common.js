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

// Lessons: underline the section in view in the sticky section bar.
const jumpLinks = [...document.querySelectorAll('.lesson .jump a')];
if (jumpLinks.length && 'IntersectionObserver' in window) {
    const byId = new Map(jumpLinks.map(a => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver(entries => {
        for (const e of entries)
            if (e.isIntersecting) {
                jumpLinks.forEach(a => a.classList.remove('on'));
                byId.get(e.target.id)?.classList.add('on');
            }
    }, { rootMargin: '-30% 0px -60% 0px' });
    byId.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
}
