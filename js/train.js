'use strict';


(() => {

    const TRAIN = {

        MUSIC: {
            src: 'assets/music/feist-my_moon_my_man.mp3',
            volume: 0.7,
            fadeInMs: 2400,
            fadeOutMs: 1600,
        },

        HORN: {
            src: 'assets/music/diesel-horn.mp3',
            volume: 0.9,
        },

        VIDEO: {
            src: 'assets/video/rev-video-ny.mp4',
            cover: 'assets/images/video-cover.jpg',
            title: 'My Moon',
        },

        NEXT_URL: 'letter.html',

        MAX_STICKERS: 10,

        CARS: [
            'Близкие люди',
            'Вдохновение',
            'Крутые приключения',
            'Новые возможности',
            'Яркие впечатления',
        ],

        TIMING: {
            afterLeave: 3200,
        },
    };

    const STICKERS = [
        { id: 'moon', label: 'Луна' },
        { id: 'sun', label: 'Солнце' },
        { id: 'bow', label: 'Бантик' },
        { id: 'star', label: 'Звёздочка' },
        { id: 'heart', label: 'Сердечко' },
        { id: 'sparkle', label: 'Сияющая звезда' },
        { id: 'crescent', label: 'Полумесяц' },
        { id: 'comet', label: 'Комета' },
    ];


    const TEXT = {
        assemble: ['Тебе пора отправляться', 'Но сначала нужно подготовить поезд к путешествию', 'Расставь вагончики и, если хочешь, укрась их'],
        full: ['Тебе пора отправляться', 'Но сначала нужно подготовить поезд к путешествию', 'Всё на месте. Когда будет готово — нажми галочку'],
        ready: ['Поезд в 2027 готов к отправлению', null, null],
    };

    const CAR_COUNT = 5;
    const WAIT_ORDER = [2, 0, 4, 1, 3];


    const body = document.body;
    const page = $('#tr-page');
    const head = $('#tr-head');
    const hTitle = $('#tr-title');
    const hSub = $('#tr-sub');
    const hHint = $('#tr-hint');
    const stage = $('#tr-stage');
    const world = $('#tr-world');
    const confirmBtn = $('#tr-confirm');
    let confirmShownAt = 0;
    const goBtn = $('#tr-go');
    const dock = $('#tr-dock');
    const veil = $('#veil');
    const steamLayer = $('#tr-steam');

    const state = {
        phase: 'assemble',
        hornDone: false,
        left: false,
        leaving: false,
    };

    const make = (tag, cls) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        return e;
    };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const mod = (a, n) => ((a % n) + n) % n;

    function setPhase(p) {
        state.phase = p;
        body.dataset.phase = p;
        Bus.emit('train:phase', { phase: p });
    }


    let headTok = 0;
    function setHead(title, sub, hint, immediate) {
        const id = ++headTok;
        const apply = () => {
            if (id !== headTok) return;
            hTitle.textContent = title || '';
            if (sub !== null && sub !== undefined) hSub.textContent = sub;
            if (hint !== null && hint !== undefined) hHint.textContent = hint;
            head.classList.toggle('is-quiet', sub === null || hint === null);
            head.classList.remove('is-swap');
        };
        if (immediate) { apply(); return; }
        head.classList.add('is-swap');
        setTimeout(apply, 440);
    }


    const Sfx = (() => {
        let ctx = null, master = null, noiseBuf = null;

        function unlock() {
            if (!ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return;
                ctx = new AC();
                master = ctx.createGain();
                master.gain.value = 0.55;
                master.connect(ctx.destination);
                noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.6), ctx.sampleRate);
                const d = noiseBuf.getChannelData(0);
                for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            }
            if (ctx.state === 'suspended') ctx.resume();
        }

        function env(g, t, peak, attack, dur) {
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(peak, t + attack);
            g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        }

        function noise(dur, o = {}) {
            if (!ctx) return;
            const t = ctx.currentTime + (o.when || 0);
            const src = ctx.createBufferSource();
            src.buffer = noiseBuf;
            const f = ctx.createBiquadFilter();
            f.type = o.type || 'bandpass';
            f.frequency.value = o.freq || 3000;
            f.Q.value = o.q || 0.8;
            const g = ctx.createGain();
            env(g, t, o.gain || 0.2, o.attack || 0.005, dur);
            src.connect(f); f.connect(g); g.connect(master);
            src.start(t, Math.random() * 0.8);
            src.stop(t + dur + 0.05);
        }

        function tone(freq, dur, o = {}) {
            if (!ctx) return;
            const t = ctx.currentTime + (o.when || 0);
            const osc = ctx.createOscillator();
            osc.type = o.type || 'sine';
            osc.frequency.setValueAtTime(freq, t);
            if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, t + dur);
            const g = ctx.createGain();
            env(g, t, o.gain || 0.2, o.attack || 0.005, dur);
            osc.connect(g); g.connect(master);
            osc.start(t);
            osc.stop(t + dur + 0.05);
        }

        return {
            unlock,
            clunk() {
                tone(110, 0.3, { gain: 0.42, slideTo: 46 });
                noise(0.07, { type: 'highpass', freq: 1800, gain: 0.2 });
                tone(1900, 0.05, { type: 'square', gain: 0.03, when: 0.012 });
            },
            tick() {
                noise(0.03, { type: 'bandpass', freq: 2600, q: 4, gain: 0.12 });
                tone(520, 0.08, { type: 'triangle', gain: 0.05, slideTo: 760 });
            },
            hiss(dur = 1.3, g = 0.1) {
                noise(dur, { type: 'bandpass', freq: 4200, q: 0.5, gain: g, attack: 0.1 });
            },
            ping() {
                tone(1318, 1.5, { gain: 0.05 });
                tone(1975, 1.9, { gain: 0.03, when: 0.09 });
            },
            horn() {
                if (!ctx) return;
                const t = ctx.currentTime;
                const lp = ctx.createBiquadFilter();
                lp.type = 'lowpass'; lp.frequency.value = 760;
                const g = ctx.createGain();
                g.gain.setValueAtTime(0.0001, t);
                g.gain.linearRampToValueAtTime(0.32, t + 0.18);
                g.gain.setValueAtTime(0.32, t + 1.3);
                g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
                lp.connect(g); g.connect(master);
                [174, 220].forEach((fr) => {
                    const o = ctx.createOscillator();
                    o.type = 'sawtooth';
                    o.frequency.value = fr;
                    o.connect(lp);
                    o.start(t); o.stop(t + 2.5);
                });
            },
        };
    })();


    const Horn = (() => {
        const H = TRAIN.HORN;
        let a = null;
        let bad = false;
        function ensure() {
            if (a || bad) return;
            a = new Audio();
            a.preload = 'auto';
            a.volume = H.volume;
            a.addEventListener('error', () => { bad = true; });
            a.src = H.src;
        }
        function play() {
            ensure();
            if (bad || !a) { Sfx.horn(); return; }
            try { a.currentTime = 0; } catch (e) { /* ещё не загружен */ }
            const p = a.play();
            if (p && p.catch) p.catch(() => Sfx.horn());
        }
        return { ensure, play };
    })();


    const Music = (() => {
        const M = TRAIN.MUSIC;
        const box = $('#player');
        const play = $('#p-play');
        const seek = $('#p-seek');
        const vol = $('#p-vol');
        const cur = $('#p-cur');
        const dur = $('#p-dur');

        let audio = null;
        let seeking = false;
        let userPaused = false;
        let started = false;
        let revealed = false;
        let videoOn = false;
        let rampId = 0;

        const fmt = (s) => {
            if (!isFinite(s) || s < 0) s = 0;
            return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
        };
        const setFill = (input) => {
            const p = (input.value - input.min) / (input.max - input.min) * 100;
            input.style.setProperty('--fill', p + '%');
        };
        const targetVolume = () => vol.value / 100;

        function ramp(to, ms) {
            const id = ++rampId;
            const from = audio.volume;
            const t0 = performance.now();
            return new Promise((resolve) => {
                const tick = () => {
                    if (id !== rampId) return resolve();
                    const k = Math.min(1, (performance.now() - t0) / ms);
                    audio.volume = clamp(from + (to - from) * k, 0, 1);
                    if (k < 1) requestAnimationFrame(tick);
                    else resolve();
                };
                tick();
            });
        }

        function syncUI() {
            const playing = !!audio && !audio.paused;
            box.classList.toggle('is-playing', playing);
            play.setAttribute('aria-label', playing ? 'Пауза' : 'Играть');
        }

        function reveal() {
            if (revealed) return;
            revealed = true;
            box.inert = false;
            box.classList.add('is-visible');
        }

        function toggle() {
            if (!audio) { Toast.show('Не удалось найти музыку: ' + M.src, 5000); return; }
            if (videoOn) { Toast.show('Сейчас звучит видео'); return; }
            if (audio.paused) {
                userPaused = false;
                started = true;
                audio.volume = 0;
                audio.play().then(() => ramp(targetVolume(), M.fadeInMs)).catch(() => {
                    Toast.show('Браузер не дал включить музыку. Нажми ещё раз.');
                });
            } else {
                userPaused = true;
                rampId++;
                audio.pause();
            }
        }

        function startMusic() {
            if (!audio || started || userPaused || videoOn) return;
            started = true;
            audio.volume = 0;
            audio.play().then(() => ramp(targetVolume(), M.fadeInMs)).catch(() => { started = false; });
        }


        function onFirstInteraction() {
            reveal();
            startMusic();
        }


        function videoStarted() {
            videoOn = true;
            started = true;
            if (!audio || audio.paused) return Promise.resolve();
            return ramp(0, M.fadeOutMs).then(() => audio.pause());
        }

        function videoStopped() { videoOn = false; }

        function fadeOutAndStop() {
            if (!audio || audio.paused) return Promise.resolve();
            return ramp(0, 600).then(() => audio.pause());
        }

        function init() {
            vol.value = Math.round(M.volume * 100);
            setFill(vol);
            setFill(seek);

            audio = new Audio();
            audio.preload = 'metadata';
            audio.loop = true;
            audio.volume = targetVolume();
            audio.addEventListener('loadedmetadata', () => { dur.textContent = fmt(audio.duration); });
            audio.addEventListener('timeupdate', () => {
                if (seeking || !isFinite(audio.duration) || !audio.duration) return;
                seek.value = audio.currentTime / audio.duration * 1000;
                setFill(seek);
                cur.textContent = fmt(audio.currentTime);
            });
            audio.addEventListener('play', syncUI);
            audio.addEventListener('pause', syncUI);
            audio.addEventListener('error', () => {
                Toast.show('Не удалось загрузить музыку. Проверь путь: ' + M.src, 5000);
                audio = null;
                box.classList.add('is-empty');
                syncUI();
            });
            audio.src = M.src;

            play.addEventListener('click', toggle);
            seek.addEventListener('input', () => {
                seeking = true;
                setFill(seek);
                if (audio && isFinite(audio.duration)) cur.textContent = fmt(seek.value / 1000 * audio.duration);
            });
            seek.addEventListener('change', () => {
                if (audio && isFinite(audio.duration)) audio.currentTime = seek.value / 1000 * audio.duration;
                seeking = false;
            });
            vol.addEventListener('input', () => {
                setFill(vol);
                if (audio) { rampId++; audio.volume = targetVolume(); }
            });
            syncUI();
        }

        return { init, onFirstInteraction, videoStarted, videoStopped, fadeOutAndStop };
    })();


    const Sky = (() => {
        const cv = $('#tr-sky');
        const ctx = cv.getContext('2d');
        let W = 0, H = 0, dpr = 1;
        let last = 0, t = 0;
        let speed = 0, speedTarget = 0;
        const rail = { y: 0, from: 0, to: 0, t0: 0, dur: 0 };
        const off = { star: 0, cloud: 0, far: 0, mid: 0, near: 0, pine: 0, tie: 0, streak: 0 };
        let stars = [], flakes = [], clouds = [], comets = [], streaks = [];
        let cometTimer = 5;
        let running = false;


        const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        probe.canvas.width = probe.canvas.height = 1;
        const toRGB = (css) => {
            probe.clearRect(0, 0, 1, 1);
            probe.fillStyle = '#000';
            probe.fillStyle = css;
            probe.fillRect(0, 0, 1, 1);
            const d = probe.getImageData(0, 0, 1, 1).data;
            return [d[0], d[1], d[2]];
        };
        const BLACK = [0, 0, 0];
        const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
        const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
        const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
        const trip = (c) => c.join(',');
        let K = null;

        function readColors() {
            const p = readPalette();
            const g = {};
            Object.keys(p).forEach((k) => { g[k] = toRGB(p[k]); });
            K = {
                top: mix(g.graphite, BLACK, 0.62),
                s1: mix(mix(g.graphite, g.plum, 0.3), BLACK, 0.28),
                s2: mix(g.plum, BLACK, 0.3),
                s3: mix(mix(g.plum, g.wine, 0.55), BLACK, 0.26),
                glowA: g.cranberry, glowB: g.wine, glowC: g.gold,
                star: g.soft,
                moonA: g.soft, moonB: g.cream, moonC: mix(g.cream, g.gold, 0.5),
                gold: g.gold, cream: g.cream, soft: g.soft,
                moonSpot: mix(g.gold, g.plum, 0.45),
                cloudA: mix(g.plum, g.cranberry, 0.55), cloudB: mix(g.plum, g.wine, 0.4), cloudC: mix(g.plum, g.cranberry, 0.25),
                farA: mix(g.plum, g.graphite, 0.32), farB: mix(g.graphite, BLACK, 0.25),
                midA: mix(g.graphite, g.plum, 0.3), midB: mix(g.graphite, BLACK, 0.5),
                pine: mix(g.graphite, BLACK, 0.62),
                gA: mix(g.plum, g.cream, 0.16), gB: mix(g.plum, g.graphite, 0.5), gC: mix(g.graphite, BLACK, 0.6),
                tieBed: mix(g.graphite, BLACK, 0.7), tie: mix(g.graphite, g.plum, 0.35),
                rail: mix(g.cream, g.plum, 0.12),
                fog: mix(g.wine, g.cream, 0.22),
            };
        }

        const PINES = [
            [0.04, 1.0], [0.11, 0.7], [0.19, 1.2], [0.31, 0.8], [0.38, 1.1], [0.52, 0.75],
            [0.60, 1.25], [0.67, 0.9], [0.78, 1.05], [0.85, 0.7], [0.93, 1.15],
        ];

        const easeIO = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
        const railY = () => {
            if (!rail.dur) return rail.to;
            const k = clamp((performance.now() - rail.t0) / rail.dur, 0, 1);
            return rail.from + (rail.to - rail.from) * easeIO(k);
        };

        function seed() {
            const area = W * H;
            stars = Array.from({ length: clamp(Math.round(area / 5200), 60, 230) }, () => ({
                x: Math.random() * W, y: Math.random() * H * 0.72,
                r: Math.random() * 1.2 + 0.25, tw: Math.random() * 1.6 + 0.4, ph: Math.random() * 6.28,
            }));
            flakes = Array.from({ length: clamp(Math.round(area / 9500), 50, 150) }, () => {
                const near = Math.random() < 0.3;
                return {
                    x: Math.random() * W, y: Math.random() * H,
                    r: near ? Math.random() * 1.6 + 1.4 : Math.random() * 0.9 + 0.6,
                    vy: near ? Math.random() * 26 + 34 : Math.random() * 16 + 14,
                    vx: Math.random() * 10 - 5, ph: Math.random() * 6.28, near,
                };
            });
            clouds = Array.from({ length: 6 }, () => ({
                x: Math.random() * (W + 500), y: H * (0.12 + Math.random() * 0.34),
                rx: 110 + Math.random() * 150, ry: 18 + Math.random() * 20,
                a: 0.07 + Math.random() * 0.08, v: 0.6 + Math.random() * 0.9,
            }));
            streaks = Array.from({ length: 12 }, () => ({
                x: Math.random() * W, y: H * (0.12 + Math.random() * 0.66),
                len: 80 + Math.random() * 150, v: 0.6 + Math.random() * 0.9, a: 0.05 + Math.random() * 0.09,
            }));
        }

        function resize() {
            W = window.innerWidth; H = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.5 : 2);
            cv.width = Math.round(W * dpr);
            cv.height = Math.round(H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            seed();
            if (!rail.to) { rail.to = rail.from = H * 0.7; }
        }

        function setRail(y, ms = 0) {
            rail.from = ms ? railY() : y;
            rail.to = y;
            rail.t0 = performance.now();
            rail.dur = ms;
        }

        function ridge(o, P, baseY, amp, sd, c0, c1, rim) {
            const pts = [];
            for (let x = -8; x <= W + 8; x += 8) {
                const u = (x + o) / P * Math.PI * 2;
                const h = (1 - Math.abs(Math.sin(u + sd))) * 0.58
                    + (1 - Math.abs(Math.sin(u * 3 + sd * 2.1))) * 0.30
                    + (1 - Math.abs(Math.sin(u * 7 + sd * 0.7))) * 0.12;
                pts.push(x, baseY - amp * h);
            }
            ctx.beginPath();
            ctx.moveTo(-8, H);
            for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
            ctx.lineTo(W + 8, H);
            ctx.closePath();
            const g = ctx.createLinearGradient(0, baseY - amp, 0, baseY);
            g.addColorStop(0, c0); g.addColorStop(1, c1);
            ctx.fillStyle = g;
            ctx.fill();
            if (rim) {
                ctx.beginPath();
                ctx.moveTo(pts[0], pts[1]);
                for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
                ctx.strokeStyle = rim;
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }

        function blob(x, y, rx, ry, a, rgbTriple) {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(1, ry / rx);
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
            g.addColorStop(0, `rgba(${rgbTriple},${a})`);
            g.addColorStop(1, `rgba(${rgbTriple},0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        function drawSky(gy) {
            const g = ctx.createLinearGradient(0, 0, 0, gy);
            g.addColorStop(0, rgb(K.top));
            g.addColorStop(0.45, rgb(K.s1));
            g.addColorStop(0.8, rgb(K.s2));
            g.addColorStop(1, rgb(K.s3));
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            ctx.globalCompositeOperation = 'lighter';           // мягкие тёплые переливы
            blob(W * (0.3 + Math.sin(t * 0.07) * 0.08), gy * 0.5, W * 0.55, gy * 0.22, 0.07, trip(K.glowB));
            blob(W * (0.72 + Math.cos(t * 0.05) * 0.08), gy * 0.62, W * 0.5, gy * 0.2, 0.06, trip(K.glowA));
            blob(W * 0.5, gy * 0.92, W * 0.7, gy * 0.16, 0.10, trip(K.glowB));
            ctx.globalCompositeOperation = 'source-over';
        }

        function drawStars(gy) {
            for (const s of stars) {
                if (s.y > gy * 0.92) continue;
                const x = mod(s.x - off.star * (0.4 + s.r * 0.3), W);
                const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.tw + s.ph));
                ctx.fillStyle = rgba(K.star, a.toFixed(3));
                ctx.beginPath();
                ctx.arc(x, s.y, s.r, 0, 6.283);
                ctx.fill();
            }
        }

        function drawMoon(gy) {
            const portrait = W < H;
            const r = clamp(Math.min(W, H) * (portrait ? 0.12 : 0.115), 38, 110);
            const cx = portrait ? W * 0.76 : W * 0.8;
            const top = portrait ? Math.min(gy - r * 0.9, H * 0.27) : Math.min(gy * 0.36, H * 0.3);
            const cy = Math.max(r + 22, top) + Math.sin(t * 0.1) * 2;
            const glow = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 4.2);
            glow.addColorStop(0, rgba(K.glowC, 0.30));
            glow.addColorStop(0.35, rgba(K.glowA, 0.09));
            glow.addColorStop(1, rgba(K.glowA, 0));
            ctx.fillStyle = glow;
            ctx.fillRect(cx - r * 4.2, cy - r * 4.2, r * 8.4, r * 8.4);
            const d = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
            d.addColorStop(0, rgb(K.moonA));
            d.addColorStop(0.7, rgb(K.moonB));
            d.addColorStop(1, rgb(K.moonC));
            ctx.fillStyle = d;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, 6.283);
            ctx.fill();
            ctx.fillStyle = rgba(K.moonSpot, 0.2);
            [[-0.35, -0.2, 0.2], [0.25, 0.1, 0.28], [-0.1, 0.45, 0.14], [0.45, -0.38, 0.12], [-0.5, 0.2, 0.1]].forEach(([dx, dy, k]) => {
                ctx.beginPath();
                ctx.arc(cx + dx * r, cy + dy * r, k * r, 0, 6.283);
                ctx.fill();
            });
        }

        function drawClouds() {
            for (const c of clouds) {
                const x = mod(c.x - off.cloud * c.v, W + 700) - 350;
                blob(x, c.y, c.rx, c.ry, c.a, trip(K.cloudA));
                blob(x + c.rx * 0.5, c.y - c.ry * 0.4, c.rx * 0.6, c.ry * 0.9, c.a * 0.9, trip(K.cloudC));
                blob(x - c.rx * 0.55, c.y + c.ry * 0.2, c.rx * 0.55, c.ry * 0.8, c.a * 0.8, trip(K.cloudB));
            }
        }

        function drawComets(dt) {
            cometTimer -= dt;
            if (cometTimer <= 0) {
                cometTimer = 7 + Math.random() * 8;
                comets.push({ x: W * (0.35 + Math.random() * 0.6), y: H * (0.05 + Math.random() * 0.2), life: 0, max: 2.4 });
            }
            comets = comets.filter((c) => {
                c.life += dt;
                const k = c.life / c.max;
                if (k >= 1) return false;
                c.x -= 230 * dt;
                c.y += 80 * dt;
                const a = Math.sin(k * Math.PI);
                const g = ctx.createLinearGradient(c.x, c.y, c.x + 150, c.y - 52);
                g.addColorStop(0, rgba(K.soft, (0.85 * a).toFixed(3)));
                g.addColorStop(1, rgba(K.gold, 0));
                ctx.strokeStyle = g;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(c.x, c.y);
                ctx.lineTo(c.x + 150, c.y - 52);
                ctx.stroke();
                ctx.fillStyle = rgba(K.soft, a.toFixed(3));
                ctx.beginPath();
                ctx.arc(c.x, c.y, 2, 0, 6.283);
                ctx.fill();
                return true;
            });
        }

        function drawStreaks() {
            if (speed < 0.2) return;
            for (const s of streaks) {
                const x = mod(s.x - off.streak * s.v, W + 400) - 200;
                const g = ctx.createLinearGradient(x, 0, x + s.len, 0);
                const a = (s.a * speed).toFixed(3);
                g.addColorStop(0, rgba(K.gold, 0));
                g.addColorStop(0.5, rgba(K.cream, a));
                g.addColorStop(1, rgba(K.gold, 0));
                ctx.strokeStyle = g;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(x, s.y);
                ctx.lineTo(x + s.len, s.y);
                ctx.stroke();
            }
        }

        function drawPines(gy) {
            const P = Math.max(W * 1.1, 760);
            const o = mod(off.pine, P);
            const hh = clamp(H * 0.075, 30, 76);
            ctx.fillStyle = rgb(K.pine);
            for (let k = -1; k <= Math.ceil(W / P) + 1; k++) {
                for (const [u, s] of PINES) {
                    const x = u * P + k * P - o;
                    if (x < -60 || x > W + 60) continue;
                    const h = hh * s;
                    const w = h * 0.42;
                    const base = gy + 4;
                    for (let i = 0; i < 3; i++) {
                        const yb = base - h * (i * 0.26);
                        const wi = w * (1 - i * 0.22);
                        ctx.beginPath();
                        ctx.moveTo(x - wi, yb);
                        ctx.lineTo(x, yb - h * 0.52);
                        ctx.lineTo(x + wi, yb);
                        ctx.closePath();
                        ctx.fill();
                    }
                    ctx.fillRect(x - 1.5, base, 3, 5);
                }
            }
        }

        function drawGround(ry) {
            const gy = ry - 12;
            const P = Math.max(W * 1.4, 900);
            ctx.beginPath();
            ctx.moveTo(0, H);
            for (let x = 0; x <= W; x += 10) {
                const u = (x + off.near) / P * Math.PI * 2;
                ctx.lineTo(x, gy + Math.sin(u * 2) * 3 + Math.sin(u * 5) * 1.5);
            }
            ctx.lineTo(W, H);
            ctx.closePath();
            const g = ctx.createLinearGradient(0, gy - 10, 0, H);
            g.addColorStop(0, rgb(K.gA));
            g.addColorStop(0.25, rgb(K.gB));
            g.addColorStop(1, rgb(K.gC));
            ctx.fillStyle = g;
            ctx.fill();
            ctx.strokeStyle = rgba(K.cream, 0.26);
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.fillStyle = rgba(K.tieBed, 0.6);
            ctx.fillRect(0, ry + 2, W, 11);
            const step = 36;
            const o = mod(off.tie, step);
            ctx.fillStyle = rgb(K.tie);
            for (let x = -step; x < W + step; x += step) ctx.fillRect(x - o, ry + 3, 22, 6);
            ctx.fillStyle = rgb(K.rail);
            ctx.fillRect(0, ry, W, 2.6);
            ctx.fillStyle = rgba(K.soft, 0.4);
            ctx.fillRect(0, ry, W, 0.8);
        }

        function drawFog(gy) {
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 5; i++) {
                const x = mod(i * 330 - off.cloud * (1.4 + i * 0.2) - t * 5, W + 600) - 300;
                blob(x, gy - 4 - (i % 2) * 8, 260 + i * 30, 26, 0.05, trip(K.fog));
            }
            ctx.globalCompositeOperation = 'source-over';
        }

        function drawSnow(dt) {
            const wind = speed * 150;
            for (const f of flakes) {
                f.y += f.vy * dt;
                f.x += (f.vx + Math.sin(t * 0.8 + f.ph) * 9 - wind * (f.near ? 1 : 0.45)) * dt;
                if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
                if (f.x < -6) f.x = W + 4;
                else if (f.x > W + 6) f.x = -4;
                ctx.fillStyle = f.near ? rgba(K.soft, 0.85) : rgba(K.cream, 0.55);
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, 6.283);
                ctx.fill();
            }
        }

        function frame(now) {
            if (!running) return;
            const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
            last = now;
            t += dt;
            speed += (speedTarget - speed) * (1 - Math.exp(-dt / 1.8));

            off.star += (2 + speed * 6) * dt;
            off.cloud += (5 + speed * 26) * dt;
            off.far += speed * 10 * dt;
            off.mid += speed * 24 * dt;
            off.near += speed * 70 * dt;
            off.pine += speed * 110 * dt;
            off.tie += speed * 190 * dt;
            off.streak += speed * 420 * dt;

            const ry = railY();
            const gy = ry - 12;

            drawSky(gy);
            drawStars(gy);
            drawMoon(gy);
            drawClouds();
            drawComets(dt);
            ridge(off.far, Math.max(W * 1.6, 900), gy - 4, H * 0.24, 1.3, rgb(K.farA), rgb(K.farB), rgba(K.cream, 0.18));
            ridge(off.mid, Math.max(W * 1.3, 800), gy, H * 0.17, 3.4, rgb(K.midA), rgb(K.midB), rgba(K.cream, 0.1));
            drawFog(gy);
            drawStreaks();
            drawPines(gy);
            drawGround(ry);
            drawSnow(dt);

            requestAnimationFrame(frame);
        }

        function start() {
            if (running) return;
            running = true;
            last = performance.now();
            requestAnimationFrame(frame);
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) running = false;
            else start();
        });

        return {
            init() { readColors(); resize(); window.addEventListener('resize', resize); start(); },
            setSpeed(v) { speedTarget = v; },
            setRail,
        };
    })();


    function puff(x, y, o = {}) {
        const n = o.n || 1;
        for (let i = 0; i < n; i++) {
            if (steamLayer.childElementCount > 48) return;
            const s = (o.size || 26) * (0.7 + Math.random() * 0.7);
            const d = make('i', 'tr-puff');
            d.style.cssText =
                `left:${x + rand(-6, 6)}px;top:${y + rand(-4, 4)}px;width:${s}px;height:${s}px;` +
                `--dx:${(o.dx || 8) + rand(-12, 12)}px;--dy:${-((o.rise || 70) + rand(0, 34))}px;` +
                `--life:${Math.round((o.life || 2200) + rand(0, 800))}ms`;
            d.addEventListener('animationend', () => d.remove());
            steamLayer.appendChild(d);
        }
    }

    function stackPos() {
        const r = loco.getBoundingClientRect();
        return { x: r.left + r.width * 0.765, y: r.top + r.height * 0.17, k: r.width / 286 };
    }


    const CAR_H = 170;
    const STEP = 0.96;
    const LOCO_W = 1.43;
    const LABEL_MAX_W = 154;

    const G = { W: 0, H: 0, cw: 80, ch: 68, step: 77, startX: 0, locoX: 0, trainY: 0, waitY: 0, railY: 0 };
    const cars = [];
    const train = [];
    const slotEls = [];
    const linkEls = [];
    let loco = null;
    let interacted = false;
    let hintKey = 'assemble';

    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    function breakLines(name) {
        const s = name.trim();
        if (s.length <= 11 || !s.includes(' ')) return [s];
        let best = -1;
        for (let i = 0; i < s.length; i++) {
            if (s[i] === ' ' && (best < 0 || Math.abs(i - s.length / 2) < Math.abs(best - s.length / 2))) best = i;
        }
        return [s.slice(0, best), s.slice(best + 1)];
    }

    const wheel = (x, y, r) =>
        `<g transform="translate(${x} ${y})"><g class="tr-wheel">` +
        `<circle class="wh-tire" r="${r}"/>` +
        `<path class="wh-spoke" d="M${-r + 3} 0H${r - 3}M0 ${-r + 3}V${r - 3}"/>` +
        `<circle class="wh-hub" r="2.2"/></g></g>`;

    const windowSVG = (x, y, w, h, k, rx = 6) =>
        `<g class="tr-win" style="--w:${k}">` +
        `<rect class="w-halo" x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="${rx + 2}"/>` +
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#g-glass-off)"/>` +
        `<rect class="w-glow" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#g-glass-on)"/>` +
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="url(#g-trim)" stroke-width="1.4"/>` +
        `</g>`;

    function carSVG(i) {
        const lines = breakLines(TRAIN.CARS[i]);
        const wins = [20, 62, 104, 146].map((x, k) => windowSVG(x, 35, 34, 14, k, 4)).join('');
        const wheels = [38, 66, 134, 162].map((x) => wheel(x, 152, 11)).join('');
        const text = `<text class="car-txt" text-anchor="middle" data-lines="${lines.length}">` +
            lines.map((ln) => `<tspan x="100">${esc(ln)}</tspan>`).join('') + '</text>';
        return `<svg class="tr-svg" viewBox="0 0 200 ${CAR_H}" aria-hidden="true" focusable="false">` +
            '<rect x="0" y="124" width="10" height="6" rx="2" fill="url(#g-metal)"/>' +
            '<rect x="190" y="124" width="10" height="6" rx="2" fill="url(#g-metal)"/>' +
            '<rect class="c-dark" x="12" y="132" width="176" height="8" rx="2"/>' +
            `<rect x="8" y="22" width="184" height="112" rx="10" fill="url(#g-body-${i})"/>` +
            '<path d="M8 30Q8 16 28 16H172Q192 16 192 30V33H8Z" fill="url(#g-roof)"/>' +
            wins +
            '<rect x="8" y="52" width="184" height="1.4" fill="url(#g-trim)" opacity=".5"/>' +
            '<g class="car-plate"><rect class="pl-bg" x="16" y="57" width="168" height="66" rx="8"/>' +
            '<rect class="pl-f1" x="16" y="57" width="168" height="66" rx="8"/>' +
            '<rect class="pl-f2" x="19.5" y="60.5" width="161" height="59" rx="5.5"/></g>' +
            '<rect x="8" y="127" width="184" height="5" fill="url(#g-gold)" opacity=".85"/>' +
            '<g class="car-stk"></g>' +
            `<g class="car-label">${text}</g>` +
            wheels + '</svg>';
    }


    function fitLabels() {
        cars.forEach((c) => {
            const t = c.el.querySelector('.car-txt');
            if (!t) return;
            const spans = Array.from(t.querySelectorAll('tspan'));
            const n = spans.length;
            let f = 30;
            t.setAttribute('font-size', f);
            let wMax = Math.max(...spans.map((s) => s.getComputedTextLength() || 0));
            if (wMax > LABEL_MAX_W) {
                f = Math.max(15, Math.floor(f * LABEL_MAX_W / wMax * 10) / 10);
                t.setAttribute('font-size', f);
            }
            const lh = f * 1.0;
            const cy = 90;
            spans.forEach((s, k) => {
                const y = n === 1 ? cy + f * 0.34 : cy + (k - 0.5) * lh + f * 0.34;
                s.setAttribute('y', y.toFixed(1));
            });
        });
    }


    function locoSVG() {
        return `<svg class="tr-svg" viewBox="0 0 286 ${CAR_H}" aria-hidden="true" focusable="false">` +
            '<g transform="translate(0 5.7) scale(1.1)">' +
            '<rect class="c-dark" x="8" y="108" width="244" height="8" rx="2"/>' +
            '<path class="c-stack" d="M196 50V30h-6l-4-10h26l-4 10h-6v20z"/>' +
            '<path d="M136 50Q136 32 150 32Q164 32 164 50Z" fill="url(#g-gold)"/>' +
            '<rect x="84" y="48" width="150" height="56" rx="24" fill="url(#g-loco)"/>' +
            '<rect x="112" y="48" width="5" height="56" fill="url(#g-gold)" opacity=".9"/>' +
            '<rect x="170" y="48" width="5" height="56" fill="url(#g-gold)" opacity=".9"/>' +
            '<rect x="84" y="84" width="150" height="3" fill="url(#g-trim)" opacity=".6"/>' +
            '<circle class="w-halo" cx="236" cy="62" r="17"/>' +
            '<circle cx="236" cy="62" r="7" fill="url(#g-glass-off)" stroke="url(#g-trim)" stroke-width="1.2"/>' +
            '<circle class="w-glow" cx="236" cy="62" r="7" fill="url(#g-glass-on)"/>' +
            '<rect x="8" y="24" width="76" height="88" rx="6" fill="url(#g-loco)"/>' +
            '<rect x="2" y="16" width="88" height="11" rx="5" fill="url(#g-roof)"/>' +
            windowSVG(22, 38, 40, 32, 0) +
            '<rect x="84" y="104" width="166" height="8" fill="url(#g-metal)"/>' +
            '<path d="M244 112L260 130H236z" fill="url(#g-metal)"/>' +
            '<path class="c-rod" d="M118 124H202"/>' +
            wheel(118, 124, 19) + wheel(160, 124, 19) + wheel(202, 124, 19) + wheel(238, 133, 10) + wheel(40, 130, 13) +
            '</g></svg>';
    }

    function place(el, x, y) {
        el.style.transform = `translate(${x}px, ${y}px)` + (el._s ? ` scale(${el._s})` : '');
        el._x = x;
        el._y = y;
    }

    const slotXY = (k) => ({ x: G.startX + (4 - k) * G.step, y: G.trainY });
    const homeX = (home) => (G.W - (4 * G.step + G.cw)) / 2 + home * G.step;

    function build() {
        loco = make('div', 'tr-loco');
        loco.innerHTML = locoSVG();
        world.appendChild(loco);

        for (let k = 0; k < CAR_COUNT; k++) {
            const s = make('div', 'tr-slot');
            world.appendChild(s);
            slotEls.push(s);
        }
        for (let k = 0; k < CAR_COUNT; k++) {
            const l = make('div', 'tr-link');
            l.innerHTML = '<i></i>';
            world.appendChild(l);
            linkEls.push(l);
        }
        for (let i = 0; i < CAR_COUNT; i++) {
            const el = make('div', 'tr-car');
            el.innerHTML = carSVG(i);
            el.tabIndex = 0;
            el.setAttribute('role', 'button');
            el.setAttribute('aria-label', `Вагон «${TRAIN.CARS[i]}»`);
            world.appendChild(el);
            const car = { i, el, home: WAIT_ORDER.indexOf(i), inTrain: false, stickers: [], drag: null };
            cars.push(car);
            el.addEventListener('pointerdown', (e) => onDown(e, car));
            el.addEventListener('pointermove', (e) => onMove(e, car));
            el.addEventListener('pointerup', (e) => onUp(e, car));
            el.addEventListener('pointercancel', (e) => onUp(e, car, true));
            el.addEventListener('keydown', (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                Sfx.unlock();
                tapCar(car);
            });
        }
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLabels);
        fitLabels();
    }

    function layout() {
        const W = stage.clientWidth;
        const H = stage.clientHeight;
        if (!W || !H) return;
        const total = 5 * STEP + LOCO_W;
        const cw = clamp(Math.min((W - 2) / total, H / 2.6, 176), 34, 176);
        const ch = cw * CAR_H / 200;
        G.W = W; G.H = H; G.cw = cw; G.ch = ch; G.step = cw * STEP;
        G.startX = (W - total * cw) / 2;
        G.locoX = G.startX + 5 * G.step;
        G.trainY = Math.max(4, (H - ch * 2.9) / 2);
        G.waitY = G.trainY + ch * 1.9;
        G.railY = G.trainY + ch * (163 / CAR_H);
        world.style.setProperty('--cw', cw + 'px');
        dock.style.top = G.waitY + 'px';
        dock.style.height = ch + 'px';

        place(loco, G.locoX, G.trainY);
        slotEls.forEach((s, k) => { const p = slotXY(k); place(s, p.x, p.y); });
        reflow();

        if (!state.left) Sky.setRail(stage.getBoundingClientRect().top + G.railY);
        if (state.phase === 'cinema') sizeFrame();
    }


    function reflow() {
        cars.forEach((c) => {
            if (c.el.classList.contains('is-drag')) return;
            c.el._s = 0;
            if (c.inTrain) {
                const p = slotXY(train.indexOf(c));
                place(c.el, p.x, p.y);
            } else {
                place(c.el, homeX(c.home), G.waitY);
            }
            c.el.classList.toggle('is-in', c.inTrain);
        });
        const lw = G.cw * 0.1;
        const lh = G.cw * 0.045;
        linkEls.forEach((l, k) => {
            place(l, slotXY(k).x + G.step + G.cw * 0.02 - lw / 2, G.trainY + G.ch * 0.745 - lh / 2);
            l.classList.toggle('is-on', k < train.length);
        });
        slotEls.forEach((s, k) => {
            s.classList.toggle('is-filled', k < train.length);
            s.classList.toggle('is-next', k === train.length);
        });
        updateConfirm();
    }

    function updateConfirm() {
        const full = train.length === CAR_COUNT && state.phase === 'assemble';
        if (full && !confirmBtn.classList.contains('is-visible')) confirmShownAt = performance.now();
        confirmBtn.classList.toggle('is-visible', full);
        confirmBtn.inert = !full;
        if (state.phase === 'assemble') {
            const key = full ? 'full' : 'assemble';
            if (key !== hintKey) {
                hintKey = key;
                setHead(TEXT[key][0], TEXT[key][1], TEXT[key][2]);
            }
        }
    }


    function firstInteraction() {
        Sfx.unlock();
        Horn.ensure();
        if (interacted) return;
        interacted = true;
        Music.onFirstInteraction();
    }

    function joinFx(car) {
        setTimeout(() => {
            const k = train.indexOf(car);
            if (k < 0 || state.phase !== 'assemble') return;
            Sfx.clunk();
            const r = linkEls[k].getBoundingClientRect();
            puff(r.left + r.width / 2, r.top, { n: 3, size: 20, rise: 44, dx: 6, life: 1800 });
        }, 820);
    }

    function tapCar(car) {
        if (state.phase !== 'assemble') return;
        firstInteraction();
        if (car.inTrain) return;
        train.push(car);
        car.inTrain = true;
        reflow();
        joinFx(car);
    }

    function onDown(e, car) {
        if (state.phase !== 'assemble' || (e.button !== undefined && e.button > 0)) return;
        const node = e.target.closest && e.target.closest('.stk');
        if (node) { startPlacedDrag(e, car, node); return; }
        firstInteraction();
        car.drag = { sx: e.clientX, sy: e.clientY, ox: car.el._x, oy: car.el._y, moved: false, was: car.inTrain };
        car.el.setPointerCapture(e.pointerId);
        e.preventDefault();
    }

    function onMove(e, car) {
        const d = car.drag;
        if (!d) return;
        const dx = e.clientX - d.sx;
        const dy = e.clientY - d.sy;
        if (!d.moved) {
            if (Math.hypot(dx, dy) < 7) return;
            d.moved = true;
            car.el.classList.add('is-drag');
            car.el._s = 1.08;
            if (car.inTrain) {
                train.splice(train.indexOf(car), 1);
                car.inTrain = false;
                reflow();
            }
        }
        place(car.el, d.ox + dx, d.oy + dy);
    }

    function onUp(e, car, cancelled) {
        const d = car.drag;
        if (!d) return;
        car.drag = null;
        try { car.el.releasePointerCapture(e.pointerId); } catch (err) { /* уже отпущен */ }
        car.el.classList.remove('is-drag');

        if (!d.moved) { if (!cancelled) tapCar(car); return; }

        const cx = car.el._x + G.cw / 2;
        const cy = car.el._y + G.ch / 2;
        const inBand = Math.abs(cy - (G.trainY + G.ch / 2)) < G.ch * 0.95 &&
            cx > G.startX - G.cw * 0.5 && cx < G.locoX + G.cw * 0.3;
        if (inBand && !cancelled) {
            const j = clamp(Math.floor((G.locoX - cx) / G.step), 0, train.length);
            train.splice(j, 0, car);
            car.inTrain = true;
            if (!d.was) joinFx(car);
        }
        reflow();
    }


    const deco = $('#tr-deco');
    const decoGrid = $('#tr-deco-grid');
    const decoSub = $('#tr-deco-sub');
    const STK_UNITS = 44;
    const BODY = { x0: 16, x1: 184, y0: 30, y1: 124 };
    const SPOTS = [[24, 42], [176, 42], [24, 114], [176, 114], [100, 114]];
    let uidSeq = 0;
    let sd = null;
    let ghost = null;
    let lastCar = null;

    function renderCarStickers(car, newUid) {
        const g = car.el.querySelector('.car-stk');
        g.innerHTML = car.stickers.map((s) =>
            `<g class="stk${s.uid === newUid ? ' stk--new' : ''}" data-uid="${s.uid}" ` +
            `transform="translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.r.toFixed(1)})">` +
            `<g class="stk__in"><circle class="stk__hit" r="${STK_UNITS * 0.62}"/>` +
            `<use href="#st-${s.id}" x="${-STK_UNITS / 2}" y="${-STK_UNITS / 2}" width="${STK_UNITS}" height="${STK_UNITS}"/></g></g>`
        ).join('');
    }

    const hasPoint = (r, x, y, pad = 0) => x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;

    function carAt(x, y) {
        let best = null, bd = Infinity;
        cars.forEach((c) => {
            const r = c.el.getBoundingClientRect();
            if (!hasPoint(r, x, y, 4)) return;
            const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
            if (d < bd) { bd = d; best = c; }
        });
        return best;
    }

    function setDropTarget(c) {
        cars.forEach((k) => k.el.classList.toggle('is-drop', k === c));
    }

    const ghostPoint = (cx, cy) => ({ x: cx, y: cy - (sd && sd.touch ? 40 : 0) });

    function makeGhost() {
        const size = clamp(STK_UNITS * G.cw / 200 * 1.7, 44, 84);
        ghost = make('div', 'tr-ghost');
        ghost.style.setProperty('--gs', size + 'px');
        ghost._size = size;
        ghost.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#st-${sd.id}"/></svg>`;
        document.body.appendChild(ghost);
    }

    function moveGhost(cx, cy) {
        if (!ghost) return;
        const p = ghostPoint(cx, cy);
        ghost.style.transform = `translate(${p.x - ghost._size / 2}px, ${p.y - ghost._size / 2}px) rotate(${sd.rot}deg)`;
        setDropTarget(carAt(p.x, p.y));
        deco.classList.toggle('is-over', sd.kind === 'placed' && hasPoint(deco.getBoundingClientRect(), cx, cy));
    }

    function dismissGhost() {
        if (!ghost) return;
        const g = ghost;
        ghost = null;
        g.classList.add('is-gone');
        setTimeout(() => g.remove(), 320);
    }

    function onDecoDown(e, id, btn) {
        if (state.phase !== 'assemble' || sd || (e.button !== undefined && e.button > 0)) return;
        firstInteraction();
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* не страшно */ }
        sd = { kind: 'menu', id, rot: rand(-10, 10), pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, touch: e.pointerType !== 'mouse', btn };
        e.preventDefault();
    }

    function startPlacedDrag(e, car, node) {
        if (sd) return;
        const st = car.stickers.find((s) => String(s.uid) === node.dataset.uid);
        if (!st) return;
        firstInteraction();
        try { car.el.setPointerCapture(e.pointerId); } catch (err) { /* не страшно */ }
        sd = { kind: 'placed', id: st.id, rot: st.r, pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, touch: e.pointerType !== 'mouse', car, st };
        e.preventDefault();
    }

    function liftSticker() {
        sd.moved = true;
        if (sd.kind === 'placed') {
            sd.car.stickers = sd.car.stickers.filter((s) => s !== sd.st);
            renderCarStickers(sd.car);
        }
        makeGhost();
        document.body.classList.add('is-decorating');
    }

    function sdMove(e) {
        if (!sd || e.pointerId !== sd.pid) return;
        if (!sd.moved) {
            if (Math.hypot(e.clientX - sd.sx, e.clientY - sd.sy) < 5) return;
            liftSticker();
        }
        moveGhost(e.clientX, e.clientY);
    }

    function dropOn(car, s, gp) {
        const r = car.el.getBoundingClientRect();
        const x = clamp((gp.x - r.left) / r.width * 200, BODY.x0, BODY.x1);
        let y = clamp((gp.y - r.top) / r.height * CAR_H, BODY.y0, BODY.y1);
        if (y > 48 && y < 110) y = y < 96 ? 36 : 122;
        if (car.stickers.length >= TRAIN.MAX_STICKERS) {
            Toast.show('На этом вагоне уже много украшений');
            if (s.kind === 'placed') restore(s); else dismissGhost();
            return;
        }
        const uid = ++uidSeq;
        car.stickers.push({ uid, id: s.id, x, y, r: s.rot });
        renderCarStickers(car, uid);
        lastCar = car;
        Sfx.tick();
        FX.burst(gp.x, gp.y, { count: 10, power: 0.35 });
        if (ghost) { ghost.remove(); ghost = null; }
    }

    function restore(s) {
        s.car.stickers.push(s.st);
        renderCarStickers(s.car);
        if (ghost) { ghost.remove(); ghost = null; }
    }

    function sdUp(e, cancelled) {
        if (!sd || e.pointerId !== sd.pid) return;
        const s = sd;
        sd = null;
        try { (s.btn || s.car.el).releasePointerCapture(s.pid); } catch (err) { /* уже отпущен */ }
        document.body.classList.remove('is-decorating');
        setDropTarget(null);
        deco.classList.remove('is-over');

        if (!s.moved) {
            if (s.kind === 'menu' && !cancelled) {
                s.btn.classList.remove('is-nudge');
                void s.btn.offsetWidth;
                s.btn.classList.add('is-nudge');
                decoSub.classList.remove('is-pulse');
                void decoSub.offsetWidth;
                decoSub.classList.add('is-pulse');
            }
            return;
        }
        const gp = ghostPoint(e.clientX, e.clientY);
        const target = cancelled ? null : carAt(gp.x, gp.y);
        const overMenu = !cancelled && hasPoint(deco.getBoundingClientRect(), e.clientX, e.clientY);
        if (target) dropOn(target, s, gp);
        else if (s.kind === 'placed' && !overMenu) restore(s);
        else { dismissGhost(); if (s.kind === 'placed') Sfx.tick(); }
    }


    function placeByKey(id) {
        if (state.phase !== 'assemble') return;
        firstInteraction();
        const car = lastCar || train[0] || cars[0];
        if (car.stickers.length >= TRAIN.MAX_STICKERS) { Toast.show('На этом вагоне уже много украшений'); return; }
        const sp = SPOTS[car.stickers.length % SPOTS.length];
        const uid = ++uidSeq;
        car.stickers.push({ uid, id, x: sp[0], y: sp[1], r: rand(-8, 8) });
        renderCarStickers(car, uid);
        lastCar = car;
        Sfx.tick();
    }

    function initDeco() {
        STICKERS.forEach((s) => {
            const b = make('button', 'tr-deco__item');
            b.type = 'button';
            b.title = s.label;
            b.setAttribute('role', 'listitem');
            b.setAttribute('aria-label', `${s.label}: перетащи на вагон`);
            b.innerHTML = `<span class="tr-deco__art"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#st-${s.id}"/></svg></span>`;
            b.addEventListener('pointerdown', (e) => onDecoDown(e, s.id, b));
            b.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); placeByKey(s.id); }
            });
            decoGrid.appendChild(b);
        });
        window.addEventListener('pointermove', sdMove);
        window.addEventListener('pointerup', (e) => sdUp(e, false));
        window.addEventListener('pointercancel', (e) => sdUp(e, true));
    }


    function confirmAssembly() {
        if (state.phase !== 'assemble' || train.length !== CAR_COUNT) return;
        setPhase('ready');
        deco.inert = true;
        confirmBtn.classList.remove('is-visible');
        confirmBtn.inert = true;
        cars.forEach((c) => { c.el.classList.add('is-locked'); c.el.tabIndex = -1; });
        slotEls.forEach((s) => s.classList.add('is-filled'));

        loco.style.setProperty('--d', '0s');
        loco.classList.add('is-lit');
        train.forEach((c, k) => {
            c.el.style.setProperty('--d', (0.25 + k * 0.22) + 's');
            c.el.classList.add('is-lit');
        });
        world.classList.add('is-ready');

        Sfx.ping();
        Sfx.hiss(1.1, 0.06);
        const r = stage.getBoundingClientRect();
        FX.flash(r.left + r.width / 2, r.top + G.trainY + G.ch / 2);
        const sp = stackPos();
        puff(sp.x, sp.y, { n: 4, size: 28, rise: 90, dx: 14 });
        setHead(TEXT.ready[0], TEXT.ready[1], TEXT.ready[2]);

        setTimeout(() => {
            goBtn.inert = false;
            goBtn.classList.add('is-visible');
        }, 2200);
    }

    async function depart() {
        if (state.phase !== 'ready' || state.hornDone) return;
        state.hornDone = true;
        setPhase('depart');
        goBtn.classList.remove('is-visible');
        goBtn.inert = true;
        setHead('', null, null);

        Sfx.hiss(1.8, 0.12);
        const sp = stackPos();
        puff(sp.x, sp.y, { n: 6, size: 34, rise: 110, dx: 18, life: 2600 });
        Horn.play();
        await sleep(1300);

        world.classList.add('is-rolling');
        world.classList.add('is-leaving');
        world.style.transform = `translateX(${G.W - G.startX + 40}px)`;
        const steamTimer = setInterval(() => {
            const p = stackPos();
            puff(p.x, p.y, { n: 2, size: 28 * Math.max(0.6, p.k * 3), rise: 80, dx: -16, life: 2000 });
        }, 260);

        await sleep(7800);
        clearInterval(steamTimer);
        state.left = true;
        head.classList.add('is-away');
        Sky.setSpeed(1);
        Sky.setRail(window.innerHeight * 0.88, 2800);
        await sleep(TRAIN.TIMING.afterLeave);
        showCinema();
    }

    const cinema = $('#tr-cinema');
    const frame = $('#v-frame');
    const video = $('#vid');
    const cover = $('#v-cover');
    const nextBtn = $('#v-next');
    const vPlay = $('#v-play');
    const vSeek = $('#v-seek');
    const vCur = $('#v-cur');
    const vDur = $('#v-dur');
    const vVol = $('#v-vol');
    let seekingV = false;
    let idleTimer = 0;

    const fmtV = (s) => {
        if (!isFinite(s) || s < 0) s = 0;
        return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    };
    const fillV = (input) => {
        const p = (input.value - input.min) / (input.max - input.min) * 100;
        input.style.setProperty('--fill', p + '%');
    };

    function sizeFrame() {
        const foot = 70;
        const w = cinema.clientWidth;
        const h = cinema.clientHeight - foot;
        if (w <= 0 || h <= 0) return;
        const fw = Math.min(w, h * 16 / 9, 1100);
        frame.style.width = fw + 'px';
        frame.style.height = (fw * 9 / 16) + 'px';
    }

    function showNext() {
        nextBtn.inert = false;
        nextBtn.classList.add('is-visible');
    }

    function wakeControls() {
        frame.classList.remove('is-idle');
        clearTimeout(idleTimer);
        if (!video.paused) idleTimer = setTimeout(() => frame.classList.add('is-idle'), 2600);
    }

    function startVideo() {
        cover.classList.add('is-hidden');
        const p = video.play();
        if (p && p.catch) p.catch(() => { cover.classList.remove('is-hidden'); });
    }

    function initVideo() {
        const V = TRAIN.VIDEO;
        $('#v-cover-title').textContent = V.title;
        const im = new Image();
        im.onload = () => { $('#v-cover-art').style.backgroundImage = `url("${V.cover}")`; cover.classList.add('has-img'); };
        im.src = V.cover;

        video.src = V.src;
        vVol.value = 80;
        fillV(vVol); fillV(vSeek);
        video.volume = 0.8;

        $('#v-cover-play').addEventListener('click', startVideo);
        vPlay.addEventListener('click', () => { if (video.paused) startVideo(); else video.pause(); });
        $('#v-replay').addEventListener('click', () => { video.currentTime = 0; startVideo(); });
        $('#v-full').addEventListener('click', () => {
            const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
            if (fsEl) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
            const req = frame.requestFullscreen || frame.webkitRequestFullscreen;
            if (req) req.call(frame);
            else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
        });

        video.addEventListener('loadedmetadata', () => { vDur.textContent = fmtV(video.duration); });
        video.addEventListener('timeupdate', () => {
            if (seekingV || !video.duration) return;
            vSeek.value = video.currentTime / video.duration * 1000;
            fillV(vSeek);
            vCur.textContent = fmtV(video.currentTime);
        });
        video.addEventListener('play', () => {
            frame.classList.add('is-playing');
            vPlay.setAttribute('aria-label', 'Пауза');
            Music.videoStarted();
            wakeControls();
        });
        video.addEventListener('pause', () => {
            frame.classList.remove('is-playing');
            vPlay.setAttribute('aria-label', 'Играть');
            Music.videoStopped();
            wakeControls();
        });
        video.addEventListener('ended', () => { frame.classList.remove('is-idle'); showNext(); });
        video.addEventListener('error', () => {
            Toast.show('Видео пока не добавлено: ' + V.src, 6000);
            showNext();
        });

        vSeek.addEventListener('input', () => {
            seekingV = true;
            fillV(vSeek);
            if (video.duration) vCur.textContent = fmtV(vSeek.value / 1000 * video.duration);
        });
        vSeek.addEventListener('change', () => {
            if (video.duration) video.currentTime = vSeek.value / 1000 * video.duration;
            seekingV = false;
        });
        vVol.addEventListener('input', () => { fillV(vVol); video.volume = vVol.value / 100; });

        frame.addEventListener('pointermove', wakeControls);
        nextBtn.addEventListener('click', () => leaveTo(TRAIN.NEXT_URL));
    }

    function showCinema() {
        setPhase('cinema');
        cinema.style.setProperty('--cin-b', Math.round(window.innerHeight * 0.12 + 16) + 'px');
        cinema.inert = false;
        sizeFrame();
        cinema.classList.add('is-visible');
    }

    function initStarBursts() {
        page.addEventListener('pointerdown', (e) => {
            if (state.phase !== 'cinema') return;
            if (e.target.closest('button, input, a, .tr-vc, .tr-player')) return;
            FX.burst(e.clientX, e.clientY, { count: 16, power: 0.55 });
        });
    }


    async function leaveTo(url) {
        if (state.leaving) return;
        state.leaving = true;
        Bus.emit('page:leave', { url });
        video.pause();
        Music.fadeOutAndStop();
        veil.classList.add('is-on', 'is-page');
        await sleep(cssTime('--t-scene', 900));
        window.location.href = url;
    }

    function init() {
        build();
        initDeco();
        initVideo();
        initStarBursts();
        Sky.init();
        Music.init();

        setHead(TEXT.assemble[0], TEXT.assemble[1], TEXT.assemble[2], true);
        world.classList.add('is-init');
        layout();
        requestAnimationFrame(() => requestAnimationFrame(() => world.classList.remove('is-init')));
        if ('ResizeObserver' in window) new ResizeObserver(layout).observe(stage);
        window.addEventListener('resize', layout);


        confirmBtn.addEventListener('click', () => {
            if (performance.now() - confirmShownAt < 600) return;
            confirmAssembly();
        });
        goBtn.addEventListener('click', depart);


        window.addEventListener('pageshow', (e) => {
            if (e.persisted) {
                veil.classList.remove('is-on', 'is-page');
                state.leaving = false;
            }
        });


        requestAnimationFrame(() => requestAnimationFrame(() => {
            veil.classList.remove('is-on', 'is-page');
        }));


        setInterval(() => {
            if (document.hidden || state.phase === 'depart' || state.left) return;
            const p = stackPos();
            puff(p.x, p.y, { n: 1, size: 22 * Math.max(0.6, p.k * 3), rise: 50, dx: -6, life: 2800 });
        }, 2400);
    }

    init();
})();