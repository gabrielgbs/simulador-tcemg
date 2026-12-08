import {
    OPCOES_DECIMO_TERCEIRO,
    OPCOES_FERIAS,
    OPCOES_REGIME_PREVIDENCIA,
    OPCOES_TITULACAO
} from '../data/vigencias.mjs';
import { compararCenarios, limitarNumero } from '../engine/calculo.mjs';
import { ESTADO_PADRAO_COMPARACAO } from '../state/storage.mjs';
import { formatarDiferencaComparacao, formatarMoeda } from './formatters.mjs';

export const CHAVES_CAMPOS_COMPARACAO = [
    'padraoAtual',
    'pontosADE',
    'avancoTitulacao',
    'funcaoGratificada',
    'correcaoInflacao',
    'regimePrevidencia',
    'aliquotaPrevcom',
    'incideAdePrev',
    'incideFuncaoPrev',
    'qtdDependentesIRPF',
    'decimoTerceiroSalario',
    'outrasVerbasIndenizatorias',
    'feriasDias',
    'associadoAsscontas',
    'valorAsscontas',
    'associadoAudtce',
    'outrosDescontos'
];

const LINHAS_BRUTAS = new Set(['Remuneração Bruta']);
const LINHAS_LIQUIDAS = new Set(['Remuneração Líquida', '13º Salário (Líq.)', 'Remuneração Líquida + 13º']);
const LINHAS_DESCONTO = new Set([
    'Abate-Teto',
    'Desc. Previdência',
    'Desc. Prevcom',
    'Desc. IRPF',
    'IRPF Férias',
    'ASSCONTAS',
    'AudTCE-MG',
    'Outros Descontos',
    'Total de Descontos'
]);

function obterDefinicaoCampos(vigencia) {
    const c = vigencia.constantes;
    return [
        { key: 'padraoAtual', label: 'Padrão base na carreira:', type: 'number', min: c.PADRAO_MINIMO_CARREIRA, max: c.PADRAO_MAXIMO, step: 1, value: c.PADRAO_MINIMO_CARREIRA },
        { key: 'pontosADE', label: 'Pontos de ADE (0 a 100):', type: 'number', min: 0, max: 100, value: 100 },
        { key: 'avancoTitulacao', label: 'Avanço por Titulação:', type: 'select', options: OPCOES_TITULACAO },
        {
            key: 'funcaoGratificada',
            label: 'Função / Cargo Comissionado:',
            type: 'select',
            options: Object.keys(vigencia.funcoesGratificadas).map((fg) => ({ value: fg, label: fg }))
        },
        { key: 'regimePrevidencia', label: 'Regime de Previdência:', type: 'select', options: OPCOES_REGIME_PREVIDENCIA },
        { key: 'aliquotaPrevcom', label: 'Alíquota Prevcom (%):', type: 'number', step: 0.5, min: 0, max: 15, value: 7.5 },
        { key: 'incideAdePrev', label: 'ADE incide sobre a previdência?', type: 'checkbox', checked: true },
        { key: 'incideFuncaoPrev', label: 'Função incide sobre a previdência?', type: 'checkbox', checked: true },
        { key: 'qtdDependentesIRPF', label: 'Dependentes para IRPF:', type: 'number', min: 0, value: 0 },
        { key: 'decimoTerceiroSalario', label: '13º Salário:', type: 'select', options: OPCOES_DECIMO_TERCEIRO },
        { key: 'outrasVerbasIndenizatorias', label: 'Outras verbas indenizatórias (R$):', type: 'number', step: 10, min: 0, value: 0 },
        { key: 'feriasDias', label: 'Férias:', type: 'select', options: OPCOES_FERIAS },
        { key: 'associadoAsscontas', label: 'É associado(a) da ASSCONTAS?', type: 'checkbox', checked: false },
        {
            key: 'valorAsscontas',
            label: 'Valor ASSCONTAS (R$):',
            type: 'number',
            step: 0.01,
            min: c.MENSALIDADE_ASSCONTAS,
            value: c.MENSALIDADE_ASSCONTAS.toFixed(2),
            hint: `Valor mínimo: ${formatarMoeda(c.MENSALIDADE_ASSCONTAS)} (varia conforme convênios/serviços).`
        },
        { key: 'associadoAudtce', label: 'É associado(a) da AudTCE-MG?', type: 'checkbox', checked: false },
        { key: 'outrosDescontos', label: 'Outros descontos em folha (R$):', type: 'number', step: 10, min: 0, value: 0 },
        { key: 'correcaoInflacao', label: 'Projeção Reajuste (%):', type: 'number', step: 0.5, min: 0, value: 0 }
    ];
}

