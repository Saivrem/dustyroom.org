(() => {
    const surfaces = document.querySelectorAll('header, .card .stage, footer');
    const ledges = new Map();
    const visible = new Set();
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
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

    function grow() {
        for (const ledge of ledges.values()) {
            const active = enabled && !scrollTimer && visible.has(ledge);
            if (active && !ledge.classList.contains('growing')) arrangeBanks(ledge);
            ledge.classList.toggle('growing', active);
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
        const count = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < count; i++) {
            const flake = document.createElement('i');
            flake.className = 'loose-flake';
            const size = 4 + Math.random() * 3;
            flake.style.width = flake.style.height = size + 'px';
            flake.style.left = bank.offsetLeft + (bank.offsetWidth - box.width) / 2 + box.width * (i + .5) / count + 'px';
            flake.style.setProperty('--pattern', Math.floor(Math.random() * 5) * 25 + '%');
            bank.parentNode.append(flake);
            const dx = (i - (count - 1) / 2) * (6 + Math.random() * 8);
            const fall = 16 + Math.random() * 20;
            const animation = flake.animate([
                { transform: 'translateY(-2px)', opacity: .9 },
                { transform: `translate(${dx * .5}px, -5px)`, opacity: .8, offset: .22 },
                { transform: `translate(${dx}px, ${fall}px) rotate(45deg)`, opacity: 0 }
            ], 550 + Math.random() * 250);
            animation.onfinish = () => flake.remove();
        }
    }

    function syncTheme() {
        const theme = document.documentElement.dataset.theme;
        enabled = (theme ? theme === 'dark' : dark.matches) && !reduced.matches;
        for (const ledge of ledges.values()) ledge.hidden = !enabled;
        grow();
    }

    window.addEventListener('scroll', () => {
        if (!enabled) return;
        if (!scrollTimer) {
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
