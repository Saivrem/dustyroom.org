function startSnowLedges(garland, fragments, reduced) {
    const surfaces = document.querySelectorAll('header, .card .stage, footer');
    const ledges = new Map();
    const visible = new Set();
    const dark = matchMedia('(prefers-color-scheme: dark)');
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
    function grow() {
        for (const ledge of ledges.values()) {
            const active = enabled && !scrollTimer && visible.has(ledge);
            if (active && !ledge.classList.contains('growing')) arrangeBanks(ledge);
            ledge.classList.toggle('growing', active);
            if (ledge === ledges.get(header)) {
                garland.grow(active, !enabled || !visible.has(ledge));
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

    function scatter(bank) {
        const box = bank.getBoundingClientRect();
        if (box.height < .8 || box.bottom < 0 || box.top > innerHeight) return;
        if (bank.parentNode === ledges.get(header)) garland.shake(box.left + box.width / 2);
        fragments.drop(box, false);
    }

    // Clip the complete pointer segment against the visible snow, even between mouse events.
    function crosses(box, from, dx, dy) {
        let enter = 0;
        let leave = 1;
        for (const [position, delta, min, max] of [
            [from.clientX, dx, box.left - 1, box.right + 1],
            [from.clientY, dy, box.top - 1, box.bottom + 1]
        ]) {
            if (!delta) {
                if (position < min || position > max) return false;
                continue;
            }
            const first = (min - position) / delta;
            const last = (max - position) / delta;
            enter = Math.max(enter, Math.min(first, last));
            leave = Math.min(leave, Math.max(first, last));
        }
        return enter <= leave;
    }

    let previous;
    function swipe(event) {
        const from = previous;
        previous = event;
        if (!from || event.pointerType !== 'mouse' || from.pointerId !== event.pointerId || !enabled) return;
        const dx = event.clientX - from.clientX;
        const dy = event.clientY - from.clientY;
        const length = Math.hypot(dx, dy);
        if (!length) return;
        const speed = length / Math.max(8, event.timeStamp - from.timeStamp);
        const impulse = { x: dx / length, y: dy / length, distance: Math.min(68, 18 + 24 * speed) };
        for (const bank of document.querySelectorAll('.growing .snow-bank, .growing .wire-bank')) {
            const box = bank.getBoundingClientRect();
            if (box.height < .8 || !crosses(box, from, dx, dy)) continue;
            const arc = bank.closest('.wire-arc');
            if (arc || bank.parentElement === ledges.get(header)) {
                garland.shake(box.left + box.width / 2, arc);
            }
            fragments.drop(box, Boolean(arc), impulse);
            bank.replaceWith(bank.cloneNode(true));
        }
    }
    document.addEventListener('pointermove', swipe, { passive: true, capture: true });
    const reset = () => { previous = null; };
    document.documentElement.addEventListener('pointerleave', reset);
    window.addEventListener('scroll', reset, { passive: true });
    window.addEventListener('blur', reset);

    function syncTheme() {
        const theme = document.documentElement.dataset.theme;
        enabled = (theme ? theme === 'dark' : dark.matches) && !reduced.matches;
        for (const ledge of ledges.values()) ledge.hidden = !enabled;
        if (!enabled) {
            fragments.clear();
            garland.stopSwing();
        }
        grow();
    }

    window.addEventListener('scroll', () => {
        if (!enabled) return;
        if (!scrollTimer) {
            garland.shed();
            garland.grow(false, false);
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
}
