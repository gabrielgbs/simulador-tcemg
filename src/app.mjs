import { obterVigencia } from './data/vigencias.mjs';
import { converterCarreiraParaCenarioComparacao } from './engine/calculo.mjs';
import { lerEstadoPersistido, obterModoSalvo, salvarEstadoPersistido } from './state/storage.mjs';
import { registrarHit } from './ui/analytics.mjs';
import {
    adicionarFilhoCrecheCarreira,
    alternarAbaCarreira,
    alternarTitulacaoCarreira,
    aplicarEstadoCarreira,
    atualizarAvisoReajuste,
    atualizarEstadoCamposCarreira,
    coletarEstadoFormularioCarreira,
    coletarParametrosCarreira,
    definirDecimoTerceiroCarreira,
    definirModoContracheque,
    definirModoReajusteCarreira,
    definirTabelaCompacta,
    preencherConstantesLegais,
    preencherSelectsCarreira,
    renderizarListaFilhosCrecheCarreira,
    renderizarSimulacaoCarreira,
    restaurarPadraoCarreira,
    sincronizarSlidersCarreira
} from './ui/carreiraView.mjs';
import {
    alternarTodasSecoesComparacao,
    aplicarCenarioComparacao,
    atualizarEstadoCamposComparacao,
    coletarParametrosComparacao,
    construirCamposComparacao,
    copiarParametrosComparacao,
    renderizarComparacao,
    restaurarPadraoComparacao,
    trocarParametrosComparacao
} from './ui/comparacaoView.mjs';
import { fecharDrawerContracheque } from './ui/contrachequeView.mjs';
import {
    alternarTemaManual,
    atualizarControlesTema,
    inicializarTema,
    vincularPopoverPaleta
} from './ui/theme.mjs';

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
        const ativo = botao.dataset.modo === modoAtual;
        botao.classList.toggle('active', ativo);
        botao.setAttribute('aria-pressed', String(ativo));
    });

    const emCarreira = modoAtual === 'carreira';
    const panelCarreira = document.getElementById('panel-carreira');
    const kpisCarreira = document.getElementById('carreira-kpis');
    const tableCarreira = document.getElementById('carreira-table-container');
    const detalheInline = document.getElementById('carreira-detalhe-inline');
    const panelComparacao = document.getElementById('panel-comparacao');
    const resultsComparacao = document.getElementById('comparacao-results');

    if (panelCarreira) panelCarreira.style.display = emCarreira ? 'block' : 'none';
    if (kpisCarreira) kpisCarreira.style.display = emCarreira ? 'grid' : 'none';
    if (tableCarreira) tableCarreira.style.display = emCarreira ? 'block' : 'none';
    if (!emCarreira) {
        fecharDrawerContracheque();
        if (detalheInline) detalheInline.hidden = true;
    }
    if (panelComparacao) panelComparacao.classList.toggle('active', !emCarreira);
    if (resultsComparacao) resultsComparacao.classList.toggle('active', !emCarreira);
}

function aoAlterarCarreira() {
    if (obterModoSalvo() === 'comparacao') {
        aoAlterarComparacao();
        return;
    }
    renderizarSimulacaoCarreira(vigencia, () => persistirTudo('carreira'));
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
        renderizarSimulacaoCarreira(vigencia, () => persistirTudo('carreira'));
    } else {
        renderizarComparacao(vigencia);
    }
}

function importarCarreiraParaCenario(codigo, botao) {
    const parametrosCarreira = coletarParametrosCarreira();
    const cenarioConvertido = converterCarreiraParaCenarioComparacao(parametrosCarreira, vigencia);
    aplicarCenarioComparacao(codigo, cenarioConvertido, aoAlterarComparacao);
    atualizarEstadoCamposComparacao(vigencia);
    aoAlterarComparacao();

    if (botao) {
        const textoOriginal = botao.dataset.labelOriginal || botao.textContent;
        botao.dataset.labelOriginal = textoOriginal;
        botao.textContent = '✓ Importado!';
        botao.classList.add('importado');
        window.clearTimeout(Number(botao.dataset.timeoutId || 0));
        botao.dataset.timeoutId = String(window.setTimeout(() => {
            botao.textContent = textoOriginal;
            botao.classList.remove('importado');
        }, 1500));
    }
}

