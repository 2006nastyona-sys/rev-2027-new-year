'use strict';

Object.assign(CONFIG, {

    PASSWORD: '1120',

    TEXTS: {

        wrong: [
            'Прости, но нет.',
            'Извини, но нет.',
            'Хорошая попытка, но нет.',
            'Нет.',
            'Алло, нет.',
            'Нет.',
        ],
        incomplete: 'Нужно ввести все четыре цифры.',
        success: 'Правильный код',
        nextSoon: 'Следующая часть появится чуть позже.',
    },

    LOTTERY: {
        winnerId: 'ticket',
        reelLength: 46,
        spinDuration: 5800,
        settleDuration: 450,
        startDelay: 900,
        afterStopDelay: 350,
        beforeWinSceneDelay: 1700,
    },

    WIN: {
        showerMs: 4200,
        rockets: [[.2, .3, 500], [.8, .26, 900], [.5, .18, 1400], [.28, .45, 1900], [.74, .42, 2300]],
    },
});

if (reducedMotion) CONFIG.LOTTERY.spinDuration = 2600;


const LOTTERY_DIR = 'assets/images/lottery/';

const LOTTERY_ITEMS = [
    { id: 'ticket', name: 'Билетик', file: 'ticket.png' },
    { id: 'candy', name: 'Новогодняя леденцовая конфета', file: 'candy-cane.png' },
    { id: 'ornament', name: 'Ёлочная игрушка', file: 'ornament.png' },
    { id: 'cinnamon', name: 'Палочка корицы', file: 'cinnamon-stick.png' },
    { id: 'hat', name: 'Новогодняя шапочка', file: 'santa-hat.png' },
    { id: 'cranberry', name: 'Клюква', file: 'cranberry.png' },
].map((item) => ({ ...item, src: LOTTERY_DIR + item.file, resolvedSrc: null, isPlaceholder: false }));


const PLACEHOLDER_ART = {
    ticket: (c) => `
    <g transform="rotate(-12 80 80)">
      <path d="M26 52H134a6 6 0 0 1 6 6V72a10 10 0 0 0 0 20V106a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6V92a10 10 0 0 0 0-20V58a6 6 0 0 1 6-6Z" fill="${c.gold}"/>
      <path d="M108 58V106" stroke="${c.graphite}" stroke-width="2" stroke-dasharray="4 4" opacity=".45"/>
      <rect x="34" y="68" width="56" height="7" rx="3.5" fill="${c.plum}" opacity=".85"/>
      <rect x="34" y="82" width="40" height="7" rx="3.5" fill="${c.plum}" opacity=".6"/>
      <rect x="34" y="96" width="48" height="5" rx="2.5" fill="${c.plum}" opacity=".4"/>
      <circle cx="124" cy="82" r="8" fill="none" stroke="${c.plum}" stroke-width="2.5" opacity=".8"/>
    </g>`,
    candy: (c) => `
    <path d="M62 142V62a24 24 0 0 1 48 0" fill="none" stroke="${c.cream}" stroke-width="18" stroke-linecap="round"/>
    <path d="M62 142V62a24 24 0 0 1 48 0" fill="none" stroke="${c.cranberry}" stroke-width="18" stroke-dasharray="11 15" stroke-dashoffset="4"/>`,
    ornament: (c) => `
    <rect x="70" y="20" width="20" height="14" rx="3" fill="${c.gold}"/>
    <path d="M80 20v-6" stroke="${c.gold}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="80" cy="92" r="46" fill="${c.cranberry}"/>
    <path d="M36 84q44 26 88 0" fill="none" stroke="${c.gold}" stroke-width="7" stroke-linecap="round"/>
    <path d="M38 102q42 22 84 0" fill="none" stroke="${c.cream}" stroke-width="3" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="62" cy="68" rx="9" ry="16" fill="${c.white}" opacity=".28" transform="rotate(28 62 68)"/>`,
    cinnamon: (c) => `
    <g transform="rotate(-35 80 80)">
      <rect x="20" y="62" width="120" height="36" rx="18" fill="${c.gold}"/>
      <ellipse cx="38" cy="80" rx="12" ry="16" fill="${c.wine}"/>
      <ellipse cx="38" cy="80" rx="5" ry="8" fill="${c.plum}"/>
      <path d="M58 72H124M58 80H132M58 88H118" stroke="${c.plum}" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>
    </g>`,
    hat: (c) => `
    <path d="M32 108C40 62 70 30 108 34C122 36 132 46 130 58C128 70 126 88 128 108Z" fill="${c.cranberry}"/>
    <path d="M32 108C38 84 52 64 70 52" fill="none" stroke="${c.wine}" stroke-width="6" stroke-linecap="round" opacity=".55"/>
    <rect x="22" y="98" width="116" height="26" rx="13" fill="${c.soft}"/>
    <circle cx="124" cy="36" r="13" fill="${c.soft}"/>`,
    cranberry: (c) => `
    <circle cx="56" cy="96" r="30" fill="${c.cranberry}"/>
    <circle cx="106" cy="88" r="28" fill="${c.wine}"/>
    <circle cx="82" cy="58" r="25" fill="${c.cranberry}"/>
    <ellipse cx="46" cy="86" rx="6" ry="10" fill="${c.white}" opacity=".3" transform="rotate(25 46 86)"/>
    <ellipse cx="74" cy="48" rx="5" ry="9" fill="${c.white}" opacity=".3" transform="rotate(25 74 48)"/>
    <ellipse cx="97" cy="79" rx="5" ry="9" fill="${c.white}" opacity=".25" transform="rotate(25 97 79)"/>
    <path d="M82 36q4-12 14-14" fill="none" stroke="${c.cream}" stroke-width="3" stroke-linecap="round"/>`,
};

