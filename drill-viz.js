'use strict';
// The drill's diagram: one idea, shown plainly. Requests fall from the top,
// the load balancer deals them out, and each server fills like a glass up to
// its limit. What a server cannot take spills over the rim and is lost.
// Levels and shares come from capacityScenario; nothing here is invented.
function flowView(container) {
    const canvas = document.createElement('canvas');
    canvas.className = 'flow-canvas';
    canvas.setAttribute('role', 'img');
    container.replaceChildren(canvas);
    const ctx = canvas.getContext('2d');
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fmt = n => n.toLocaleString('en-US');
    let W = 0, H = 0, dpr = 1, cols = [], parts = [], scene = null, acc = 0, last = 0, rr = 0, raf = 0;

    const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    let C = {};
    const palette = () => { C = { ink: css('--ink'), muted: css('--muted'), line: css('--line'), bg: css('--panel') || '#fff', lost: css('--bad') || '#a42b1f' }; };

    function size() {
        dpr = Math.min(2, devicePixelRatio || 1);
        W = container.clientWidth || 600;
        H = W < 520 ? 400 : 440;
        canvas.width = W * dpr; canvas.height = H * dpr;
        canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
        layout();
    }

    function layout() {
        if (!scene) return;
        const n = scene.apps.length, pad = W < 520 ? 12 : 40;
        const gap = Math.max(8, Math.min(28, W / (n * 6)));
        const cw = Math.min(112, (W - pad * 2 - gap * (n - 1)) / n);
        const left = (W - (n * cw + (n - 1) * gap)) / 2;
        const top = 236, ch = H - top - 74;
        cols = scene.apps.map((a, i) => ({ ...a, x: left + i * (cw + gap), y: top, w: cw, h: ch, level: cols[i]?.level ?? a.admitted / a.capacity, fade: cols[i]?.fade ?? (a.offline ? 1 : 0) }));
    }

    // scene: { traffic, apps: [{ name, capacity, incoming, admitted, offline }] }
    function set(next) {
        const first = !scene;
        scene = next;
        if (first || cols.length !== next.apps.length) cols = [];
        palette();
        layout();
        if (first || reduce) for (const c of cols) { c.level = c.admitted / c.capacity; c.fade = c.offline ? 1 : 0; }
        const served = next.apps.reduce((s, a) => s + a.admitted, 0);
        canvas.setAttribute('aria-label', `${fmt(next.traffic)} requests a second arrive. ` + next.apps.map(a => `${a.name}: ${a.offline ? 'offline' : fmt(a.admitted) + ' of ' + fmt(a.capacity)}`).join('; ') + `. ${fmt(served)} served, ${fmt(next.traffic - served)} lost.`);
        if (reduce) draw(0);
    }

    // Deal each request to a server in proportion to the traffic it receives.
    function pick() {
        const total = scene.apps.reduce((s, a) => s + a.incoming, 0);
        if (!total) return -1;
        rr = (rr + 0.6180339887) % 1;
        let x = rr * total;
        for (let i = 0; i < scene.apps.length; i++) { x -= scene.apps[i].incoming; if (x < 0) return i; }
        return scene.apps.length - 1;
    }

    const SRC = () => ({ x: W / 2, y: 92 }), LB = () => ({ x: W / 2, y: 168 });

    function spawn() {
        const i = pick();
        if (i < 0) return;
        const c = cols[i], a = scene.apps[i];
        const spill = a.offline ? 1 : a.incoming ? (a.incoming - a.admitted) / a.incoming : 0;
        parts.push({ i, t: 0, lost: Math.random() < spill, dead: a.offline, x: 0, y: 0, vx: 0, vy: 0, phase: 0, o: 1, side: Math.random() < .5 ? -1 : 1 });
    }

    function step(dt) {
        if (!scene) return;
        acc += dt * Math.min(30, 10 + scene.traffic / 200);
        while (acc > 1) { spawn(); acc--; }
        const s = SRC(), l = LB();
        for (const p of parts) {
            const c = cols[p.i];
            if (p.phase === 0) {
                p.t += dt * 2.4;
                const k = Math.min(1, p.t);
                p.x = s.x; p.y = s.y + (l.y - s.y) * k;
                if (k >= 1) { p.phase = 1; p.t = 0; }
            } else if (p.phase === 1) {
                p.t += dt * 1.15;
                const k = Math.min(1, p.t), e = k * k * (3 - 2 * k);
                const tx = c.x + c.w / 2, ty = c.y - 4, cx = l.x, cy = (l.y + ty) / 2 + 10;
                p.x = (1 - e) * (1 - e) * l.x + 2 * (1 - e) * e * cx + e * e * tx;
                p.y = (1 - e) * (1 - e) * l.y + 2 * (1 - e) * e * cy + e * e * ty;
                if (k >= 1) {
                    if (p.dead) { p.phase = 4; }
                    else if (p.lost) { p.phase = 3; p.x = c.x + c.w / 2 + p.side * c.w / 2; p.y = c.y + 2; p.vx = p.side * (18 + Math.random() * 22); p.vy = -30; }
                    else p.phase = 2;
                }
            } else if (p.phase === 2) {
                // Sink into the glass.
                p.y += dt * 70; p.o -= dt * 4;
            } else if (p.phase === 3) {
                // Over the rim and gone.
                p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.o -= dt * .55;
            } else {
                // A server that is offline takes nothing; the request stops at the door.
                p.o -= dt * 1.6; p.r = (p.r || 2.2) + dt * 10;
            }
        }
        parts = parts.filter(p => p.o > 0 && p.y < H + 10);
        for (const c of cols) {
            const target = c.offline ? 0 : c.admitted / c.capacity;
            c.level += (target - c.level) * Math.min(1, dt * 3);
            c.fade += ((c.offline ? 1 : 0) - c.fade) * Math.min(1, dt * 4);
        }
    }


    // The site's own icons (diagram.js), drawn as thin strokes.
    const glyphs = {};
    function glyph(type) {
        if (glyphs[type]) return glyphs[type];
        const p = new Path2D();
        for (const [tag, a] of ICONS[type]) {
            if (tag === 'path') p.addPath(new Path2D(a.d));
            else if (tag === 'circle') { p.moveTo(a.cx + a.r, a.cy); p.arc(a.cx, a.cy, a.r, 0, Math.PI * 2); }
            else if (tag === 'ellipse') { p.moveTo(a.cx + a.rx, a.cy); p.ellipse(a.cx, a.cy, a.rx, a.ry, 0, 0, Math.PI * 2); }
            else if (tag === 'rect') p.addPath(roundPath(a.x, a.y, a.width, a.height, a.rx || 0));
        }
        return (glyphs[type] = p);
    }
    function roundPath(x, y, w, h, r) {
        const p = new Path2D();
        p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r);
        p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r);
        p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); p.closePath();
        return p;
    }
    function icon(type, x, y, size, color) {
        ctx.save();
        ctx.translate(x, y); ctx.scale(size / 24, size / 24);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5 * 24 / size;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.stroke(glyph(type));
        ctx.restore();
    }

    function round(x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    }

    function draw() {
        if (!scene) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        const s = SRC(), l = LB();
        ctx.textAlign = 'center';

        // Incoming
        ctx.fillStyle = C.muted; ctx.font = '500 11px "Geist Mono", ui-monospace, monospace';
        ctx.fillText('INCOMING', W / 2, 24);
        ctx.fillStyle = C.ink; ctx.font = '36px "Instrument Serif", Georgia, serif';
        ctx.fillText(fmt(scene.traffic) + ' / s', W / 2, 62);

        // Guides
        ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(s.x, s.y - 6); ctx.lineTo(l.x, l.y); ctx.stroke();
        for (const c of cols) {
            const tx = c.x + c.w / 2, ty = c.y - 4;
            ctx.setLineDash(c.offline ? [3, 4] : []);
            ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.quadraticCurveTo(l.x, (l.y + ty) / 2 + 10, tx, ty); ctx.stroke();
        }
        ctx.setLineDash([]);

        // Load balancer: its icon in a quiet ring.
        ctx.fillStyle = C.bg; ctx.strokeStyle = C.line; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(l.x, l.y, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        icon('lb', l.x - 9, l.y - 9, 18, C.ink);
        ctx.textAlign = 'left'; ctx.fillStyle = C.muted; ctx.font = '12px Geist, system-ui, sans-serif';
        ctx.fillText('Load balancer', l.x + 24, l.y + 4);
        ctx.textAlign = 'center';

        // Servers as glasses.
        for (const c of cols) {
            const r = Math.min(14, c.w / 6);
            ctx.globalAlpha = 1 - c.fade * .55;
            round(c.x, c.y, c.w, c.h, r);
            ctx.fillStyle = C.bg; ctx.fill();
            ctx.save(); ctx.clip();
            const lv = Math.max(0, Math.min(1, c.level)), fh = c.h * lv, sy = c.y + c.h - fh;
            ctx.fillStyle = C.ink; ctx.globalAlpha = (1 - c.fade) * .09;
            ctx.fillRect(c.x, sy, c.w, fh);
            ctx.globalAlpha = (1 - c.fade);
            if (fh > 1) ctx.fillRect(c.x, sy, c.w, 2);
            ctx.restore();
            const brim = !c.offline && c.incoming > c.admitted;
            ctx.globalAlpha = 1 - c.fade * .55;
            ctx.setLineDash(c.offline ? [4, 4] : []);
            ctx.strokeStyle = c.offline ? C.lost : C.ink; ctx.lineWidth = 1.25;
            round(c.x, c.y, c.w, c.h, r); ctx.stroke();
            ctx.setLineDash([]);
            if (brim) { ctx.strokeStyle = C.lost; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(c.x + r, c.y); ctx.lineTo(c.x + c.w - r, c.y); ctx.stroke(); }
            ctx.globalAlpha = 1;
            if (!c.offline && c.w >= 56) {
                ctx.fillStyle = C.ink; ctx.font = '500 13px "Geist Mono", ui-monospace, monospace';
                const pct = Math.round(lv * 100) + '%', py = Math.min(c.y + c.h - 12, Math.max(c.y + 22, sy + 20));
                ctx.fillText(pct, c.x + c.w / 2, py);
            }

            const full = brim;
            ctx.fillStyle = C.ink; ctx.font = '500 13px Geist, system-ui, sans-serif';
            const tw = ctx.measureText(c.name).width, gw = 14 + 6 + tw, gx = c.x + c.w / 2 - gw / 2;
            icon('app', gx, c.y + c.h + 13, 14, c.offline ? C.lost : C.muted);
            ctx.textAlign = 'left'; ctx.fillText(c.name, gx + 20, c.y + c.h + 24); ctx.textAlign = 'center';
            ctx.font = '12px "Geist Mono", ui-monospace, monospace';
            ctx.fillStyle = c.offline || full ? C.lost : C.muted;
            const narrow = c.w < 80;
            ctx.fillText(c.offline ? 'Offline' : full ? '−' + fmt(c.incoming - c.admitted) + '/s' : fmt(c.admitted) + (narrow ? '' : ' / ' + fmt(c.capacity)), c.x + c.w / 2, c.y + c.h + 42);
        }

        // Requests
        for (const p of parts) {
            if (Math.hypot(p.x - l.x, p.y - l.y) < 16) continue;
            ctx.globalAlpha = Math.max(0, Math.min(1, p.o));
            ctx.fillStyle = (p.phase >= 3) ? C.lost : C.ink;
            if (p.phase === 4) { ctx.strokeStyle = C.lost; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke(); continue; }
            ctx.beginPath(); ctx.arc(p.x, p.y, p.phase === 3 ? 2.6 : 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    function frame(now) {
        const dt = Math.min(.05, (now - (last || now)) / 1000);
        last = now;
        step(dt); draw();
        raf = requestAnimationFrame(frame);
    }

    size();
    addEventListener('resize', () => { size(); draw(); });
    const theme = new MutationObserver(() => { palette(); draw(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (document.fonts) document.fonts.ready.then(() => draw());
    if (!reduce) raf = requestAnimationFrame(frame);
    // For screenshots and tests: run the clock forward without waiting.
    return { set, advance: sec => { for (let t = 0; t < sec; t += 1 / 60) step(1 / 60); draw(); } };
}