export function atualizarIndicadorPadraoEfetivoComparacao(vigencia) {
    const c = vigencia.constantes;
    ['a', 'b'].forEach((codigo) => {
        const info = document.getElementById(`comp-${codigo}-padrao-efetivo-info`);
        if (!info) return;

        const padraoBase = limitarNumero(
            document.getElementById(`comp-${codigo}-padraoAtual`)?.value,
            c.PADRAO_MINIMO_CARREIRA,
            c.PADRAO_MAXIMO,
            c.PADRAO_MINIMO_CARREIRA
        );
        const avanco = Math.max(0, parseInt(document.getElementById(`comp-${codigo}-avancoTitulacao`)?.value, 10) || 0);
        const padraoEfetivo = Math.min(c.PADRAO_MAXIMO, padraoBase + avanco);
        const atingiuTopo = padraoEfetivo >= c.PADRAO_MAXIMO;

        const sufixoTopo = atingiuTopo ? ' (topo da carreira)' : '';
        const detalhe = avanco > 0
            ? `Base TC-${padraoBase} + ${avanco} titulação · Dica: o padrão no contracheque já inclui a titulação.`
            : `Base TC-${padraoBase} sem avanço por titulação.`;

        info.innerHTML = `
            <span class="padrao-efetivo-badge">Padrão efetivo: <strong>TC-${padraoEfetivo}</strong>${sufixoTopo}</span>
            <small class="padrao-efetivo-dica">${detalhe}</small>
        `;
    });
}

export function atualizarEstadoCamposComparacao(vigencia) {
    ['a', 'b'].forEach((codigo) => {
        const selectRegime = document.getElementById(`comp-${codigo}-regimePrevidencia`);
        const inputAliquotaPrevcom = document.getElementById(`comp-${codigo}-aliquotaPrevcom`);
        const groupAliquota = inputAliquotaPrevcom ? inputAliquotaPrevcom.closest('.form-group') : null;
        const isPrevcomAtivo = selectRegime ? selectRegime.value === 'NOVO_PREVCOM' : false;

        if (inputAliquotaPrevcom) {
            inputAliquotaPrevcom.disabled = !isPrevcomAtivo;
        }
        if (groupAliquota) {
            groupAliquota.classList.toggle('campo-desabilitado', !isPrevcomAtivo);
        }

        const checkAsscontas = document.getElementById(`comp-${codigo}-associadoAsscontas`);
        const inputValorAsscontas = document.getElementById(`comp-${codigo}-valorAsscontas`);
        const groupAsscontas = inputValorAsscontas
            ? (inputValorAsscontas.closest('.form-group-com-dica') || inputValorAsscontas.closest('.form-group'))
            : null;
        const isAsscontasAtivo = checkAsscontas ? checkAsscontas.checked : false;

        if (inputValorAsscontas) {
            inputValorAsscontas.disabled = !isAsscontasAtivo;
        }
        if (groupAsscontas) {
            groupAsscontas.classList.toggle('campo-desabilitado', !isAsscontasAtivo);
        }
    });

    if (vigencia) {
        atualizarIndicadorPadraoEfetivoComparacao(vigencia);
    }
}

export function obterFilhosCrecheComparacao(codigo) {
    const container = document.getElementById(`comparacao-coluna-${codigo}`);
    if (!container) return [];

    const filhos = [];
    container.querySelectorAll('.comparacao-creche-list .filho-creche-item').forEach((item) => {
        const selectTipo = item.querySelector('select');
        if (!selectTipo) return;
        const tipo = selectTipo.value === 'ESPECIAL_SEM_IDADE' ? 'ESPECIAL' : (selectTipo.value || 'PADRAO');
        filhos.push({ tipo, idadeInicial: 0 });
    });
    return filhos;
}

