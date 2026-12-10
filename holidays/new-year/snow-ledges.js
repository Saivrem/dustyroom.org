(() => {
    const surfaces = document.querySelectorAll('header, .card .stage, footer');
    const ledges = new Map();
    const visible = new Set();
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const fragments = document.createElement('div');
    fragments.className = 'new-year-fragments';
    fragments.setAttribute('aria-hidden', 'true');
    document.body.append(fragments);
    let enabled = false;
    let scrollTimer = 0;

    function arrangeBanks(ledge) {
        ledge.querySelectorAll('.snow-bank').forEach(bank => bank.remove());
        const width = ledge.getBoundingClientRect().width;
        if (width <= 0) return;

        const bankWidth = Math.min(60, width / 3);
        const capacity = Math.min(3, Math.max(1, Math.floor(width / (3 * bankWidth))));
        const count = 1 + Math.floor(Math.random() * capacity);
        const slotWidth = width / count;

        for (let i = 0; i < count; i++) {
            const bank = document.createElement('i');
            bank.className = 'snow-bank';
            bank.style.setProperty('--ridge', Math.floor(Math.random() * 5) * 25 + '%');
            // Each slot reserves one bank width on both sides of the full-grown bank.
            const extra = Math.max(0, slotWidth - 3 * bankWidth);
            bank.style.left = i * slotWidth + bankWidth + Math.random() * extra + 'px';
            bank.style.width = bankWidth + 'px';
            bank.style.setProperty('--duration', 8 + Math.random() * 4 + 's');
            ledge.append(bank);
        }
    }

    const header = surfaces[0];
    const wire = header.querySelector('.new-year-garland');
    function rock(lamp, angle) {
        const group = lamp.querySelector('.pendulum');
        group.getAnimations().forEach(a => a.cancel());
        group.animate([0, angle, -angle * .65, angle * .34, -angle * .12, 0].map(degrees => ({
            transform: `rotate(${degrees}deg)`, easing: 'ease-in-out'
        })), 1550);
    }

    // The growing snow and the short rebound can overlap when a new bank starts.
    function sagAnimation(arc, id) {
        return arc.getAnimations().find(animation => animation.id === id);
    }

    wire.addEventListener('animationstart', event => {
        if (event.animationName !== 'accumulate' || !event.target.matches('.wire-bank')) return;
        const arc = event.target.closest('.wire-arc');
        sagAnimation(arc, 'load')?.cancel();
        const growth = event.target.getAnimations().find(a => a.animationName === 'accumulate');
        if (!growth) return;
        const load = arc.animate([{ '--wire-load': '0' }, { '--wire-load': '2' }], {
            id: 'load', duration: growth.effect.getTiming().duration, easing: 'ease-out', fill: 'forwards'
        });
        load.startTime = growth.startTime;
    });

    function unload(arc) {
        const depth = parseFloat(getComputedStyle(arc).getPropertyValue('--wire-load'));
        sagAnimation(arc, 'load')?.cancel();
        sagAnimation(arc, 'rebound')?.cancel();
        arc.animate([depth, -depth * .3, depth * .12, 0].map(value => ({
            '--wire-kick': String(value), easing: 'ease-in-out'
        })), { id: 'rebound', duration: 800 });
    }

    function grow() {
        for (const ledge of ledges.values()) {
            const active = enabled && !scrollTimer && visible.has(ledge);
            if (active && !ledge.classList.contains('growing')) arrangeBanks(ledge);
            ledge.classList.toggle('growing', active);
            if (ledge === ledges.get(header)) {
                wire.classList.toggle('growing', active);
                if (!active) wire.querySelectorAll('.wire-arc').forEach(arc => {
                    sagAnimation(arc, 'load')?.cancel();
                    if (!enabled || !visible.has(ledge)) sagAnimation(arc, 'rebound')?.cancel();
                });
            }
        }
    }

    const visibility = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (entry.isIntersecting) visible.add(entry.target);
            else visible.delete(entry.target);
        }
        grow();
    });

    function place() {
        for (const [surface, ledge] of ledges) {
            const box = surface.getBoundingClientRect();
            const y = surface.matches('header') ? box.bottom - 1 : box.top;
            ledge.style.left = box.left + scrollX + 'px';
            ledge.style.top = y + scrollY - 1 + 'px';
            if (parseFloat(ledge.style.width) !== box.width) {
                ledge.style.width = box.width + 'px';
                ledge.classList.remove('growing');
            }
        }
        grow();
    }

    for (const surface of surfaces) {
        const ledge = document.createElement('div');
        ledge.className = 'snow-ledge';
        ledge.setAttribute('aria-hidden', 'true');
        ledge.addEventListener('animationend', event => {
            if (event.animationName !== 'hold-snow' || !ledge.classList.contains('growing')) return;
            scatter(event.target);
            event.target.remove();
            if (!ledge.querySelector('.snow-bank')) arrangeBanks(ledge);
        });
        document.body.append(ledge);
        ledges.set(surface, ledge);
        visibility.observe(ledge);
    }

    function release(flake, x, y) {
        fragments.append(flake);
        flake.style.left = x + 'px';
        flake.style.top = y + 'px';
        const spread = (Math.random() - .5) * 28;
        const drift = spread + (Math.random() - .5) * 28;
        const speed = innerHeight / (27 + Math.random() * 16);
        const fallTime = Math.max(0, innerHeight - y + flake.offsetWidth + 4) / speed * 1000;
        const duration = 220 + fallTime;
        const end = `calc(100dvh - ${y}px + ${flake.offsetWidth + 2}px)`;
        const flight = flake.animate([
            { transform: 'translate(0, 0)', opacity: .85, easing: 'ease-out' },
            { transform: `translate(${spread}px, -4px) rotate(12deg)`, opacity: .68, offset: 220 / duration },
            { transform: `translate(${drift}px, ${end}) rotate(85deg)`, opacity: .68 }
        ], { duration, fill: 'forwards' });
        flight.onfinish = () => flake.remove();
    }

    function scatter(bank) {
        const box = bank.getBoundingClientRect();
        if (box.height < .8 || box.bottom < 0 || box.top > innerHeight) return;
        const center = box.left + box.width / 2;
        const arc = bank.closest('.wire-arc');
        if (arc) unload(arc);
        if (arc || bank.parentNode === ledges.get(header)) {
            const lamps = [...(arc || wire).querySelectorAll('.new-year-lamp')];
            const distance = lamp => Math.abs(lamp.getScreenCTM().e - center);
            lamps.sort((a, b) => distance(a) - distance(b));
            (arc ? lamps : lamps.slice(0, 2)).forEach((lamp, i) => {
                const angle = arc ? 16 / (1 + .25 * i) : 12 / (1 + i);
                rock(lamp, lamp.getScreenCTM().e < center ? -angle : angle);
            });
        }

        dropFragments(box, Boolean(arc));
    }

    function dropFragments(box, onWire) {
        const count = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < count; i++) {
            const flake = document.createElement('i');
            flake.className = 'loose-flake';
            const size = (onWire ? 3 : 4) + Math.random() * 3;
            flake.style.width = flake.style.height = size + 'px';
            flake.style.setProperty('--pattern', Math.floor(Math.random() * 5) * 25 + '%');
            release(flake, box.left + box.width * (i + .5) / count, box.top);
        }
    }

    let previousPointer;
    let touchedLamp;

    function readAngle(group) {
        const matrix = new DOMMatrix(getComputedStyle(group).transform);
        return Math.atan2(matrix.b, matrix.a) * 180 / Math.PI;
    }

    function brush(lamp, horizontalSpeed) {
        const arc = lamp.closest('.wire-arc');
        const group = lamp.querySelector('.pendulum');
        const initial = readAngle(group);
        const swing = group.getAnimations()[0];
        let velocity = 0;
        if (swing) {
            const now = swing.currentTime ?? 0;
            const earlier = Math.max(0, now - 4);
            if (now > earlier) {
                swing.currentTime = earlier;
                velocity = (initial - readAngle(group)) * 1000 / (now - earlier);
            }
            swing.cancel();
        }

        // The input changes velocity instantaneously; the angle stays continuous.
        const frequency = 2 * Math.PI / .78;
        const damping = 1.85;
        const impulse = -Math.sign(horizontalSpeed) * Math.min(32, 9 + 16 * Math.abs(horizontalSpeed));
        const nextVelocity = Math.max(-400, Math.min(400, velocity + frequency * impulse));
        const sine = (nextVelocity + damping * initial) / frequency;
        const frames = [];
        for (let i = 0; i <= 84; i++) {
            const t = i / 30;
            const phase = frequency * t;
            const angle = Math.exp(-damping * t) * (initial * Math.cos(phase) + sine * Math.sin(phase));
            frames.push({ transform: `rotate(${i === 84 ? 0 : angle}deg)` });
        }
        group.animate(frames, { duration: 2800, easing: 'linear' });

        const bank = arc.querySelector('.wire-bank');
        const box = bank.getBoundingClientRect();
        const shed = enabled && wire.classList.contains('growing') && box.height >= .8;
        const load = shed ? parseFloat(getComputedStyle(arc).getPropertyValue('--wire-load')) : 0;
        if (shed) {
            dropFragments(box, true);
            sagAnimation(arc, 'load')?.cancel();
            bank.replaceWith(bank.cloneNode(true));
        }

        sagAnimation(arc, 'rebound')?.cancel();
        const kick = Math.abs(impulse) / 26;
        arc.animate([load, kick, -kick * .45, kick * .15, 0].map(value => ({
            '--wire-kick': String(value), easing: 'ease-in-out'
        })), { id: 'rebound', duration: 800 });
    }

    function pointerMove(event) {
        if (event.pointerType !== 'mouse' || reduced.matches) return;
        const last = previousPointer;
        previousPointer = event;
        if (!last) return;
        const dx = event.clientX - last.clientX;
        const dy = event.clientY - last.clientY;
        const distance = Math.hypot(dx, dy);
        if (!distance) return;
        const headerBox = wire.getBoundingClientRect();
        if (Math.min(last.clientY, event.clientY) > headerBox.bottom ||
            Math.max(last.clientY, event.clientY) < headerBox.top) {
            touchedLamp = null;
            return;
        }
        const bulbs = [...wire.querySelectorAll('.new-year-bulb')].map(glass => ({
            glass, lamp: glass.closest('.new-year-lamp'), inverse: glass.getScreenCTM().inverse()
        }));
        const steps = Math.ceil(distance / 2);
        const horizontalSpeed = dx / Math.max(8, event.timeStamp - last.timeStamp);
        for (let i = 1; i <= steps; i++) {
            const point = new DOMPoint(last.clientX + dx * i / steps, last.clientY + dy * i / steps);
            const hit = bulbs.find(({glass, inverse}) => glass.isPointInFill(point.matrixTransform(inverse)))?.lamp;
            if (hit && touchedLamp !== hit && horizontalSpeed) brush(hit, horizontalSpeed);
            touchedLamp = hit;
        }
    }

    function resetPointer() {
        previousPointer = null;
        touchedLamp = null;
    }

    document.addEventListener('pointermove', pointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', resetPointer);
    window.addEventListener('blur', resetPointer);
    window.addEventListener('scroll', resetPointer, { passive: true });

    wire.addEventListener('animationend', event => {
        const bank = event.target;
        if (event.animationName !== 'hold-snow' || !bank.matches('.wire-bank') || !wire.classList.contains('growing')) return;
        scatter(bank);
        bank.replaceWith(bank.cloneNode(true));
    });

    function syncTheme() {
        const theme = document.documentElement.dataset.theme;
        enabled = (theme ? theme === 'dark' : dark.matches) && !reduced.matches;
        for (const ledge of ledges.values()) ledge.hidden = !enabled;
        if (!enabled) {
            fragments.replaceChildren();
            wire.querySelectorAll('.pendulum').forEach(group => group.getAnimations().forEach(a => a.cancel()));
        }
        grow();
    }

    window.addEventListener('scroll', () => {
        if (!enabled) return;
        if (!scrollTimer) {
            if (wire.classList.contains('growing')) {
                wire.querySelectorAll('.wire-bank').forEach(scatter);
                wire.classList.remove('growing');
            }
            for (const ledge of visible) {
                ledge.querySelectorAll('.snow-bank').forEach(scatter);
                ledge.classList.remove('growing');
            }
        }
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
            scrollTimer = 0;
            grow();
        }, 180);
    }, { passive: true });

    const geometry = new ResizeObserver(place);
    geometry.observe(document.body);
    surfaces.forEach(surface => geometry.observe(surface));
    new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    dark.addEventListener('change', syncTheme);
    reduced.addEventListener('change', syncTheme);
    place();
    syncTheme();
})();
