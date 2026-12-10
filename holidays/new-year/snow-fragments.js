function createSnowFragments() {
    const fragments = document.createElement('div');
    fragments.className = 'new-year-fragments';
    fragments.setAttribute('aria-hidden', 'true');
    document.body.append(fragments);

    function release(flake, x, y, swipe) {
        fragments.append(flake);
        flake.style.left = x + 'px';
        flake.style.top = y + 'px';
        const spread = swipe ? swipe.x * swipe.distance * (.65 + Math.random() * .5) : (Math.random() - .5) * 28;
        const lift = swipe ? swipe.y * swipe.distance * .65 - 5 - Math.random() * 6 : -4;
        const drift = spread + (Math.random() - .5) * 28;
        const speed = innerHeight / (27 + Math.random() * 16);
        const fallTime = Math.max(0, innerHeight - y + flake.offsetWidth + 4) / speed * 1000;
        const duration = 220 + fallTime;
        const end = `calc(100dvh - ${y}px + ${flake.offsetWidth + 2}px)`;
        const flight = flake.animate([
            { transform: 'translate(0, 0)', opacity: .85, easing: 'ease-out' },
            { transform: `translate(${spread}px, ${lift}px) rotate(12deg)`, opacity: .68, offset: 220 / duration },
            { transform: `translate(${drift}px, ${end}) rotate(85deg)`, opacity: .68 }
        ], { duration, fill: 'forwards' });
        flight.onfinish = () => flake.remove();
    }

    function dropFragments(box, onWire, swipe) {
        const count = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < count; i++) {
            const flake = document.createElement('i');
            flake.className = 'loose-flake';
            const size = (onWire ? 3 : 4) + Math.random() * 3;
            flake.style.width = flake.style.height = size + 'px';
            flake.style.setProperty('--pattern', Math.floor(Math.random() * 5) * 25 + '%');
            release(flake, box.left + box.width * (i + .5) / count, box.top, swipe);
        }
    }

    return { drop: dropFragments, clear: () => fragments.replaceChildren() };
}