export function renderizarListaFilhosCrecheComparacao(codigo, filhos = [], onChange) {
    const container = document.getElementById(`comparacao-coluna-${codigo}`);
    if (!container) return;

    let blocoCreche = container.querySelector('.comparacao-creche-wrap');
    if (!blocoCreche) {
        blocoCreche = document.createElement('div');
        blocoCreche.className = 'comparacao-creche-wrap';
        blocoCreche.style.marginTop = '18px';

        const headerWrap = document.createElement('div');
        headerWrap.style.cssText = 'display:flex; justify-content:flex-end; align-items:center; gap:10px; margin-bottom:10px;';

        const btnAdicionar = document.createElement('button');
        btnAdicionar.type = 'button';
        btnAdicionar.className = 'btn-adicionar-creche';
        btnAdicionar.textContent = 'Adicionar Auxílio-Creche';
        btnAdicionar.addEventListener('click', () => {
            const atual = obterFilhosCrecheComparacao(codigo);
            atual.push({ tipo: 'PADRAO', idadeInicial: 0 });
            renderizarListaFilhosCrecheComparacao(codigo, atual, onChange);
            onChange();
        });

        const lista = document.createElement('div');
        lista.className = 'comparacao-creche-list';

        headerWrap.appendChild(btnAdicionar);
        blocoCreche.appendChild(headerWrap);
        blocoCreche.appendChild(lista);
        container.appendChild(blocoCreche);
    }

    const lista = blocoCreche.querySelector('.comparacao-creche-list');
    if (!lista) return;
    lista.innerHTML = '';

    const itens = Array.isArray(filhos) ? filhos : [];
    itens.forEach((filho, index) => {
        const item = document.createElement('div');
        item.className = 'filho-creche-item';

        const label = document.createElement('div');
        label.className = 'filho-creche-label';
        label.textContent = `Auxílio-Creche ${index + 1}`;

        const controls = document.createElement('div');
        controls.className = 'filho-creche-controls';

        const select = document.createElement('select');
        select.id = `comp-${codigo}-filho-${index}-tipo`;
        select.innerHTML = `
            <option value="PADRAO">Padrão</option>
            <option value="ESPECIAL">Especial</option>
        `;

        const tipoNormalizado = filho.tipo === 'ESPECIAL_SEM_IDADE' ? 'ESPECIAL' : (filho.tipo || 'PADRAO');
        select.value = tipoNormalizado === 'NENHUM' ? 'PADRAO' : tipoNormalizado;
        select.addEventListener('change', onChange);

        const botaoRemover = document.createElement('button');
        botaoRemover.type = 'button';
        botaoRemover.className = 'btn-remover-creche';
        botaoRemover.textContent = 'Remover';
        botaoRemover.addEventListener('click', () => {
            const atual = obterFilhosCrecheComparacao(codigo);
            atual.splice(index, 1);
            renderizarListaFilhosCrecheComparacao(codigo, atual, onChange);
            onChange();
        });

        controls.appendChild(select);
        controls.appendChild(botaoRemover);

        item.appendChild(label);
        item.appendChild(controls);
        lista.appendChild(item);
    });
}

export function aplicarCenarioComparacao(codigo, dados, onChange) {
    if (!dados || typeof dados !== 'object') return;

    Object.entries(dados).forEach(([key, value]) => {
        if (key === 'filhosCreche') return;
        const input = document.getElementById(`comp-${codigo}-${key}`);
        if (!input) return;
        if (input.type === 'checkbox') {
            input.checked = Boolean(value);
        } else {
            input.value = String(value);
        }
    });

    renderizarListaFilhosCrecheComparacao(codigo, Array.isArray(dados.filhosCreche) ? dados.filhosCreche : [], onChange);
}

