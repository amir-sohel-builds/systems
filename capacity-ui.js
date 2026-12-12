'use strict';
(() => {
    const $ = id => document.getElementById(id);
    const home = !!$('outage');
    let prediction = '';
    function render(announce = false) {
        const traffic = home ? 2400 : +$('a').value, servers = home ? 3 : +$('b').value;
        if (!home)
            $('c').max = servers;
        const failed = home ? Number($('outage').checked) : +$('c').value;
        const scenario = capacityScenario(traffic, servers, failed, home || $('health').checked);
        const { nodes, edges, result } = scenario;
        drawGraph($('capacityDiagram'), nodes, edges, result, n => n.type === 'app' ? `App ${Number(n.id.slice(3)) + 1}` : types[n.type]);
        $('served').textContent = result.success.toLocaleString();
        $('lost').textContent = result.dropped.toLocaleString();
        if (!home) {
            $('available').textContent = ((servers - failed) * 1000).toLocaleString();
            for (const [id, val] of [['aout', traffic], ['bout', servers], ['cout', failed]])
                $(id).textContent = val.toLocaleString();
            $('explanation').textContent = result.dropped ? `${result.dropped.toLocaleString()} requests/s exceed usable routing or processing capacity. Try adding headroom or enabling health checks.` : 'The modeled routing and capacity can serve this demand.';
        }
        if (prediction && announce === true) {
            const outcome = result.success === traffic ? 'all' : result.success === 0 ? 'none' : 'some';
            const names = { all: 'All succeed', some: 'Some fail', none: 'All fail' };
            const verdict = prediction === outcome ? `Right: ${names[outcome].toLowerCase()}. ` : `Not quite. You guessed "${names[prediction].toLowerCase()}"; the answer is "${names[outcome].toLowerCase()}". `;
            $('predictionFeedback').textContent = verdict + (home ? `Two survivors can serve 2,000 of the 2,400 requests a second, so 400 are lost.` : `The system serves ${result.success.toLocaleString()} of ${traffic.toLocaleString()} requests/s.`);
            if (home)
                document.querySelectorAll('[data-predict]').forEach(x => x.classList.toggle('correct', x.dataset.predict === outcome));
        }
        else if (home && !prediction)
            $('predictionFeedback').textContent = failed ? 'Health checks redirect traffic, but the two survivors can only serve 2,000/s.' : 'All three servers are healthy. Try the failure.';
    }
    document.querySelectorAll('[data-predict]').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { prediction = b.dataset.predict; document.querySelectorAll('[data-predict]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (home)
        $('outage').checked = true;
    else if (+$('c').value === 0)
        $('c').value = 1; render(true); }); });
    for (const id of home ? ['outage'] : ['a', 'b', 'c', 'health']) {
        $(id).addEventListener('input', render);
        $(id).addEventListener('change', () => render(true));
    }
    // Homepage: Reset brings all three servers back and clears the guess.
    const reset = $('resetHome');
    if (reset)
        reset.addEventListener('click', () => {
            prediction = '';
            $('outage').checked = false;
            document.querySelectorAll('[data-predict]').forEach(x => { x.setAttribute('aria-pressed', 'false'); x.classList.remove('correct'); });
            render();
        });
    if (home)
        $('outage').addEventListener('change', () => {
            if (!$('outage').checked) {
                prediction = '';
                document.querySelectorAll('[data-predict]').forEach(x => { x.setAttribute('aria-pressed', 'false'); x.classList.remove('correct'); });
                render();
            }
        });
    render();
})();
