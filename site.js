const root = document.documentElement;
const themePicker = document.querySelector('#theme');
themePicker.value = root.dataset.theme || 'system';
themePicker.addEventListener('change', () => {
    const theme = themePicker.value;
    if (theme === 'system') {
        delete root.dataset.theme;
    } else {
        root.dataset.theme = theme;
    }

    try {
        if (theme === 'system') {
            localStorage.removeItem('theme');
        } else {
            localStorage.setItem('theme', theme);
        }
    } catch {
    }
});

function guessPlatform(nav, hints = {}) {
    const ua = nav.userAgent;
    if (nav.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(ua) ||
        (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1)) return '';
    const os = nav.userAgentData?.platform || nav.platform || ua;
    if (/CrOS|Chrome OS/i.test(os + ' ' + ua)) return 'chromeos';
    if (/FreeBSD/i.test(os + ' ' + ua)) return 'freebsd';
    const mac = /mac/i.test(os);
    const family = mac ? 'mac' : /win/i.test(os) ? 'windows' : /linux/i.test(os) ? 'linux' : '';
    if (!family) return '';

    // Safari reports Intel on Apple Silicon as well. Only use explicit CPU evidence on macOS.
    const cpu = hints.architecture || '';
    let arch = '';
    if (/arm/i.test(cpu) && hints.bitness === '64') arch = 'arm64';
    else if (/x86/i.test(cpu) && hints.bitness === '64') arch = 'x64';
    else if (!mac && !cpu && !nav.userAgentData && !/Chrome\//i.test(ua)) {
        if (/aarch64|arm64/i.test(ua)) arch = 'arm64';
        else if (/x86_64|Win64|WOW64|amd64|x64/i.test(ua)) arch = 'x64';
    }
    if (arch) return family + '-' + arch;
    return family;
}

async function loadDownloads(panel) {
    const repo = 'Saivrem/yonaka-' + panel.dataset.product;
    const select = panel.querySelector('select');
    const packages = panel.querySelector('.packages');
    const macHelp = document.querySelector('#mac-help');
    const ru = document.documentElement.lang === 'ru';
    const say = (en, translation) => ru ? translation : en;
    const assets = [];
    const platforms = new Map();
    let detected = guessPlatform(navigator);
    let loaded = false;
    let failed = false;
    let manual = false;

    function note(text) {
        const item = document.createElement('small');
        item.textContent = text;
        packages.append(item);
    }

    function render() {
        const platform = select.value;
        const mac = platform.startsWith('mac-');
        macHelp.hidden = !mac;
        if (!mac) macHelp.open = false;
        packages.replaceChildren();
        if (failed) return note(say('Open GitHub below for the latest downloads.', 'Актуальные сборки доступны по ссылке на GitHub ниже.'));
        if (!loaded) return note(say('Loading release…', 'Загружаем релиз…'));
        if (!platform) {
            const prompt = say('Which computer are you downloading for?', 'Для какого компьютера скачать?');
            if (manual || !detected) return note(prompt);
            const [os, arch] = detected.split('-');
            const available = [...platforms].filter(([id]) => id.startsWith(os + '-'));
            if (arch || !available.length) {
                const name = {mac: 'macOS', windows: 'Windows', linux: 'Linux', chromeos: 'ChromeOS', freebsd: 'FreeBSD'}[os];
                const chip = os === 'mac' && arch === 'x64' ? 'Intel' : arch;
                const device = chip ? name + ' · ' + chip : name;
                return note(say('This release has no native build for ', 'В этом релизе нет сборки для ') + device + '. ' + prompt);
            }
            const options = available.map(([, label]) => label).join(', ');
            note(say('Available for ', 'Доступные сборки: ') + options + '.');
            if (os === 'mac') note(say('Check your chip in  → About This Mac.', 'Посмотри модель чипа в  → «Об этом Mac».'));
            return;
        }
        const builds = assets.filter(build => build.platform === platform);
        for (const [i, build] of builds.entries()) {
            const link = document.createElement('a');
            link.href = build.url;
            const chip = build.os === 'mac' ? (build.arch === 'arm64' ? 'Apple Silicon' : 'Intel') : build.arch;
            const format = build.format === 'deb' ? 'Debian/Ubuntu · DEB' :
                build.format === 'tar.gz' ? say('Manual install · tar.gz','Ручная установка · tar.gz') : build.format.toUpperCase();
            link.textContent = (i ? '' : say('Download','Скачать') + ' · ') + chip + ' · ' + format;
            if (!i) link.className = 'primary';
            packages.append(link);
        }
        if (mac) {
            const help = document.createElement('a');
            help.href = '#mac-help';
            help.textContent = say('First launch on macOS', 'Первый запуск на macOS');
            help.onclick = () => { macHelp.open = true; };
            packages.append(help);
        }
    }

    function selectDetected() {
        if (manual) return;
        if (detected === 'mac') {
            const macPlatforms = [...platforms.keys()].filter(id => id.startsWith('mac-'));
            select.value = macPlatforms.length === 1 ? macPlatforms[0] : '';
            return;
        }
        select.value = platforms.has(detected) ? detected : '';
    }

    select.addEventListener('change', () => { manual = true; render(); });
    render();
    navigator.userAgentData?.getHighEntropyValues?.(['architecture', 'bitness']).then(hints => {
        detected = guessPlatform(navigator, hints);
        selectDetected();
        render();
    }).catch(() => {});
    try {
        const res = await fetch('https://api.github.com/repos/' + repo + '/releases/latest');
        if (!res.ok) throw Error('Release unavailable');
        const release = await res.json();
        const order = ['dmg','msi','deb','zip','tar.gz','jar'];
        for (const asset of release.assets) {
            const match = /-(macos|windows|linux)-(arm64|x64)\.(dmg|msi|deb|zip|tar\.gz|jar)$/i.exec(asset.name.toLowerCase());
            if (!match || !asset.browser_download_url.startsWith('https://github.com/' + repo + '/releases/download/')) continue;
            const [, system, arch, format] = match;
            const os = system === 'macos' ? 'mac' : system;
            const platform = os + '-' + arch;
            const name = {mac: 'macOS', windows: 'Windows', linux: 'Linux'}[os];
            const cpu = os === 'mac' ? (arch === 'arm64' ? 'Apple Silicon' : 'Intel') : arch;
            platforms.set(platform, name + ' · ' + cpu);
            assets.push({os, arch, format, platform, url: asset.browser_download_url});
        }
        assets.sort((a,b) => order.indexOf(a.format) - order.indexOf(b.format));
        panel.querySelector('.version').textContent = release.tag_name;
        for (const [id, label] of platforms) select.add(new Option(label, id));
        selectDetected();
        panel.querySelector('.platform-control').hidden = platforms.size === 0;
        if (!platforms.size) throw Error('No platform packages');
        loaded = true;
    } catch { failed = true; }
    render();
}

document.querySelectorAll('.download').forEach(loadDownloads);

const decorationMode = window.siteConfig?.newYearDecoration;
const today = new Date();
const inSeason = (today.getMonth() === 11 && today.getDate() >= 15)
    || (today.getMonth() === 0 && today.getDate() <= 7);

if (decorationMode === 'on' || (decorationMode === 'auto' && inSeason)) {
    const script = document.createElement('script');
    script.src = new URL('holidays/new-year/new-year.js', document.currentScript.src);
    document.head.append(script);
}
