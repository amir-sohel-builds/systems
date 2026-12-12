'use strict';
// Back-of-the-envelope estimates for a design interview.
// Decimal units (1 KB = 1,000 bytes), because estimates round anyway.
// Every result comes with the line of working that produced it.
const SECONDS_PER_DAY = 86400;
const LIMITS = {
    users: [1, 5e9], writesPerUser: [0, 1e4], readsPerWrite: [0, 1e5],
    objectBytes: [1, 1e10], years: [0, 100], peak: [1, 100], replicas: [1, 10], serverRps: [1, 1e7]
};
function round(n) {
    if (n >= 100)
        return Math.round(n);
    if (n >= 10)
        return Math.round(n * 10) / 10;
    return Math.round(n * 100) / 100;
}
function fmtNumber(n) {
    return round(n).toLocaleString('en-US');
}
function fmtBytes(bytes) {
    const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
    let i = 0;
    while (bytes >= 1000 && i < units.length - 1) {
        bytes /= 1000;
        i++;
    }
    return `${round(bytes).toLocaleString('en-US')} ${units[i]}`;
}
function estimate(input) {
    for (const [key, [min, max]] of Object.entries(LIMITS)) {
        const v = input[key];
        if (!Number.isFinite(v) || v < min || v > max)
            throw new RangeError(key);
    }
    if (!Number.isInteger(input.replicas))
        throw new RangeError('replicas');
    const { users, writesPerUser, readsPerWrite, objectBytes, years, peak, replicas, serverRps } = input;
    const writesPerDay = users * writesPerUser;
    const writeRps = writesPerDay / SECONDS_PER_DAY;
    const readRps = writeRps * readsPerWrite;
    const totalRps = writeRps + readRps;
    const peakRps = totalRps * peak;
    const storagePerDay = writesPerDay * objectBytes;
    const storageRaw = storagePerDay * 365 * years;
    const storageTotal = storageRaw * replicas;
    const ingress = writeRps * objectBytes;
    const egress = readRps * objectBytes;
    const serversForPeak = peakRps === 0 ? 0 : Math.ceil(peakRps / serverRps);
    const servers = serversForPeak + 1;
    return {
        writeRps, readRps, totalRps, peakRps, storagePerDay, storageRaw, storageTotal, ingress, egress, serversForPeak, servers,
        working: [
            ['Writes / second', `${fmtNumber(users)} users × ${fmtNumber(writesPerUser)} writes ÷ 86,400 s`, `${fmtNumber(writeRps)}/s`],
            ['Reads / second', `${fmtNumber(writeRps)} writes/s × ${fmtNumber(readsPerWrite)} reads per write`, `${fmtNumber(readRps)}/s`],
            ['Peak requests / second', `(${fmtNumber(writeRps)} + ${fmtNumber(readRps)}) × ${fmtNumber(peak)} peak factor`, `${fmtNumber(peakRps)}/s`],
            ['New data / day', `${fmtNumber(writesPerDay)} writes × ${fmtBytes(objectBytes)}`, fmtBytes(storagePerDay)],
            ['Storage', `${fmtBytes(storagePerDay)} × 365 × ${fmtNumber(years)} years × ${replicas} copies`, fmtBytes(storageTotal)],
            ['Bandwidth in / out', `${fmtNumber(writeRps)}/s and ${fmtNumber(readRps)}/s × ${fmtBytes(objectBytes)}`, `${fmtBytes(ingress)}/s in · ${fmtBytes(egress)}/s out`],
            ['Servers', `⌈${fmtNumber(peakRps)} ÷ ${fmtNumber(serverRps)}⌉ at peak, + 1 to survive a failure`, `${servers}`]
        ]
    };
}
if (typeof module !== 'undefined')
    module.exports = { estimate, fmtBytes, fmtNumber };
