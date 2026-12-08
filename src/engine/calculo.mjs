import { VIGENCIA_ATUAL } from '../data/vigencias.mjs';

export function limitarNumero(valor, minimo, maximo, fallback = minimo) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) {
        return fallback;
    }
    return Math.min(maximo, Math.max(minimo, numero));
}

export function calcularAuxilioCrecheAno(filhos, anoSimulacao = 1, constantes = VIGENCIA_ATUAL.constantes) {
    if (!Array.isArray(filhos) || filhos.length === 0) {
        return 0.0;
    }

    let total = 0.0;
    for (const filho of filhos) {
        if (!filho || filho.tipo === 'NENHUM') {
            continue;
        }
        const idadeInicial = Math.max(0, Number(filho.idadeInicial) || 0);
        const idadeNoAno = idadeInicial + (anoSimulacao - 1);
        const aplicaSemLimite = filho.tipo === 'ESPECIAL_SEM_IDADE';

        if (aplicaSemLimite || idadeNoAno <= constantes.IDADE_MAXIMA_CRECHE) {
            if (filho.tipo === 'PADRAO') {
                total += constantes.AUXILIO_CRECHE_PADRAO;
            } else if (filho.tipo === 'ESPECIAL' || filho.tipo === 'ESPECIAL_SEM_IDADE') {
                total += constantes.AUXILIO_CRECHE_ESPECIAL;
            }
        }
    }
    return total;
}

