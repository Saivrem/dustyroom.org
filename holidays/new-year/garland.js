function hangGarland(header, artwork) {
    const brand = header.querySelector('.brand');
    const colors = ['#e74739', '#40ad59', '#edbf2d', '#408ee0', '#ed842f'];
    const svg = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
    const wire = svg('svg');
    wire.classList.add('new-year-garland');
    wire.setAttribute('aria-hidden', 'true');

    const definitions = document.importNode(artwork.querySelector('defs'), true);
    const bulb = document.importNode(artwork.querySelector('.new-year-lamp'), true);
    const snow = document.importNode(artwork.querySelector('.wire-attachment'), true);
    for (const gradient of definitions.querySelectorAll('#glow, #glass')) {
        colors.forEach((color, i) => {
            const copy = gradient.cloneNode(true);
            copy.id = 'new-year-' + gradient.id + '-' + i;
            copy.style.setProperty('--bulb-color', color);
            definitions.append(copy);
        });
        gradient.remove();
    }

    bulb.querySelector('.new-year-bulb').setAttribute('d', definitions.querySelector('#new-year-glass-shape').getAttribute('d'));

    const arcs = svg('g');
    wire.append(definitions, arcs);
    header.classList.add('new-year-header');
    header.append(wire);

    function setPulse(element, index) {
        const period = 5.8 + index * .137 % .4;
        element.style.animationDelay = -(index * 2.12 % period) + 's';
        element.style.animationDuration = period + 's';
    }

    function layout() {
        const width = wire.clientWidth;
        if (!width) return;
        const logoTop = brand.getBoundingClientRect().top - header.getBoundingClientRect().top;
        const spanCount = width < 640 ? 2 : 4;
        const length = width / spanCount;
        let index = 0;
        arcs.replaceChildren();
        for (let i = 0; i < spanCount; i++) {
            const peak = i === 0 || i === spanCount - 1 ? logoTop + 9 : 18 + i * 3;
            const x = t => length * (i + t);
            const weight = t => 4 * t * (1 - t);
            const y = t => -4 + (peak + 4) * weight(t);
            const arc = svg('g');
            arc.classList.add('wire-arc');
            arc.style.setProperty('--depth', peak + 4);
            const path = svg('path');
            path.classList.add('sagging-wire');
            path.setAttribute('d', `M${x(0)} -4 Q${x(.5)} ${2 * peak + 4} ${x(1)} -4`);
            arc.append(path);

            const count = Math.max(2, Math.round(length / 78));
            const nearest = Math.floor(Math.random() * count);
            const tSnow = (nearest + .55) / count;
            const slope = 4 * (peak + 4) * (1 - 2 * tSnow) / length;
            const attachment = snow.cloneNode(true);
            attachment.style.setProperty('--weight', weight(tSnow));
            attachment.firstElementChild.setAttribute('transform',
                `translate(${x(tSnow)} ${y(tSnow)}) rotate(${Math.atan(slope) * 180 / Math.PI})`);
            const reflection = attachment.querySelector('.wire-light');
            setPulse(reflection, index + nearest);
            reflection.style.color = colors[(index + nearest) % colors.length];
            attachment.querySelector('.wire-bank').style.setProperty('--duration', 8 + 4 * Math.random() + 's');
            arc.append(attachment);

            for (let j = 0; j < count; j++, index++) {
                const t = (j + .55) / count;
                const hanger = svg('g');
                hanger.classList.add('wire-attachment');
                hanger.style.setProperty('--weight', weight(t));
                const lamp = bulb.cloneNode(true);
                lamp.setAttribute('transform', `translate(${x(t)} ${y(t)}) rotate(${-12 + 26 * t})`);
                setPulse(lamp, index);
                const shade = index % colors.length;
                lamp.querySelector('.new-year-halo').setAttribute('fill', `url(#new-year-glow-${shade})`);
                lamp.querySelector('.new-year-bulb').setAttribute('fill', `url(#new-year-glass-${shade})`);
                hanger.append(lamp);
                arc.append(hanger);
            }
            arcs.append(arc);
        }
    }

    new ResizeObserver(layout).observe(wire);
    return wire;
}
