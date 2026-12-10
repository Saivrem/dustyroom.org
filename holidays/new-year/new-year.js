(() => {
    const base = document.currentScript.src;

    function loadScript(name) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = new URL(name, base);
            script.onload = resolve;
            script.onerror = reject;
            document.head.append(script);
        });
    }

    function loadStyles() {
        return new Promise((resolve, reject) => {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = new URL('new-year.css', base);
            link.onload = resolve;
            link.onerror = reject;
            document.head.append(link);
        });
    }

    function loadArtwork() {
        // The sandboxed SVG also works when the site is opened directly from disk.
        return new Promise(resolve => {
            const frame = document.createElement('iframe');
            frame.hidden = true;
            frame.sandbox = 'allow-scripts';
            frame.src = new URL('garland.svg', base);
            function receive(event) {
                if (event.source !== frame.contentWindow || event.origin !== 'null') return;
                window.removeEventListener('message', receive);
                frame.remove();
                resolve(new DOMParser().parseFromString(event.data, 'image/svg+xml'));
            }
            window.addEventListener('message', receive);
            document.body.append(frame);
        });
    }

    async function start() {
        const [artwork] = await Promise.all([
            loadArtwork(), loadStyles(), ...[
                'garland.js', 'garland-motion.js', 'snowfall.js', 'snow-fragments.js', 'snow-ledges.js'
            ].map(loadScript)
        ]);
        const wire = hangGarland(document.querySelector('header'), artwork);
        const fragments = createSnowFragments();
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        const motion = attachGarlandMotion(wire, fragments, reduced);
        startSnowLedges(motion, fragments, reduced);
        startSnowfall();
    }

    start();
})();
