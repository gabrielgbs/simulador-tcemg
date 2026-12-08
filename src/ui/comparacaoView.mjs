import {
    OPCOES_DECIMO_TERCEIRO,
    OPCOES_FERIAS,
    OPCOES_REGIME_PREVIDENCIA,
    OPCOES_TITULACAO
} from '../data/vigencias.mjs';
import { compararCenarios, limitarNumero } from '../engine/calculo.mjs';
import { ESTADO_PADRAO_COMPARACAO } from '../state/storage.mjs';
import {
    formatarDiferencaComparacao,
    formatarDiferencaLinha,
    formatarMoeda,
    ROTULOS_VERBAS
} from './formatters.mjs';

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

const SECOES_COMPARACAO = [
    { id: 'carreira', titulo: 'Carreira', abertaPorPadrao: true },
    { id: 'previdencia', titulo: 'Previdência', abertaPorPadrao: true },
    { id: 'adicionais', titulo: 'Adicionais', abertaPorPadrao: false },
    { id: 'descontos', titulo: 'Descontos', abertaPorPadrao: false }
];

const estadoSecoesAbertas = {
    carreira: true,
    previdencia: true,
    adicionais: false,
    descontos: false
};

const LINHAS_BRUTAS = new Set([ROTULOS_VERBAS.remuneracaoBruta]);
const LINHAS_LIQUIDAS = new Set([
    ROTULOS_VERBAS.remuneracaoLiquida,
    ROTULOS_VERBAS.decimoTerceiro,
    ROTULOS_VERBAS.remuneracaoLiquidaMaisDecimo
]);
const LINHAS_DESCONTO = new Set([
    ROTULOS_VERBAS.abateTeto,
    ROTULOS_VERBAS.descPrevidencia,
    ROTULOS_VERBAS.descPrevcom,
    ROTULOS_VERBAS.descIRPF,
    ROTULOS_VERBAS.impostoFerias,
    ROTULOS_VERBAS.asscontas,
    ROTULOS_VERBAS.audtce,
    ROTULOS_VERBAS.outrosDescontos,
    ROTULOS_VERBAS.totalDescontos
]);

function obterDefinicaoCampos(vigencia) {
    const c = vigencia.constantes;
    return [
        { secao: 'carreira', key: 'padraoAtual', label: 'Padrão base na carreira:', type: 'number', min: c.PADRAO_MINIMO_CARREIRA, max: c.PADRAO_MAXIMO, step: 1, value: c.PADRAO_MINIMO_CARREIRA },
        { secao: 'carreira', key: 'pontosADE', label: 'Pontos de ADE (0 a 100):', type: 'number', min: 0, max: 100, value: 100 },
        { secao: 'carreira', key: 'avancoTitulacao', label: 'Avanço por Titulação:', type: 'select', options: OPCOES_TITULACAO },
        {
            secao: 'carreira',
            key: 'funcaoGratificada',
            label: 'Função / Cargo Comissionado:',
            type: 'select',
            options: Object.keys(vigencia.funcoesGratificadas).map((fg) => ({ value: fg, label: fg }))
        },
        { secao: 'carreira', key: 'correcaoInflacao', label: 'Projeção Reajuste (%):', type: 'number', step: 0.5, min: 0, value: 0 },

        { secao: 'previdencia', key: 'regimePrevidencia', label: 'Regime de Previdência:', type: 'select', options: OPCOES_REGIME_PREVIDENCIA },
        { secao: 'previdencia', key: 'aliquotaPrevcom', label: 'Alíquota Prevcom (%):', type: 'number', step: 0.5, min: 0, max: 15, value: 7.5 },
        { secao: 'previdencia', key: 'incideAdePrev', label: 'ADE incide sobre a previdência?', type: 'checkbox', checked: true },
        { secao: 'previdencia', key: 'incideFuncaoPrev', label: 'Função incide sobre a previdência?', type: 'checkbox', checked: true },

        { secao: 'adicionais', key: 'qtdDependentesIRPF', label: 'Dependentes para IRPF:', type: 'number', min: 0, value: 0 },
        { secao: 'adicionais', key: 'decimoTerceiroSalario', label: '13º Salário:', type: 'select', options: OPCOES_DECIMO_TERCEIRO },
        { secao: 'adicionais', key: 'outrasVerbasIndenizatorias', label: 'Outras verbas indenizatórias (R$):', type: 'number', step: 10, min: 0, value: 0 },
        { secao: 'adicionais', key: 'feriasDias', label: 'Férias:', type: 'select', options: OPCOES_FERIAS },

        { secao: 'descontos', key: 'associadoAsscontas', label: 'É associado(a) da ASSCONTAS?', type: 'checkbox', checked: false },
        {
            secao: 'descontos',
            key: 'valorAsscontas',
            label: 'Valor ASSCONTAS (R$):',
            type: 'number',
            step: 0.01,
            min: c.MENSALIDADE_ASSCONTAS,
            value: c.MENSALIDADE_ASSCONTAS.toFixed(2),
            hint: `Valor mínimo: ${formatarMoeda(c.MENSALIDADE_ASSCONTAS)} (varia conforme convênios/serviços).`
        },
        { secao: 'descontos', key: 'associadoAudtce', label: 'É associado(a) da AudTCE-MG?', type: 'checkbox', checked: false },
        { secao: 'descontos', key: 'outrosDescontos', label: 'Outros descontos em folha (R$):', type: 'number', step: 10, min: 0, value: 0 }
    ];
}

