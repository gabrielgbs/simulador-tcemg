import { calcularSimulacaoCarreira } from '../engine/calculo.mjs';
import { ESTADO_PADRAO_CARREIRA } from '../state/storage.mjs';
import {
    fecharDrawerContracheque,
    renderizarDetalheContracheque
} from './contrachequeView.mjs';
import {
    formatarDiferencaMoeda,
    formatarMoeda,
    formatarPercentual,
    ROTULOS_VERBAS
} from './formatters.mjs';

const CAMPOS_TEXTO_CARREIRA = [
    'anoInicial',
    'pontosADE',
    'correcaoInflacao',
    'regimePrevidencia',
    'aliquotaPrevcom',
    'qtdDependentesIRPF',
    'funcaoGratificada',
    'outrasVerbasIndenizatorias',
    'feriasDias',
    'valorAsscontas',
    'outrosDescontos'
];

const CAMPOS_CHECKBOX_CARREIRA = [
    'associadoAsscontas',
    'associadoAudtce',
    'incideAdePrev',
    'incideFuncaoPrev'
];

const estadoUICarreira = {
    mestrado: false,
    doutorado: false,
    modoReajuste: 'UNICO',
    decimoTerceiroSalario: 'NAO',
    tabelaCompacta: true,
    modoContracheque: 'drawer',
    anoSelecionado: null,
    ultimasLinhas: []
};

export function calcularAvancoTitulacaoFlags(mestrado, doutorado) {
    return (mestrado ? 1 : 0) + (doutorado ? 2 : 0);
}

export function decomporAvancoTitulacao(valor) {
    const num = Math.max(0, Math.min(3, parseInt(valor, 10) || 0));
    return {
        mestrado: num === 1 || num === 3,
        doutorado: num === 2 || num === 3
    };
}

export function formatarResumoTitulacao(avanco) {
    if (avanco === 0) return 'Nenhum (0 padrões)';
    if (avanco === 1) return '+1 padrão';
    return `+${avanco} padrões`;
}

export function atualizarControlesTitulacaoCarreira() {
    const btnM = document.getElementById('titulacaoMestrado');
    const btnD = document.getElementById('titulacaoDoutorado');
    const resumo = document.getElementById('titulacaoResumo');
    const avanco = calcularAvancoTitulacaoFlags(estadoUICarreira.mestrado, estadoUICarreira.doutorado);

    if (btnM) btnM.setAttribute('aria-pressed', String(estadoUICarreira.mestrado));
    if (btnD) btnD.setAttribute('aria-pressed', String(estadoUICarreira.doutorado));
    if (resumo) resumo.textContent = formatarResumoTitulacao(avanco);
}

export function alternarTitulacaoCarreira(tipo) {
    if (tipo === 'mestrado') estadoUICarreira.mestrado = !estadoUICarreira.mestrado;
    if (tipo === 'doutorado') estadoUICarreira.doutorado = !estadoUICarreira.doutorado;
    atualizarControlesTitulacaoCarreira();
}

export function definirModoReajusteCarreira(modo) {
    estadoUICarreira.modoReajuste = modo === 'COMPOSTO' ? 'COMPOSTO' : 'UNICO';
    document.querySelectorAll('#modoReajustePills [data-val]').forEach((btn) => {
        const ativo = btn.dataset.val === estadoUICarreira.modoReajuste;
        btn.classList.toggle('is-active', ativo);
        btn.setAttribute('aria-pressed', String(ativo));
    });
    atualizarAvisoReajuste();
}

export function definirDecimoTerceiroCarreira(opcao) {
    const valida = opcao === 'PRIMEIRA' || opcao === 'SEGUNDA' ? opcao : 'NAO';
    estadoUICarreira.decimoTerceiroSalario = valida;
    document.querySelectorAll('#decimoTerceiroPills [data-val]').forEach((btn) => {
        const ativo = btn.dataset.val === valida;
        btn.classList.toggle('is-active', ativo);
        btn.setAttribute('aria-pressed', String(ativo));
    });
}

