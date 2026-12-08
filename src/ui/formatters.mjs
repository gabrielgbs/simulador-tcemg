export function formatarMoeda(valor) {
    return (Number(valor) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatarDiferencaComparacao(diferencaLiquida, ehEmpate) {
    const textoResultado = ehEmpate ? 'empate' : (diferencaLiquida > 0 ? 'B vence A' : 'A vence B');
    if (ehEmpate || diferencaLiquida === 0) {
        return `${formatarMoeda(0)} (${textoResultado})`;
    }
    const sinal = diferencaLiquida > 0 ? '+' : '-';
    return `${sinal}${formatarMoeda(Math.abs(diferencaLiquida))} (${textoResultado})`;
}