function sincronizarVisualSecao(secaoId) {
    const aberta = Boolean(estadoSecoesAbertas[secaoId]);
    ['a', 'b'].forEach((codigo) => {
        const btn = document.getElementById(`comp-${codigo}-sec-btn-${secaoId}`);
        const corpo = document.getElementById(`comp-${codigo}-sec-body-${secaoId}`);
        if (btn) {
            btn.setAttribute('aria-expanded', String(aberta));
            btn.classList.toggle('is-open', aberta);
        }
        if (corpo) {
            corpo.hidden = !aberta;
        }
    });
    atualizarBotaoTodasSecoes();
}

function atualizarBotaoTodasSecoes() {
    const btn = document.getElementById('btnAlternarSecoesComparacao');
    if (!btn) return;
    const todasAbertas = SECOES_COMPARACAO.every((s) => estadoSecoesAbertas[s.id]);
    btn.textContent = todasAbertas ? 'Recolher seções extras' : 'Expandir todas as seções';
}

export function alternarSecaoComparacao(secaoId) {
    estadoSecoesAbertas[secaoId] = !estadoSecoesAbertas[secaoId];
    sincronizarVisualSecao(secaoId);
}

export function alternarTodasSecoesComparacao() {
    const todasAbertas = SECOES_COMPARACAO.every((s) => estadoSecoesAbertas[s.id]);
    SECOES_COMPARACAO.forEach((secao) => {
        estadoSecoesAbertas[secao.id] = todasAbertas ? secao.abertaPorPadrao : true;
        sincronizarVisualSecao(secao.id);
    });
}