export function calcularCenarioMensal(parametros, vigencia = VIGENCIA_ATUAL) {
    const { constantes, tabelaVencimentos, funcoesGratificadas } = vigencia;

    const padraoBase = limitarNumero(
        parametros.padraoBase ?? parametros.padraoAtual,
        constantes.PADRAO_MINIMO_CARREIRA,
        constantes.PADRAO_MAXIMO,
        constantes.PADRAO_MINIMO_CARREIRA
    );
    const avancoTitulacao = Math.max(0, parseInt(parametros.avancoTitulacao, 10) || 0);
    const padraoEfetivo = Math.min(constantes.PADRAO_MAXIMO, padraoBase + avancoTitulacao);

    const vencimentoOriginal = tabelaVencimentos[padraoEfetivo] || 0.0;
    const pctInflacao = Math.max(0, Number(parametros.correcaoInflacao) || 0) / 100.0;
    const fatorReajuste = Number.isFinite(Number(parametros.fatorReajuste))
        ? Number(parametros.fatorReajuste)
        : (1 + pctInflacao);

    const vencimentoBase = vencimentoOriginal * fatorReajuste;

    const recebeADE = parametros.recebeADE !== undefined ? Boolean(parametros.recebeADE) : true;
    const pontosADE = limitarNumero(parametros.pontosADE, 0, 100, 0);
    const valorADE = recebeADE
        ? (pontosADE * constantes.VALOR_PONTO_ADE_NS * fatorReajuste)
        : 0.0;

    const valorFGBase = funcoesGratificadas[parametros.funcaoGratificada] || 0.0;
    const valorFG = valorFGBase * fatorReajuste;

    const remunSujeitaTeto = vencimentoBase + valorADE + valorFG;
    const abateTeto = Math.max(0.0, remunSujeitaTeto - constantes.TETO_CONSTITUCIONAL);
    const remunEfetivaTributavel = remunSujeitaTeto - abateTeto;

    const fatorTeto = remunSujeitaTeto > 0 ? (remunEfetivaTributavel / remunSujeitaTeto) : 1;
    let basePrevidencia = vencimentoBase * fatorTeto;
    if (parametros.incideAdePrev) {
        basePrevidencia += valorADE * fatorTeto;
    }
    if (parametros.incideFuncaoPrev) {
        basePrevidencia += valorFG * fatorTeto;
    }
    basePrevidencia = Math.max(0.0, basePrevidencia);

    const anoSimulacao = Math.max(1, parseInt(parametros.anoSimulacao, 10) || 1);
    const valorAuxCreche = calcularAuxilioCrecheAno(parametros.filhosCreche || [], anoSimulacao, constantes);
    const outrasVerbasIndenizatorias = Math.max(0.0, Number(parametros.outrasVerbasIndenizatorias) || 0.0);

    const feriasDias = Math.max(0, parseInt(parametros.feriasDias, 10) || 0);
    const valorFerias = feriasDias > 0
        ? (remunEfetivaTributavel / (constantes.DIAS_UTEIS_BASE_FERIAS * 3)) * feriasDias
        : 0.0;

    const auxAlimentacao = constantes.AUXILIO_ALIMENTACAO;
    const auxSaude = constantes.AUXILIO_SAUDE;

    const remuneracaoBruta =
        vencimentoBase +
        valorADE +
        valorFG +
        auxAlimentacao +
        auxSaude +
        outrasVerbasIndenizatorias +
        valorAuxCreche +
        valorFerias;

    let descPrevidencia = 0.0;
    if (parametros.regimePrevidencia === 'ANTIGO_RPPS') {
        descPrevidencia = Math.max(
            0.0,
            (basePrevidencia * constantes.ALIQUOTA_RPPS_INTEGRAL) - constantes.PARCELA_DEDUZIR_RPPS
        );
    } else if (basePrevidencia >= constantes.TETO_RGPS) {
        descPrevidencia = constantes.DESCONTO_RPPS_INSS_TETO;
    } else {
        descPrevidencia = Math.max(
            0.0,
            (basePrevidencia * constantes.ALIQUOTA_RPPS_INTEGRAL) - constantes.PARCELA_DEDUZIR_RPPS
        );
    }

    let descPrevcom = 0.0;
    if (parametros.regimePrevidencia === 'NOVO_PREVCOM') {
        const basePrevcom = Math.max(0.0, basePrevidencia - constantes.TETO_RGPS);
        const aliquotaEfetiva = limitarNumero(
            parametros.aliquotaPrevcom,
            constantes.ALIQUOTA_MIN_PREVCOM,
            constantes.ALIQUOTA_MAX_PREVCOM,
            constantes.ALIQUOTA_MIN_PREVCOM
        );
        const aliquotaPrevcomDecimal = aliquotaEfetiva / 100.0;
        descPrevcom = basePrevcom * aliquotaPrevcomDecimal;
    }

    const qtdDependentesIRPF = Math.max(0, parseInt(parametros.qtdDependentesIRPF, 10) || 0);
    const deducaoDependentesTotal = qtdDependentesIRPF * constantes.DEDUCAO_DEPENDENTE_IRPF;
    const baseIRPF = Math.max(
        0.0,
        remunEfetivaTributavel - descPrevidencia - descPrevcom - deducaoDependentesTotal
    );
    const descIRPF = Math.max(
        0.0,
        (baseIRPF * constantes.ALIQUOTA_MAX_IRPF) - constantes.PARCELA_DEDUZIR_IRPF
    );
    const impostoFerias = valorFerias * constantes.ALIQUOTA_MAX_IRPF;

    const valorAsscontasInformado = Number(parametros.valorAsscontas);
    const descAsscontas = parametros.associadoAsscontas
        ? Math.max(
            constantes.MENSALIDADE_ASSCONTAS,
            Number.isFinite(valorAsscontasInformado) && valorAsscontasInformado > 0
                ? valorAsscontasInformado
                : constantes.MENSALIDADE_ASSCONTAS
        )
        : 0.0;
    const descAudtce = parametros.associadoAudtce ? constantes.DESCONTO_AUDTCE_MG : 0.0;
    const descOutros = Math.max(0.0, Number(parametros.outrosDescontos) || 0.0);

    const totalDescontos =
        descPrevidencia +
        descPrevcom +
        descIRPF +
        impostoFerias +
        abateTeto +
        descAsscontas +
        descAudtce +
        descOutros;

    const remuneracaoLiquida = remuneracaoBruta - totalDescontos;

    const valorBaseDecimo = remunSujeitaTeto;
    const primeiraParcelaDecimo = valorBaseDecimo / 2.0;
    const segundaParcelaDecimo = Math.max(
        0.0,
        valorBaseDecimo - abateTeto - descPrevidencia - descPrevcom - descIRPF - primeiraParcelaDecimo
    );

    let valorDecimo = 0.0;
    if (parametros.decimoTerceiroSalario === 'PRIMEIRA') {
        valorDecimo = primeiraParcelaDecimo;
    } else if (parametros.decimoTerceiroSalario === 'SEGUNDA') {
        valorDecimo = segundaParcelaDecimo;
    }

    return {
        padraoBase,
        padraoEfetivo,
        vencimentoBase,
        valorADE,
        valorFG,
        valorFerias,
        valorAuxCreche,
        auxAlimentacao,
        auxSaude,
        outrasVerbasIndenizatorias,
        remuneracaoBruta,
        remunSujeitaTeto,
        remunEfetivaTributavel,
        basePrevidencia,
        abateTeto,
        descPrevidencia,
        descPrevcom,
        descIRPF,
        impostoFerias,
        descAsscontas,
        descAudtce,
        descOutros,
        totalDescontos,
        remuneracaoLiquida,
        valorDecimo,
        somaRemuneracaoLiquida: remuneracaoLiquida + valorDecimo
    };
}

export function calcularSimulacaoCarreira(parametros, vigencia = VIGENCIA_ATUAL) {
    const { constantes, padroesBaseCarreira } = vigencia;
    const totalAnos = padroesBaseCarreira.length;
    const anoInicial = limitarNumero(parseInt(parametros.anoInicial, 10) || 1, 1, totalAnos, 1);
    const pctInflacao = Math.max(0, Number(parametros.correcaoInflacao) || 0) / 100.0;
    const modoReajuste = parametros.modoReajuste === 'COMPOSTO' ? 'COMPOSTO' : 'UNICO';

    const linhas = [];
    let alcancouTopo = false;

    for (let ano = anoInicial; ano <= totalAnos; ano++) {
        if (alcancouTopo) {
            break;
        }

        const step = padroesBaseCarreira[ano - 1];
        const anosPassados = ano - anoInicial;
        const fatorReajuste = modoReajuste === 'COMPOSTO'
            ? Math.pow(1 + pctInflacao, anosPassados + 1)
            : (1 + pctInflacao);

        const resultado = calcularCenarioMensal(
            {
                ...parametros,
                padraoBase: step.padraoBase,
                recebeADE: ano > 1,
                fatorReajuste,
                anoSimulacao: anosPassados + 1
            },
            vigencia
        );

        if (resultado.padraoEfetivo >= constantes.PADRAO_MAXIMO) {
            alcancouTopo = true;
        }

        linhas.push({
            ano,
            ...resultado
        });
    }

    return linhas;
}

