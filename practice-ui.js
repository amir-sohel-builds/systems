'use strict';
(() => {
    const $ = id => document.getElementById(id);
    // Widths come from data attributes: the page's security policy blocks inline styles.
    for (const li of document.querySelectorAll('.timebar span'))
        li.style.setProperty('--m', li.dataset.m);
    for (const bar of document.querySelectorAll('.logbar'))
        bar.style.setProperty('--w', bar.dataset.w + '%');
    const keys = ['users', 'writesPerUser', 'readsPerWrite', 'objectBytes', 'years', 'peak', 'replicas', 'serverRps'];
    const presets = {
        url: { users: 10000000, writesPerUser: 0.1, readsPerWrite: 100, objectBytes: 500, years: 5, peak: 3, replicas: 3, serverRps: 1000 },
        chat: { users: 50000000, writesPerUser: 40, readsPerWrite: 1, objectBytes: 200, years: 5, peak: 3, replicas: 3, serverRps: 1000 },
        photo: { users: 20000000, writesPerUser: 0.5, readsPerWrite: 50, objectBytes: 2000000, years: 10, peak: 3, replicas: 3, serverRps: 1000 }
    };
    function render() {
        const input = Object.fromEntries(keys.map(k => [k, Number($(k).value)]));
        let r;
        try {
            r = estimate(input);
        }
        catch (e) {
            const field = document.querySelector(`label:has(#${e.message})`);
            $('calcError').textContent = `Check "${field ? field.firstChild.textContent : e.message}": it is empty or out of range.`;
            return;
        }
        $('calcError').textContent = '';
        $('peakOut').textContent = Math.round(r.peakRps).toLocaleString('en-US');
        $('storageOut').textContent = r.working[4][2];
        $('serversOut').textContent = String(r.servers);
        $('workingRows').replaceChildren(...r.working.map(([name, how, result]) => {
            const tr = document.createElement('tr');
            const th = document.createElement('th');
            th.scope = 'row';
            th.textContent = name;
            const td1 = document.createElement('td'), td2 = document.createElement('td');
            td1.textContent = how;
            td2.textContent = result;
            tr.append(th, td1, td2);
            return tr;
        }));
    }
    for (const k of keys)
        $(k).addEventListener('input', render);
    for (const b of document.querySelectorAll('[data-preset]'))
        b.addEventListener('click', () => {
            for (const [k, v] of Object.entries(presets[b.dataset.preset]))
                $(k).value = v;
            document.querySelectorAll('[data-preset]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            render();
        });
    document.querySelectorAll('[data-preset]').forEach(x => x.setAttribute('aria-pressed', 'false'));
    render();
})();