function placeholderSVG(id) {
    const art = (PLACEHOLDER_ART[id] || PLACEHOLDER_ART.ticket)(readPalette());
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">${art}</svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function resolveLotteryImages() {
    return Promise.all(
        LOTTERY_ITEMS.map((item) => new Promise((resolve) => {
            const probe = new Image();
            probe.onload = () => { item.resolvedSrc = item.src; resolve(); };
            probe.onerror = () => { item.resolvedSrc = placeholderSVG(item.id); item.isPlaceholder = true; resolve(); };
            probe.src = item.src;
        }))
    );
}

function initLogin({ onSuccess }) {
    const form = $('#code-form');
    const group = $('#code-group');
    const inputs = $$('.code__digit', group);
    const msg = $('#login-message');
    const btn = $('#code-submit');

    let wrongCount = 0;
    let locked = false;
    let msgTimer = 0, swapTimer = 0, clearTimer = 0, errTimer = 0;

    function hideMessage() {
        clearTimeout(msgTimer);
        msg.classList.remove('is-visible');
    }

    function showMessage(text, kind = 'error', hold = CONFIG.TIMING.errorHold) {
        clearTimeout(msgTimer);
        clearTimeout(swapTimer);
        const apply = () => {
            msg.textContent = text;
            msg.dataset.kind = kind;
            msg.classList.add('is-visible');
            if (hold) msgTimer = setTimeout(hideMessage, hold);
        };
        if (msg.classList.contains('is-visible')) {
            msg.classList.remove('is-visible');
            swapTimer = setTimeout(apply, 300);
        } else {
            apply();
        }
    }


    const getCode = () => inputs.map((i) => i.value).join('');
    const syncFilled = () => inputs.forEach((i) => i.classList.toggle('is-filled', i.value !== ''));

    function cancelPendingClear() {
        clearTimeout(clearTimer);
        clearTimeout(errTimer);
        group.classList.remove('is-error', 'is-shake');
    }

    function fillFrom(start, digits) {
        let i = start;
        for (const d of digits) {
            if (i > 3) break;
            inputs[i].value = d;
            i++;
        }
        syncFilled();
        inputs[Math.min(i, 3)].focus();
    }

    inputs.forEach((input, i) => {
        input.addEventListener('focus', () => input.select());
        input.addEventListener('click', () => input.select());

        // Мобильные клавиатуры и автозаполнение
        input.addEventListener('input', () => {
            cancelPendingClear();
            const digits = input.value.replace(/\D/g, '');
            input.value = '';
            if (!digits) { syncFilled(); return; }
            fillFrom(i, digits);
        });

        input.addEventListener('keydown', (e) => {
            if (locked) return;


            if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                cancelPendingClear();
                fillFrom(i, e.key);
                return;
            }
            if (e.key === 'Backspace') {
                cancelPendingClear();
                if (input.value) {
                    input.value = '';
                    e.preventDefault();
                } else if (i > 0) {
                    inputs[i - 1].value = '';
                    inputs[i - 1].focus();
                    e.preventDefault();
                }
                syncFilled();
            } else if (e.key === 'Delete') {
                input.value = '';
                syncFilled();
                e.preventDefault();
            } else if (e.key === 'ArrowLeft' && i > 0) {
                inputs[i - 1].focus();
                e.preventDefault();
            } else if (e.key === 'ArrowRight' && i < 3) {
                inputs[i + 1].focus();
                e.preventDefault();
            }
        });

        input.addEventListener('paste', (e) => {
            e.preventDefault();
            cancelPendingClear();
            const text = (e.clipboardData || window.clipboardData).getData('text') || '';
            const digits = text.replace(/\D/g, '');
            if (digits) fillFrom(i, digits);
        });
    });


    function shake() {
        group.classList.remove('is-shake');
        void group.offsetWidth;
        group.classList.add('is-shake');
    }

    function fail() {
        const text = CONFIG.TEXTS.wrong[wrongCount % CONFIG.TEXTS.wrong.length];
        wrongCount += 1;
        Bus.emit('auth:wrong', { attempt: wrongCount });

        group.classList.add('is-error');
        shake();
        showMessage(text, 'error');

        clearTimeout(clearTimer);
        clearTimeout(errTimer);
        clearTimer = setTimeout(() => {
            inputs.forEach((i) => { i.value = ''; });
            syncFilled();
            inputs[0].focus();
        }, 450);
        errTimer = setTimeout(() => group.classList.remove('is-error', 'is-shake'), 700);
    }

    async function succeed() {
        locked = true;
        cancelPendingClear();
        inputs.forEach((i) => { i.disabled = true; });
        btn.disabled = true;
        group.classList.add('is-success');
        showMessage(CONFIG.TEXTS.success, 'success', 0);
        Bus.emit('auth:success');
        await sleep(CONFIG.TIMING.successHold);
        onSuccess();
    }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (locked) return;
        const code = getCode();

        if (code.length < 4) {
            shake();
            showMessage(CONFIG.TEXTS.incomplete, 'hint', 1800);
            const firstEmpty = inputs.find((i) => i.value === '');
            if (firstEmpty) firstEmpty.focus();
            return;
        }
        if (code === CONFIG.PASSWORD) succeed();
        else fail();
    });


    if (window.matchMedia('(hover: hover)').matches) inputs[0].focus();
}


