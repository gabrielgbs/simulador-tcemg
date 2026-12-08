import { obterVigencia } from './data/vigencias.mjs';
import { lerEstadoPersistido, obterModoSalvo, salvarEstadoPersistido } from './state/storage.mjs';
import { registrarHit } from './ui/analytics.mjs';
import {
    adicionarFilhoCrecheCarreira,
    alternarAbaCarreira,
    aplicarEstadoCarreira,
    atualizarAvisoReajuste,
    atualizarEstadoCamposCarreira,
    coletarEstadoFormularioCarreira,
    preencherConstantesLegais,
    preencherSelectsCarreira,
    renderizarListaFilhosCrecheCarreira,
    renderizarSimulacaoCarreira
} from './ui/carreiraView.mjs';
import {
    aplicarCenarioComparacao,
    atualizarEstadoAliquotaPrevcomComparacao,
    coletarParametrosComparacao,
    construirCamposComparacao,
    copiarParametrosComparacao,
    renderizarComparacao,
    trocarParametrosComparacao
} from './ui/comparacaoView.mjs';
import { alternarTemaManual, atualizarBotaoTema, inicializarTema } from './ui/theme.mjs';

const vigencia = obterVigencia();

function persistirTudo(modoForcado) {
    const modo = modoForcado || obterModoSalvo();
    const estadoCarreira = coletarEstadoFormularioCarreira();
    const comparacao = {
        a: coletarParametrosComparacao('a', vigencia),
        b: coletarParametrosComparacao('b', vigencia)
    };
    salvarEstadoPersistido({
        ...estadoCarreira,
        modo,
        comparacao
    });
}

function atualizarModoVisual(modoAtual) {
    document.querySelectorAll('.mode-btn').forEach((botao) => {
        botao.classList.toggle('active', botao.dataset.modo === modoAtual);
    });

    const emCarreira = modoAtual === 'carreira';
    const panelCarreira = document.getElementById('panel-carreira');
    const tableCarreira = document.getElementById('carreira-table-container');
    const panelComparacao = document.getElementById('panel-comparacao');
    const resultsComparacao = document.getElementById('comparacao-results');

    if (panelCarreira) panelCarreira.style.display = emCarreira ? 'block' : 'none';
    if (tableCarreira) tableCarreira.style.display = emCarreira ? 'block' : 'none';
    if (panelComparacao) panelComparacao.classList.toggle('active', !emCarreira);
    if (resultsComparacao) resultsComparacao.classList.toggle('active', !emCarreira);
}

function aoAlterarCarreira() {
    if (obterModoSalvo() === 'comparacao') {
        aoAlterarComparacao();
        return;
    }
    renderizarSimulacaoCarreira(vigencia);
    persistirTudo('carreira');
}

function aoAlterarComparacao() {
    renderizarComparacao(vigencia);
    persistirTudo('comparacao');
}

function alternarModo(modo) {
    persistirTudo(modo);
    atualizarModoVisual(modo);
    if (modo === 'carreira') {
        renderizarSimulacaoCarreira(vigencia);
    } else {
        renderizarComparacao(vigencia);
    }
}

function vincularEventos() {
    document.getElementById('themeToggleBtn')?.addEventListener('click', alternarTemaManual);

    document.querySelectorAll('.mode-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (btn.dataset.modo) {
                alternarModo(btn.dataset.modo);
            }
        });
    });

    document.querySelectorAll('#panel-carreira .tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (btn.dataset.tab) {
                alternarAbaCarreira(btn.dataset.tab, btn);
            }
        });
    });

    const painelCarreira = document.getElementById('panel-carreira');
    painelCarreira?.querySelectorAll('input, select').forEach((campo) => {
        campo.addEventListener('change', () => {
            if (campo.id === 'modoReajuste') {
                atualizarAvisoReajuste();
            }
            if (campo.id === 'regimePrevidencia') {
                atualizarEstadoCamposCarreira();
            }
            aoAlterarCarreira();
        });
    });

    document.getElementById('btnAdicionarCrecheCarreira')?.addEventListener('click', () => {
        adicionarFilhoCrecheCarreira(aoAlterarCarreira);
    });

    document.getElementById('btnCopiarAParaB')?.addEventListener('click', () => {
        copiarParametrosComparacao('a', 'b', aoAlterarComparacao);
    });
    document.getElementById('btnTrocarAB')?.addEventListener('click', () => {
        trocarParametrosComparacao(aoAlterarComparacao);
    });
    document.getElementById('btnCopiarBParaA')?.addEventListener('click', () => {
        copiarParametrosComparacao('b', 'a', aoAlterarComparacao);
    });
}

function inicializarInterface() {
    preencherSelectsCarreira(vigencia);
    preencherConstantesLegais(vigencia);
    construirCamposComparacao(vigencia, aoAlterarComparacao);
    renderizarListaFilhosCrecheCarreira([], aoAlterarCarreira);
    vincularEventos();

    const persistido = lerEstadoPersistido();
    if (persistido.encontrado) {
        aplicarEstadoCarreira(persistido.carreira, aoAlterarCarreira);
        if (persistido.comparacao?.a) {
            aplicarCenarioComparacao('a', persistido.comparacao.a, aoAlterarComparacao);
        }
        if (persistido.comparacao?.b) {
            aplicarCenarioComparacao('b', persistido.comparacao.b, aoAlterarComparacao);
        }
        if (persistido.migradoDeLegado) {
            persistirTudo(persistido.modo);
        }
    }

    atualizarEstadoCamposCarreira();
    atualizarEstadoAliquotaPrevcomComparacao();
    atualizarModoVisual(persistido.modo);
    renderizarSimulacaoCarreira(vigencia);
    renderizarComparacao(vigencia);
    atualizarBotaoTema();
    atualizarAvisoReajuste();
}

inicializarTema();
registrarHit();

if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', inicializarInterface);
} else {
    inicializarInterface();
}
