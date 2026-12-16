'use strict';
// Drill: Socratic practice graded by the same capacity model the lessons use.
// Every answer is computed from capacityScenario, never typed in by hand.
(() => {
    const $ = id => document.getElementById(id);
    const fmt = n => n.toLocaleString('en-US');
    const run = (t, s, f, h = true) => capacityScenario(t, s, f, h);
    // Progress lives in this browser only. Levels rise once per day per skill,
    // so the fourth level needs a second visit: spacing, not repetition.
    const KEY = 'systems-drill';
    const today = new Date().toLocaleDateString('en-CA');
    // A missing or unreadable record starts from zero rather than breaking the page.
    const load = () => {
        try { return JSON.parse(localStorage.getItem(KEY)) || {}; }
        catch { return {}; }
    };
    // Storage can be off (private windows, strict settings). The drill still
    // works; the reader is told that progress will not be kept.
    const save = s => {
        try { localStorage.setItem(KEY, JSON.stringify(s)); }
        catch (e) {
            if (e?.name !== 'SecurityError' && e?.name !== 'QuotaExceededError') throw e;
            const note = $('storageNote');
            if (note) note.hidden = false;
        }
    };
    let state = load();
    const rec = id => (state[id] ||= { level: 0, day: '' });

    function earn(skill, firstTry) {
        state[skill] = nextLevel(state[skill], firstTry, today);
        save(state);
    }

    const LABEL = ['Not started', 'Heard of it', 'Can follow', 'With help', 'On your own', 'Can teach it'];
    function drawMap(current) {
        const list = $('skillMap');
        list.replaceChildren(...SKILLS.map(s => {
            const r = rec(s.id), li = document.createElement('li');
            li.className = 'skill' + (s.id === current ? ' current' : '');
            const name = document.createElement('span');
            name.className = 'skill-name';
            name.textContent = s.name;
            const dots = document.createElement('span');
            dots.className = 'skill-dots';
            dots.setAttribute('aria-hidden', 'true');
            for (let i = 0; i < 5; i++) {
                const d = document.createElement('i');
                if (i < r.level) d.className = 'on';
                dots.append(d);
            }
            const lvl = document.createElement('span');
            lvl.className = 'skill-level';
            const last = r.seen || r.day;
            const due = r.level >= 3 && last && last < today;
            lvl.textContent = due ? 'Review due' : LABEL[r.level];
            if (due) lvl.classList.add('due');
            li.setAttribute('aria-label', `${s.name}: level ${r.level} of 5, ${lvl.textContent}`);
            li.append(name, dots, lvl);
            return li;
        }));
        const total = SKILLS.reduce((a, s) => a + rec(s.id).level, 0);
        $('mapTotal').textContent = `${Math.round(100 * total / (SKILLS.length * 5))}%`;
    }

    let qi = 0, step = -1, misses = 0, done = false;
    const q = () => QUESTIONS[qi];
    const label = n => n.type === 'app' ? `App ${Number(n.id.slice(3)) + 1}` : types[n.type];

    let flow = null;
    function diagram(showFailure) {
        const [t, s, f, h] = q().scenario;
        const { nodes, result } = run(t, s, showFailure ? f : 0, h);
        const apps = nodes.filter(n => n.type === 'app').map(n => ({ name: label(n), capacity: n.capacity, ...result.stats[n.id], offline: !!result.stats[n.id].offline }));
        flow ||= flowView($('drillDiagram'));
        flow.set({ traffic: t, apps });
        $('diagramCap').textContent = showFailure
            ? `After the failure: ${fmt(result.success)} of ${fmt(t)} served${h ? '' : ', no health checks'}.`
            : `Before the failure: ${s} servers, ${fmt(t)} requests a second. Answer, then run it.`;
    }

    function askInto(container, item, onAnswer) {
        container.replaceChildren();
        const form = document.createElement('form');
        form.className = 'answer';
        form.noValidate = true;
        if (item.kind === 'choice') {
            const group = document.createElement('div');
            group.className = 'prediction';
            group.setAttribute('role', 'group');
            for (const o of item.options) {
                const b = document.createElement('button');
                b.type = 'button';
                b.textContent = o;
                b.addEventListener('click', () => onAnswer(o));
                group.append(b);
            }
            form.append(group);
        } else {
            const wrap = document.createElement('label');
            wrap.className = 'num';
            const input = document.createElement('input');
            input.type = 'text';
            input.inputMode = 'numeric';
            input.autocomplete = 'off';
            input.setAttribute('aria-label', 'Your answer');
            input.placeholder = '0';
            const unit = document.createElement('span');
            unit.textContent = item.unit || '';
            wrap.append(input, unit);
            const go = document.createElement('button');
            go.className = 'cta';
            go.textContent = 'Check';
            form.append(wrap, go);
            form.addEventListener('submit', e => {
                e.preventDefault();
                const v = Number(input.value.replace(/[^\d.]/g, ''));
                if (input.value.trim() === '' || !Number.isFinite(v)) { input.focus(); return; }
                onAnswer(v);
            });
            setTimeout(() => input.focus({ preventScroll: true }), 0);
        }
        container.append(form);
    }

    function show() {
        const item = q();
        done = false; step = -1; misses = 0;
        $('qCount').textContent = `Question ${qi + 1} of ${QUESTIONS.length}`;
        $('qSkill').textContent = SKILLS.find(s => s.id === item.skill).name;
        $('qPrompt').textContent = item.prompt;
        $('devil').hidden = !item.devil;
        $('thread').replaceChildren();
        $('feedback').textContent = '';
        $('feedback').className = 'feedback';
        $('after').hidden = true;
        diagram(false);
        drawMap(item.skill);
        askInto($('mainAnswer'), item, answerMain);
    }

    function addThread(text, cls) {
        const li = document.createElement('li');
        li.className = cls || '';
        li.textContent = text;
        $('thread').append(li);
        return li;
    }

    function answerMain(v) {
        const item = q();
        if (done) return;
        if (v === item.answer()) return finish(misses === 0);
        misses++;
        $('feedback').className = 'feedback no';
        if (misses >= 3 || step + 1 >= item.steps.length) {
            $('feedback').textContent = `Not quite. Here is the reasoning: ${item.why}`;
            return finish(false, true);
        }
        $('feedback').textContent = `Not ${typeof v === 'number' ? fmt(v) : v.toLowerCase()}. Smaller question first.`;
        nextStep();
    }

    function nextStep() {
        const item = q();
        step++;
        const s = item.steps[step];
        const li = addThread(s.prompt, 'ask');
        const slot = document.createElement('div');
        li.append(slot);
        askInto(slot, s, v => {
            if (v !== s.answer()) {
                slot.querySelector('.miss')?.remove();
                const m = document.createElement('p');
                m.className = 'miss';
                m.textContent = 'Not that. Look at the diagram and try again.';
                slot.append(m);
                return;
            }
            slot.replaceChildren();
            const ok = document.createElement('p');
            ok.className = 'got';
            ok.textContent = `${typeof v === 'number' ? fmt(v) : v}${s.unit ? ' ' + s.unit : ''}. Right.`;
            slot.append(ok);
            $('feedback').textContent = 'Now try the original question again.';
            const main = $('mainAnswer').querySelector('input');
            if (main) { main.value = ''; main.focus({ preventScroll: true }); }
            $('feedback').className = 'feedback';
        });
    }

    function finish(firstTry, told = false) {
        const item = q();
        done = true;
        earn(item.skill, firstTry);
        if (!told) {
            $('feedback').className = 'feedback yes';
            $('feedback').textContent = (firstTry ? 'Right, first try. ' : 'Right. ') + item.why;
        }
        $('mainAnswer').replaceChildren();
        diagram(true);
        drawMap(item.skill);
        $('after').hidden = false;
        $('next').textContent = qi + 1 < QUESTIONS.length ? 'Next question' : 'Start again';
        $('next').focus({ preventScroll: true });
    }

    $('next').addEventListener('click', () => { qi = (qi + 1) % QUESTIONS.length; show(); });

    $('discuss').addEventListener('click', async () => {
        const item = q();
        const text = `Act as a strict Socratic tutor. Ask me one question at a time, do not give me the answer, and push back when I am right.\n\nScenario: ${item.prompt}\nCorrect answer: ${item.answer()}\nReasoning: ${item.why}\n\nQuiz me on why this is true and where it stops being true in a real system: health check delays, uneven request cost, retries.`;
        // Copies only this question and its reasoning, and only on this click.
        try { await navigator.clipboard.writeText(text); $('discussNote').textContent = 'Copied this question. Paste it into Claude.'; }
        catch { $('discussNote').textContent = 'Could not copy in this browser.'; }
    });

    $('resetDrill').addEventListener('click', () => { state = {}; save(state); qi = 0; show(); });

    show();
})();