export function definirTabelaCompacta(compacta) {
    estadoUICarreira.tabelaCompacta = Boolean(compacta);
    const btnComp = document.getElementById('btnTabelaCompacta');
    const btnFull = document.getElementById('btnTabelaCompleta');
    if (btnComp) {
        btnComp.classList.toggle('is-active', estadoUICarreira.tabelaCompacta);
        btnComp.setAttribute('aria-pressed', String(estadoUICarreira.tabelaCompacta));
    }
    if (btnFull) {
        btnFull.classList.toggle('is-active', !estadoUICarreira.tabelaCompacta);
        btnFull.setAttribute('aria-pressed', String(!estadoUICarreira.tabelaCompacta));
    }
}

export function definirModoContracheque(modo, abrirDrawerSeNecessario = false, onPersistir) {
    estadoUICarreira.modoContracheque = modo === 'inline' ? 'inline' : 'drawer';
    const sel = document.getElementById('selModoContracheque');
    if (sel) sel.value = estadoUICarreira.modoContracheque;

    const linhaAtual = obterLinhaSelecionada();
    renderizarDetalheContracheque(
        linhaAtual,
        estadoUICarreira.modoContracheque,
        abrirDrawerSeNecessario,
        (novoModo, abrir) => definirModoContracheque(novoModo, abrir, onPersistir)
    );
    if (estadoUICarreira.modoContracheque === 'inline') {
        document.getElementById('carreira-detalhe-inline')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (typeof onPersistir === 'function') {
        onPersistir();
    }
}

export function obterLinhaSelecionada() {
    const linhas = estadoUICarreira.ultimasLinhas;
    if (!linhas.length) return null;
    return linhas.find((l) => l.ano === estadoUICarreira.anoSelecionado) || linhas[0];
}

export function sincronizarSlidersCarreira() {
    const sync = (inputId, rangeId, minRange, maxRange) => {
        const input = document.getElementById(inputId);
        const range = document.getElementById(rangeId);
        if (!input || !range) return;
        const val = parseFloat(input.value);
        if (Number.isFinite(val)) {
            range.value = String(Math.min(maxRange, Math.max(minRange, val)));
        }
    };
    sync('pontosADE', 'pontosADERange', 0, 100);
    sync('correcaoInflacao', 'correcaoInflacaoRange', 0, 15);
    sync('aliquotaPrevcom', 'aliquotaPrevcomRange', 3.5, 15);
}

export function preencherConstantesLegais(vigencia) {
    const c = vigencia.constantes;
    const subtituloVigencia = document.getElementById('subtitulo-vigencia');
    if (subtituloVigencia) {
        subtituloVigencia.textContent = `Base de Cálculo: ${vigencia.rotulo} · `;
    }
    const linkTabelaOficial = document.getElementById('link-tabela-oficial');
    if (linkTabelaOficial) {
        linkTabelaOficial.href = vigencia.urlTabelaOficial;
    }
    const tituloConstantes = document.getElementById('titulo-constantes');
    if (tituloConstantes) {
        tituloConstantes.textContent = `Constantes Utilizadas (${vigencia.rotuloCurto})`;
    }

    const inputPrevcom = document.getElementById('aliquotaPrevcom');
    const rangePrevcom = document.getElementById('aliquotaPrevcomRange');
    if (inputPrevcom) {
        inputPrevcom.min = String(c.ALIQUOTA_MIN_PREVCOM);
        inputPrevcom.max = String(c.ALIQUOTA_MAX_PREVCOM);
    }
    if (rangePrevcom) {
        rangePrevcom.min = String(c.ALIQUOTA_MIN_PREVCOM);
        rangePrevcom.max = String(c.ALIQUOTA_MAX_PREVCOM);
    }

    const inputValorAsscontas = document.getElementById('valorAsscontas');
    if (inputValorAsscontas) {
        inputValorAsscontas.min = c.MENSALIDADE_ASSCONTAS.toFixed(2);
        if (!inputValorAsscontas.value) {
            inputValorAsscontas.value = c.MENSALIDADE_ASSCONTAS.toFixed(2);
        }
    }
    const dicaAsscontas = document.getElementById('dicaValorAsscontas');
    if (dicaAsscontas) {
        dicaAsscontas.textContent = `Valor mínimo: ${formatarMoeda(c.MENSALIDADE_ASSCONTAS)} (varia conforme convênios/serviços utilizados).`;
    }

    const mapa = {
        c_tetoConstitucional: formatarMoeda(c.TETO_CONSTITUCIONAL),
        c_pontoADE: formatarMoeda(c.VALOR_PONTO_ADE_NS),
        c_auxAlimentacao: formatarMoeda(c.AUXILIO_ALIMENTACAO),
        c_auxSaude: formatarMoeda(c.AUXILIO_SAUDE),
        c_auxCreche: formatarMoeda(c.AUXILIO_CRECHE_PADRAO),
        c_auxCrecheEsp: formatarMoeda(c.AUXILIO_CRECHE_ESPECIAL),
        c_idadeMaxCreche: `${c.IDADE_MAXIMA_CRECHE} anos`,
        c_aliquotaRpps: `${100.0 * c.ALIQUOTA_RPPS_INTEGRAL}%`,
        c_deducaoRpps: formatarMoeda(c.PARCELA_DEDUZIR_RPPS),
        c_deducaoDepIRPF: formatarMoeda(c.DEDUCAO_DEPENDENTE_IRPF),
        c_tetoRGPS: `${formatarMoeda(c.TETO_RGPS)} (${formatarMoeda(c.DESCONTO_RPPS_INSS_TETO)})`,
        c_asscontas: formatarMoeda(c.MENSALIDADE_ASSCONTAS),
        c_audtce: formatarMoeda(c.DESCONTO_AUDTCE_MG)
    };

    Object.entries(mapa).forEach(([id, texto]) => {
        const el = document.getElementById(id);
        if (el) el.innerText = texto;
    });
}

export function preencherSelectsCarreira(vigencia) {
    const selectAno = document.getElementById('anoInicial');
    if (selectAno) {
        selectAno.innerHTML = '';
        vigencia.padroesBaseCarreira.forEach(({ ano, padraoBase }) => {
            const opt = document.createElement('option');
            opt.value = String(ano);
            opt.innerText = `${ano}º Ano` + (ano === 1 ? ` (Ingresso / TC-${padraoBase})` : ` (Base TC-${padraoBase})`);
            selectAno.appendChild(opt);
        });
        selectAno.value = '1';
    }

    const selectFG = document.getElementById('funcaoGratificada');
    if (selectFG) {
        selectFG.innerHTML = '';
        Object.entries(vigencia.funcoesGratificadas).forEach(([fg, valor]) => {
            const opt = document.createElement('option');
            opt.value = fg;
            opt.innerText = valor > 0 ? `${fg} (${formatarMoeda(valor)})` : fg;
            selectFG.appendChild(opt);
        });
    }
}

export function alternarAbaCarreira(idAba, botaoAtivo) {
    document.querySelectorAll('#panel-carreira .tab-panel').forEach((painel) => {
        const ativo = painel.id === idAba;
        painel.classList.toggle('active', ativo);
        painel.hidden = !ativo;
    });
    document.querySelectorAll('#panel-carreira .tab-btn').forEach((botao) => {
        const ativo = botao === botaoAtivo || botao.dataset.tab === idAba;
        botao.classList.toggle('active', ativo);
        botao.setAttribute('aria-selected', String(ativo));
        botao.tabIndex = ativo ? 0 : -1;
    });
}

export function atualizarAvisoReajuste() {
    const alerta = document.getElementById('alertaReajusteComposto');
    if (alerta) {
        alerta.style.display = estadoUICarreira.modoReajuste === 'COMPOSTO' ? 'block' : 'none';
    }
}

export function obterFilhosCrecheCarreira() {
    const filhos = [];
    document.querySelectorAll('#listaFilhosCreche .filho-creche-item').forEach((item) => {
        const selectTipo = item.querySelector('select');
        const inputIdade = item.querySelector('input');
        if (!selectTipo || !inputIdade) return;
        filhos.push({
            tipo: selectTipo.value,
            idadeInicial: parseInt(inputIdade.value, 10) || 0
        });
    });
    return filhos;
}

export function atualizarEstadoCamposCarreira() {
    const anoAtual = parseInt(document.getElementById('anoInicial')?.value, 10) || 1;
    const notaAde = document.getElementById('notaAdePrimeiroAno');
    if (notaAde) {
        notaAde.textContent = anoAtual === 1 ? '(pago a partir do 2º ano)' : '';
    }

    document.querySelectorAll('#listaFilhosCreche .filho-creche-item').forEach((item) => {
        const selectTipo = item.querySelector('select');
        const inputIdade = item.querySelector('input');
        if (selectTipo && inputIdade) {
            const semIdade = selectTipo.value === 'NENHUM' || selectTipo.value === 'ESPECIAL_SEM_IDADE';
            inputIdade.disabled = semIdade;
            inputIdade.placeholder = 'Idade';
            if (selectTipo.value === 'NENHUM') {
                inputIdade.value = '0';
            }
        }
    });

    const selectRegime = document.getElementById('regimePrevidencia');
    const inputAliquotaPrevcom = document.getElementById('aliquotaPrevcom');
    const rangeAliquotaPrevcom = document.getElementById('aliquotaPrevcomRange');
    const groupAliquota = inputAliquotaPrevcom ? inputAliquotaPrevcom.closest('.field-block') : null;
    const isPrevcomAtivo = selectRegime ? selectRegime.value === 'NOVO_PREVCOM' : false;

    if (inputAliquotaPrevcom) inputAliquotaPrevcom.disabled = !isPrevcomAtivo;
    if (rangeAliquotaPrevcom) rangeAliquotaPrevcom.disabled = !isPrevcomAtivo;
    if (groupAliquota) groupAliquota.classList.toggle('campo-desabilitado', !isPrevcomAtivo);

    const checkAsscontas = document.getElementById('associadoAsscontas');
    const inputValorAsscontas = document.getElementById('valorAsscontas');
    const groupAsscontas = inputValorAsscontas ? inputValorAsscontas.closest('.field-block') : null;
    const isAsscontasAtivo = checkAsscontas ? checkAsscontas.checked : false;

    if (inputValorAsscontas) inputValorAsscontas.disabled = !isAsscontasAtivo;
    if (groupAsscontas) groupAsscontas.classList.toggle('campo-desabilitado', !isAsscontasAtivo);

    atualizarControlesTitulacaoCarreira();
}

export function renderizarListaFilhosCrecheCarreira(filhos = [], onChange) {
    const container = document.getElementById('listaFilhosCreche');
    if (!container) return;

    container.innerHTML = '';
    const dadosFilhos = Array.isArray(filhos) ? filhos : [];

    if (dadosFilhos.length === 0) {
        const vazio = document.createElement('p');
        vazio.className = 'creche-vazio';
        vazio.textContent = 'Nenhum auxílio-creche adicionado.';
        container.appendChild(vazio);
        atualizarEstadoCamposCarreira();
        return;
    }

    dadosFilhos.forEach((filho, index) => {
        const item = document.createElement('div');
        item.className = 'filho-creche-item';

        const label = document.createElement('div');
        label.className = 'filho-creche-label';
        label.textContent = `Auxílio-Creche ${index + 1}`;

        const controls = document.createElement('div');
        controls.className = 'filho-creche-controls';

        const select = document.createElement('select');
        select.id = `filho${index + 1}Tipo`;
        select.innerHTML = `
            <option value="PADRAO">Padrão</option>
            <option value="ESPECIAL">Especial</option>
            <option value="ESPECIAL_SEM_IDADE">Especial sem limite de idade</option>
        `;
        select.value = (filho.tipo && filho.tipo !== 'NENHUM') ? filho.tipo : 'PADRAO';
        select.addEventListener('change', () => {
            atualizarEstadoCamposCarreira();
            onChange();
        });

        const input = document.createElement('input');
        input.type = 'number';
        input.id = `filho${index + 1}Idade`;
        input.value = String(filho.idadeInicial ?? 0);
        input.min = '0';
        input.max = '6';
        input.addEventListener('input', onChange);
        input.addEventListener('change', onChange);

        const labelIdade = document.createElement('label');
        labelIdade.setAttribute('for', input.id);
        labelIdade.textContent = 'Idade:';

        const botaoRemover = document.createElement('button');
        botaoRemover.type = 'button';
        botaoRemover.className = 'btn-remover-creche';
        botaoRemover.textContent = 'Remover';
        botaoRemover.addEventListener('click', () => {
            const atuais = obterFilhosCrecheCarreira();
            atuais.splice(index, 1);
            renderizarListaFilhosCrecheCarreira(atuais, onChange);
            onChange();
        });

        controls.appendChild(select);
        controls.appendChild(labelIdade);
        controls.appendChild(input);
        controls.appendChild(botaoRemover);

        item.appendChild(label);
        item.appendChild(controls);
        container.appendChild(item);
    });

    atualizarEstadoCamposCarreira();
}

export function adicionarFilhoCrecheCarreira(onChange) {
    const atuais = obterFilhosCrecheCarreira();
    atuais.push({ tipo: 'PADRAO', idadeInicial: 0 });
    renderizarListaFilhosCrecheCarreira(atuais, onChange);
    onChange();
}

export function coletarParametrosCarreira() {
    const getVal = (id) => document.getElementById(id)?.value;
    const getChecked = (id) => Boolean(document.getElementById(id)?.checked);

    return {
        anoInicial: parseInt(getVal('anoInicial'), 10) || 1,
        pontosADE: parseFloat(getVal('pontosADE')) || 0,
        avancoTitulacao: calcularAvancoTitulacaoFlags(estadoUICarreira.mestrado, estadoUICarreira.doutorado),
        correcaoInflacao: Math.max(0, parseFloat(getVal('correcaoInflacao')) || 0),
        modoReajuste: estadoUICarreira.modoReajuste,
        regimePrevidencia: getVal('regimePrevidencia') || 'NOVO_PREVCOM',
        aliquotaPrevcom: parseFloat(getVal('aliquotaPrevcom')) || 0,
        qtdDependentesIRPF: parseInt(getVal('qtdDependentesIRPF'), 10) || 0,
        funcaoGratificada: getVal('funcaoGratificada') || 'Nenhuma',
        decimoTerceiroSalario: estadoUICarreira.decimoTerceiroSalario,
        outrasVerbasIndenizatorias: Math.max(0.0, parseFloat(getVal('outrasVerbasIndenizatorias')) || 0.0),
        feriasDias: Math.max(0, parseInt(getVal('feriasDias'), 10) || 0),
        incideAdePrev: getChecked('incideAdePrev'),
        incideFuncaoPrev: getChecked('incideFuncaoPrev'),
        associadoAsscontas: getChecked('associadoAsscontas'),
        valorAsscontas: parseFloat(getVal('valorAsscontas')) || 0.0,
        associadoAudtce: getChecked('associadoAudtce'),
        outrosDescontos: Math.max(0.0, parseFloat(getVal('outrosDescontos')) || 0.0),
        filhosCreche: obterFilhosCrecheCarreira()
    };
}

export function coletarEstadoFormularioCarreira() {
    const estado = {};
    CAMPOS_TEXTO_CARREIRA.forEach((id) => {
        const el = document.getElementById(id);
        if (el) estado[id] = el.value;
    });
    CAMPOS_CHECKBOX_CARREIRA.forEach((id) => {
        const el = document.getElementById(id);
        if (el) estado[id] = el.checked;
    });
    estado.avancoTitulacao = String(calcularAvancoTitulacaoFlags(estadoUICarreira.mestrado, estadoUICarreira.doutorado));
    estado.modoReajuste = estadoUICarreira.modoReajuste;
    estado.decimoTerceiroSalario = estadoUICarreira.decimoTerceiroSalario;
    estado.tabelaCompacta = estadoUICarreira.tabelaCompacta;
    estado.modoContracheque = estadoUICarreira.modoContracheque;
    estado.filhosCreche = obterFilhosCrecheCarreira();
    return estado;
}

export function aplicarEstadoCarreira(estado, onChange) {
    if (!estado || typeof estado !== 'object') return;

    CAMPOS_TEXTO_CARREIRA.forEach((id) => {
        if (estado[id] !== undefined) {
            const el = document.getElementById(id);
            if (el) el.value = String(estado[id]);
        }
    });
    CAMPOS_CHECKBOX_CARREIRA.forEach((id) => {
        if (estado[id] !== undefined) {
            const el = document.getElementById(id);
            if (el) el.checked = Boolean(estado[id]);
        }
    });
    if (estado.avancoTitulacao !== undefined) {
        const flags = decomporAvancoTitulacao(estado.avancoTitulacao);
        estadoUICarreira.mestrado = flags.mestrado;
        estadoUICarreira.doutorado = flags.doutorado;
        atualizarControlesTitulacaoCarreira();
    }
    if (estado.modoReajuste !== undefined) {
        definirModoReajusteCarreira(estado.modoReajuste);
    }
    if (estado.decimoTerceiroSalario !== undefined) {
        definirDecimoTerceiroCarreira(estado.decimoTerceiroSalario);
    }
    if (estado.tabelaCompacta !== undefined) {
        definirTabelaCompacta(Boolean(estado.tabelaCompacta));
    }
    if (estado.modoContracheque === 'inline' || estado.modoContracheque === 'drawer') {
        estadoUICarreira.modoContracheque = estado.modoContracheque;
        const sel = document.getElementById('selModoContracheque');
        if (sel) sel.value = estado.modoContracheque;
    }
    if (Array.isArray(estado.filhosCreche)) {
        renderizarListaFilhosCrecheCarreira(estado.filhosCreche, onChange);
    }

    sincronizarSlidersCarreira();
    atualizarEstadoCamposCarreira();
    atualizarAvisoReajuste();
}

export function restaurarPadraoCarreira(onChange) {
    fecharDrawerContracheque();
    estadoUICarreira.anoSelecionado = null;
    aplicarEstadoCarreira(ESTADO_PADRAO_CARREIRA, onChange);
}

function atualizarChipsAtivosCarreira(parametros, primeiraLinha, vigencia) {
    const container = document.getElementById('carreira-chips-ativos');
    if (!container || !primeiraLinha) return;

    const titChip = (estadoUICarreira.mestrado && estadoUICarreira.doutorado)
        ? 'Mestrado + Doutorado'
        : (estadoUICarreira.mestrado ? 'Mestrado' : (estadoUICarreira.doutorado ? 'Doutorado' : null));

    const aliquotaPrevcomEfetiva = Math.min(
        vigencia.constantes.ALIQUOTA_MAX_PREVCOM,
        Math.max(vigencia.constantes.ALIQUOTA_MIN_PREVCOM, Number(parametros.aliquotaPrevcom) || vigencia.constantes.ALIQUOTA_MIN_PREVCOM)
    );
    const regimeChip = parametros.regimePrevidencia === 'NOVO_PREVCOM'
        ? `Prevcom ${formatarPercentual(aliquotaPrevcomEfetiva, 1)}`
        : (parametros.regimePrevidencia === 'ANTIGO_RPPS' ? 'RPPS 16%' : 'Sem Prevcom');

    const chips = [
        `${primeiraLinha.ano}º Ano · TC-${primeiraLinha.padraoEfetivo}`,
        titChip,
        parametros.funcaoGratificada !== 'Nenhuma' ? parametros.funcaoGratificada : 'Sem FG',
        regimeChip,
        parametros.correcaoInflacao > 0
            ? `Reajuste +${formatarPercentual(parametros.correcaoInflacao, 1)} (${parametros.modoReajuste === 'COMPOSTO' ? 'anual' : 'único'})`
            : null,
        parametros.filhosCreche.length > 0 ? `${parametros.filhosCreche.length} Creche` : null,
        parametros.feriasDias > 0 ? `${parametros.feriasDias}d Férias` : null,
        parametros.decimoTerceiroSalario !== 'NAO'
            ? `13º (${parametros.decimoTerceiroSalario === 'PRIMEIRA' ? '1ª' : '2ª'})`
            : null,
        parametros.associadoAsscontas
            ? `ASSCONTAS ${formatarMoeda(Math.max(vigencia.constantes.MENSALIDADE_ASSCONTAS, parametros.valorAsscontas || 0))}`
            : null,
        parametros.associadoAudtce ? 'AudTCE-MG' : null
    ].filter(Boolean);

    container.innerHTML = chips
        .map((texto) => `<span class="active-chip">${texto}</span>`)
        .join('');
}

function atualizarKpisCarreira(linhas, opcaoDecimoTerceiro) {
    if (!Array.isArray(linhas) || linhas.length === 0) return;

    const primeira = linhas[0];
    const ultima = linhas[linhas.length - 1];
    const comDecimo = opcaoDecimoTerceiro !== 'NAO';

    const liquidoAtual = comDecimo ? primeira.somaRemuneracaoLiquida : primeira.remuneracaoLiquida;
    const liquidoTopo = comDecimo ? ultima.somaRemuneracaoLiquida : ultima.remuneracaoLiquida;
    const evolucaoAbsoluta = liquidoTopo - liquidoAtual;
    const evolucaoPercentual = liquidoAtual > 0 ? (evolucaoAbsoluta / liquidoAtual) * 100 : 0;
    const cargaDescontosPct = primeira.remuneracaoBruta > 0
        ? (primeira.totalDescontos / primeira.remuneracaoBruta) * 100
        : 0;

    const setTexto = (id, texto) => {
        const el = document.getElementById(id);
        if (el) el.textContent = texto;
    };

    const sufixoDecimo = comDecimo ? ' (c/ 13º)' : '';
    setTexto('kpi-liquido-atual', formatarMoeda(liquidoAtual));
    setTexto('kpi-liquido-atual-sub', `${primeira.ano}º Ano · TC-${primeira.padraoEfetivo}${sufixoDecimo}`);

    setTexto('kpi-liquido-topo', formatarMoeda(liquidoTopo));
    setTexto('kpi-liquido-topo-sub', `${ultima.ano}º Ano · TC-${ultima.padraoEfetivo}${sufixoDecimo}`);

    if (Math.abs(evolucaoAbsoluta) < 0.01) {
        setTexto('kpi-evolucao', formatarMoeda(0));
        setTexto('kpi-evolucao-sub', 'Topo da carreira atingido');
    } else {
        setTexto('kpi-evolucao', formatarDiferencaMoeda(evolucaoAbsoluta));
        const sinalPct = evolucaoPercentual >= 0 ? '+' : '-';
        setTexto('kpi-evolucao-sub', `${sinalPct}${formatarPercentual(Math.abs(evolucaoPercentual), 1)} até TC-${ultima.padraoEfetivo}`);
    }

    setTexto('kpi-carga-descontos', formatarPercentual(cargaDescontosPct, 1));
    setTexto('kpi-carga-descontos-sub', `${formatarMoeda(primeira.totalDescontos)} de descontos no ${primeira.ano}º ano`);
}

export function ocultarColunasZero() {
    const tabela = document.querySelector('#carreira-table-container table');
    if (!tabela) return;

    const headers = tabela.querySelectorAll('thead th');
    const linhas = tabela.querySelectorAll('tbody tr');
    if (linhas.length === 0) return;

    const numColunas = headers.length;
    const opcaoDecimoTerceiro = estadoUICarreira.decimoTerceiroSalario || 'NAO';
    const compacta = estadoUICarreira.tabelaCompacta;
    const headerRemuneracaoLiquida = document.getElementById('header-remuneracao-liquida');
    const headerSoma = document.getElementById('header-soma-rem-liq');
    const indiceColunaSoma = headerSoma ? Array.from(headers).indexOf(headerSoma) : -1;

    if (headerRemuneracaoLiquida) {
        headerRemuneracaoLiquida.textContent = opcaoDecimoTerceiro !== 'NAO'
            ? ROTULOS_VERBAS.remuneracaoLiquidaMes
            : ROTULOS_VERBAS.remuneracaoLiquida;
    }

    for (let colIndex = 0; colIndex < numColunas; colIndex++) {
        const th = headers[colIndex];
        const ehEssencial = th.dataset.essencial === 'true';

        if (colIndex === indiceColunaSoma && opcaoDecimoTerceiro === 'NAO') {
            th.style.display = 'none';
            linhas.forEach((linha) => {
                if (linha.children[colIndex]) linha.children[colIndex].style.display = 'none';
            });
            continue;
        }

        if (compacta && !ehEssencial) {
            th.style.display = 'none';
            linhas.forEach((linha) => {
                if (linha.children[colIndex]) linha.children[colIndex].style.display = 'none';
            });
            continue;
        }

        let todosZero = true;
        linhas.forEach((linha) => {
            const celula = linha.children[colIndex];
            if (celula) {
                const texto = celula.innerText.trim();
                const valorNumerico = parseFloat(texto.replace(/[^\d,-]/g, '').replace(',', '.'));
                if (!Number.isNaN(valorNumerico) && Math.abs(valorNumerico) > 0.001) {
                    todosZero = false;
                }
            }
        });

        const displayVal = todosZero ? 'none' : '';
        th.style.display = displayVal;
        linhas.forEach((linha) => {
            if (linha.children[colIndex]) linha.children[colIndex].style.display = displayVal;
        });
    }
}

export function renderizarSimulacaoCarreira(vigencia, onPersistir) {
    atualizarEstadoCamposCarreira();
    const parametros = coletarParametrosCarreira();
    const linhas = calcularSimulacaoCarreira(parametros, vigencia);
    estadoUICarreira.ultimasLinhas = linhas;

    if (!linhas.some((l) => l.ano === estadoUICarreira.anoSelecionado)) {
        estadoUICarreira.anoSelecionado = linhas[0]?.ano ?? null;
    }

    const tbody = document.getElementById('tabelaCorpo');
    if (!tbody) return;
    tbody.innerHTML = '';

    const classeCorrigida = parametros.correcaoInflacao > 0 ? 'valor-corrigido' : '';

    linhas.forEach((item) => {
        const tr = document.createElement('tr');
        tr.dataset.ano = String(item.ano);
        tr.className = item.ano === estadoUICarreira.anoSelecionado ? 'carreira-row is-selected' : 'carreira-row';
        tr.title = `Clique para ver o contracheque estimado do ${item.ano}º Ano (TC-${item.padraoEfetivo})`;
        tr.innerHTML = `
            <td class="text-center font-bold">${item.ano}º Ano</td>
            <td class="text-center"><span class="padrao-pill">TC-${item.padraoEfetivo}</span></td>
            <td class="${classeCorrigida}">${formatarMoeda(item.vencimentoBase)}</td>
            <td class="${classeCorrigida}">${formatarMoeda(item.valorADE)}</td>
            <td class="${classeCorrigida}">${formatarMoeda(item.valorFG)}</td>
            <td>${formatarMoeda(item.valorFerias)}</td>
            <td>${formatarMoeda(item.valorAuxCreche)}</td>
            <td>${formatarMoeda(item.auxAlimentacao)}</td>
            <td>${formatarMoeda(item.auxSaude)}</td>
            <td>${formatarMoeda(item.outrasVerbasIndenizatorias)}</td>
            <td class="col-bruta">${formatarMoeda(item.remuneracaoBruta)}</td>
            <td class="col-desconto">${formatarMoeda(item.abateTeto)}</td>
            <td class="col-desconto">${formatarMoeda(item.descPrevidencia)}</td>
            <td class="col-desconto">${formatarMoeda(item.descPrevcom)}</td>
            <td class="col-desconto">${formatarMoeda(item.descIRPF)}</td>
            <td class="col-desconto">${formatarMoeda(item.impostoFerias)}</td>
            <td class="col-desconto">${formatarMoeda(item.descAsscontas)}</td>
            <td class="col-desconto">${formatarMoeda(item.descAudtce)}</td>
            <td class="col-desconto">${formatarMoeda(item.descOutros)}</td>
            <td class="col-desconto col-destaque">${formatarMoeda(item.totalDescontos)}</td>
            <td class="col-liquido">${formatarMoeda(item.remuneracaoLiquida)}</td>
            <td class="col-decimo">${formatarMoeda(item.valorDecimo)}</td>
            <td class="col-liquido">${formatarMoeda(item.somaRemuneracaoLiquida)}</td>
        `;
        tr.addEventListener('click', () => {
            estadoUICarreira.anoSelecionado = item.ano;
            tbody.querySelectorAll('tr').forEach((rowEl) => {
                rowEl.classList.toggle('is-selected', Number(rowEl.dataset.ano) === item.ano);
            });
            renderizarDetalheContracheque(
                item,
                estadoUICarreira.modoContracheque,
                true,
                (novoModo, abrir) => definirModoContracheque(novoModo, abrir, onPersistir)
            );
        });
        tbody.appendChild(tr);
    });

    atualizarChipsAtivosCarreira(parametros, linhas[0], vigencia);
    atualizarKpisCarreira(linhas, parametros.decimoTerceiroSalario);
    ocultarColunasZero();

    renderizarDetalheContracheque(
        obterLinhaSelecionada(),
        estadoUICarreira.modoContracheque,
        false,
        (novoModo, abrir) => definirModoContracheque(novoModo, abrir, onPersistir)
    );
}
