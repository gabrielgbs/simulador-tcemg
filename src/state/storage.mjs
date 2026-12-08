export const CHAVE_STORAGE = 'simulador_tcemg_estado_v6';
export const CHAVE_STORAGE_TEMA = 'simulador_tcemg_tema';
export const CHAVE_STORAGE_MODO_LEGADA = 'simulador_tcemg_modo';
export const CHAVE_STORAGE_COMPARACAO_LEGADA = 'simulador_tcemg_comparacao';
export const VERSAO_SCHEMA = 2;

export const ESTADO_PADRAO_CARREIRA = {
    anoInicial: '1',
    pontosADE: '100',
    avancoTitulacao: '0',
    funcaoGratificada: 'Nenhuma',
    correcaoInflacao: '0.0',
    modoReajuste: 'UNICO',
    regimePrevidencia: 'NOVO_PREVCOM',
    aliquotaPrevcom: '7.5',
    incideAdePrev: true,
    incideFuncaoPrev: true,
    qtdDependentesIRPF: '0',
    decimoTerceiroSalario: 'NAO',
    outrasVerbasIndenizatorias: '0.00',
    feriasDias: '0',
    filhosCreche: [],
    associadoAsscontas: false,
    valorAsscontas: '32.46',
    associadoAudtce: false,
    outrosDescontos: '0.00'
};

export const ESTADO_PADRAO_COMPARACAO = {
    a: {
        padraoAtual: 59,
        pontosADE: 0,
        avancoTitulacao: 0,
        funcaoGratificada: 'Nenhuma',
        correcaoInflacao: 0,
        regimePrevidencia: 'NOVO_PREVCOM',
        aliquotaPrevcom: 7.5,
        qtdDependentesIRPF: 0,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 0,
        associadoAsscontas: false,
        valorAsscontas: 32.46,
        associadoAudtce: false,
        incideAdePrev: true,
        incideFuncaoPrev: true,
        outrosDescontos: 0,
        filhosCreche: []
    },
    b: {
        padraoAtual: 59,
        pontosADE: 100,
        avancoTitulacao: 0,
        funcaoGratificada: 'Nenhuma',
        correcaoInflacao: 0,
        regimePrevidencia: 'NOVO_PREVCOM',
        aliquotaPrevcom: 7.5,
        qtdDependentesIRPF: 0,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 0,
        associadoAsscontas: false,
        valorAsscontas: 32.46,
        associadoAudtce: false,
        incideAdePrev: true,
        incideFuncaoPrev: true,
        outrosDescontos: 0,
        filhosCreche: []
    }
};

export function normalizarCenarioComparacaoSalvo(cenario, schemaLegado = false) {
    if (!cenario || typeof cenario !== 'object') {
        return null;
    }

    const normalizado = { ...cenario };

    if (normalizado.anoInicial !== undefined && normalizado.padraoAtual === undefined) {
        normalizado.padraoAtual = normalizado.anoInicial;
    }
    delete normalizado.anoInicial;

    if (normalizado.padraoAtual !== undefined) {
        const numPadrao = Number(normalizado.padraoAtual);
        if (Number.isFinite(numPadrao) && numPadrao >= 1 && numPadrao <= 17) {
            normalizado.padraoAtual = Math.min(94, Math.max(59, numPadrao + 58));
        }
    }

    // Somente converte formato decimal antigo (ex: 0.075 -> 7.5) em estados legados sem schemaVersion
    if (schemaLegado && normalizado.aliquotaPrevcom !== undefined) {
        const valor = Number(normalizado.aliquotaPrevcom);
        if (Number.isFinite(valor) && valor > 0 && valor < 0.2) {
            let percentual = valor * 100;
            if (percentual < 0.2) {
                percentual *= 100;
            }
            normalizado.aliquotaPrevcom = Number(percentual.toFixed(4));
        }
    }

    if (!Array.isArray(normalizado.filhosCreche)) {
        normalizado.filhosCreche = [];
    }

    return normalizado;
}

export function obterModoSalvo(storage = window.localStorage) {
    try {
        const bruto = storage.getItem(CHAVE_STORAGE);
        if (bruto) {
            const parsed = JSON.parse(bruto);
            if (parsed.modo === 'carreira' || parsed.modo === 'comparacao') {
                return parsed.modo;
            }
        }
        const modoLegado = storage.getItem(CHAVE_STORAGE_MODO_LEGADA);
        if (modoLegado === 'carreira' || modoLegado === 'comparacao') {
            return modoLegado;
        }
    } catch (e) {
        console.warn('localStorage inacessível ao ler modo:', e);
    }
    return 'carreira';
}

export function lerEstadoPersistido(storage = window.localStorage) {
    try {
        const bruto = storage.getItem(CHAVE_STORAGE);
        const modoLegado = storage.getItem(CHAVE_STORAGE_MODO_LEGADA);
        const comparacaoLegada = storage.getItem(CHAVE_STORAGE_COMPARACAO_LEGADA);

        const estado = bruto ? JSON.parse(bruto) : {};
        const schemaLegado = !estado.schemaVersion || estado.schemaVersion < VERSAO_SCHEMA;

        let modo = 'carreira';
        if (!schemaLegado && (estado.modo === 'comparacao' || estado.modo === 'carreira')) {
            modo = estado.modo;
        } else if (modoLegado === 'comparacao' || modoLegado === 'carreira') {
            modo = modoLegado;
        } else if (estado.modo === 'comparacao' || estado.modo === 'carreira') {
            modo = estado.modo;
        }

        const comparacaoOrigem = (estado.comparacao && estado.comparacao.a && estado.comparacao.b)
            ? estado.comparacao
            : (comparacaoLegada ? JSON.parse(comparacaoLegada) : null);

        const comparacao = comparacaoOrigem
            ? {
                a: normalizarCenarioComparacaoSalvo(comparacaoOrigem.a, schemaLegado),
                b: normalizarCenarioComparacaoSalvo(comparacaoOrigem.b, schemaLegado)
            }
            : null;

        return {
            encontrado: Boolean(bruto || comparacaoLegada || modoLegado),
            migradoDeLegado: Boolean(schemaLegado && (modoLegado || comparacaoLegada)),
            modo,
            carreira: estado,
            comparacao
        };
    } catch (e) {
        console.warn('Erro ao ler estado do localStorage:', e);
        return {
            encontrado: false,
            migradoDeLegado: false,
            modo: 'carreira',
            carreira: {},
            comparacao: null
        };
    }
}

export function salvarEstadoPersistido(payload, storage = window.localStorage) {
    try {
        const estadoAtual = (() => {
            try {
                return JSON.parse(storage.getItem(CHAVE_STORAGE) || '{}');
            } catch {
                return {};
            }
        })();

        const combinado = {
            ...estadoAtual,
            ...payload,
            schemaVersion: VERSAO_SCHEMA
        };

        storage.setItem(CHAVE_STORAGE, JSON.stringify(combinado));

        // Remove chaves legadas redundantes após unificação na chave única versionada
        storage.removeItem?.(CHAVE_STORAGE_MODO_LEGADA);
        storage.removeItem?.(CHAVE_STORAGE_COMPARACAO_LEGADA);
    } catch (e) {
        console.warn('localStorage inacessível ao salvar estado:', e);
    }
}
