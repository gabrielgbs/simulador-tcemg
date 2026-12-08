import { CHAVE_STORAGE_TEMA } from '../state/storage.mjs';

export function aplicarTemaInicial() {
    const salvo = localStorage.getItem(CHAVE_STORAGE_TEMA);
    if (salvo === 'dark' || salvo === 'light') {
        document.documentElement.setAttribute('data-theme', salvo);
    } else {
        const prefereEscuro = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', prefereEscuro ? 'dark' : 'light');
    }
}

export function atualizarBotaoTema() {
    const temaAtual = document.documentElement.getAttribute('data-theme');
    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
        btn.title = temaAtual === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro';
        btn.setAttribute('aria-label', btn.title);
    }
}

export function alternarTemaManual() {
    const temaAtual = document.documentElement.getAttribute('data-theme');
    const novoTema = temaAtual === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', novoTema);
    localStorage.setItem(CHAVE_STORAGE_TEMA, novoTema);
    atualizarBotaoTema();
}

export function inicializarTema() {
    aplicarTemaInicial();
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem(CHAVE_STORAGE_TEMA)) {
            document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light');
            atualizarBotaoTema();
        }
    });
}