export function construirCamposComparacao(vigencia, onChange) {
    const campos = obterDefinicaoCampos(vigencia);
    const minimoAsscontas = vigencia.constantes.MENSALIDADE_ASSCONTAS;

    ['a', 'b'].forEach((codigo) => {
        const container = document.getElementById(`comparacao-coluna-${codigo}`);
        if (!container) return;
        container.innerHTML = '';

        campos.forEach((campo) => {
            const group = document.createElement('div');
            group.className = 'form-group';
            if (campo.key === 'correcaoInflacao') {
                group.classList.add('form-group-destaque');
            }

            if (campo.type === 'checkbox') {
                group.classList.add('form-group-checkbox');
                const label = document.createElement('label');
                label.setAttribute('for', `comp-${codigo}-${campo.key}`);
                label.textContent = campo.label;

                const input = document.createElement('input');
                input.type = 'checkbox';
                input.checked = Boolean(campo.checked);
                input.id = `comp-${codigo}-${campo.key}`;
                input.addEventListener('change', () => {
                    atualizarEstadoCamposComparacao(vigencia);
                    onChange();
                });

                group.appendChild(label);
                group.appendChild(input);
                container.appendChild(group);
                return;
            }

            const label = document.createElement('label');
            label.setAttribute('for', `comp-${codigo}-${campo.key}`);
            label.textContent = campo.label;

            const input = document.createElement(campo.type === 'select' ? 'select' : 'input');
            input.id = `comp-${codigo}-${campo.key}`;
            input.name = `comp-${codigo}-${campo.key}`;

            if (campo.type === 'number') {
                input.type = 'number';
                if (campo.step !== undefined) input.step = String(campo.step);
                if (campo.min !== undefined) input.min = String(campo.min);
                if (campo.max !== undefined) input.max = String(campo.max);
                input.value = String(campo.value ?? 0);

                input.addEventListener('input', () => {
                    atualizarEstadoCamposComparacao(vigencia);
                    onChange();
                });
                input.addEventListener('change', () => {
                    if (campo.key === 'valorAsscontas') {
                        const numero = parseFloat(input.value);
                        if (!Number.isFinite(numero) || numero < minimoAsscontas) {
                            input.value = minimoAsscontas.toFixed(2);
                        }
                    }
                    atualizarEstadoCamposComparacao(vigencia);
                    onChange();
                });
            } else if (campo.type === 'select') {
                (campo.options || []).forEach((option) => {
                    const opt = document.createElement('option');
                    opt.value = String(option.value);
                    opt.textContent = option.label;
                    input.appendChild(opt);
                });
                input.value = String(campo.value ?? campo.options?.[0]?.value ?? '');
                input.addEventListener('change', () => {
                    atualizarEstadoCamposComparacao(vigencia);
                    onChange();
                });
            }

            group.appendChild(label);
            group.appendChild(input);

            if (campo.hint) {
                const wrapper = document.createElement('div');
                wrapper.className = 'form-group-com-dica';
                const small = document.createElement('small');
                small.className = 'campo-dica';
                small.textContent = campo.hint;
                wrapper.appendChild(group);
                wrapper.appendChild(small);
                container.appendChild(wrapper);
            } else {
                container.appendChild(group);
            }

            if (campo.key === 'avancoTitulacao') {
                const infoPadrao = document.createElement('div');
                infoPadrao.id = `comp-${codigo}-padrao-efetivo-info`;
                infoPadrao.className = 'padrao-efetivo-info';
                container.appendChild(infoPadrao);
            }
        });
    });

    aplicarCenarioComparacao('a', ESTADO_PADRAO_COMPARACAO.a, onChange);
    aplicarCenarioComparacao('b', ESTADO_PADRAO_COMPARACAO.b, onChange);
    atualizarEstadoCamposComparacao(vigencia);
}

export function copiarParametrosComparacao(origem, destino, vigencia, onChange) {
    if (origem === destino) return;

    CHAVES_CAMPOS_COMPARACAO.forEach((campo) => {
        const origemInput = document.getElementById(`comp-${origem}-${campo}`);
        const destinoInput = document.getElementById(`comp-${destino}-${campo}`);
        if (!origemInput || !destinoInput) return;
        if (origemInput.type === 'checkbox') {
            destinoInput.checked = origemInput.checked;
        } else {
            destinoInput.value = origemInput.value;
        }
    });

    atualizarEstadoCamposComparacao(vigencia);
    renderizarListaFilhosCrecheComparacao(destino, obterFilhosCrecheComparacao(origem), onChange);
    onChange();
}

