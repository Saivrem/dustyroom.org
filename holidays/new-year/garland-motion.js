function attachGarlandMotion(wire, fragments, reduced) {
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

    function shake(center, arc) {
        if (arc) unload(arc);
        const lamps = [...(arc || wire).querySelectorAll('.new-year-lamp')];
        const distance = lamp => Math.abs(lamp.getScreenCTM().e - center);
        lamps.sort((a, b) => distance(a) - distance(b));
        (arc ? lamps : lamps.slice(0, 2)).forEach((lamp, i) => {
            const angle = arc ? 16 / (1 + .25 * i) : 12 / (1 + i);
            rock(lamp, lamp.getScreenCTM().e < center ? -angle : angle);
        });
    }

    function shedBank(bank) {
        const box = bank.getBoundingClientRect();
        if (box.height < .8 || box.bottom < 0 || box.top > innerHeight) return;
        shake(box.left + box.width / 2, bank.closest('.wire-arc'));
        fragments.drop(box, true);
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
        const shed = wire.classList.contains('growing') && box.height >= .8;
        const load = shed ? parseFloat(getComputedStyle(arc).getPropertyValue('--wire-load')) : 0;
        if (shed) {
            fragments.drop(box, true);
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
        shedBank(bank);
        bank.replaceWith(bank.cloneNode(true));
    });

    return {
        grow(active, reset) {
            wire.classList.toggle('growing', active);
            if (!active) wire.querySelectorAll('.wire-arc').forEach(arc => {
                sagAnimation(arc, 'load')?.cancel();
                if (reset) sagAnimation(arc, 'rebound')?.cancel();
            });
        },
        shake,
        shed() {
            if (wire.classList.contains('growing')) wire.querySelectorAll('.wire-bank').forEach(shedBank);
        },
        stopSwing() {
            wire.querySelectorAll('.pendulum').forEach(group => group.getAnimations().forEach(a => a.cancel()));
        }
    };
}
