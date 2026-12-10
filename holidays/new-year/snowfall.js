function startSnowfall() {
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
}
