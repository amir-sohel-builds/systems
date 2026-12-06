'use strict';
try {
    const stored = localStorage.getItem('systems-theme');
    document.documentElement.dataset.theme = ['light', 'dark'].includes(stored) ? stored : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
catch {
    document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
