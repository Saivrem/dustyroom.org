(() => {
    const header = document.querySelector('header');
    const brand = header.querySelector('.brand');
    const colors = ['#e74739', '#40ad59', '#edbf2d', '#408ee0', '#ed842f'];
    const wire = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    wire.classList.add('new-year-garland');
    wire.setAttribute('aria-hidden', 'true');

    const glassShape = 'M-1.65 3.2 C-2 4.6-4.15 5.5-4.15 7.6 C-4.15 10.2-2.15 13.4-.6 14.55 Q0 15 .6 14.55 C2.15 13.4 4.15 10.2 4.15 7.6 C4.15 5.5 2 4.6 1.65 3.2Z';
    const gradients = colors.map((color, i) => `
        <radialGradient id="new-year-glow-${i}">
            <stop offset="0" stop-color="${color}" stop-opacity="1"/>
            <stop offset=".32" stop-color="${color}" stop-opacity=".76"/>
            <stop offset=".68" stop-color="${color}" stop-opacity=".22"/>
            <stop offset="1" stop-color="${color}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="new-year-glass-${i}" cx=".32" cy=".34" r=".76"
                        style="color:color-mix(in srgb, ${color} var(--new-year-glass, 55%), #605a56)">
            <stop offset="0" stop-color="color-mix(in srgb, currentColor 55%, white)"/>
            <stop offset=".45" stop-color="currentColor"/>
            <stop offset="1" stop-color="color-mix(in srgb, currentColor 42%, #211f25)"/>
        </radialGradient>`).join('');

    function timing(index) {
        const period = 5.8 + (index * .137 % .4);
        return `animation-delay:-${index * 2.12 % period}s;animation-duration:${period}s`;
    }

    function bulb(x, y, tilt, index) {
        const shade = index % colors.length;
        const scale = 1.12;
        return `<g class="new-year-lamp" style="${timing(index)}" transform="translate(${x} ${y}) rotate(${tilt})">
            <g class="pendulum">
                <circle class="new-year-halo" cy="${8.1 * scale}" r="23" fill="url(#new-year-glow-${shade})"/>
                <g transform="scale(${scale})">
                    <path d="M-1.7 0h3.4v3.7h-3.4z" fill="#506356"/>
                    <path class="new-year-bulb" fill="url(#new-year-glass-${shade})"
                          d="${glassShape}"/>
                    <path d="M-.9 3.4L-2.1 8.1M.9 3.4l1.2 4.7" fill="none" stroke="#77654d" stroke-width=".28"/>
                    <path class="new-year-filament" d="M-2.1 8.1q.3-1 .6 0t.6 0t.6 0t.6 0t.6 0t.6 0t.6 0"
                          fill="none" stroke-width=".46" stroke-linecap="round"/>
                    <g clip-path="url(#new-year-glass-clip)">
                        <ellipse class="new-year-core" cy="8.1" rx="11" ry="14" fill="url(#new-year-heat)"/>
                    </g>
                    <path fill="none" d="M-1.3 4.9q-1.2 1.1-1 3" stroke="white" opacity=".78" stroke-linecap="round"/>
                </g>
            </g>
        </g>`;
    }

    function hangLights() {
        const width = wire.clientWidth;
        const bounds = header.getBoundingClientRect();
        const logo = brand.getBoundingClientRect();
        const spanCount = width < 640 ? 2 : 4;
        const length = width / spanCount;
        let index = 0;
        let drawing = `<defs>${gradients}
            <clipPath id="new-year-glass-clip"><path d="${glassShape}"/></clipPath>
            <radialGradient id="new-year-heat">
                <stop offset=".43" stop-color="#fffdf2"/>
                <stop offset=".67" stop-color="#fff4c9" stop-opacity=".78"/>
                <stop offset="1" stop-color="#fff4c9" stop-opacity="0"/>
            </radialGradient>
        </defs>`;

        for (let i = 0; i < spanCount; i++) {
            const start = i * length;
            const outer = i === 0 || i === spanCount - 1;
            const peak = outer ? logo.top - bounds.top + 9 : 18 + i * 3;
            const x = t => start + length * t;
            const y = t => -4 + 4 * (peak + 4) * t * (1 - t);
            drawing += `<g class="wire-arc" style="--depth:${peak + 4}"><path class="sagging-wire" d="M${start} -4 Q${x(.5)} ${2 * peak + 4} ${x(1)} -4"
                              fill="none" stroke="currentColor" stroke-width="1.3"/>`;

            const count = Math.max(2, Math.round(length / 78));
            const nearest = Math.floor(Math.random() * count);
            const tSnow = (nearest + .55) / count;
            const slope = 4 * (peak + 4) * (1 - 2 * tSnow) / length;
            const hue = colors[(index + nearest) % colors.length];
            drawing += `<g class="wire-attachment" style="--weight:${4 * tSnow * (1 - tSnow)}">
                <g transform="translate(${x(tSnow)} ${y(tSnow)}) rotate(${Math.atan(slope) * 180 / Math.PI})">
                    <g class="wire-light" style="${timing(index + nearest)};color:${hue}">
                        <g class="wire-bank" style="--duration:${8 + 4 * Math.random()}s">
                            <path fill="#edf3f5" d="M-12 0C-9 0-8-2-5-2S0-4 3-3S8-.4 12 0Q0 1-12 0Z"/>
                            <path class="reflection" fill="currentColor" d="M-11 0Q0-2.3 11 0Q0 1-11 0Z"/>
                        </g>
                    </g>
                </g></g>`;
            for (let j = 0; j < count; j++) {
                const t = (j + .55) / count;
                drawing += `<g class="wire-attachment" style="--weight:${4 * t * (1 - t)}">${bulb(x(t), y(t), -12 + 26 * t, index++)}</g>`;
            }
            drawing += `</g>`;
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
        const sizes = [6, 7.3, 8.7, 10];
        const patterns = ['0%', '25%', '50%', '75%', '100%'];
        const opacities = [0.32, 0.48, 0.64];

        function chooseFlake(flake) {
            const size = sizes[Math.floor(Math.random() * sizes.length)];
            const pattern = patterns[Math.floor(Math.random() * patterns.length)];
            const opacity = opacities[Math.floor(Math.random() * opacities.length)];
            flake.style.setProperty('--size', size + 'px');
            flake.style.setProperty('--pattern', pattern);
            flake.style.setProperty('--flake-opacity', opacity);
        }

        snow.addEventListener('animationiteration', event => chooseFlake(event.target));
        const flakeCount = 300;
        for (let i = 0; i < flakeCount; i++) {
            const flake = document.createElement('i');
            const duration = (16 + Math.random() * 10) / .6;
            flake.style.left = (i + Math.random()) * 100 / flakeCount + '%';
            chooseFlake(flake);
            flake.style.setProperty('--drift', (Math.random() - .5) * 40 + 'px');
            flake.style.animationDuration = duration + 's';
            flake.style.animationDelay = -Math.random() * duration + 's';
            snow.append(flake);
        }
        document.body.append(snow);

        const ledges = document.createElement('script');
        ledges.src = new URL('snow-ledges.js', stylesheet.href);
        document.head.append(ledges);
    };
    document.head.append(stylesheet);
})();