const Lottery = (() => {
    const L = CONFIG.LOTTERY;
    const scene = $('#scene-lottery');
    const track = $('#reel-track');

    const START = 1;
    const TARGET = L.reelLength - 2;

    let cellH = 0;
    let posCells = 0;

    const byId = Object.fromEntries(LOTTERY_ITEMS.map((i) => [i.id, i]));


    function buildSequence() {
        const ids = LOTTERY_ITEMS.map((i) => i.id);
        const seq = [];
        for (let i = 0; i < L.reelLength; i++) {
            if (i === TARGET) { seq.push(L.winnerId); continue; }
            const forbidWinner = i <= 2 || Math.abs(i - TARGET) === 1;
            let id, guard = 0;
            do {
                id = pick(ids);
                guard++;
            } while (guard < 30 && ((forbidWinner && id === L.winnerId) || id === seq[i - 1]));
            seq.push(id);
        }
        return seq;
    }

    function build() {
        track.innerHTML = '';
        track.style.filter = 'none';
        scene.classList.remove('is-finished');
        const frag = document.createDocumentFragment();
        buildSequence().forEach((id) => {
            const item = byId[id];
            const cell = document.createElement('div');
            cell.className = 'reel__cell';
            cell.dataset.id = id;
            const img = new Image();
            img.src = item.resolvedSrc;
            img.alt = '';
            img.draggable = false;
            cell.appendChild(img);
            frag.appendChild(cell);
        });
        track.appendChild(frag);
        measure();
        posCells = 0;
        setY(0);
    }

    function measure() {
        const c = track.firstElementChild;
        cellH = c ? c.offsetHeight : 0;
    }

    function setY(y) {
        track.style.transform = `translate3d(0, ${-y}px, 0)`;
    }


    function spin() {
        return new Promise((resolve) => {
            measure();
            const total = (TARGET - START) * cellH;
            const over = cellH * 0.14;
            const main = L.spinDuration;
            const settle = L.settleDuration;

            let t0 = null, prevY = 0, prevT = 0, prevCell = 0, blur = 0;
            Bus.emit('lottery:start');

            const frame = (ts) => {
                if (t0 === null) { t0 = ts; prevT = ts; }
                const el = ts - t0;
                let y, done = false;

                if (el < main) y = (total + over) * easeOutCubic(el / main);
                else if (el < main + settle) y = total + over - over * easeInOutCubic((el - main) / settle);
                else { y = total; done = true; }

                setY(y);
                posCells = y / cellH;


                const dtms = ts - prevT;
                if (dtms > 0) {
                    const speed = Math.abs(y - prevY) / dtms * 1000;
                    const b = Math.min(4, Math.round(speed / 700 * 2) / 2);
                    if (b !== blur) { blur = b; track.style.filter = b >= 0.5 ? `blur(${b}px)` : 'none'; }
                }
                prevY = y; prevT = ts;

                const idx = Math.floor(y / cellH);
                if (idx !== prevCell) { prevCell = idx; Bus.emit('lottery:tick', { index: idx }); }

                if (done) { track.style.filter = 'none'; resolve(); }
                else requestAnimationFrame(frame);
            };
            requestAnimationFrame(frame);
        });
    }


    function revealWinner() {
        const cell = track.children[TARGET];
        cell.classList.add('is-winner');
        scene.classList.add('is-finished');
        Bus.emit('lottery:stop', { winnerId: L.winnerId });
        const r = cell.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }

    window.addEventListener('resize', () => {
        if (!cellH) return;
        measure();
        setY(posCells * cellH);
    });

    return { build, spin, revealWinner };
})();


