(() => {
    const header = document.querySelector('header');
    const brand = header.querySelector('.brand');
    const colors = ['#de5648', '#54a565', '#e8b43d', '#528fcb', '#e38b42'];
    const wire = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    wire.classList.add('new-year-garland');
    wire.setAttribute('aria-hidden', 'true');

    const gradients = colors.map((color, i) => `
        <radialGradient id="new-year-glow-${i}">
            <stop offset="0" stop-color="${color}" stop-opacity=".9"/>
            <stop offset=".32" stop-color="${color}" stop-opacity=".5"/>
            <stop offset=".68" stop-color="${color}" stop-opacity=".13"/>
            <stop offset="1" stop-color="${color}" stop-opacity="0"/>
        </radialGradient>`).join('');

    function bulb(x, y, tilt, index) {
        const color = colors[index % colors.length];
        const delay = -(index * 1.7 % 4.8);
        return `<g transform="translate(${x} ${y}) rotate(${tilt})" style="color:${color}">
            <path d="M-1.7 0h3.4v3.7h-3.4z" fill="#506356"/>
            <circle class="new-year-halo" cy="7" r="17" fill="url(#new-year-glow-${index % colors.length})"
                    style="animation-delay:${delay}s"/>
            <path class="new-year-bulb" style="animation-delay:${delay}s"
                  d="M-1.7 3.2q-2.6 3.2-.5 6.6q2.2 4.2 4.4 0q2.1-3.4-.5-6.6z"/>
            <path d="M-1 5.4v1.7" stroke="white" opacity=".55" stroke-linecap="round"/>
        </g>`;
    }

    function hangLights() {
        const width = wire.clientWidth;
        const bounds = header.getBoundingClientRect();
        const logo = brand.getBoundingClientRect();
        const first = Math.min(width * .52, (logo.left - bounds.left + 45) * 2);
        const last = Math.min(width * .52, 420);
        const middle = width - first - last;
        const spans = width < 640 ? [first, width - first] : [first, middle * .51, middle * .49, last];
        let start = -5;
        let index = 0;
        let drawing = `<defs>${gradients}</defs>`;

        for (const [i, span] of spans.entries()) {
            const outer = i === 0 || i === spans.length - 1;
            const length = span + (i === spans.length - 1 ? 10 : 0);
            const peak = outer ? logo.top - bounds.top + 9 : 18 + i * 3;
            const x = t => start + length * t;
            const y = t => -4 + 4 * (peak + 4) * t * (1 - t);
            drawing += `<path d="M${start} -4 Q${x(.5)} ${2 * peak + 4} ${x(1)} -4"
                              fill="none" stroke="currentColor" stroke-width="1.3"/>`;

            const a = .38, b = a + Math.min(.09, 17 / length);
            drawing += `<path d="M${x(a)} ${y(a)} q4 -4 8 -2 L${x(b)} ${y(b)-1} L${x(a)} ${y(a)+.5}Z"
                              fill="#f7faf9" stroke="#b8c5c6" stroke-width=".6"/>`;

            const count = Math.max(2, Math.round(length / 78));
            for (let j = 0; j < count; j++) {
                const t = (j + .55) / count;
                drawing += bulb(x(t), y(t), -12 + 26 * t, index++);
            }
            start += length;
        }
        wire.innerHTML = drawing;
    }

    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('garland.css', document.currentScript.src);
    stylesheet.onload = () => {
        header.classList.add('new-year-header');
        header.append(wire);
        new ResizeObserver(hangLights).observe(wire);

        const snow = document.createElement('div');
        snow.className = 'new-year-snow';
        snow.setAttribute('aria-hidden', 'true');
        const flakeCount = 48;
        for (let i = 0; i < flakeCount; i++) {
            const flake = document.createElement('i');
            const duration = 16 + Math.random() * 10;
            flake.style.left = (i + Math.random()) * 100 / flakeCount + '%';
            flake.style.setProperty('--size', 2 + Math.random() * 2.5 + 'px');
            flake.style.setProperty('--drift', (Math.random() - .5) * 40 + 'px');
            flake.style.animationDuration = duration + 's';
            flake.style.animationDelay = -Math.random() * duration + 's';
            snow.append(flake);
        }
        document.body.append(snow);
    };
    document.head.append(stylesheet);
})();
