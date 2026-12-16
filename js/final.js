'use strict';

(() => {

    const FINAL = {
        MUSIC: { src: 'assets/music/the-christmas-song.mp3', volume: 0.7, fadeInMs: 2800 },
        PRINTS: { a: 'assets/images/final/fingerprint-1.png', b: 'assets/images/final/fingerprint-2.png' },
    };

    const NS = 'http://www.w3.org/2000/svg';
    const T = reducedMotion ? 0.35 : 1;
    const wait = (ms) => sleep(ms * T);
    const veil = $('#veil');
    const svg = $('#heart');
    const cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const ease = easeInOutCubic;

    const Player = (() => {
        const M = FINAL.MUSIC;
        const box = $('#player'), play = $('#p-play'), seek = $('#p-seek'), vol = $('#p-vol');
        const cur = $('#p-cur'), dur = $('#p-dur');
        const audio = new Audio();
        let seeking = false, rampId = 0, userPaused = false, broken = false;

        const fmt = (s) => { if (!isFinite(s) || s < 0) s = 0; return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
        const fill = (i) => i.style.setProperty('--fill', ((i.value - i.min) / (i.max - i.min) * 100) + '%');
        const target = () => vol.value / 100;
        const sync = () => { box.classList.toggle('is-playing', !audio.paused); play.setAttribute('aria-label', audio.paused ? 'Играть' : 'Пауза'); };

        function ramp(to, ms) {
            const id = ++rampId, from = audio.volume, t0 = performance.now();
            return new Promise((res) => {
                (function tick() {
                    if (id !== rampId) return res();
                    const k = Math.min(1, (performance.now() - t0) / ms);
                    audio.volume = cl(from + (to - from) * k, 0, 1);
                    k < 1 ? requestAnimationFrame(tick) : res();
                })();
            });
        }
        function start() {
            if (broken || userPaused) return;
            audio.volume = 0;
            audio.play().then(() => ramp(target(), M.fadeInMs * T)).catch(() => { });
        }
        function reveal() {
            box.inert = false;
            box.classList.add('is-visible');
            document.body.classList.add('has-player');
        }
        function toggle() {
            if (broken) { Toast.show('Не найден файл музыки: ' + M.src, 5000); return; }
            if (audio.paused) {
                userPaused = false; audio.volume = 0;
                audio.play().then(() => ramp(target(), 800)).catch(() => Toast.show('Браузер не дал включить музыку. Нажми ещё раз.'));
            } else { userPaused = true; rampId++; audio.pause(); }
        }

        audio.loop = true;
        audio.preload = 'auto';
        audio.addEventListener('loadedmetadata', () => { dur.textContent = fmt(audio.duration); });
        audio.addEventListener('timeupdate', () => {
            if (seeking || !isFinite(audio.duration) || !audio.duration) return;
            seek.value = audio.currentTime / audio.duration * 1000; fill(seek); cur.textContent = fmt(audio.currentTime);
        });
        audio.addEventListener('play', sync);
        audio.addEventListener('pause', sync);
        audio.addEventListener('error', () => {
            broken = true; box.classList.add('is-empty');
            Toast.show('Не удалось загрузить музыку. Проверь путь: ' + M.src, 5000); sync();
        });
        audio.src = M.src;

        vol.value = Math.round(M.volume * 100);
        fill(vol); fill(seek);
        play.addEventListener('click', toggle);
        seek.addEventListener('input', () => { seeking = true; fill(seek); if (isFinite(audio.duration)) cur.textContent = fmt(seek.value / 1000 * audio.duration); });
        seek.addEventListener('change', () => { if (isFinite(audio.duration)) audio.currentTime = seek.value / 1000 * audio.duration; seeking = false; });
        vol.addEventListener('input', () => { fill(vol); rampId++; audio.volume = target(); });
        sync();
        return { start, reveal };
    })();

    let ac = null;
    const prepAudio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { /* без звона */ } };
    function chime() {
        if (!ac) return;
        [1760, 2637, 3520].forEach((f, i) => {
            const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
            o.type = 'sine'; o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(0.05 / (i + 1), t + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5 + i * 0.25);
            o.connect(g); g.connect(ac.destination);
            o.start(t); o.stop(t + 2.4);
        });
    }

    const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
    const f1 = (n) => n.toFixed(1);

    function mkNoise(seed) {
        const g = []; let s = seed * 9301 + 49297;
        for (let i = 0; i < 1024; i++) { s = (s * 9301 + 49297) % 233280; g.push(s / 233280); }
        const sm = (t) => t * t * (3 - 2 * t), h = (a, b) => g[((a & 31) << 5) | (b & 31)];
        return (x, y) => {
            const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
            return (h(xi, yi) * (1 - xf) + h(xi + 1, yi) * xf) * (1 - yf) + (h(xi, yi + 1) * (1 - xf) + h(xi + 1, yi + 1) * xf) * yf;
        };
    }
    const smooth = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

    const SP = 3.7;
    function buildPrint(group, type) {
        const n = mkNoise((rand(1, 900)) | 0), seed = rand(0, 6.28);
        const keep = (x, y) => { const ex = x / (52 * (1 + 0.06 * y / 86)), ey = y / 86; return ex * ex + ey * ey < 1 + 0.16 * (n(x * 0.05 + 5, y * 0.05) - 0.5); };
        const lines = [];
        if (type === 'whorl') {
            const pts = []; let th = 0;
            for (; ;) {
                const r = SP * th / 6.2832 + 0.8;
                if (r > 74) break;
                const rr = r + 0.45 * Math.sin(th * 1.3 + seed), a = th + seed;
                pts.push([rr * Math.cos(a), rr * Math.sin(a) * (1 + 0.28 * smooth(10, 80, r))]);
                th += 1.6 / Math.max(r, 3.5);
            }
            lines.push(pts);
        } else {
            for (let k = 1; k <= 19; k++) {
                const r = k * SP + 1.5, pts = [];
                const wob = (y) => 0.55 * Math.sin(y * 0.07 + k * 1.3 + seed);
                for (let y = 100; y >= -18; y -= 2.2) { const yy = y + 18; pts.push([-r * (1 + 0.004 * yy) + 0.16 * yy + wob(y), y]); }
                for (let a = Math.PI; a >= 0; a -= Math.max(0.05, 1.6 / r)) pts.push([r * Math.cos(a), -18 - r * Math.sin(a)]);
                for (let y = -18; y <= 100; y += 2.2) { const yy = y + 18; pts.push([r * (1 + 0.004 * yy) + 0.16 * yy + wob(y), y]); }
                lines.push(pts);
            }
        }
        const bg = el('ellipse', { class: 'fp__bg', rx: 51, ry: 84 });
        group.appendChild(bg);
        const inner = el('g', { class: 'fp__in' });
        lines.forEach((pts, i) => {
            const drop = new Set();
            if (type !== 'whorl') for (let q = 0; q < 2; q++) if (Math.random() < 0.45) { const s = (Math.random() * pts.length) | 0; for (let t = 0; t < 4; t++) drop.add(s + t); }
            let d = '', pen = false;
            pts.forEach((p, jx) => {
                if (keep(p[0], p[1]) && !drop.has(jx)) { d += (pen ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1]); pen = true; } else pen = false;
            });
            if (!d) return;
            const path = el('path', { d });
            path.style.strokeWidth = '1.35';
            if (type === 'whorl') { path.setAttribute('pathLength', 1); path.classList.add('draw'); }   // спираль «рисуется» от ядра
            else path.style.setProperty('--d', (i * 0.06).toFixed(2) + 's');
            inner.appendChild(path);
        });
        group.appendChild(inner);
        group._bg = bg;
    }

    function useImage(group, src) {
        if (!src) return;
        const img = new Image();
        img.onload = () => group.replaceChildren(group._bg, el('image', { href: src, x: -54, y: -90, width: 108, height: 180, preserveAspectRatio: 'xMidYMid meet' }), group._tag);
        img.onerror = () => { /* узор */ };
        img.src = src;
    }

    const fp1 = $('#fp1'), fp2 = $('#fp2');
    buildPrint(fp1, 'whorl');
    buildPrint(fp2, 'loop');
    function addTag(group, text) {
        const g = el('g', { class: 'fp__tag', transform: 'translate(0 -42)' });
        g.appendChild(el('rect', { x: -17, y: -9, width: 34, height: 18, rx: 9 }));
        const t = el('text', { x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
        t.textContent = text;
        g.appendChild(t);
        group.appendChild(g);
        group._tag = g;
    }
    addTag(fp1, 'you');
    addTag(fp2, 'me');
    useImage(fp1, FINAL.PRINTS.a);
    useImage(fp2, FINAL.PRINTS.b);

    function place(fp, x, y, rot, instant) {
        if (instant) fp.style.transition = 'none';
        fp.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rot}deg)`;
        if (instant) { void fp.getBoundingClientRect(); fp.style.transition = ''; }
    }
    const svgPt = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());

    function ripple(p) {
        const c = el('circle', { class: 'rip', cx: p.x, cy: p.y, r: 5 });
        $('#ripples').appendChild(c);
        setTimeout(() => c.remove(), 1100);
    }

    $$('[data-photo]').forEach((box) => {
        const img = new Image();
        img.alt = ''; img.draggable = false;
        img.onload = () => {
            if (box.id === 'snap-frame') $('#snap').style.setProperty('--sa', cl(img.naturalWidth / img.naturalHeight * 0.9, 0.75, 1.15).toFixed(3));
            box.replaceChildren(img);
        };
        img.onerror = () => { /* заглушка */ };
        img.src = box.dataset.photo;
    });


    $$('.gb').forEach((box) => {
        for (let i = 0; i < 20; i++) {
            const nuc = i < 8, y = nuc ? 466 + Math.random() * 10 : 414 + Math.random() * 62;
            const c = el('circle', {
                class: 'bub', cx: nuc ? (283 + Math.random() * 4).toFixed(1) : (269 + Math.random() * 32).toFixed(1),
                cy: y.toFixed(1), r: (0.7 + Math.random() * 1.5).toFixed(1),
            });
            c.style.setProperty('--rise', (y - 407).toFixed(0) + 'px');
            c.style.animationDuration = (nuc ? 3.2 + Math.random() * 2 : 2 + Math.random() * 2.2).toFixed(2) + 's';
            c.style.animationDelay = (-Math.random() * 5).toFixed(2) + 's';
            box.appendChild(c);
        }
        for (let i = 0; i < 9; i++) {                                        // лёгкая пенка по краю поверхности
            const f = el('circle', { class: 'foam', cx: (268 + i * 4.4 + Math.random() * 2).toFixed(1), cy: (401 + Math.random() * 1.6).toFixed(1), r: (1 + Math.random() * 1.3).toFixed(1) });
            f.style.animationDelay = (-Math.random() * 2.6).toFixed(2) + 's';
            box.appendChild(f);
        }
    });

    function splash() {
        const box = $('#drops');
        for (let i = 0; i < 9; i++) {
            const d = el('circle', { class: 'drop', cx: 130 + rand(-6, 6), cy: 18, r: rand(0.7, 1.6).toFixed(1) });
            d.style.setProperty('--dx', rand(-42, 42).toFixed(0) + 'px');
            d.style.setProperty('--dy', rand(-46, -18).toFixed(0) + 'px');
            box.appendChild(d);
            setTimeout(() => d.remove(), 1300);
        }
    }

    async function clink() {
        const g = $('#glasses');
        g.classList.add('is-in');
        await wait(1900);
        g.classList.add('is-touch');
        await wait(1900);
        const r = $('#touch').getBoundingClientRect();
        $('#spark').classList.add('pop');
        splash();
        FX.flash(r.left, r.top);
        FX.burst(r.left, r.top, { count: 34, power: 0.5 });
        chime();
        Bus.emit('final:clink');
        await wait(500);
        g.classList.replace('is-touch', 'is-settle');
    }

    (function stars() {
        const cv = $('#stars'), ctx = cv.getContext('2d');
        let W, H, S = [], F = [];
        const COL = ['#F5EBDD', '#E3C58A', '#FFFFFF'];
        function init() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = window.innerWidth; H = window.innerHeight;
            cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            S = []; F = [];
            const n = Math.round(W * H / 8500);
            for (let i = 0; i < n; i++) {
                const l = Math.random() < 0.62 ? 0 : Math.random() < 0.7 ? 1 : 2;
                S.push({ x: Math.random() * W, y: Math.random() * H, l, r: [0.55, 0.95, 1.5][l] * rand(0.75, 1.2), sp: [0.006, 0.02, 0.045][l], ph: rand(0, 6.28), ts: rand(0.5, 1.8), c: pick(COL) });
            }
            for (let i = 0; i < 6; i++) F.push({ x: Math.random() * W, y: Math.random() * H, t: rand(0, 9), per: rand(5, 10), size: rand(9, 17) });
        }
        function star(x, y, s) {
            ctx.beginPath();
            ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s);
            ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s); ctx.fill();
        }
        let last = 0;
        function draw(now) {
            const dt = Math.min(now - last, 50); last = now;
            ctx.clearRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'lighter';
            for (const s of S) {
                if (!reducedMotion) { s.y -= s.sp * dt * 0.06; if (s.y < -3) { s.y = H + 3; s.x = Math.random() * W; } }
                const tw = 0.5 + 0.5 * Math.sin(now / 1000 * s.ts + s.ph);
                ctx.globalAlpha = (0.2 + 0.8 * tw) * [0.4, 0.65, 0.95][s.l];
                ctx.fillStyle = s.c;
                ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
            }
            for (const f of F) {
                const ph = (((now / 1000 + f.t) % f.per) / f.per) / 0.14;
                if (ph > 1) { if (ph < 1.02) { f.x = Math.random() * W; f.y = Math.random() * H; } continue; }
                const k = Math.sin(ph * Math.PI);
                const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.size * 3 * k + 1);
                g.addColorStop(0, 'rgba(255,243,216,.5)'); g.addColorStop(1, 'rgba(227,197,138,0)');
                ctx.globalAlpha = k; ctx.fillStyle = g;
                ctx.beginPath(); ctx.arc(f.x, f.y, f.size * 3 * k + 1, 0, 6.283); ctx.fill();
                ctx.fillStyle = '#FFF3D8'; star(f.x, f.y, f.size * k);
            }
            ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
            if (!reducedMotion) requestAnimationFrame(draw);
        }
        init();
        window.addEventListener('resize', () => { init(); if (reducedMotion) draw(performance.now()); });
        requestAnimationFrame(draw);
    })();

    let started = false;

    async function run(e) {
        if (started) return;
        started = true;
        prepAudio();
        if (navigator.vibrate) navigator.vibrate(20);
        const tp = e && e.clientX !== undefined ? svgPt(e) : { x: 200, y: 200 };
        ripple(tp);
        $('#hint').classList.add('is-off');
        $('#pad').classList.add('is-off');
        $('#hit').removeAttribute('tabindex');
        Player.start();


        const side = tp.x < 200 ? -1 : 1;
        const x1 = side < 0 ? cl(tp.x, 70, 115) : cl(tp.x, 285, 330);
        const y1 = cl(tp.y, 180, 245);
        place(fp1, x1, y1, side * 8, true);
        fp1.classList.add('on');
        await wait(2400);

        place(fp2, 400 - x1, y1 - 10, -side * 8, true);
        fp2.classList.add('on');
        await wait(2600);


        place(fp1, 200 + side * 42.3, 205, side * 28);
        place(fp2, 200 - side * 42.3, 205, -side * 28);
        await wait(3400);

        svg.classList.add('is-heart');
        $('#hg').classList.add('beat');
        FX.shower(3600 * T);
        const st = $('#heart').getBoundingClientRect();
        FX.flash(st.left + st.width / 2, st.top + st.height * 0.6);
        await wait(1800);

        $('#fin').classList.add('is-built');
        $('#collage').classList.add('is-in');
        await wait(2800);

        await clink();
        await wait(900);
        Player.reveal();
        await wait(900);

        const gr = $('#greet');
        gr.classList.add('is-in');
    }

    const hit = $('#hit');
    hit.addEventListener('pointerdown', (e) => { e.preventDefault(); run(e); });
    hit.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } });

    requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.remove('is-on', 'is-page')));
    window.addEventListener('pageshow', (e) => { if (e.persisted) veil.classList.remove('is-on', 'is-page'); });
})();