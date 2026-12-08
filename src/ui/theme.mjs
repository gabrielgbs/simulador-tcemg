import {
    lerAparenciaSalva,
    lerPaletaSalva,
    PALETA_PADRAO,
    salvarAparencia,
    salvarPaleta
} from '../state/storage.mjs';

function prefereEscuroSistema() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}

export function resolverTemaEfetivo(aparencia) {
    if (aparencia === 'dark') return 'dark';
    if (aparencia === 'light') return 'light';
    return prefereEscuroSistema() ? 'dark' : 'light';
}

export function aplicarPaletaETema(paleta, aparencia) {
    const paletaFinal = paleta || lerPaletaSalva() || PALETA_PADRAO;
    const aparenciaFinal = aparencia || lerAparenciaSalva();
    const temaEfetivo = resolverTemaEfetivo(aparenciaFinal);

    document.documentElement.setAttribute('data-palette', paletaFinal);
    document.documentElement.setAttribute('data-theme', temaEfetivo);

    atualizarControlesTema(paletaFinal, aparenciaFinal, temaEfetivo);
}

export function atualizarControlesTema(
    paleta = lerPaletaSalva(),
    aparencia = lerAparenciaSalva(),
    temaEfetivo = document.documentElement.getAttribute('data-theme') || resolverTemaEfetivo(aparencia)
) {
    const btnTema = document.getElementById('themeToggleBtn');
    if (btnTema) {
        btnTema.title = temaEfetivo === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro';
        btnTema.setAttribute('aria-label', btnTema.title);
    }

    document.querySelectorAll('[data-paleta]').forEach((btn) => {
        const ativo = btn.dataset.paleta === paleta;
        btn.setAttribute('aria-checked', String(ativo));
        btn.classList.toggle('is-selected', ativo);
    });

    document.querySelectorAll('[data-aparencia]').forEach((btn) => {
        const ativo = btn.dataset.aparencia === aparencia;
        btn.classList.toggle('is-active', ativo);
        btn.setAttribute('aria-pressed', String(ativo));
    });
}

export function selecionarPaleta(paleta) {
    salvarPaleta(paleta);
    aplicarPaletaETema(paleta, lerAparenciaSalva());
}

export function selecionarAparencia(aparencia) {
    salvarAparencia(aparencia);
    aplicarPaletaETema(lerPaletaSalva(), aparencia);
}

export function alternarTemaManual() {
    const temaAtual = document.documentElement.getAttribute('data-theme');
    const novoTema = temaAtual === 'dark' ? 'light' : 'dark';
    selecionarAparencia(novoTema);
}

export function vincularPopoverPaleta() {
    const btnMenu = document.getElementById('btnPaletaMenu');
    const popover = document.getElementById('paletaPopover');
    if (!btnMenu || !popover) return;

    const fechar = () => {
        popover.hidden = true;
        btnMenu.setAttribute('aria-expanded', 'false');
    };

    btnMenu.addEventListener('click', (event) => {
        event.stopPropagation();
        const abrir = popover.hidden;
        popover.hidden = !abrir;
        btnMenu.setAttribute('aria-expanded', String(abrir));
    });

    document.addEventListener('click', (event) => {
        if (!popover.hidden && !popover.contains(event.target) && !btnMenu.contains(event.target)) {
            fechar();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !popover.hidden) {
            fechar();
            btnMenu.focus();
        }
    });

    popover.querySelectorAll('[data-paleta]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (btn.dataset.paleta) {
                selecionarPaleta(btn.dataset.paleta);
            }
            fechar();
        });
    });

    popover.querySelectorAll('[data-aparencia]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (btn.dataset.aparencia) {
                selecionarAparencia(btn.dataset.aparencia);
            }
        });
    });
}

export function inicializarTema() {
    aplicarPaletaETema();
    if (window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
            if (lerAparenciaSalva() === 'sistema') {
                aplicarPaletaETema(lerPaletaSalva(), 'sistema');
            }
        });
    }
}
