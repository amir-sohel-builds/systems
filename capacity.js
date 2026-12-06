function capacityScenario(traffic, servers, failedCount, health = true) {
    if (!Number.isInteger(servers) || servers < 1 || servers > 10 || !Number.isInteger(failedCount) || failedCount < 0 || failedCount > servers)
        throw new RangeError('Invalid server count');
    const nodes = [{ id: 'client', type: 'client' }, { id: 'lb', type: 'lb', capacity: 100000 }, { id: 'db', type: 'db', capacity: 100000 }];
    const edges = [{ from: 'client', to: 'lb' }];
    const failed = [];
    for (let i = 0; i < servers; i++) {
        const id = 'app' + i;
        nodes.push({ id, type: 'app', capacity: 1000 });
        edges.push({ from: 'lb', to: id }, { from: id, to: 'db' });
        if (i >= servers - failedCount)
            failed.push(id);
    }
    return { nodes, edges, failed, result: capacitySolver(nodes, edges, traffic, failed, health) };
}
const capacitySolver = typeof module === 'undefined' ? simulate : require('./builder').simulate;
if (typeof module !== 'undefined')
    module.exports = capacityScenario;