export function compararCenarios(parametrosA, parametrosB, vigencia = VIGENCIA_ATUAL) {
    const cenarioA = calcularCenarioMensal({ ...parametrosA, recebeADE: true, anoSimulacao: 1 }, vigencia);
    const cenarioB = calcularCenarioMensal({ ...parametrosB, recebeADE: true, anoSimulacao: 1 }, vigencia);

    const totalA = cenarioA.somaRemuneracaoLiquida;
    const totalB = cenarioB.somaRemuneracaoLiquida;
    const diferencaBruta = totalB - totalA;
    const ehEmpate = Math.abs(diferencaBruta) < 0.01;
    const diferencaLiquida = ehEmpate ? 0 : diferencaBruta;
    const vencedor = ehEmpate ? 'EMPATE' : (diferencaLiquida > 0 ? 'B' : 'A');

    return {
        cenarioA,
        cenarioB,
        totalA,
        totalB,
        ehEmpate,
        diferencaLiquida,
        vencedor
    };
}

export function converterCarreiraParaCenarioComparacao(parametrosCarreira, vigencia = VIGENCIA_ATUAL) {
    const { constantes, padroesBaseCarreira } = vigencia;
    const anoInicial = limitarNumero(
        parseInt(parametrosCarreira.anoInicial, 10) || 1,
        1,
        padroesBaseCarreira.length,
        1
    );
    const step = padroesBaseCarreira[anoInicial - 1];
    const filhosElegiveis = (Array.isArray(parametrosCarreira.filhosCreche) ? parametrosCarreira.filhosCreche : [])
        .filter((filho) => {
            if (!filho || filho.tipo === 'NENHUM') return false;
            if (filho.tipo === 'ESPECIAL_SEM_IDADE') return true;
            const idade = Math.max(0, Number(filho.idadeInicial) || 0);
            return idade <= constantes.IDADE_MAXIMA_CRECHE;
        })
        .map((filho) => ({
            tipo: filho.tipo === 'ESPECIAL_SEM_IDADE' ? 'ESPECIAL' : (filho.tipo || 'PADRAO'),
            idadeInicial: 0
        }));

    const valorAsscontas = Math.max(
        constantes.MENSALIDADE_ASSCONTAS,
        Number(parametrosCarreira.valorAsscontas) || constantes.MENSALIDADE_ASSCONTAS
    );

    return {
        padraoAtual: step.padraoBase,
        pontosADE: anoInicial > 1 ? limitarNumero(parametrosCarreira.pontosADE, 0, 100, 0) : 0,
        avancoTitulacao: Math.max(0, parseInt(parametrosCarreira.avancoTitulacao, 10) || 0),
        funcaoGratificada: parametrosCarreira.funcaoGratificada || 'Nenhuma',
        correcaoInflacao: Math.max(0, Number(parametrosCarreira.correcaoInflacao) || 0),
        regimePrevidencia: parametrosCarreira.regimePrevidencia || 'NOVO_PREVCOM',
        aliquotaPrevcom: limitarNumero(
            parametrosCarreira.aliquotaPrevcom,
            constantes.ALIQUOTA_MIN_PREVCOM,
            constantes.ALIQUOTA_MAX_PREVCOM,
            constantes.ALIQUOTA_MIN_PREVCOM
        ),
        incideAdePrev: Boolean(parametrosCarreira.incideAdePrev),
        incideFuncaoPrev: Boolean(parametrosCarreira.incideFuncaoPrev),
        qtdDependentesIRPF: Math.max(0, parseInt(parametrosCarreira.qtdDependentesIRPF, 10) || 0),
        decimoTerceiroSalario: parametrosCarreira.decimoTerceiroSalario || 'NAO',
        outrasVerbasIndenizatorias: Math.max(0, Number(parametrosCarreira.outrasVerbasIndenizatorias) || 0),
        feriasDias: Math.max(0, parseInt(parametrosCarreira.feriasDias, 10) || 0),
        associadoAsscontas: Boolean(parametrosCarreira.associadoAsscontas),
        valorAsscontas,
        associadoAudtce: Boolean(parametrosCarreira.associadoAudtce),
        outrosDescontos: Math.max(0, Number(parametrosCarreira.outrosDescontos) || 0),
        filhosCreche: filhosElegiveis
    };
}