export function trocarParametrosComparacao(vigencia, onChange) {
    const filhosA = obterFilhosCrecheComparacao('a');
    const filhosB = obterFilhosCrecheComparacao('b');

    CHAVES_CAMPOS_COMPARACAO.forEach((campo) => {
        const inputA = document.getElementById(`comp-a-${campo}`);
        const inputB = document.getElementById(`comp-b-${campo}`);
        if (!inputA || !inputB) return;

        if (inputA.type === 'checkbox') {
            const temp = inputA.checked;
            inputA.checked = inputB.checked;
            inputB.checked = temp;
        } else {
            const temp = inputA.value;
            inputA.value = inputB.value;
            inputB.value = temp;
        }
    });

    atualizarEstadoCamposComparacao(vigencia);
    renderizarListaFilhosCrecheComparacao('a', filhosB, onChange);
    renderizarListaFilhosCrecheComparacao('b', filhosA, onChange);
    onChange();
}

export function coletarParametrosComparacao(codigo, vigencia) {
    const c = vigencia.constantes;
    const input = (key) => document.getElementById(`comp-${codigo}-${key}`);
    const valorAsscontas = parseFloat(input('valorAsscontas')?.value);
    return {
        padraoAtual: limitarNumero(input('padraoAtual')?.value, c.PADRAO_MINIMO_CARREIRA, c.PADRAO_MAXIMO, c.PADRAO_MINIMO_CARREIRA),
        pontosADE: limitarNumero(input('pontosADE')?.value, 0, 100, 0),
        avancoTitulacao: parseInt(input('avancoTitulacao')?.value, 10) || 0,
        funcaoGratificada: input('funcaoGratificada')?.value || 'Nenhuma',
        correcaoInflacao: Math.max(0, Number(input('correcaoInflacao')?.value) || 0),
        regimePrevidencia: input('regimePrevidencia')?.value || 'NOVO_PREVCOM',
        aliquotaPrevcom: Math.max(0, Number(input('aliquotaPrevcom')?.value) || 0),
        qtdDependentesIRPF: Math.max(0, parseInt(input('qtdDependentesIRPF')?.value, 10) || 0),
        decimoTerceiroSalario: input('decimoTerceiroSalario')?.value || 'NAO',
        outrasVerbasIndenizatorias: Math.max(0, Number(input('outrasVerbasIndenizatorias')?.value) || 0),
        feriasDias: Math.max(0, parseInt(input('feriasDias')?.value, 10) || 0),
        associadoAsscontas: Boolean(input('associadoAsscontas')?.checked),
        valorAsscontas: Number.isFinite(valorAsscontas) && valorAsscontas >= c.MENSALIDADE_ASSCONTAS
            ? valorAsscontas
            : c.MENSALIDADE_ASSCONTAS,
        associadoAudtce: Boolean(input('associadoAudtce')?.checked),
        incideAdePrev: Boolean(input('incideAdePrev')?.checked),
        incideFuncaoPrev: Boolean(input('incideFuncaoPrev')?.checked),
        outrosDescontos: Math.max(0, Number(input('outrosDescontos')?.value) || 0),
        filhosCreche: obterFilhosCrecheComparacao(codigo)
    };
}

