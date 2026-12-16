'use strict';

const CONFIG = {
    TIMING: {
        errorHold: 2200,
        successHold: 1800,
        toastHold: 2800,
    },
};


const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function cssTime(name, fallback = 900) {
    const v = cssVar(name);
    if (!v) return fallback;
    const n = parseFloat(v);
    if (Number.isNaN(n)) return fallback;
    return v.endsWith('ms') ? n : n * 1000;
}

function readPalette() {
    return {
        graphite: cssVar('--color-graphite'),
        plum: cssVar('--color-plum'),
        wine: cssVar('--color-wine'),
        cranberry: cssVar('--color-cranberry'),
        gold: cssVar('--color-gold'),
        cream: cssVar('--color-cream'),
        white: cssVar('--color-white'),
        soft: cssVar('--color-soft-light'),
    };
}

const Bus = (() => {
    const target = new EventTarget();
    return {
        on: (name, fn) => target.addEventListener(name, (e) => fn(e.detail)),
        emit: (name, detail = {}) => target.dispatchEvent(new CustomEvent(name, { detail })),
    };
})();


const Scenes = (() => {
    const veil = $('#veil');
    const map = new Map($$('[data-scene]').map((el) => [el.dataset.scene, el]));
    let current = $('.scene.is-active');

    async function go(name) {
        const next = map.get(name);
        if (!next || next === current) return;

        const out = cssTime('--t-scene', 900);
        const prev = current;

        veil.classList.add('is-on');
        if (prev) {
            prev.classList.remove('is-active');
            prev.inert = true;
        }
        await sleep(out);

        next.inert = false;
        next.classList.add('is-active');
        veil.classList.remove('is-on');
        next.focus({ preventScroll: true });
        current = next;
        Bus.emit('scene:enter', { name });
        await sleep(300);
    }

    return { go, get current() { return current ? current.dataset.scene : null; } };
})();


