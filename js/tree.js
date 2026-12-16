'use strict';

(() => {

    const TREE = {

        IMAGE: {
            useImage: false,
            src: 'assets/images/tree/tree.png',
        },

        LAYOUT: {
            fillHeight: 1,
        },

        MUSIC: {
            fileAdded: true,
            src: 'assets/music/Castlebeat-Christmastime.mp3',
            volume: 0.7,
            fadeInMs: 1200,
            fadeOutMs: 600,
            missingText: 'fileAdded: true в js/tree.js',
        },

        BELLS: {
            src: 'assets/music/christmas-bells.mp3',
            volume: 0.8,
            voices: 4,
        },

        COLLAGES: {
            useImages: true,
            dir: 'assets/images/collages/',
        },

        NEXT: {
            url: 'train.html',
            minOpened: 12,
            fallbackMs: 45000,
        },

        TIMING: {
            afterLastBulb: 450,
            rainbowLead: 1500,
            salutDelay: 600,
            litHold: 4200,
            ornamentStagger: 140,
        },
    };

    const GARLAND = { count: 10, vbW: 600, vbH: 110, x0: 36, x1: 564, y0: 14, yc: 96 };

    const STYLE_COLOR = {
        wine: '--color-wine',
        gold: '--color-gold',
        pearl: '--color-cream',
        plum: '--color-plum',
        cranberry: '--color-cranberry',
        frost: '--color-cream',
    };

    const ASSOCIATIONS = [
        { id: 'smell', label: 'Запах', file: 'smell.png', x: 300, y: 160, style: 'wine', text: 'Холодный кедр, мандариновая цедра и гвоздика, шлейф корицы и дым ладана.' },
        { id: 'accessory', label: 'Аксессуар', file: 'accessory.png', x: 252, y: 296, style: 'gold', text: 'Двойная брошь-цепь для воротника рубашки (Collar chain)..' },
        { id: 'sound', label: 'Звук', file: 'sound.png', x: 348, y: 296, style: 'pearl', text: 'Звон льда в бокалах и шипение шампанского.' },
        { id: 'movie', label: 'Фильм', file: 'movie.png', x: 180, y: 508, style: 'plum', text: 'Сторожка (The Lodge, 2019).' },
        { id: 'attribute', label: 'Атрибут', file: 'attribute.png', x: 262, y: 462, style: 'cranberry', text: 'Светильник-фонарь со снегом' },
        { id: 'song', label: 'Песня', file: 'song.png', x: 342, y: 462, style: 'frost', text: 'Christmastime — CASTLEBEAT (она на фоне)', long: true },
        { id: 'game', label: 'Игра', file: 'game.png', x: 420, y: 508, style: 'gold', text: 'Silent Hill: Shattered Memories.' },
        { id: 'activity', label: 'Занятие', file: 'activity.png', x: 300, y: 566, style: 'wine', text: 'Фотографировать моменты Рождества.' },
        { id: 'alcohol', label: 'Алкоголь', file: 'alcohol.png', x: 140, y: 704, style: 'pearl', text: 'Feuerzangenbowle — горячее немецкое вино с пряностями.' },
        { id: 'dessert', label: 'Десерт', file: 'dessert.png', x: 240, y: 722, style: 'cranberry', text: 'Запечённая Аляска (Baked Alaska)', long: true },
        { id: 'tradition', label: 'Традиция', file: 'tradition.png', x: 360, y: 722, style: 'plum', text: 'Зажигать бенгальские огни ровно в полночь' },
        { id: 'weather', label: 'Погода', file: 'weather.png', x: 460, y: 704, style: 'wine', text: 'Ночной снегопад в тумане.' },
    ];
    const ASSOC_BY_ID = Object.fromEntries(ASSOCIATIONS.map((a) => [a.id, a]));


    const EDIT = new URLSearchParams(window.location.search).has('edit');

    const page = $('#tree-page');
    const wrap = $('#tree-wrap');
    const tree = $('#tree');
    const treeArt = $('#tree-art');
    const garland = $('#garland');
    const bulbsBox = $('#bulbs');
    const ornsBox = $('#orns');
    const layer = $('#collage-layer');
    const veil = $('#veil');
    const row = $('#tree-row');
    const nextWrap = $('#next-wrap');
    const nextBtn = $('#next-btn');
    const progressN = $('#progress-n');

    const state = {
        bulbsOn: 0,
        lit: false,
        leaving: false,
        nextShown: false,
    };
    const bulbEls = [];
    const ornEls = {};
    const ornList = [];
    const collages = {};
    const opened = new Set();
    let openId = null;

    const make = (tag, cls) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        return e;
    };
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const pctX = (x) => (x / 600 * 100) + '%';
    const pctY = (y) => (y / 800 * 100) + '%';


    let lastTreeW = 0;
    function fitTree() {
        const fill = clamp(TREE.LAYOUT.fillHeight, 0.5, 1);
        const w = Math.max(200, Math.min(wrap.clientWidth, wrap.clientHeight * fill * 0.75));
        if (Math.abs(w - lastTreeW) > 0.5) {
            lastTreeW = w;
            page.style.setProperty('--tree-w', w + 'px');
        }
        layoutOpen();
    }


    function initTreeArt() {
        const I = TREE.IMAGE;
        if (!I.useImage) return;
        const img = new Image();
        img.className = 'tree__img';
        img.alt = '';
        img.draggable = false;
        img.onload = () => {
            treeArt.insertBefore(img, treeArt.firstChild);
            treeArt.classList.add('has-image');
        };
        img.onerror = () => { /* файла нет — остаётся заглушка */ };
        img.src = I.src;
    }


    function wireY(x) {
        const t = x / GARLAND.vbW;
        return GARLAND.y0 * ((1 - t) * (1 - t) + t * t) + 2 * GARLAND.yc * t * (1 - t);
    }

    function buildBulbs() {
        const G = GARLAND;
        for (let i = 0; i < G.count; i++) {
            const x = G.x0 + i * (G.x1 - G.x0) / (G.count - 1);
            const y = wireY(x);

            const btn = make('button', 'bulb');
            btn.type = 'button';
            btn.style.left = (x / G.vbW * 100) + '%';
            btn.style.top = (y / G.vbH * 100) + '%';
            btn.style.setProperty('--n', i);
            btn.setAttribute('aria-label', `Лампочка ${i + 1} из ${G.count}`);
            btn.setAttribute('aria-pressed', 'false');
            btn.innerHTML =
                '<span class="bulb__glow bulb__glow--warm"></span>' +
                '<span class="bulb__glow bulb__glow--rb"></span>' +
                '<span class="bulb__body"><span class="bulb__cap"></span><span class="bulb__glass"></span></span>';
            btn.addEventListener('click', () => onBulb(btn));
            bulbsBox.appendChild(btn);
            bulbEls.push(btn);
        }
    }

    function onBulb(btn) {
        Bells.ring();

        Player.onFirstBulb();

        if (state.lit || btn.classList.contains('is-on')) return;
        btn.classList.add('is-on');
        btn.setAttribute('aria-pressed', 'true');
        state.bulbsOn += 1;
        garland.style.setProperty('--lit', state.bulbsOn / GARLAND.count);

        const r = btn.getBoundingClientRect();
        FX.burst(r.left + r.width / 2, r.top + r.height * 0.5, { count: 10, power: 0.3 });
        Bus.emit('tree:bulb', { count: state.bulbsOn });

        if (state.bulbsOn === GARLAND.count) litSequence();
    }

    async function litSequence() {
        state.lit = true;
        await sleep(TREE.TIMING.afterLastBulb);

        garland.classList.add('is-rainbow');
        const g = garland.getBoundingClientRect();
        FX.flash(g.left + g.width / 2, g.top + g.height * 0.4);
        Bus.emit('tree:garland');

        await sleep(TREE.TIMING.rainbowLead);

        document.body.classList.add('is-lit');
        document.body.dataset.phase = 'lit';
        Bus.emit('tree:lit');

        await sleep(TREE.TIMING.salutDelay);
        salute();

        await sleep(TREE.TIMING.litHold);
        await showAssociations();
    }

    function salute() {
        FX.shower(3600);
        [[.18, .36, 0], [.82, .32, 450], [.5, .28, 900], [.3, .5, 1500], [.72, .48, 1900]]
            .forEach(([fx, fy, delay]) => {
                setTimeout(() => FX.rocket(window.innerWidth * fx, window.innerHeight * fy, { power: 0.9 }), delay);
            });
    }

    function buildOrnaments() {
        ASSOCIATIONS.forEach((a, i) => {
            const btn = make('button', 'orn' + (a.long ? ' orn--long' : ''));
            btn.type = 'button';
            btn.dataset.id = a.id;
            btn.dataset.style = a.style;
            btn.style.left = pctX(a.x);
            btn.style.top = pctY(a.y);
            btn.style.setProperty('--n', i);
            btn.setAttribute('aria-label', `${a.label}: открыть коллаж`);
            btn.setAttribute('aria-expanded', 'false');
            btn.innerHTML =
                '<span class="orn__swing">' +
                '<span class="orn__thread"></span>' +
                '<span class="orn__ring"></span>' +
                '<span class="orn__cap"></span>' +
                '<span class="orn__ball"><i class="orn__refl"></i><i class="orn__arc"></i><i class="orn__spec"></i></span>' +
                '<span class="orn__label"></span>' +
                '</span>';
            btn.querySelector('.orn__label').textContent = a.label;
            btn.addEventListener('click', () => {
                if (EDIT) return;
                toggleCollage(a.id);
            });
            ornsBox.appendChild(btn);
            ornEls[a.id] = { el: btn, ball: btn.querySelector('.orn__ball') };
            ornList.push(btn);
        });
    }

    async function showAssociations() {
        document.body.dataset.phase = 'assoc';
        Bus.emit('tree:assoc');

        const first = 0.5;
        const step = TREE.TIMING.ornamentStagger / 1000;
        ornList.forEach((el, i) => {
            const delay = first + i * step;
            el.style.setProperty('--d', delay + 's');
            el.classList.add('is-shown');
            setTimeout(() => el.classList.add('is-settled'), (delay + 1) * 1000);
        });

        setTimeout(maybeShowNext, TREE.NEXT.fallbackMs);
    }


    function buildCollages() {
        ASSOCIATIONS.forEach((a, i) => {
            const el = make('div', 'collage');
            el.dataset.id = a.id;
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-label', a.label);
            el.style.setProperty('--oc', `var(${STYLE_COLOR[a.style] || '--color-gold'})`);

            const bg = make('div', 'collage__bg');
            const inner = make('div', 'collage__inner');

            const close = make('button', 'collage__close');
            close.type = 'button';
            close.setAttribute('aria-label', 'Свернуть коллаж');
            close.innerHTML = '<span></span><span></span>';

            const fig = make('figure', 'collage__figure');

            const text = make('div', 'collage__text');
            const h = make('h3', 'collage__title');
            h.textContent = a.label;
            const p = make('p', 'collage__caption');
            if (a.text) {
                p.textContent = a.text;
            } else {
                p.textContent = 'Здесь появится твой текст';
                p.classList.add('is-empty');
            }
            text.append(h, p);

            inner.append(close, fig, text);
            el.append(bg, inner);
            el.addEventListener('click', () => closeCollage(a.id));   // нажатие на коллаж сворачивает его
            layer.appendChild(el);

            collages[a.id] = { el, fig, a, index: i, filled: false, timer: 0 };
        });
    }

    function fillFigure(c) {
        if (c.filled) return;
        c.filled = true;

        const showPlaceholder = () => {
            c.fig.textContent = '';
            const ph = make('div', 'collage__ph');
            const n = make('span', 'collage__ph-num');
            n.textContent = String(c.index + 1).padStart(2, '0');
            const note = make('span', 'collage__ph-note');
            note.textContent = 'Здесь будет твой коллаж';
            ph.append(n, note);
            c.fig.appendChild(ph);
        };

        if (!TREE.COLLAGES.useImages) { showPlaceholder(); return; }

        const img = new Image();
        img.alt = c.a.label;
        img.draggable = false;
        img.onerror = showPlaceholder;
        img.src = TREE.COLLAGES.dir + c.a.file;
        c.fig.appendChild(img);
    }

    const setRect = (el, r) => {
        el.style.left = r.left + 'px';
        el.style.top = r.top + 'px';
        el.style.width = r.width + 'px';
        el.style.height = r.height + 'px';
    };

    function targetRect(id) {
        const w = wrap.getBoundingClientRect();
        const t = tree.getBoundingClientRect();
        const pad = 12;
        const onLeft = ASSOC_BY_ID[id].x < 300;
        const fr0 = onLeft ? t.right + pad : w.left + pad;
        const fr1 = onLeft ? w.right - pad : t.left - pad;
        const free = fr1 - fr0;

        if (free >= 300) {
            const W = Math.min(free, 460);
            const H = Math.min(w.height - pad * 2, W * 1.3, 640);
            return { left: fr0 + (free - W) / 2, top: w.top + (w.height - H) / 2, width: W, height: H };
        }
        const W = Math.min(w.width - pad * 2, 520);
        const H = Math.min(w.height - pad * 2, W * 1.3, 640);
        return { left: w.left + (w.width - W) / 2, top: w.top + (w.height - H) / 2, width: W, height: H };
    }

    function toggleCollage(id) {
        if (openId === id) closeCollage(id);
        else openCollage(id);
    }

    function openCollage(id) {
        if (openId && openId !== id) closeCollage(openId);

        const c = collages[id];
        const o = ornEls[id];
        clearTimeout(c.timer);
        fillFigure(c);

        if (!c.el.classList.contains('is-active')) {
            c.el.style.transition = 'none';
            setRect(c.el, o.ball.getBoundingClientRect());
            c.el.classList.add('is-active');
            void c.el.offsetWidth;
            c.el.style.transition = '';
        }

        c.el.classList.remove('is-closing');
        o.el.classList.add('is-open');
        o.el.setAttribute('aria-expanded', 'true');
        c.el.classList.add('is-open');
        setRect(c.el, targetRect(id));
        tree.classList.add('has-open');

        openId = id;
        markOpened(id);
        Bus.emit('tree:open', { id });
    }

    function closeCollage(id) {
        const c = collages[id];
        const o = ornEls[id];
        if (!c || !c.el.classList.contains('is-active')) return;

        c.el.classList.remove('is-open');
        c.el.classList.add('is-closing');
        setRect(c.el, o.ball.getBoundingClientRect());
        o.el.setAttribute('aria-expanded', 'false');
        if (openId === id) {
            openId = null;
            tree.classList.remove('has-open');
        }

        clearTimeout(c.timer);
        c.timer = setTimeout(() => {
            c.el.classList.remove('is-active', 'is-closing');
            o.el.classList.remove('is-open');
        }, 820);
        Bus.emit('tree:close', { id });
    }


    function layoutOpen() {
        if (!openId) return;
        const c = collages[openId];
        c.el.style.transition = 'none';
        setRect(c.el, targetRect(openId));
        void c.el.offsetWidth;
        c.el.style.transition = '';
    }


    let assocStart = Infinity;
    Bus.on('tree:assoc', () => { assocStart = performance.now(); });

    function markOpened(id) {
        if (opened.has(id)) return;
        opened.add(id);
        ornEls[id].el.classList.add('is-seen');
        progressN.textContent = opened.size;
        maybeShowNext();
    }

    function maybeShowNext() {
        if (state.nextShown || document.body.dataset.phase !== 'assoc') return;
        const enough = opened.size >= TREE.NEXT.minOpened;
        const timeUp = !enough && performance.now() - assocStart >= TREE.NEXT.fallbackMs - 50;
        if (!enough && !timeUp) return;
        state.nextShown = true;
        nextWrap.inert = false;
        row.classList.add('has-next');
        Bus.emit('tree:next-ready');
    }

    async function leaveTo(url) {
        if (state.leaving) return;
        state.leaving = true;
        Bus.emit('page:leave', { url });

        if (openId) closeCollage(openId);
        Player.fadeOutAndStop();

        veil.classList.add('is-on', 'is-page');
        await sleep(cssTime('--t-scene', 900));
        window.location.href = url;
    }

    const Player = (() => {
        const M = TREE.MUSIC;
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
                    audio.volume = Math.max(0, Math.min(1, from + (to - from) * k));
                    if (k < 1) requestAnimationFrame(tick);
                    else resolve();
                };
                tick();
            });
        }

        function syncUI() {
            box.classList.toggle('is-playing', !!audio && !audio.paused);
            play.setAttribute('aria-label', audio && !audio.paused ? 'Пауза' : 'Играть');
        }


        function reveal() {
            if (revealed) return;
            revealed = true;
            box.inert = false;
            box.classList.add('is-visible');
            document.body.classList.add('has-player');
        }

        function toggle() {
            if (!audio) { Toast.show(M.missingText, 5000); return; }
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
            if (!audio || started || userPaused) return;
            started = true;
            audio.volume = 0;
            audio.play().then(() => ramp(targetVolume(), M.fadeInMs)).catch(() => { started = false; });
        }


        function onFirstBulb() {
            reveal();
            startMusic();
        }

        function fadeOutAndStop() {
            if (!audio || audio.paused) return Promise.resolve();
            return ramp(0, M.fadeOutMs).then(() => audio.pause());
        }

        function init() {
            vol.value = Math.round(M.volume * 100);
            setFill(vol);
            setFill(seek);

            if (M.fileAdded) {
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
            } else {
                box.classList.add('is-empty');
                seek.disabled = true;
            }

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

        return { init, onFirstBulb, fadeOutAndStop };
    })();


    const Bells = (() => {
        const B = TREE.BELLS;
        const pool = [];
        let next = 0;
        let failed = false;
        let warned = false;

        function onError() {
            failed = true;
            if (warned) return;
            warned = true;
            Toast.show('Не найден звук колокольчиков. Проверь путь: ' + B.src, 5000);
        }

        function init() {
            for (let i = 0; i < B.voices; i++) {
                const a = new Audio();
                a.preload = 'auto';
                a.volume = B.volume;
                a.addEventListener('error', onError);
                a.src = B.src;
                pool.push(a);
            }
        }

        function ring() {
            if (failed || !pool.length) return;
            const a = pool[next];
            next = (next + 1) % pool.length;
            try { a.currentTime = 0; } catch (e) { /* ничего страшного */ }
            const p = a.play();
            if (p && p.catch) p.catch(() => { /* браузер не разрешил — молча пропускаем */ });
        }

        return { init, ring };
    })();


    function startEditMode() {
        document.body.classList.add('is-lit', 'is-edit');
        document.body.dataset.phase = 'assoc';
        garland.classList.add('is-rainbow');
        garland.style.setProperty('--lit', 1);
        bulbEls.forEach((b) => b.classList.add('is-on'));
        ornList.forEach((el) => el.classList.add('is-shown', 'is-settled'));

        const panel = make('div', 'edit-panel');
        panel.innerHTML =
            '<p class="edit-panel__title">Режим расстановки игрушек</p>' +
            '<p class="edit-panel__hint">Перетаскивай игрушки. Когда всё готово, нажми «Скопировать» и пришли текст мне.</p>' +
            '<textarea class="edit-panel__out" rows="8" readonly></textarea>' +
            '<div class="edit-panel__btns">' +
            '<button type="button" class="edit-panel__btn" data-act="copy">Скопировать</button>' +
            '<button type="button" class="edit-panel__btn" data-act="min">Свернуть</button>' +
            '</div>';
        document.body.appendChild(panel);
        const out = $('.edit-panel__out', panel);

        const render = () => {
            out.value = ASSOCIATIONS.map((a) => `${a.id}: x ${a.x}, y ${a.y}`).join('\n');
        };
        render();

        panel.addEventListener('click', async (e) => {
            const act = e.target.dataset && e.target.dataset.act;
            if (act === 'min') {
                panel.classList.toggle('is-min');
                e.target.textContent = panel.classList.contains('is-min') ? 'Развернуть' : 'Свернуть';
            } else if (act === 'copy') {
                try {
                    await navigator.clipboard.writeText(out.value);
                } catch (err) {
                    out.select();
                    document.execCommand('copy');
                }
                Toast.show('Координаты скопированы');
            }
        });

        ASSOCIATIONS.forEach((a) => {
            const { el, ball } = ornEls[a.id];
            let dragging = false;
            let dx = 0, dy = 0;

            el.addEventListener('pointerdown', (e) => {
                dragging = true;
                el.setPointerCapture(e.pointerId);
                const r = ball.getBoundingClientRect();
                dx = e.clientX - (r.left + r.width / 2);
                dy = e.clientY - (r.top + r.height / 2);
                el.classList.add('is-dragging');
                e.preventDefault();
            });
            el.addEventListener('pointermove', (e) => {
                if (!dragging) return;
                const t = tree.getBoundingClientRect();
                a.x = Math.round(clamp((e.clientX - dx - t.left) / t.width * 600, 0, 600));
                a.y = Math.round(clamp((e.clientY - dy - t.top) / t.height * 800, 0, 800));
                el.style.left = pctX(a.x);
                el.style.top = pctY(a.y);
                render();
            });
            const end = () => { dragging = false; el.classList.remove('is-dragging'); };
            el.addEventListener('pointerup', end);
            el.addEventListener('pointercancel', end);
        });
    }

    function init() {
        initTreeArt();
        buildBulbs();
        buildOrnaments();
        buildCollages();

        fitTree();
        if ('ResizeObserver' in window) new ResizeObserver(fitTree).observe(wrap);
        window.addEventListener('resize', fitTree);
        page.addEventListener('scroll', layoutOpen, { passive: true });

        Bells.init();
        Player.init();

        nextBtn.addEventListener('click', () => leaveTo(TREE.NEXT.url));

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && openId) closeCollage(openId);
        });

        window.addEventListener('pageshow', (e) => {
            if (e.persisted) {
                veil.classList.remove('is-on', 'is-page');
                state.leaving = false;
            }
        });

        if (EDIT) startEditMode();


        requestAnimationFrame(() => requestAnimationFrame(() => {
            veil.classList.remove('is-on', 'is-page');
        }));
    }

    init();
})();