export function renderizarComparacao(vigencia) {
    atualizarEstadoCamposComparacao(vigencia);
    const parametrosA = coletarParametrosComparacao('a', vigencia);
    const parametrosB = coletarParametrosComparacao('b', vigencia);
    const { cenarioA, cenarioB, totalA, totalB, ehEmpate, diferencaLiquida } = compararCenarios(
        parametrosA,
        parametrosB,
        vigencia
    );

    const elLiquidoA = document.getElementById('comparacao-liquido-a');
    const elLiquidoB = document.getElementById('comparacao-liquido-b');
    const elDiferenca = document.getElementById('comparacao-diferenca-liquida');

    if (elLiquidoA) elLiquidoA.textContent = formatarMoeda(totalA);
    if (elLiquidoB) elLiquidoB.textContent = formatarMoeda(totalB);

    const textoDiferenca = formatarDiferencaComparacao(diferencaLiquida, ehEmpate);
    if (elDiferenca) elDiferenca.textContent = textoDiferenca;

    const linhas = [
        ['Vencimento Base', cenarioA.vencimentoBase, cenarioB.vencimentoBase],
        ['ADE', cenarioA.valorADE, cenarioB.valorADE],
        ['Função Gratificada', cenarioA.valorFG, cenarioB.valorFG],
        ['Férias', cenarioA.valorFerias, cenarioB.valorFerias],
        ['Auxílio Creche', cenarioA.valorAuxCreche, cenarioB.valorAuxCreche],
        ['Auxílio Alimentação', cenarioA.auxAlimentacao, cenarioB.auxAlimentacao],
        ['Auxílio Saúde', cenarioA.auxSaude, cenarioB.auxSaude],
        ['Outras Verbas', cenarioA.outrasVerbasIndenizatorias, cenarioB.outrasVerbasIndenizatorias],
        ['Remuneração Bruta', cenarioA.remuneracaoBruta, cenarioB.remuneracaoBruta],
        ['Abate-Teto', cenarioA.abateTeto, cenarioB.abateTeto],
        ['Desc. Previdência', cenarioA.descPrevidencia, cenarioB.descPrevidencia],
        ['Desc. Prevcom', cenarioA.descPrevcom, cenarioB.descPrevcom],
        ['Desc. IRPF', cenarioA.descIRPF, cenarioB.descIRPF],
        ['IRPF Férias', cenarioA.impostoFerias, cenarioB.impostoFerias],
        ['ASSCONTAS', cenarioA.descAsscontas, cenarioB.descAsscontas],
        ['AudTCE-MG', cenarioA.descAudtce, cenarioB.descAudtce],
        ['Outros Descontos', cenarioA.descOutros, cenarioB.descOutros],
        ['Total de Descontos', cenarioA.totalDescontos, cenarioB.totalDescontos],
        ['Remuneração Líquida', cenarioA.remuneracaoLiquida, cenarioB.remuneracaoLiquida],
        ['13º Salário (Líq.)', cenarioA.valorDecimo, cenarioB.valorDecimo],
        ['Remuneração Líquida + 13º', totalA, totalB]
    ];

    const tbody = document.getElementById('comparacao-tabela-corpo');
    if (!tbody) return { parametrosA, parametrosB };
    tbody.innerHTML = '';

    linhas.forEach(([label, valorA, valorB]) => {
        const semDecimoNosDoisCenarios =
            label === 'Remuneração Líquida + 13º' &&
            cenarioA.valorDecimo === 0 &&
            cenarioB.valorDecimo === 0;
        if (semDecimoNosDoisCenarios) return;

        const ambosZero = Math.abs(Number(valorA)) < 0.01 && Math.abs(Number(valorB)) < 0.01;
        if (ambosZero) return;

        const tr = document.createElement('tr');
        if (Math.abs(Number(valorA) - Number(valorB)) > 0.01) {
            tr.classList.add('diff-row');
        }

        let classeLinha = '';
        if (LINHAS_BRUTAS.has(label)) {
            classeLinha = 'comp-bruta';
        } else if (LINHAS_LIQUIDAS.has(label)) {
            classeLinha = 'comp-liquido';
        } else if (LINHAS_DESCONTO.has(label)) {
            classeLinha = 'comp-desconto';
        }

        tr.innerHTML = `
            <td class="${classeLinha}">${label}</td>
            <td class="${classeLinha}">${formatarMoeda(valorA)}</td>
            <td class="${classeLinha}">${formatarMoeda(valorB)}</td>
        `;
        tbody.appendChild(tr);
    });

    const linhaResumo = document.createElement('tr');
    linhaResumo.classList.add('total-row');
    linhaResumo.innerHTML = `
        <td>Diferença entre Cenários</td>
        <td colspan="2">${textoDiferenca}</td>
    `;
    tbody.appendChild(linhaResumo);

    return { parametrosA, parametrosB };
}
