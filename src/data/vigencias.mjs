export const VIGENCIAS = {
    '2026': {
        id: '2026',
        rotulo: 'Lei Estadual nº 25.808/2026',
        rotuloCurto: 'Lei 25.808/2026',
        urlTabelaOficial: 'https://www.tce.mg.gov.br/IMG/PrestaContas/Transparencia/2026/tabela-de-vencimentos-01012026.pdf',
        constantes: {
            PADRAO_MINIMO_CARREIRA: 59,
            PADRAO_MAXIMO: 94,
            VALOR_PONTO_ADE_NS: 76.16,
            AUXILIO_ALIMENTACAO: 2968.00,
            AUXILIO_SAUDE: 1100.00,
            AUXILIO_CRECHE_PADRAO: 1200.00,
            AUXILIO_CRECHE_ESPECIAL: 1800.00,
            IDADE_MAXIMA_CRECHE: 6,
            DIAS_UTEIS_BASE_FERIAS: 22,
            DEDUCAO_DEPENDENTE_IRPF: 189.59,
            TETO_RGPS: 8475.55,
            DESCONTO_RPPS_INSS_TETO: 1108.77,
            ALIQUOTA_MIN_PREVCOM: 3.5,
            ALIQUOTA_MAX_PREVCOM: 15.0,
            ALIQUOTA_MAX_IRPF: 0.275,
            PARCELA_DEDUZIR_IRPF: 908.73,
            ALIQUOTA_RPPS_INTEGRAL: 0.16,
            PARCELA_DEDUZIR_RPPS: 247.32,
            MENSALIDADE_ASSCONTAS: 32.46,
            DESCONTO_AUDTCE_MG: 75.00,
            TETO_CONSTITUCIONAL: 46366.19
        },
        tabelaVencimentos: {
            50: 10265.97, 51: 10614.99, 52: 10975.98, 53: 11349.13, 54: 11735.04,
            55: 12134.12, 56: 12546.77, 57: 12973.37, 58: 13414.53, 59: 13870.65,
            60: 14342.32, 61: 14829.95, 62: 15334.14, 63: 15855.48, 64: 16394.56,
            65: 16952.00, 66: 17528.38, 67: 18124.30, 68: 18740.57, 69: 19377.78,
            70: 20036.54, 71: 20717.82, 72: 21422.24, 73: 22150.60, 74: 22903.68,
            75: 23682.50, 76: 24487.64, 77: 25320.30, 78: 26181.28, 79: 27071.38,
            80: 27612.86, 81: 28165.11, 82: 28728.33, 83: 29302.92, 84: 29889.07,
            85: 30486.79, 86: 31096.48, 87: 31718.33, 88: 32352.75, 89: 32999.74,
            90: 33659.68, 91: 34332.79, 92: 35019.47, 93: 35719.90, 94: 36434.29
        },
        funcoesGratificadas: {
            'Nenhuma': 0.00,
            'FG-1': 14812.50,
            'FG-2': 13465.91,
            'FG-3': 12119.32,
            'FG-4': 7877.56,
            'FG-5': 6435.63,
            'FG-6': 6435.63,
            'FG-7': 3366.47,
            'FGP-1': 12119.32,
            'FGP-2': 6732.96,
            'FGP-3': 4713.06,
            'FGP-4': 3366.47,
            'FGP-5': 2019.88,
            'AADM-0': 16037.24,
            'AADM-1': 9907.99,
            'AADM-2': 7077.12,
            'AADM-3': 4953.99,
            'AADM-4': 3538.56,
            'AADM-5': 1415.40,
            'Procurador-Geral (Opção 65%)': 21559.37,
            'Subprocurador-Geral (Opção 65%)': 19599.43,
            'Consultor-Geral do Tribunal de Contas (Opção 65%)': 19599.43,
            'Assessor (Opção 65%)': 19599.43,
            'Chefe de Gabinete (Opção 65%)': 19599.43,
            'Diretor (Opção 65%)': 19599.43,
            'Supervisor (Opção 65%)': 14641.06,
            'Assessor de Transporte e SI (Opção 65%)': 3538.56
        },
        padroesBaseCarreira: [
            { ano: 1, padraoBase: 59 },
            { ano: 2, padraoBase: 60 },
            { ano: 3, padraoBase: 63 },
            { ano: 4, padraoBase: 64 },
            { ano: 5, padraoBase: 68 },
            { ano: 6, padraoBase: 69 },
            { ano: 7, padraoBase: 72 },
            { ano: 8, padraoBase: 73 },
            { ano: 9, padraoBase: 76 },
            { ano: 10, padraoBase: 77 },
            { ano: 11, padraoBase: 82 },
            { ano: 12, padraoBase: 83 },
            { ano: 13, padraoBase: 86 },
            { ano: 14, padraoBase: 87 },
            { ano: 15, padraoBase: 90 },
            { ano: 16, padraoBase: 91 },
            { ano: 17, padraoBase: 94 }
        ]
    }
    // Para adicionar uma nova vigência (ex: '2027'), basta registrar uma nova entrada aqui
    // usando criarVigenciaDerivada(VIGENCIAS['2026'], { id: '2027', ... }) e atualizar VIGENCIA_ATUAL_ID.
};

