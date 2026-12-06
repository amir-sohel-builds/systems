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
            $('predictionFeedback').textContent = (prediction === outcome ? 'Your prediction matches this run. ' : 'This run differs from your prediction. ') + `The system serves ${result.success.toLocaleString()} of ${traffic.toLocaleString()} requests/s.`;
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
    render();
})();