const FX = (() => {
    const canvas = $('#fx');
    const ctx = canvas.getContext('2d');
    const flashEl = $('#flash');

    let W = 0, H = 0, dpr = 1;
    let particles = [];
    let raf = 0;
    let last = 0;
    let showerUntil = 0;
    let colors = {};

    function readColors() {
        const p = readPalette();
        colors = { gold: p.gold, white: p.white, cream: p.cream, soft: p.soft };
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const palette = () => [colors.white, colors.white, colors.soft, colors.gold, colors.gold, colors.cream];

    function add(p) { particles.push(p); start(); }

    function burst(x, y, { count = 80, power = 1 } = {}) {
        const n = reducedMotion ? Math.round(count * 0.4) : count;
        const pal = palette();
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = (Math.sqrt(Math.random()) * 6.5 + 1) * power;
            const glitter = Math.random() < 0.35;
            add({
                kind: glitter ? 'glitter' : 'spark',
                x, y,
                vx: Math.cos(a) * s,
                vy: Math.sin(a) * s,
                g: glitter ? 0.05 : 0.08,
                drag: 0.965,
                life: 0,
                max: rand(55, 110),
                size: glitter ? rand(3, 6.5) : rand(1, 2.2),
                color: pick(pal),
                phase: Math.random() * 6.28,
            });
        }
    }

    function rocket(tx, ty, { power = 1.1 } = {}) {
        const frames = 48;
        const sx = tx + rand(-40, 40);
        add({
            kind: 'rocket',
            x: sx, y: H + 10,
            vx: (tx - sx) / frames,
            vy: -(H + 10 - ty) / frames,
            tx, ty, power,
            life: 0, max: frames,
            size: 2.2, color: colors.soft,
        });
    }


    function shower(ms) {
        showerUntil = performance.now() + ms;
        start();
    }


    function flash(x, y) {
        flashEl.style.setProperty('--x', x + 'px');
        flashEl.style.setProperty('--y', y + 'px');
        flashEl.classList.remove('is-on');
        void flashEl.offsetWidth;
        flashEl.classList.add('is-on');
    }

    function spawnDust() {
        const dust = reducedMotion ? 0 : 26;
        for (let i = 0; i < dust; i++) {
            particles.push({
                kind: 'dust',
                x: Math.random() * W, y: Math.random() * H,
                vx: rand(-0.08, 0.08), vy: rand(-0.25, -0.08),
                size: rand(0.8, 2), alpha: rand(0.12, 0.3),
                color: pick([colors.gold, colors.cream]),
                phase: Math.random() * 6.28,
                life: 0, max: Infinity,
            });
        }
    }

    function update(k, now) {
        if (!reducedMotion && now < showerUntil && Math.random() < 0.55 * k) {
            add({
                kind: 'glitter',
                x: rand(0, W), y: -10,
                vx: rand(-0.3, 0.3), vy: rand(0.7, 1.6),
                g: 0, drag: 1, life: 0, max: rand(190, 320),
                size: rand(2, 4), color: pick(palette()), phase: Math.random() * 6.28,
            });
        }

        const alive = [];
        for (const p of particles) {
            p.life += k;
            p.phase += 0.05 * k;

            if (p.kind === 'dust') {
                p.x += p.vx * k; p.y += p.vy * k;
                if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; }
                if (p.x < -5) p.x = W + 5;
                if (p.x > W + 5) p.x = -5;
                alive.push(p);
                continue;
            }

            if (p.kind === 'rocket') {
                p.x += p.vx * k; p.y += p.vy * k;
                add({ kind: 'spark', x: p.x, y: p.y, vx: rand(-0.4, 0.4), vy: rand(0.2, 0.8), g: 0, drag: 1, life: 0, max: 18, size: 1.2, color: colors.gold, phase: 0 });
                if (p.life >= p.max) {
                    burst(p.tx, p.ty, { count: 90, power: p.power });
                    flash(p.tx, p.ty);
                    continue;
                }
                alive.push(p);
                continue;
            }

            p.vx *= Math.pow(p.drag, k);
            p.vy = (p.vy + p.g * k) * Math.pow(p.drag, k);
            p.x += p.vx * k;
            p.y += p.vy * k;
            if (p.life < p.max) alive.push(p);
        }
        particles = alive;
    }

    function drawStar(x, y, s) {
        ctx.beginPath();
        ctx.moveTo(x, y - s);
        ctx.quadraticCurveTo(x, y, x + s, y);
        ctx.quadraticCurveTo(x, y, x, y + s);
        ctx.quadraticCurveTo(x, y, x - s, y);
        ctx.quadraticCurveTo(x, y, x, y - s);
        ctx.fill();
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
        for (const p of particles) {
            const fade = 1 - p.life / p.max;
            if (p.kind === 'dust') {
                ctx.globalAlpha = p.alpha * (0.6 + 0.4 * Math.sin(p.phase));
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, 6.283);
                ctx.fill();
            } else if (p.kind === 'rocket') {
                ctx.globalAlpha = 1;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, 6.283);
                ctx.fill();
            } else if (p.kind === 'spark') {
                ctx.globalAlpha = Math.max(fade, 0);
                ctx.strokeStyle = p.color;
                ctx.lineWidth = p.size;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
            } else {                                   // glitter
                const twinkle = 0.5 + 0.5 * Math.sin(p.phase * 7);
                ctx.globalAlpha = Math.max(fade, 0) * twinkle * 0.9;
                ctx.fillStyle = p.color;
                drawStar(p.x, p.y, p.size);
            }
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
    }

    function frame(now) {
        const dt = Math.min(now - last, 50);
        last = now;
        update(dt / 16.667, now);
        draw();
        if (particles.length) raf = requestAnimationFrame(frame);
        else { raf = 0; ctx.clearRect(0, 0, W, H); }
    }

    function start() {
        if (raf) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
    }

    function init() {
        readColors();
        resize();
        window.addEventListener('resize', resize);
        spawnDust();
        start();
    }

    return { init, burst, rocket, shower, flash };
})();

const Toast = (() => {
    const el = $('#toast');
    let timer = 0;
    return {
        show(text, hold = CONFIG.TIMING.toastHold) {
            clearTimeout(timer);
            el.textContent = text;
            el.classList.add('is-visible');
            timer = setTimeout(() => el.classList.remove('is-visible'), hold);
        },
    };
})();

function setThemeColor() {
    let meta = $('meta[name="theme-color"]');
    if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'theme-color';
        document.head.appendChild(meta);
    }
    meta.content = cssVar('--color-graphite');
}

setThemeColor();
FX.init();