function celebrate() {
    Bus.emit('win:celebrate');
    FX.shower(CONFIG.WIN.showerMs);
    FX.burst(window.innerWidth / 2, window.innerHeight * 0.3, { count: 90, power: 1.1 });
    CONFIG.WIN.rockets.forEach(([fx, fy, delay]) => {
        setTimeout(() => FX.rocket(window.innerWidth * fx, window.innerHeight * fy), delay);
    });
}

function prepareWinTicket() {
    const item = LOTTERY_ITEMS.find((i) => i.id === CONFIG.LOTTERY.winnerId);
    const box = $('#win-ticket');
    box.innerHTML = '';
    const img = new Image();
    img.src = item.resolvedSrc;
    img.alt = item.name;
    img.draggable = false;
    box.appendChild(img);
}


const imagesReady = resolveLotteryImages();

async function runLotteryFlow() {
    await imagesReady;
    Lottery.build();
    await Scenes.go('lottery');
    await sleep(CONFIG.LOTTERY.startDelay);

    await Lottery.spin();
    await sleep(CONFIG.LOTTERY.afterStopDelay);

    const pos = Lottery.revealWinner();
    FX.flash(pos.x, pos.y);
    FX.burst(pos.x, pos.y, { count: 80, power: 1 });
    await sleep(CONFIG.LOTTERY.beforeWinSceneDelay);

    prepareWinTicket();
    await Scenes.go('win');
    celebrate();
}