export const VIGENCIA_ATUAL_ID = '2026';
export const VIGENCIA_ATUAL = VIGENCIAS[VIGENCIA_ATUAL_ID];

function aplicarReajusteMapa(mapa, percentual) {
    const fator = 1 + (percentual / 100);
    return Object.fromEntries(
        Object.entries(mapa).map(([chave, valor]) => [
            chave,
            Math.round(valor * fator * 100) / 100
        ])
    );
}

/**
 * Cria uma nova vigência herdando os dados de uma vigência base e aplicando apenas
 * o que mudou (constantes, tabelas explícitas ou reajuste percentual linear).
 */
export function criarVigenciaDerivada(vigenciaBase, sobrescritas = {}) {
    const percentual = Number(sobrescritas.percentualReajusteLinear) || 0;

    const constantesBase = { ...vigenciaBase.constantes };
    if (percentual !== 0 && sobrescritas.constantes?.VALOR_PONTO_ADE_NS === undefined) {
        constantesBase.VALOR_PONTO_ADE_NS =
            Math.round(constantesBase.VALOR_PONTO_ADE_NS * (1 + percentual / 100) * 100) / 100;
    }

    const tabelaVencimentosBase = percentual !== 0
        ? aplicarReajusteMapa(vigenciaBase.tabelaVencimentos, percentual)
        : { ...vigenciaBase.tabelaVencimentos };

    const funcoesBase = percentual !== 0
        ? aplicarReajusteMapa(vigenciaBase.funcoesGratificadas, percentual)
        : { ...vigenciaBase.funcoesGratificadas };

    return {
        ...vigenciaBase,
        id: sobrescritas.id ?? vigenciaBase.id,
        rotulo: sobrescritas.rotulo ?? vigenciaBase.rotulo,
        rotuloCurto: sobrescritas.rotuloCurto ?? vigenciaBase.rotuloCurto,
        urlTabelaOficial: sobrescritas.urlTabelaOficial ?? vigenciaBase.urlTabelaOficial,
        constantes: {
            ...constantesBase,
            ...(sobrescritas.constantes || {})
        },
        tabelaVencimentos: {
            ...tabelaVencimentosBase,
            ...(sobrescritas.tabelaVencimentos || {})
        },
        funcoesGratificadas: {
            ...funcoesBase,
            ...(sobrescritas.funcoesGratificadas || {})
        },
        padroesBaseCarreira: Array.isArray(sobrescritas.padroesBaseCarreira)
            ? sobrescritas.padroesBaseCarreira.map((step) => ({ ...step }))
            : vigenciaBase.padroesBaseCarreira.map((step) => ({ ...step }))
    };
}

export function obterVigencia(id = VIGENCIA_ATUAL_ID) {
    return VIGENCIAS[id] || VIGENCIA_ATUAL;
}

export function listarVigencias() {
    return Object.values(VIGENCIAS).map(({ id, rotulo, rotuloCurto }) => ({
        id,
        rotulo,
        rotuloCurto
    }));
}

export const OPCOES_TITULACAO = [
    { value: '0', label: 'Nenhuma (0 padrões)' },
    { value: '1', label: 'Mestrado (+1 padrão)' },
    { value: '2', label: 'Doutorado (+2 padrões)' },
    { value: '3', label: 'Mestrado + Doutorado (+3 padrões)' }
];

export const OPCOES_REGIME_PREVIDENCIA = [
    { value: 'NOVO_PREVCOM', label: 'Novo com Prevcom-MG' },
    { value: 'NOVO_SEM_PREVCOM', label: 'Novo sem Prevcom-MG' },
    { value: 'ANTIGO_RPPS', label: 'Antigo RPPS (Integral 16%)' }
];

export const OPCOES_DECIMO_TERCEIRO = [
    { value: 'NAO', label: 'Não' },
    { value: 'PRIMEIRA', label: '1ª Parcela' },
    { value: 'SEGUNDA', label: '2ª Parcela' }
];

export const OPCOES_FERIAS = [
    { value: '0', label: 'Não' },
    { value: '5', label: '5 dias' },
    { value: '10', label: '10 dias' },
    { value: '11', label: '11 dias' },
    { value: '12', label: '12 dias' },
    { value: '13', label: '13 dias' },
    { value: '14', label: '14 dias' },
    { value: '15', label: '15 dias' },
    { value: '25', label: '25 dias' }
];
