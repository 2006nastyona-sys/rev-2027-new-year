'use strict';

(() => {

    const LETTER = {
        MUSIC: {
            src: 'assets/music/white-winter-hymnal.mp3',
            volume: 0.7,
            fadeInMs: 1800,
            fadeOutMs: 600,
        },
        NEXT: { url: 'final.html' },

        COOKIES: [
            'В этом году случайности будут играть на твоей стороне. Ты поймешь, что жизнь умеет приятно удивлять.',
            'Всё, во что ты вкладываешь душу, обязательно принесёт свои плоды. Твои старания приведут тебя туда, где ты мечтаешь оказаться.',
            'Твои решения будут вести тебя к самому лучшему. Смелые идеи окажутся началом чего-то большого.',
        ],

        CHECKLIST: [
            'Погладить кошечек',
            'Погулять под снегопадом',
            'Выпить какао (с зефирками, если любишь)',
            'Загадать желание',
            'Съесть шоколадку',
            'Сохранить приятный момент на фотографии',
            'Слепить снежок',
            'Посмотреть новогодний фильм',
            'Встретить рассвет',
            'Написать мне «я люблю тебя»',
        ],
    };

    const NS = 'http://www.w3.org/2000/svg';
    const lp = $('#lp');
    const veil = $('#veil');
    const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));


    async function show(el, scroll = true) {
        el.hidden = false;
        await nextFrame();
        el.classList.add('is-in');
        if (scroll) el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
    async function hide(el, ms = 800) {
        el.classList.remove('is-in');
        await sleep(ms);
        el.hidden = true;
    }


    const Player = (() => {
        const M = LETTER.MUSIC;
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
                    audio.volume = Math.max(0, Math.min(1, from + (to - from) * k));
                    k < 1 ? requestAnimationFrame(tick) : res();
                })();
            });
        }


        function unlock() {
            if (broken) return;
            audio.volume = 0;
            audio.play().catch(() => { });
        }

        function reveal() {
            box.inert = false;
            box.classList.add('is-visible');
            document.body.classList.add('has-player');
            if (!broken && !userPaused) {
                audio.play().then(() => ramp(target(), M.fadeInMs)).catch(() => { });
            }
        }
        function toggle() {
            if (broken) { Toast.show('Не найден файл музыки: ' + M.src, 5000); return; }
            if (audio.paused) {
                userPaused = false;
                audio.volume = 0;
                audio.play().then(() => ramp(target(), 800)).catch(() => Toast.show('Браузер не дал включить музыку. Нажми ещё раз.'));
            } else {
                userPaused = true; rampId++; audio.pause();
            }
        }
        function fadeOutAndStop() {
            if (audio.paused) return Promise.resolve();
            return ramp(0, M.fadeOutMs).then(() => audio.pause());
        }

        audio.loop = true;
        audio.preload = 'metadata';
        audio.addEventListener('loadedmetadata', () => { dur.textContent = fmt(audio.duration); });
        audio.addEventListener('timeupdate', () => {
            if (seeking || !isFinite(audio.duration) || !audio.duration) return;
            seek.value = audio.currentTime / audio.duration * 1000;
            fill(seek);
            cur.textContent = fmt(audio.currentTime);
        });
        audio.addEventListener('play', sync);
        audio.addEventListener('pause', sync);
        audio.addEventListener('error', () => {
            broken = true;
            box.classList.add('is-empty');
            Toast.show('Не удалось загрузить музыку. Проверь путь: ' + M.src, 5000);
            sync();
        });
        audio.src = M.src;

        vol.value = Math.round(M.volume * 100);
        fill(vol); fill(seek);
        play.addEventListener('click', toggle);
        seek.addEventListener('input', () => { seeking = true; fill(seek); if (isFinite(audio.duration)) cur.textContent = fmt(seek.value / 1000 * audio.duration); });
        seek.addEventListener('change', () => { if (isFinite(audio.duration)) audio.currentTime = seek.value / 1000 * audio.duration; seeking = false; });
        vol.addEventListener('input', () => { fill(vol); rampId++; audio.volume = target(); });
        sync();

        return { unlock, reveal, fadeOutAndStop };
    })();

    const champ = $('#champ');
    const bottle = $('#bottle');
    let poured = false;

    function makeBubbles(liquid) {
        for (let i = 0; i < 16; i++) {
            const y = 414 + Math.random() * 100;
            const c = document.createElementNS(NS, 'circle');
            c.setAttribute('class', 'bub');
            c.setAttribute('cx', (269 + Math.random() * 32).toFixed(1));
            c.setAttribute('cy', y.toFixed(1));
            c.setAttribute('r', (0.8 + Math.random() * 1.6).toFixed(1));
            c.style.setProperty('--rise', (y - 406).toFixed(0) + 'px');
            c.style.animationDuration = (2.2 + Math.random() * 2.4).toFixed(2) + 's';
            c.style.animationDelay = (-Math.random() * 4).toFixed(2) + 's';
            liquid.appendChild(c);
        }
    }
    makeBubbles($('#liquid'));

    (function sideGlass() {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '244 270 82 212');
        svg.innerHTML =
            '<ellipse cx="285" cy="468" rx="42" ry="6" fill="url(#gShadow)"/>' +
            '<g clip-path="url(#bowl)"><g transform="translate(0,-90)">' +
            '<use href="#liquidBody"/><g class="sb"></g></g></g>' +
            '<use href="#glassBody"/>';
        $('#sglass').appendChild(svg);
        makeBubbles($('.sb', svg));
    })();

    const REST = { x: 98, y: 320 }, PP = { x: 152.6, y: 173.6 }, HOLD = 150;
    const csvg = champ.querySelector('svg');
    const stream = $('#stream'), liquid = $('#liquid');
    let cur = { x: REST.x, y: REST.y, a: 0 }, tgt = { ...cur }, off = { x: 0, y: 0 };
    let grab = false, done = false, fillP = 0, raf = 0, last = 0;
    liquid.style.transition = 'none';

    const cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const svgPt = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(csvg.getScreenCTM().inverse()); return { x: p.x, y: p.y }; };
    const aim = (p) => { const t = cl(1 - (Math.hypot(p.x - PP.x, p.y - PP.y) - 30) / 200, 0, 1); return 118 * t * t * (3 - 2 * t); };
    function setTarget(p) { p = { x: cl(p.x, -10, 410), y: cl(p.y, 70, 500) }; tgt = { x: p.x, y: p.y, a: aim(p) }; kick(); }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    function frame(now) {
        raf = 0;
        const dt = Math.min(50, now - last); last = now;
        const k = Math.min(1, dt / 60);
        cur.x += (tgt.x - cur.x) * k; cur.y += (tgt.y - cur.y) * k; cur.a += (tgt.a - cur.a) * k;
        const r = cur.a * Math.PI / 180, tx = cur.x + HOLD * Math.sin(r), ty = cur.y - HOLD * Math.cos(r);   // (tx,ty) — горлышко
        bottle.style.transform = `translate(${tx}px,${ty}px) rotate(${cur.a}deg)`;

        const pouring = !done && cur.a > 92 && Math.abs(tx - 285) < 16 && ty > 200 && ty < 288;   // горлышко над чашей
        if (pouring) fillP = Math.min(1, fillP + dt / 4800);
        liquid.style.transform = `translateY(${-90 * fillP}px)`;
        if (pouring) {
            stream.setAttribute('x', (tx - 1.4).toFixed(1));
            stream.setAttribute('y', (ty + 2).toFixed(1));
            stream.setAttribute('height', Math.max(4, 402 - 90 * fillP - ty).toFixed(1));   // струя до поверхности
            stream.style.opacity = 1;
            champ.classList.add('is-fill');
        } else stream.style.opacity = 0;

        if (pouring && fillP >= 1) { finish(); return; }
        if (pouring || grab || Math.abs(tgt.x - cur.x) + Math.abs(tgt.y - cur.y) + Math.abs(tgt.a - cur.a) > 0.15) raf = requestAnimationFrame(frame);
    }

    function startGrab() {
        Player.unlock();
        champ.classList.remove('is-idle');
        $('#champ-hint').classList.add('is-off');
        bottle.style.transition = 'none';
    }
    bottle.addEventListener('pointerdown', (e) => {
        if (done || grab) return;
        grab = true; startGrab();
        bottle.setPointerCapture(e.pointerId);
        const p = svgPt(e); off = { x: p.x - cur.x, y: p.y - cur.y };
        e.preventDefault();
    });
    bottle.addEventListener('pointermove', (e) => { if (grab) { const p = svgPt(e); setTarget({ x: p.x - off.x, y: p.y - off.y }); } });
    const drop = () => { if (!grab) return; grab = false; if (!done) setTarget(REST); };
    bottle.addEventListener('pointerup', drop);
    bottle.addEventListener('pointercancel', drop);
    bottle.addEventListener('keydown', (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !done) { e.preventDefault(); startGrab(); setTarget(PP); }
    });

    async function finish() {
        done = true; grab = false;
        stream.style.opacity = 0;
        bottle.style.transition = '';
        void bottle.getBoundingClientRect();
        bottle.style.transform = '';
        champ.classList.add('is-away');
        Player.reveal();
        Bus.emit('champagne:poured');
        await sleep(1500);
        const g2 = $('#glass').getBoundingClientRect();
        FX.flash(g2.left + g2.width / 2, g2.top + g2.height * 0.35);
        FX.burst(g2.left + g2.width / 2, g2.top + g2.height * 0.3, { count: 50, power: 0.7 });
        await sleep(1400);
        await hide($('#s-champ'), 1000);
        lp.scrollTop = 0;
        show($('#s-letter'), false);
    }


    const env = $('#env');
    const paper = $('#paper');
    const scroller = $('#paper-scroll');
    let continueShown = false;

    function showContinue() {
        if (continueShown) return;
        continueShown = true;
        show($('#letter-next'), true);
    }

    env.addEventListener('click', async () => {
        if (env.classList.contains('is-open')) return;
        env.classList.add('is-open');
        $('#env-hint').classList.add('is-off');
        await sleep(900);
        const s = $('.ev__seal').getBoundingClientRect();
        FX.burst(s.left + s.width / 2, s.top + s.height / 2, { count: 24, power: 0.45 });
        await sleep(1700);
        env.classList.add('is-out');
        await sleep(600);
        show(paper, false);
        env.classList.add('is-gone');
        await sleep(1100);
        env.hidden = true;
        $('#env-hint').hidden = true;
        paper.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });

        const atEnd = () => scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 24;
        scroller.addEventListener('scroll', () => { if (atEnd()) showContinue(); }, { passive: true });
        if (scroller.scrollHeight <= scroller.clientHeight + 4) setTimeout(showContinue, 1800);
        setTimeout(showContinue, 30000);
    });

    $('#letter-btn').addEventListener('click', async () => {
        $('#letter-btn').disabled = true;
        hide($('#letter-next'), 600);
        buildCookies();
        await show($('#s-cookies'));
        $$('.ck').forEach((c) => c.classList.add('is-in'));
    });

    let cookiesOpened = 0;
    let cookiesBuilt = false;

    function buildCookies() {
        if (cookiesBuilt) return;
        cookiesBuilt = true;
        const box = $('#cookies');
        LETTER.COOKIES.forEach((text, i) => {
            const card = document.createElement('div');
            card.className = 'ck';
            card.style.setProperty('--d', (i * 0.22) + 's');
            card.innerHTML =
                '<button class="ck__btn" type="button" aria-expanded="false" aria-label="Открыть печенье ' + (i + 1) + '">' +
                '<svg viewBox="0 0 140 100" aria-hidden="true">' +
                '<ellipse cx="70" cy="93" rx="48" ry="5" fill="#000" fill-opacity=".3"/>' +
                '<g class="peek"><rect x="30" y="38" width="80" height="22" rx="2" fill="#F5EBDD"/><path d="M40 46H100M40 52H84" stroke="#A65B62" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/></g>' +
                '<g class="h h-l" clip-path="url(#ckl)"><use href="#ckp"/><rect x="56" y="8" width="14" height="80" fill="url(#ckEL)"/></g>' +
                '<g class="h h-r" clip-path="url(#ckr)"><use href="#ckp"/><rect x="70" y="8" width="14" height="80" fill="url(#ckER)"/></g>' +
                '</svg></button>' +
                '<div class="ck__slip" aria-hidden="true"><p></p></div>';
            card.querySelector('p').textContent = text;
            const btn = card.querySelector('.ck__btn');
            btn.addEventListener('click', () => openCookie(card, btn));
            box.appendChild(card);
        });
    }

    function openCookie(card, btn) {
        if (card.classList.contains('is-open')) return;
        card.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        card.querySelector('.ck__slip').setAttribute('aria-hidden', 'false');
        const r = btn.getBoundingClientRect();
        FX.burst(r.left + r.width / 2, r.top + r.height * 0.55, { count: 28, power: 0.5 });
        Bus.emit('cookie:open', { n: ++cookiesOpened });
        if (cookiesOpened === LETTER.COOKIES.length) setTimeout(revealList, 2300);
    }


    function revealList() {
        const ul = $('#list');
        const total = LETTER.CHECKLIST.length;
        $('#list-total').textContent = total;

        LETTER.CHECKLIST.forEach((t, i) => {
            const li = document.createElement('li');
            li.style.setProperty('--i', i);
            li.innerHTML =
                '<label class="li"><input type="checkbox">' +
                '<span class="li__box"><svg viewBox="0 0 16 16" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3L13 4.5"/></svg></span>' +
                '<span class="li__txt"></span></label>';
            li.querySelector('.li__txt').textContent = t;
            const input = li.querySelector('input');
            input.addEventListener('change', () => {
                $('#list-n').textContent = $$('input:checked', ul).length;
                if (input.checked) {
                    const b = li.querySelector('.li__box').getBoundingClientRect();
                    FX.burst(b.left + b.width / 2, b.top + b.height / 2, { count: 12, power: 0.35 });
                }
            });
            ul.appendChild(li);
        });
        show($('#s-list'));
    }

    let leaving = false;
    $('#next-btn').addEventListener('click', async () => {
        if (leaving) return;
        leaving = true;
        Bus.emit('page:leave', { url: LETTER.NEXT.url });
        Player.fadeOutAndStop();
        veil.classList.add('is-on', 'is-page');
        await sleep(cssTime('--t-scene', 900));
        window.location.href = LETTER.NEXT.url;
    });

    window.addEventListener('pageshow', (e) => {
        if (e.persisted) { veil.classList.remove('is-on', 'is-page'); leaving = false; }
    });


    requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.remove('is-on', 'is-page')));
})();