function init() {
    initLogin({ onSuccess: runLotteryFlow });


    let leaving = false;
    $('#next-btn').addEventListener('click', async () => {
        if (leaving) return;
        leaving = true;
        Bus.emit('next:requested');
        $('#veil').classList.add('is-on');
        await sleep(cssTime('--t-scene', 900));
        window.location.href = 'tree.html';
    });


    window.addEventListener('pageshow', (e) => {
        if (e.persisted) {
            $('#veil').classList.remove('is-on');
            leaving = false;
        }
    });
}
init();


(() => {
    const MUSIC = {
        src: 'assets/music/calico-christmas.mp3',
        volume: 0.7,
        fadeInMs: 1800,
        fadeOutMs: 600,
    };
    const BELL = {
        src: 'assets/music/christmas-bells.mp3',
        volume: 0.6,
        minGapMs: 40,
    };

    const notify = (text, ms) => { if (typeof Toast !== 'undefined') Toast.show(text, ms); };


    const Player = (() => {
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
            if (!broken && !userPaused) {
                audio.play().then(() => ramp(target(), MUSIC.fadeInMs)).catch(() => { });
            }
        }
        function toggle() {
            if (broken) { notify('Не найден файл музыки: ' + MUSIC.src, 5000); return; }
            if (audio.paused) {
                userPaused = false;
                audio.volume = 0;
                audio.play().then(() => ramp(target(), 800)).catch(() => notify('Браузер не дал включить музыку. Нажми ещё раз.'));
            } else {
                userPaused = true; rampId++; audio.pause();
            }
        }
        function fadeOutAndStop() {
            if (audio.paused) return Promise.resolve();
            return ramp(0, MUSIC.fadeOutMs).then(() => audio.pause());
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
            notify('Не удалось загрузить музыку. Проверь путь: ' + MUSIC.src, 5000);
            sync();
        });
        audio.src = MUSIC.src;

        vol.value = Math.round(MUSIC.volume * 100);
        fill(vol); fill(seek);
        play.addEventListener('click', toggle);
        seek.addEventListener('input', () => { seeking = true; fill(seek); if (isFinite(audio.duration)) cur.textContent = fmt(seek.value / 1000 * audio.duration); });
        seek.addEventListener('change', () => { if (isFinite(audio.duration)) audio.currentTime = seek.value / 1000 * audio.duration; seeking = false; });
        vol.addEventListener('input', () => { fill(vol); rampId++; audio.volume = target(); });
        sync();

        return { unlock, reveal, fadeOutAndStop };
    })();

    let started = false;
    function firstGesture() {
        if (started) return;
        started = true;
        document.removeEventListener('pointerup', firstGesture, true);
        document.removeEventListener('keydown', firstGesture, true);
        Player.unlock();
        Player.reveal();
    }
    document.addEventListener('pointerup', firstGesture, true);
    document.addEventListener('keydown', firstGesture, true);


    const bell = new Audio(BELL.src);
    bell.preload = 'auto';
    bell.volume = BELL.volume;
    let lastBell = 0;

    function ringBell() {
        const now = performance.now();
        if (now - lastBell < BELL.minGapMs) return;
        lastBell = now;
        try {
            bell.pause();
            bell.currentTime = 0;
            const p = bell.play();
            if (p && p.catch) p.catch(() => { });
        } catch (_) { /* файла нет */ }
    }

    const group = $('#code-group');
    if (group) {
        group.addEventListener('keydown', (e) => {
            if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) ringBell();
        });
        group.addEventListener('input', (e) => {
            if (e.data && /\d/.test(e.data)) ringBell();
        });
    }

    document.addEventListener('click', (e) => {
        if (e.target.closest && e.target.closest('#next-btn')) Player.fadeOutAndStop();
    });
})();