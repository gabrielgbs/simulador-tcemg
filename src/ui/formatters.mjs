export const ROTULOS_VERBAS = {
    vencimentoBase: 'Vencimento Base',
    ade: 'ADE',
    funcaoGratificada: 'Função Grat.',
    ferias: 'Férias',
    auxCreche: 'Aux. Creche',
    auxAlimentacao: 'Aux. Alimentação',
    auxSaude: 'Aux. Saúde',
    outrasVerbas: 'Outras verbas indenizatórias',
    remuneracaoBruta: 'Remuneração Bruta',
    abateTeto: 'Abate-Teto',
    descPrevidencia: 'Desc. Previdência',
    descPrevcom: 'Desc. Prevcom',
    descIRPF: 'Desc. IRPF',
    impostoFerias: 'IRPF Férias',
    asscontas: 'ASSCONTAS',
    audtce: 'AudTCE-MG',
    outrosDescontos: 'Outros Descontos',
    totalDescontos: 'Total Descontos',
    remuneracaoLiquida: 'Remuneração Líquida',
    remuneracaoLiquidaMes: 'Remuneração Líq. do Mês',
    decimoTerceiro: '13º Salário (Líq.)',
    remuneracaoLiquidaMaisDecimo: 'Remuneração Líq. + 13º'
};

export function formatarMoeda(valor) {
    return (Number(valor) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatarPercentual(valor, casas = 1) {
    const numero = Number(valor) || 0;
    return `${numero.toLocaleString('pt-BR', {
        minimumFractionDigits: casas,
        maximumFractionDigits: casas
    })}%`;
}

export function formatarDiferencaMoeda(diferenca) {
    const valor = Number(diferenca) || 0;
    if (Math.abs(valor) < 0.01) {
        return formatarMoeda(0);
    }
    const sinal = valor > 0 ? '+' : '-';
    return `${sinal}${formatarMoeda(Math.abs(valor))}`;
}

export function formatarDiferencaLinha(valorA, valorB) {
    const numA = Number(valorA) || 0;
    const numB = Number(valorB) || 0;
    const diff = numB - numA;

    if (Math.abs(diff) < 0.01) {
        return {
            textoValor: '—',
            textoPercentual: '',
            sinal: 0
        };
    }

    const textoValor = formatarDiferencaMoeda(diff);
    let textoPercentual = '';
    if (Math.abs(numA) >= 0.01) {
        const pct = (diff / Math.abs(numA)) * 100;
        const sinalPct = pct > 0 ? '+' : '-';
        textoPercentual = `(${sinalPct}${formatarPercentual(Math.abs(pct), 1)})`;
    } else if (Math.abs(numB) >= 0.01) {
        textoPercentual = '(novo)';
    }

    return {
        textoValor,
        textoPercentual,
        sinal: diff > 0 ? 1 : -1
    };
}

export function formatarDiferencaComparacao(diferencaLiquida, ehEmpate) {
    const textoResultado = ehEmpate ? 'empate' : (diferencaLiquida > 0 ? 'B vence A' : 'A vence B');
    if (ehEmpate || Math.abs(diferencaLiquida) < 0.01) {
        return `${formatarMoeda(0)} (${textoResultado})`;
    }
    return `${formatarDiferencaMoeda(diferencaLiquida)} (${textoResultado})`;
}
