const root = document.documentElement;
document.querySelector('#theme').addEventListener('click', () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    try {
        localStorage.setItem('theme', root.dataset.theme);
    } catch {
    }
});

function label(name) {
    if (name.endsWith('.dmg')) return 'macOS · Apple Silicon · DMG';
    if (name.endsWith('.msi')) return 'Windows · x64 · MSI';
    if (name.endsWith('-windows-x64.zip')) return 'Windows · x64 · ZIP';
    if (name.endsWith('.deb')) return 'Linux · x64 · DEB';
    if (name.endsWith('.tar.gz')) return 'Linux · x64 · tar.gz';
    if (name.endsWith('.jar')) {
        if (name.includes('macos-arm64')) return 'macOS · Apple Silicon · JAR';
        if (name.includes('linux-x64')) return 'Linux · x64 · JAR';
        return 'Java · JAR';
    }
}

async function loadDownloads(menu) {
    const repo = 'Saivrem/yonaka-' + menu.dataset.product;
    try {
        const response = await fetch('https://api.github.com/repos/' + repo + '/releases/latest');
        if (!response.ok) return;
        const release = await response.json();
        const links = [];
        for (const asset of release.assets) {
            const text = label(asset.name);
            if (!text || !asset.browser_download_url.startsWith('https://github.com/' + repo + '/releases/download/')) continue;
            const link = document.createElement('a');
            link.textContent = text;
            link.href = asset.browser_download_url;
            links.push(link);
        }
        links.sort((a, b) => a.textContent.localeCompare(b.textContent));
        menu.querySelector('.assets').replaceChildren(...links);
    } catch { /* The static latest-release link stays available. */
    }
}

document.querySelectorAll('.download').forEach(loadDownloads);