function atualizarResumosSecoesComparacao() {
    ['a', 'b'].forEach((codigo) => {
        // Resumo de Adicionais
        const itensAdicionais = [];
        const dep = parseInt(document.getElementById(`comp-${codigo}-qtdDependentesIRPF`)?.value, 10) || 0;
        const decimo = document.getElementById(`comp-${codigo}-decimoTerceiroSalario`)?.value || 'NAO';
        const ferias = parseInt(document.getElementById(`comp-${codigo}-feriasDias`)?.value, 10) || 0;
        const outras = parseFloat(document.getElementById(`comp-${codigo}-outrasVerbasIndenizatorias`)?.value) || 0;
        const creches = obterFilhosCrecheComparacao(codigo).length;

        if (dep > 0) itensAdicionais.push(`${dep} dep.`);
        if (decimo === 'PRIMEIRA') itensAdicionais.push('13º (1ª)');
        if (decimo === 'SEGUNDA') itensAdicionais.push('13º (2ª)');
        if (ferias > 0) itensAdicionais.push(`${ferias}d férias`);
        if (creches > 0) itensAdicionais.push(`${creches} creche`);
        if (outras > 0) itensAdicionais.push('outras');

        const badgeAdicionais = document.getElementById(`comp-${codigo}-sec-badge-adicionais`);
        if (badgeAdicionais) {
            badgeAdicionais.textContent = itensAdicionais.join(' · ');
            badgeAdicionais.hidden = itensAdicionais.length === 0;
        }

        // Resumo de Descontos
        const itensDescontos = [];
        const asscontas = Boolean(document.getElementById(`comp-${codigo}-associadoAsscontas`)?.checked);
        const audtce = Boolean(document.getElementById(`comp-${codigo}-associadoAudtce`)?.checked);
        const outrosDesc = parseFloat(document.getElementById(`comp-${codigo}-outrosDescontos`)?.value) || 0;

        if (asscontas) itensDescontos.push('ASSCONTAS');
        if (audtce) itensDescontos.push('AudTCE-MG');
        if (outrosDesc > 0) itensDescontos.push('outros');

        const badgeDescontos = document.getElementById(`comp-${codigo}-sec-badge-descontos`);
        if (badgeDescontos) {
            badgeDescontos.textContent = itensDescontos.join(' · ');
            badgeDescontos.hidden = itensDescontos.length === 0;
        }
    });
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
    atualizarResumosSecoesComparacao();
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
    const targetSecao = document.getElementById(`comp-${codigo}-sec-body-adicionais`)
        || document.getElementById(`comparacao-coluna-${codigo}`);
    if (!targetSecao) return;

    let blocoCreche = targetSecao.querySelector('.comparacao-creche-wrap');
    if (!blocoCreche) {
        blocoCreche = document.createElement('div');
        blocoCreche.className = 'comparacao-creche-wrap';

        const headerWrap = document.createElement('div');
        headerWrap.className = 'comparacao-creche-header';

        const btnAdicionar = document.createElement('button');
        btnAdicionar.type = 'button';
        btnAdicionar.className = 'btn-adicionar-creche';
        btnAdicionar.textContent = 'Adicionar Auxílio-Creche';
        btnAdicionar.addEventListener('click', () => {
            const atual = obterFilhosCrecheComparacao(codigo);
            atual.push({ tipo: 'PADRAO', idadeInicial: 0 });
            renderizarListaFilhosCrecheComparacao(codigo, atual, onChange);
            atualizarResumosSecoesComparacao();
            onChange();
        });

        const lista = document.createElement('div');
        lista.className = 'comparacao-creche-list';

        headerWrap.appendChild(btnAdicionar);
        blocoCreche.appendChild(headerWrap);
        blocoCreche.appendChild(lista);
        targetSecao.appendChild(blocoCreche);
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
            atualizarResumosSecoesComparacao();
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

        const corposSecao = {};

        SECOES_COMPARACAO.forEach((secao) => {
            const secaoEl = document.createElement('div');
            secaoEl.className = 'comparison-section';

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.id = `comp-${codigo}-sec-btn-${secao.id}`;
            btn.className = 'comparison-section-toggle';
            btn.setAttribute('aria-controls', `comp-${codigo}-sec-body-${secao.id}`);
            btn.setAttribute('aria-expanded', String(estadoSecoesAbertas[secao.id]));
            btn.classList.toggle('is-open', estadoSecoesAbertas[secao.id]);

            const titleWrap = document.createElement('span');
            titleWrap.className = 'comparison-section-title';
            titleWrap.textContent = secao.titulo;

            const badge = document.createElement('span');
            badge.id = `comp-${codigo}-sec-badge-${secao.id}`;
            badge.className = 'comparison-section-badge';
            badge.hidden = true;

            const chevron = document.createElement('span');
            chevron.className = 'comparison-section-chevron';
            chevron.setAttribute('aria-hidden', 'true');
            chevron.textContent = '▾';

            btn.appendChild(titleWrap);
            btn.appendChild(badge);
            btn.appendChild(chevron);
            btn.addEventListener('click', () => alternarSecaoComparacao(secao.id));

            const corpo = document.createElement('div');
            corpo.id = `comp-${codigo}-sec-body-${secao.id}`;
            corpo.className = 'comparison-section-body';
            corpo.hidden = !estadoSecoesAbertas[secao.id];

            secaoEl.appendChild(btn);
            secaoEl.appendChild(corpo);
            container.appendChild(secaoEl);
            corposSecao[secao.id] = corpo;
        });

        campos.forEach((campo) => {
            const destino = corposSecao[campo.secao] || container;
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
                destino.appendChild(group);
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
                destino.appendChild(wrapper);
            } else {
                destino.appendChild(group);
            }

            if (campo.key === 'avancoTitulacao') {
                const infoPadrao = document.createElement('div');
                infoPadrao.id = `comp-${codigo}-padrao-efetivo-info`;
                infoPadrao.className = 'padrao-efetivo-info';
                destino.appendChild(infoPadrao);
            }
        });
    });

    aplicarCenarioComparacao('a', ESTADO_PADRAO_COMPARACAO.a, onChange);
    aplicarCenarioComparacao('b', ESTADO_PADRAO_COMPARACAO.b, onChange);
    atualizarEstadoCamposComparacao(vigencia);
    atualizarBotaoTodasSecoes();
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

    renderizarListaFilhosCrecheComparacao(destino, obterFilhosCrecheComparacao(origem), onChange);
    atualizarEstadoCamposComparacao(vigencia);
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

    renderizarListaFilhosCrecheComparacao('a', filhosB, onChange);
    renderizarListaFilhosCrecheComparacao('b', filhosA, onChange);
    atualizarEstadoCamposComparacao(vigencia);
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
        [ROTULOS_VERBAS.vencimentoBase, cenarioA.vencimentoBase, cenarioB.vencimentoBase],
        [ROTULOS_VERBAS.ade, cenarioA.valorADE, cenarioB.valorADE],
        [ROTULOS_VERBAS.funcaoGratificada, cenarioA.valorFG, cenarioB.valorFG],
        [ROTULOS_VERBAS.ferias, cenarioA.valorFerias, cenarioB.valorFerias],
        [ROTULOS_VERBAS.auxCreche, cenarioA.valorAuxCreche, cenarioB.valorAuxCreche],
        [ROTULOS_VERBAS.auxAlimentacao, cenarioA.auxAlimentacao, cenarioB.auxAlimentacao],
        [ROTULOS_VERBAS.auxSaude, cenarioA.auxSaude, cenarioB.auxSaude],
        [ROTULOS_VERBAS.outrasVerbas, cenarioA.outrasVerbasIndenizatorias, cenarioB.outrasVerbasIndenizatorias],
        [ROTULOS_VERBAS.remuneracaoBruta, cenarioA.remuneracaoBruta, cenarioB.remuneracaoBruta],
        [ROTULOS_VERBAS.abateTeto, cenarioA.abateTeto, cenarioB.abateTeto],
        [ROTULOS_VERBAS.descPrevidencia, cenarioA.descPrevidencia, cenarioB.descPrevidencia],
        [ROTULOS_VERBAS.descPrevcom, cenarioA.descPrevcom, cenarioB.descPrevcom],
        [ROTULOS_VERBAS.descIRPF, cenarioA.descIRPF, cenarioB.descIRPF],
        [ROTULOS_VERBAS.impostoFerias, cenarioA.impostoFerias, cenarioB.impostoFerias],
        [ROTULOS_VERBAS.asscontas, cenarioA.descAsscontas, cenarioB.descAsscontas],
        [ROTULOS_VERBAS.audtce, cenarioA.descAudtce, cenarioB.descAudtce],
        [ROTULOS_VERBAS.outrosDescontos, cenarioA.descOutros, cenarioB.descOutros],
        [ROTULOS_VERBAS.totalDescontos, cenarioA.totalDescontos, cenarioB.totalDescontos],
        [ROTULOS_VERBAS.remuneracaoLiquida, cenarioA.remuneracaoLiquida, cenarioB.remuneracaoLiquida],
        [ROTULOS_VERBAS.decimoTerceiro, cenarioA.valorDecimo, cenarioB.valorDecimo],
        [ROTULOS_VERBAS.remuneracaoLiquidaMaisDecimo, totalA, totalB]
    ];

    const tbody = document.getElementById('comparacao-tabela-corpo');
    if (!tbody) return { parametrosA, parametrosB };
    tbody.innerHTML = '';

    linhas.forEach(([label, valorA, valorB]) => {
        const semDecimoNosDoisCenarios =
            label === ROTULOS_VERBAS.remuneracaoLiquidaMaisDecimo &&
            cenarioA.valorDecimo === 0 &&
            cenarioB.valorDecimo === 0;
        if (semDecimoNosDoisCenarios) return;

        const ambosZero = Math.abs(Number(valorA)) < 0.01 && Math.abs(Number(valorB)) < 0.01;
        if (ambosZero) return;

        const tr = document.createElement('tr');
        if (Math.abs(Number(valorA) - Number(valorB)) > 0.01) {
            tr.classList.add('diff-row');
        }

        const ehDesconto = LINHAS_DESCONTO.has(label);
        let classeLinha = '';
        if (LINHAS_BRUTAS.has(label)) {
            classeLinha = 'comp-bruta';
        } else if (LINHAS_LIQUIDAS.has(label)) {
            classeLinha = 'comp-liquido';
        } else if (ehDesconto) {
            classeLinha = 'comp-desconto';
        }

        const diffInfo = formatarDiferencaLinha(valorA, valorB);
        let classeDiff = 'comp-diff-neutro';
        if (diffInfo.sinal !== 0) {
            const favoravel = ehDesconto ? diffInfo.sinal < 0 : diffInfo.sinal > 0;
            classeDiff = favoravel ? 'comp-diff-positivo' : 'comp-diff-negativo';
        }

        const textoDiffHtml = diffInfo.textoPercentual
            ? `${diffInfo.textoValor} <span class="comp-diff-pct">${diffInfo.textoPercentual}</span>`
            : diffInfo.textoValor;

        tr.innerHTML = `
            <td class="${classeLinha}">${label}</td>
            <td class="${classeLinha}">${formatarMoeda(valorA)}</td>
            <td class="${classeLinha}">${formatarMoeda(valorB)}</td>
            <td class="${classeLinha} comp-diff-col ${classeDiff}">${textoDiffHtml}</td>
        `;
        tbody.appendChild(tr);
    });

    const linhaResumo = document.createElement('tr');
    linhaResumo.classList.add('total-row');
    linhaResumo.innerHTML = `
        <td>Diferença entre Cenários</td>
        <td colspan="3">${textoDiferenca}</td>
    `;
    tbody.appendChild(linhaResumo);

    return { parametrosA, parametrosB };
}