function vincularSliderComInput(rangeId, inputId, minRange, maxRange) {
    const range = document.getElementById(rangeId);
    const input = document.getElementById(inputId);
    if (!range || !input) return;

    range.addEventListener('input', () => {
        input.value = range.value;
        aoAlterarCarreira();
    });

    input.addEventListener('input', () => {
        const val = parseFloat(input.value);
        if (Number.isFinite(val)) {
            range.value = String(Math.min(maxRange, Math.max(minRange, val)));
        }
    });
}

function vincularEventos() {
    const minimoAsscontas = vigencia.constantes.MENSALIDADE_ASSCONTAS;
    const minPrevcom = vigencia.constantes.ALIQUOTA_MIN_PREVCOM;
    const maxPrevcom = vigencia.constantes.ALIQUOTA_MAX_PREVCOM;

    document.getElementById('themeToggleBtn')?.addEventListener('click', alternarTemaManual);
    vincularPopoverPaleta();

    document.getElementById('btnRestaurarPadrao')?.addEventListener('click', () => {
        if (obterModoSalvo() === 'comparacao') {
            restaurarPadraoComparacao(vigencia, aoAlterarComparacao);
            aoAlterarComparacao();
        } else {
            restaurarPadraoCarreira(aoAlterarCarreira);
            aoAlterarCarreira();
        }
    });

    document.querySelectorAll('.mode-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (btn.dataset.modo) {
                alternarModo(btn.dataset.modo);
            }
        });
    });

    const abas = Array.from(document.querySelectorAll('#panel-carreira .tab-btn'));
    abas.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
            if (btn.dataset.tab) {
                alternarAbaCarreira(btn.dataset.tab, btn);
            }
        });
        btn.addEventListener('keydown', (event) => {
            let alvoIdx = null;
            if (event.key === 'ArrowRight') alvoIdx = (idx + 1) % abas.length;
            else if (event.key === 'ArrowLeft') alvoIdx = (idx - 1 + abas.length) % abas.length;
            else if (event.key === 'Home') alvoIdx = 0;
            else if (event.key === 'End') alvoIdx = abas.length - 1;

            if (alvoIdx !== null) {
                event.preventDefault();
                const alvo = abas[alvoIdx];
                if (alvo.dataset.tab) {
                    alternarAbaCarreira(alvo.dataset.tab, alvo);
                    alvo.focus();
                }
            }
        });
    });

    document.getElementById('titulacaoMestrado')?.addEventListener('click', () => {
        alternarTitulacaoCarreira('mestrado');
        aoAlterarCarreira();
    });
    document.getElementById('titulacaoDoutorado')?.addEventListener('click', () => {
        alternarTitulacaoCarreira('doutorado');
        aoAlterarCarreira();
    });

    document.querySelectorAll('#modoReajustePills [data-val]').forEach((btn) => {
        btn.addEventListener('click', () => {
            definirModoReajusteCarreira(btn.dataset.val);
            aoAlterarCarreira();
        });
    });

    document.querySelectorAll('#decimoTerceiroPills [data-val]').forEach((btn) => {
        btn.addEventListener('click', () => {
            definirDecimoTerceiroCarreira(btn.dataset.val);
            aoAlterarCarreira();
        });
    });

    vincularSliderComInput('pontosADERange', 'pontosADE', 0, 100);
    vincularSliderComInput('correcaoInflacaoRange', 'correcaoInflacao', 0, 15);
    vincularSliderComInput('aliquotaPrevcomRange', 'aliquotaPrevcom', minPrevcom, maxPrevcom);

    const painelCarreira = document.getElementById('panel-carreira');
    painelCarreira?.querySelectorAll('input, select').forEach((campo) => {
        if (campo.type === 'range') return;
        if (campo.tagName === 'INPUT' && campo.type === 'number') {
            campo.addEventListener('input', () => {
                aoAlterarCarreira();
            });
        }
        campo.addEventListener('change', () => {
            if (campo.id === 'regimePrevidencia' || campo.id === 'associadoAsscontas' || campo.id === 'anoInicial') {
                atualizarEstadoCamposCarreira();
            }
            if (campo.id === 'valorAsscontas') {
                const numero = parseFloat(campo.value);
                if (!Number.isFinite(numero) || numero < minimoAsscontas) {
                    campo.value = minimoAsscontas.toFixed(2);
                }
            }
            if (campo.id === 'aliquotaPrevcom') {
                const numero = parseFloat(campo.value);
                if (!Number.isFinite(numero) || numero < minPrevcom) {
                    campo.value = String(minPrevcom);
                } else if (numero > maxPrevcom) {
                    campo.value = String(maxPrevcom);
                }
                sincronizarSlidersCarreira();
            }
            aoAlterarCarreira();
        });
    });

    document.getElementById('btnAdicionarCrecheCarreira')?.addEventListener('click', () => {
        adicionarFilhoCrecheCarreira(aoAlterarCarreira);
    });

    document.getElementById('btnTabelaCompacta')?.addEventListener('click', () => {
        definirTabelaCompacta(true);
        aoAlterarCarreira();
    });
    document.getElementById('btnTabelaCompleta')?.addEventListener('click', () => {
        definirTabelaCompacta(false);
        aoAlterarCarreira();
    });

    document.getElementById('selModoContracheque')?.addEventListener('change', (e) => {
        definirModoContracheque(e.target.value, false, () => persistirTudo('carreira'));
    });

    document.getElementById('drawerOverlay')?.addEventListener('click', (e) => {
        if (e.target.id === 'drawerOverlay') {
            fecharDrawerContracheque();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            fecharDrawerContracheque();
        }
    });

    document.getElementById('btnCopiarAParaB')?.addEventListener('click', () => {
        copiarParametrosComparacao('a', 'b', vigencia, aoAlterarComparacao);
    });
    document.getElementById('btnTrocarAB')?.addEventListener('click', () => {
        trocarParametrosComparacao(vigencia, aoAlterarComparacao);
    });
    document.getElementById('btnCopiarBParaA')?.addEventListener('click', () => {
        copiarParametrosComparacao('b', 'a', vigencia, aoAlterarComparacao);
    });
    document.getElementById('btnAlternarSecoesComparacao')?.addEventListener('click', () => {
        alternarTodasSecoesComparacao();
    });

    const btnImportarA = document.getElementById('btnImportarCarreiraA');
    btnImportarA?.addEventListener('click', () => importarCarreiraParaCenario('a', btnImportarA));

    const btnImportarB = document.getElementById('btnImportarCarreiraB');
    btnImportarB?.addEventListener('click', () => importarCarreiraParaCenario('b', btnImportarB));
}

function inicializarInterface() {
    preencherSelectsCarreira(vigencia);
    preencherConstantesLegais(vigencia);
    construirCamposComparacao(vigencia, aoAlterarComparacao);
    renderizarListaFilhosCrecheCarreira([], aoAlterarCarreira);
    definirTabelaCompacta(true);
    definirModoReajusteCarreira('UNICO');
    definirDecimoTerceiroCarreira('NAO');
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

    sincronizarSlidersCarreira();
    atualizarEstadoCamposCarreira();
    atualizarEstadoCamposComparacao(vigencia);
    atualizarModoVisual(persistido.modo);
    renderizarSimulacaoCarreira(vigencia, () => persistirTudo('carreira'));
    renderizarComparacao(vigencia);
    atualizarControlesTema();
    atualizarAvisoReajuste();
}

inicializarTema();
registrarHit();

if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', inicializarInterface);
} else {
    inicializarInterface();
}
