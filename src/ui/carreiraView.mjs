import { calcularSimulacaoCarreira } from '../engine/calculo.mjs';
import {
    formatarDiferencaMoeda,
    formatarMoeda,
    formatarPercentual,
    ROTULOS_VERBAS
} from './formatters.mjs';

const CAMPOS_TEXTO_CARREIRA = [
    'anoInicial',
    'pontosADE',
    'avancoTitulacao',
    'correcaoInflacao',
    'modoReajuste',
    'regimePrevidencia',
    'aliquotaPrevcom',
    'qtdDependentesIRPF',
    'funcaoGratificada',
    'decimoTerceiroSalario',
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
            opt.innerText = `${ano}º Ano` + (ano === 1 ? ` (Ingresso / TC-${padraoBase})` : '');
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
            opt.innerText = `${fg} (${formatarMoeda(valor)})`;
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
    const modoEl = document.getElementById('modoReajuste');
    const alerta = document.getElementById('alertaReajusteComposto');
    if (modoEl && alerta) {
        alerta.style.display = modoEl.value === 'COMPOSTO' ? 'block' : 'none';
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
    const groupAliquota = inputAliquotaPrevcom ? inputAliquotaPrevcom.closest('.form-group') : null;
    const isPrevcomAtivo = selectRegime ? selectRegime.value === 'NOVO_PREVCOM' : false;

    if (inputAliquotaPrevcom) {
        inputAliquotaPrevcom.disabled = !isPrevcomAtivo;
    }
    if (groupAliquota) {
        groupAliquota.classList.toggle('campo-desabilitado', !isPrevcomAtivo);
    }

    const checkAsscontas = document.getElementById('associadoAsscontas');
    const inputValorAsscontas = document.getElementById('valorAsscontas');
    const groupAsscontas = inputValorAsscontas ? inputValorAsscontas.closest('.form-group-com-dica') : null;
    const isAsscontasAtivo = checkAsscontas ? checkAsscontas.checked : false;

    if (inputValorAsscontas) {
        inputValorAsscontas.disabled = !isAsscontasAtivo;
    }
    if (groupAsscontas) {
        groupAsscontas.classList.toggle('campo-desabilitado', !isAsscontasAtivo);
    }
}

export function renderizarListaFilhosCrecheCarreira(filhos = [], onChange) {
    const container = document.getElementById('listaFilhosCreche');
    if (!container) return;

    container.innerHTML = '';
    const dadosFilhos = Array.isArray(filhos) ? filhos : [];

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
        avancoTitulacao: parseInt(getVal('avancoTitulacao'), 10) || 0,
        correcaoInflacao: Math.max(0, parseFloat(getVal('correcaoInflacao')) || 0),
        modoReajuste: getVal('modoReajuste') || 'UNICO',
        regimePrevidencia: getVal('regimePrevidencia') || 'NOVO_PREVCOM',
        aliquotaPrevcom: parseFloat(getVal('aliquotaPrevcom')) || 0,
        qtdDependentesIRPF: parseInt(getVal('qtdDependentesIRPF'), 10) || 0,
        funcaoGratificada: getVal('funcaoGratificada') || 'Nenhuma',
        decimoTerceiroSalario: getVal('decimoTerceiroSalario') || 'NAO',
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
    if (Array.isArray(estado.filhosCreche)) {
        renderizarListaFilhosCrecheCarreira(estado.filhosCreche, onChange);
    }
    atualizarEstadoCamposCarreira();
    atualizarAvisoReajuste();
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
    const opcaoDecimoTerceiro = document.getElementById('decimoTerceiroSalario')?.value || 'NAO';
    const headerRemuneracaoLiquida = document.getElementById('header-remuneracao-liquida');
    const headerSoma = document.getElementById('header-soma-rem-liq');
    const indiceColunaSoma = headerSoma ? Array.from(headers).indexOf(headerSoma) : -1;

    if (headerRemuneracaoLiquida) {
        headerRemuneracaoLiquida.textContent = opcaoDecimoTerceiro !== 'NAO'
            ? ROTULOS_VERBAS.remuneracaoLiquidaMes
            : ROTULOS_VERBAS.remuneracaoLiquida;
    }

    for (let colIndex = 0; colIndex < numColunas; colIndex++) {
        if (colIndex === indiceColunaSoma && opcaoDecimoTerceiro === 'NAO') {
            headers[colIndex].style.display = 'none';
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
        headers[colIndex].style.display = displayVal;
        linhas.forEach((linha) => {
            if (linha.children[colIndex]) linha.children[colIndex].style.display = displayVal;
        });
    }
}

export function renderizarSimulacaoCarreira(vigencia) {
    atualizarEstadoCamposCarreira();
    const parametros = coletarParametrosCarreira();
    const linhas = calcularSimulacaoCarreira(parametros, vigencia);

    const tbody = document.getElementById('tabelaCorpo');
    if (!tbody) return;
    tbody.innerHTML = '';

    const classeCorrigida = parametros.correcaoInflacao > 0 ? 'valor-corrigido' : '';

    linhas.forEach((item) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="text-center font-bold">${item.ano}º Ano</td>
            <td class="text-center font-bold">TC-${item.padraoEfetivo}</td>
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
        tbody.appendChild(tr);
    });

    atualizarKpisCarreira(linhas, parametros.decimoTerceiroSalario);
    ocultarColunasZero();
}
