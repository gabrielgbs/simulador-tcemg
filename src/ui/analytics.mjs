export function registrarHit() {
    const host = window.location.hostname;
    const isLocalhost = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local');
    const isFileProtocol = window.location.protocol === 'file:';
    const ua = navigator.userAgent || '';
    const isAutomationBrowser = Boolean(
        window.navigator.webdriver ||
        window.__playwright__ ||
        window.__pw__ ||
        /playwright|puppeteer|selenium|webdriver|headless/i.test(ua)
    );

    if (isLocalhost || isFileProtocol || isAutomationBrowser) {
        console.log('[Analytics] Ambiente de teste/automação detectado: hit ignorado.');
        return;
    }

    const pixel = new Image();
    pixel.src = 'https://hitscounter.dev/api/hit?url=https%3A%2F%2Fgabrielgbs.github.io%2Fsimulador-tcemg%2F&label=Visitas&icon=suit-heart-fill&color=%230d6efd&message=&style=flat&tz=UTC';
}
