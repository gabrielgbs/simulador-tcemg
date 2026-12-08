import assert from 'node:assert/strict';
import test from 'node:test';
import {
    criarVigenciaDerivada,
    listarVigencias,
    obterVigencia,
    VIGENCIA_ATUAL
} from '../../src/data/vigencias.mjs';
import {
    calcularAuxilioCrecheAno,
    calcularCenarioMensal,
    calcularSimulacaoCarreira,
    compararCenarios,
    converterCarreiraParaCenarioComparacao
} from '../../src/engine/calculo.mjs';
import { formatarDiferencaLinha } from '../../src/ui/formatters.mjs';

function assertCentavos(actual, expected, rotulo, toleranciaCentavos = 1) {
    const actualCents = Math.round(actual * 100);
    const expectedCents = Math.round(expected * 100);
    const diff = Math.abs(actualCents - expectedCents);
    assert.ok(
        diff <= toleranciaCentavos,
        `${rotulo}: esperado ${expected.toFixed(2)}, obtido ${actual.toFixed(2)} (diferença de ${diff} centavos)`
    );
}

test('Contracheque 2026/07: TC-73 (7º ano + Mestrado), 100 ADE, FG-3, NOVO_PREVCOM 7,5%, 1 dep IR, 1 creche', () => {
    const linhas = calcularSimulacaoCarreira({
        anoInicial: 7,
        pontosADE: 100,
        avancoTitulacao: 1,
        funcaoGratificada: 'FG-3',
        correcaoInflacao: 0,
        modoReajuste: 'UNICO',
        regimePrevidencia: 'NOVO_PREVCOM',
        aliquotaPrevcom: 7.5,
        incideAdePrev: true,
        incideFuncaoPrev: false,
        qtdDependentesIRPF: 1,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 0,
        filhosCreche: [{ tipo: 'PADRAO', idadeInicial: 0 }],
        associadoAsscontas: true,
        associadoAudtce: false,
        outrosDescontos: 92.00
    }, VIGENCIA_ATUAL);

    const ano7 = linhas[0];
    assert.equal(ano7.ano, 7);
    assert.equal(ano7.padraoEfetivo, 73);
    assertCentavos(ano7.vencimentoBase, 22150.60, 'Vencimento Base');
    assertCentavos(ano7.valorADE, 7616.00, 'ADE');
    assertCentavos(ano7.valorFG, 12119.32, 'FG-3');
    assertCentavos(ano7.valorAuxCreche, 1200.00, 'Auxílio-Creche');
    assertCentavos(ano7.auxAlimentacao, 2968.00, 'Auxílio-Alimentação');
    assertCentavos(ano7.auxSaude, 1100.00, 'Auxílio-Saúde');
    assertCentavos(ano7.remuneracaoBruta, 47153.92, 'Remuneração Bruta');
    assertCentavos(ano7.abateTeto, 0.00, 'Abate-Teto');
    assertCentavos(ano7.descPrevidencia, 1108.77, 'Previdência');
    assertCentavos(ano7.descPrevcom, 1596.82, 'Prevcom');
    assertCentavos(ano7.descIRPF, 9813.72, 'IRPF');
    assertCentavos(ano7.descAsscontas + ano7.descOutros, 124.46, 'ASSCONTAS total');
    assertCentavos(ano7.totalDescontos, 12643.77, 'Total Descontos');
    assertCentavos(ano7.remuneracaoLiquida, 34510.15, 'Líquido');
});

test('Contracheque 2026/06: TC-73 (7º ano + Mestrado), 100 ADE, FG-3, NOVO_PREVCOM 7,5% e 5 dias de férias', () => {
    const linhas = calcularSimulacaoCarreira({
        anoInicial: 7,
        pontosADE: 100,
        avancoTitulacao: 1,
        funcaoGratificada: 'FG-3',
        correcaoInflacao: 0,
        modoReajuste: 'UNICO',
        regimePrevidencia: 'NOVO_PREVCOM',
        aliquotaPrevcom: 7.5,
        incideAdePrev: true,
        incideFuncaoPrev: false,
        qtdDependentesIRPF: 1,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 5,
        filhosCreche: [{ tipo: 'PADRAO', idadeInicial: 0 }],
        associadoAsscontas: true,
        associadoAudtce: false,
        outrosDescontos: 92.00
    }, VIGENCIA_ATUAL);

    const ano7 = linhas[0];
    assert.equal(ano7.padraoEfetivo, 73);
    assertCentavos(ano7.valorFerias, 3173.17, 'Gratificação 1/3 Férias (5 dias)');
    assertCentavos(ano7.remuneracaoBruta, 50327.09, 'Remuneração Bruta');
    assertCentavos(ano7.descPrevidencia, 1108.77, 'Previdência');
    assertCentavos(ano7.descPrevcom, 1596.82, 'Prevcom');
    assertCentavos(ano7.descIRPF, 9813.72, 'IRPF');
    assertCentavos(ano7.impostoFerias, 872.62, 'IRPF sobre Férias');
    assertCentavos(ano7.totalDescontos, 13516.39, 'Total Descontos');
    assertCentavos(ano7.remuneracaoLiquida, 36810.70, 'Líquido');
});

test('Contracheque 2026/09 (sem Dif. Vencimento): TC-63 (3º ano), 100 ADE, FG-4, 10 dias de férias, ANTIGO_RPPS sem ADE/FG na previdência', () => {
    const linhas = calcularSimulacaoCarreira({
        anoInicial: 3,
        pontosADE: 100,
        avancoTitulacao: 0,
        funcaoGratificada: 'FG-4',
        correcaoInflacao: 0,
        modoReajuste: 'UNICO',
        regimePrevidencia: 'ANTIGO_RPPS',
        aliquotaPrevcom: 0,
        incideAdePrev: false,
        incideFuncaoPrev: false,
        qtdDependentesIRPF: 0,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 10,
        filhosCreche: [],
        associadoAsscontas: true,
        associadoAudtce: true,
        outrosDescontos: 1552.06
    }, VIGENCIA_ATUAL);

    const ano3 = linhas[0];
    assert.equal(ano3.ano, 3);
    assert.equal(ano3.padraoEfetivo, 63);
    assertCentavos(ano3.vencimentoBase, 15855.48, 'Vencimento Base');
    assertCentavos(ano3.valorADE, 7616.00, 'ADE');
    assertCentavos(ano3.valorFG, 7877.56, 'FG-4');
    assertCentavos(ano3.valorFerias, 4749.85, 'Gratificação 1/3 Férias (10 dias)');
    assertCentavos(ano3.remuneracaoBruta, 40166.89, 'Remuneração Bruta sem Dif. Vencimento');
    assertCentavos(ano3.descPrevidencia, 2289.55, 'Contribuição RPPS');
    assertCentavos(ano3.descPrevcom, 0.00, 'Prevcom');
    assertCentavos(ano3.descIRPF, 7082.63, 'IRPF mensal sem Dif. Vencimento');
    assertCentavos(ano3.impostoFerias, 1306.21, 'IRPF sobre Férias');
    assertCentavos(ano3.descAsscontas + ano3.descOutros, 1584.52, 'ASSCONTAS total');
    assertCentavos(ano3.descAudtce, 75.00, 'AudTCE-MG');
    assertCentavos(ano3.totalDescontos, 12337.92, 'Total Descontos sem Dif. Vencimento', 2);
    assertCentavos(ano3.remuneracaoLiquida, 27828.97, 'Líquido sem Dif. Vencimento', 2);
});

test('Contracheque 2026/11: TC-60 (1º ano + Mestrado), sem ADE no 1º ano, sem FG, ANTIGO_RPPS', () => {
    const linhas = calcularSimulacaoCarreira({
        anoInicial: 1,
        pontosADE: 100,
        avancoTitulacao: 1,
        funcaoGratificada: 'Nenhuma',
        correcaoInflacao: 0,
        modoReajuste: 'UNICO',
        regimePrevidencia: 'ANTIGO_RPPS',
        aliquotaPrevcom: 0,
        incideAdePrev: true,
        incideFuncaoPrev: true,
        qtdDependentesIRPF: 0,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 0,
        filhosCreche: [],
        associadoAsscontas: false,
        associadoAudtce: false,
        outrosDescontos: 0
    }, VIGENCIA_ATUAL);

    const ano1 = linhas[0];
    assert.equal(ano1.ano, 1);
    assert.equal(ano1.padraoEfetivo, 60);
    assertCentavos(ano1.vencimentoBase, 14342.32, 'Vencimento Base');
    assertCentavos(ano1.valorADE, 0.00, 'ADE zerado no 1º ano');
    assertCentavos(ano1.valorFG, 0.00, 'FG zerada');
    assertCentavos(ano1.remuneracaoBruta, 18410.32, 'Remuneração Bruta');
    assertCentavos(ano1.descPrevidencia, 2047.45, 'Contribuição RPPS');
    assertCentavos(ano1.descIRPF, 2472.36, 'IRPF');
    assertCentavos(ano1.totalDescontos, 4519.81, 'Total Descontos');
    assertCentavos(ano1.remuneracaoLiquida, 13890.51, 'Líquido');
});

test('Consistência entre Modo Carreira e Modo Comparação sob Abate-Teto (motor único)', () => {
    const baseParams = {
        pontosADE: 100,
        avancoTitulacao: 0,
        funcaoGratificada: 'FG-1',
        correcaoInflacao: 0,
        regimePrevidencia: 'NOVO_PREVCOM',
        aliquotaPrevcom: 7.5,
        incideAdePrev: true,
        incideFuncaoPrev: true,
        qtdDependentesIRPF: 2,
        decimoTerceiroSalario: 'SEGUNDA',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 10,
        filhosCreche: [],
        associadoAsscontas: true,
        associadoAudtce: true,
        outrosDescontos: 0
    };

    const linhaTopoCarreira = calcularSimulacaoCarreira({
        ...baseParams,
        anoInicial: 17,
        modoReajuste: 'UNICO'
    }, VIGENCIA_ATUAL)[0];

    const cenarioComparacao = calcularCenarioMensal({
        ...baseParams,
        padraoAtual: 94,
        recebeADE: true,
        anoSimulacao: 1
    }, VIGENCIA_ATUAL);

    assert.ok(linhaTopoCarreira.abateTeto > 0, 'Deve haver abate-teto no topo TC-94 + FG-1 + ADE');
    assert.equal(linhaTopoCarreira.abateTeto, cenarioComparacao.abateTeto);
    assert.equal(linhaTopoCarreira.basePrevidencia, cenarioComparacao.basePrevidencia);
    assert.equal(linhaTopoCarreira.descPrevidencia, cenarioComparacao.descPrevidencia);
    assert.equal(linhaTopoCarreira.descPrevcom, cenarioComparacao.descPrevcom);
    assert.equal(linhaTopoCarreira.valorFerias, cenarioComparacao.valorFerias);
    assert.equal(linhaTopoCarreira.impostoFerias, cenarioComparacao.impostoFerias);
    assert.equal(linhaTopoCarreira.descIRPF, cenarioComparacao.descIRPF);
    assert.equal(linhaTopoCarreira.remuneracaoLiquida, cenarioComparacao.remuneracaoLiquida);
    assert.equal(linhaTopoCarreira.valorDecimo, cenarioComparacao.valorDecimo);
});

test('Auxílio-creche respeita limite de idade e modalidade Especial sem limite de idade', () => {
    const filhos = [
        { tipo: 'PADRAO', idadeInicial: 5 },
        { tipo: 'ESPECIAL_SEM_IDADE', idadeInicial: 10 }
    ];
    // Ano 1: filho 1 tem 5 anos (recebe 1200) + filho 2 sem limite (recebe 1800) = 3000
    assert.equal(calcularAuxilioCrecheAno(filhos, 1), 3000);
    // Ano 2: filho 1 tem 6 anos (ainda recebe 1200) + 1800 = 3000
    assert.equal(calcularAuxilioCrecheAno(filhos, 2), 3000);
    // Ano 3: filho 1 tem 7 anos (perde) + filho 2 sem limite (mantém 1800) = 1800
    assert.equal(calcularAuxilioCrecheAno(filhos, 3), 1800);
});

test('Comparação de cenários identifica empate e vencedor corretamente', () => {
    const cenarioBase = {
        padraoAtual: 59,
        pontosADE: 0,
        avancoTitulacao: 0,
        funcaoGratificada: 'Nenhuma',
        correcaoInflacao: 0,
        regimePrevidencia: 'NOVO_PREVCOM',
        aliquotaPrevcom: 7.5,
        incideAdePrev: true,
        incideFuncaoPrev: true,
        qtdDependentesIRPF: 0,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 0,
        filhosCreche: [],
        associadoAsscontas: false,
        associadoAudtce: false,
        outrosDescontos: 0
    };

    const empate = compararCenarios(cenarioBase, { ...cenarioBase });
    assert.equal(empate.ehEmpate, true);
    assert.equal(empate.vencedor, 'EMPATE');
    assert.equal(empate.diferencaLiquida, 0);

    const bVence = compararCenarios(cenarioBase, { ...cenarioBase, pontosADE: 100 });
    assert.equal(bVence.ehEmpate, false);
    assert.equal(bVence.vencedor, 'B');
    assert.ok(bVence.diferencaLiquida > 0);
});

test('13º salário: 1ª parcela é metade do todo (sem abate-teto) e 2ª parcela considera abate-teto e descontos', () => {
    const baseComAbate = {
        padraoAtual: 94,
        pontosADE: 100,
        avancoTitulacao: 0,
        funcaoGratificada: 'FG-1',
        correcaoInflacao: 0,
        regimePrevidencia: 'NOVO_PREVCOM',
        aliquotaPrevcom: 7.5,
        incideAdePrev: true,
        incideFuncaoPrev: true,
        qtdDependentesIRPF: 0,
        outrasVerbasIndenizatorias: 0,
        feriasDias: 0,
        filhosCreche: [],
        associadoAsscontas: false,
        associadoAudtce: false,
        outrosDescontos: 0
    };

    const primeira = calcularCenarioMensal({ ...baseComAbate, decimoTerceiroSalario: 'PRIMEIRA' });
    const segunda = calcularCenarioMensal({ ...baseComAbate, decimoTerceiroSalario: 'SEGUNDA' });

    assert.ok(primeira.abateTeto > 0, 'Cenário deve sofrer abate-teto');
    assertCentavos(primeira.valorDecimo, primeira.remunSujeitaTeto / 2, '1ª parcela = metade do todo sem abate-teto', 0);

    const segundaEsperada = Math.max(
        0,
        segunda.remunSujeitaTeto - segunda.abateTeto - segunda.descPrevidencia - segunda.descPrevcom - segunda.descIRPF - (segunda.remunSujeitaTeto / 2)
    );
    assertCentavos(segunda.valorDecimo, segundaEsperada, '2ª parcela com abate-teto e descontos', 0);
    assertCentavos(primeira.somaRemuneracaoLiquida, primeira.remuneracaoLiquida + primeira.valorDecimo, 'Soma líquida + 13º', 0);
});

test('Reajuste único vs. composto e parada automática ao atingir o topo TC-94', () => {
    const baseParams = {
        anoInicial: 14,
        pontosADE: 100,
        avancoTitulacao: 3, // Ano 14: 87+3=90; Ano 15: 90+3=93; Ano 16: 91+3=94 (topo, para aqui!)
        funcaoGratificada: 'Nenhuma',
        correcaoInflacao: 5,
        regimePrevidencia: 'NOVO_SEM_PREVCOM',
        aliquotaPrevcom: 0,
        incideAdePrev: true,
        incideFuncaoPrev: true,
        qtdDependentesIRPF: 0,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 0,
        filhosCreche: [],
        associadoAsscontas: false,
        associadoAudtce: false,
        outrosDescontos: 0
    };

    const unico = calcularSimulacaoCarreira({ ...baseParams, modoReajuste: 'UNICO' });
    const composto = calcularSimulacaoCarreira({ ...baseParams, modoReajuste: 'COMPOSTO' });

    assert.equal(unico.length, 3, 'Deve interromper no 16º ano ao atingir TC-94');
    assert.deepEqual(unico.map((l) => l.padraoEfetivo), [90, 93, 94]);

    // 1º ano exibido: ambos aplicam 1.05^1
    assertCentavos(unico[0].vencimentoBase, VIGENCIA_ATUAL.tabelaVencimentos[90] * 1.05, 'Único ano 1', 0);
    assertCentavos(composto[0].vencimentoBase, VIGENCIA_ATUAL.tabelaVencimentos[90] * 1.05, 'Composto ano 1', 0);

    // 3º ano exibido: único aplica 1.05; composto aplica 1.05^3
    assertCentavos(unico[2].vencimentoBase, VIGENCIA_ATUAL.tabelaVencimentos[94] * 1.05, 'Único ano 3', 0);
    assertCentavos(composto[2].vencimentoBase, VIGENCIA_ATUAL.tabelaVencimentos[94] * Math.pow(1.05, 3), 'Composto ano 3', 0);
});

test('Multi-vigência: criarVigenciaDerivada gera nova tabela sem alterar a vigência base 2026', () => {
    const vigencia2026OriginalVenc59 = VIGENCIA_ATUAL.tabelaVencimentos[59];
    const vigencia2027Simulada = criarVigenciaDerivada(VIGENCIA_ATUAL, {
        id: '2027',
        rotulo: 'Projeção 2027',
        rotuloCurto: '2027',
        percentualReajusteLinear: 5,
        constantes: {
            AUXILIO_ALIMENTACAO: 3200.00
        }
    });

    assert.equal(obterVigencia('2026').id, '2026');
    assert.equal(obterVigencia('inexistente').id, '2026');
    assert.ok(listarVigencias().some((v) => v.id === '2026'));

    assert.equal(VIGENCIA_ATUAL.tabelaVencimentos[59], vigencia2026OriginalVenc59, 'Não deve mutar vigência base');
    assertCentavos(vigencia2027Simulada.tabelaVencimentos[59], vigencia2026OriginalVenc59 * 1.05, 'Vencimento 2027 reajustado', 1);
    assert.equal(vigencia2027Simulada.constantes.AUXILIO_ALIMENTACAO, 3200.00);

    const resultado2027 = calcularCenarioMensal({
        padraoAtual: 59,
        pontosADE: 0,
        avancoTitulacao: 0,
        funcaoGratificada: 'Nenhuma',
        correcaoInflacao: 0,
        regimePrevidencia: 'NOVO_SEM_PREVCOM',
        aliquotaPrevcom: 0,
        incideAdePrev: true,
        incideFuncaoPrev: true,
        qtdDependentesIRPF: 0,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 0,
        filhosCreche: [],
        associadoAsscontas: false,
        associadoAudtce: false,
        outrosDescontos: 0
    }, vigencia2027Simulada);

    assert.equal(resultado2027.auxAlimentacao, 3200.00);
    assertCentavos(resultado2027.vencimentoBase, vigencia2027Simulada.tabelaVencimentos[59], 'Motor usa vigência 2027', 0);
});

test('ASSCONTAS editável respeita valor informado acima do mínimo e aplica piso mínimo', () => {
    const base = {
        padraoAtual: 72,
        avancoTitulacao: 1,
        pontosADE: 100,
        funcaoGratificada: 'FG-3',
        correcaoInflacao: 0,
        regimePrevidencia: 'NOVO_PREVCOM',
        aliquotaPrevcom: 7.5,
        incideAdePrev: true,
        incideFuncaoPrev: false,
        qtdDependentesIRPF: 1,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 0,
        filhosCreche: [{ tipo: 'PADRAO', idadeInicial: 0 }],
        associadoAsscontas: true,
        valorAsscontas: 124.46,
        associadoAudtce: false,
        outrosDescontos: 0
    };

    const comValorReal = calcularCenarioMensal(base);
    assertCentavos(comValorReal.descAsscontas, 124.46, 'ASSCONTAS editável', 0);
    assertCentavos(comValorReal.remuneracaoLiquida, 34510.15, 'Líquido com ASSCONTAS 124,46', 1);

    const abaixoMinimo = calcularCenarioMensal({ ...base, valorAsscontas: 10 });
    assertCentavos(abaixoMinimo.descAsscontas, VIGENCIA_ATUAL.constantes.MENSALIDADE_ASSCONTAS, 'Piso mínimo ASSCONTAS', 0);

    const naoAssociado = calcularCenarioMensal({ ...base, associadoAsscontas: false, valorAsscontas: 500 });
    assert.equal(naoAssociado.descAsscontas, 0);
});

test('converterCarreiraParaCenarioComparacao espelha exatamente a 1ª linha da carreira (incluindo 1º ano sem ADE e creche elegível)', () => {
    const paramsPrimeiroAno = {
        anoInicial: 1,
        pontosADE: 100,
        avancoTitulacao: 1,
        funcaoGratificada: 'Nenhuma',
        correcaoInflacao: 0,
        modoReajuste: 'UNICO',
        regimePrevidencia: 'ANTIGO_RPPS',
        aliquotaPrevcom: 0,
        incideAdePrev: true,
        incideFuncaoPrev: true,
        qtdDependentesIRPF: 0,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 0,
        filhosCreche: [
            { tipo: 'PADRAO', idadeInicial: 5 },
            { tipo: 'PADRAO', idadeInicial: 7 },
            { tipo: 'ESPECIAL_SEM_IDADE', idadeInicial: 12 }
        ],
        associadoAsscontas: true,
        valorAsscontas: 124.46,
        associadoAudtce: false,
        outrosDescontos: 0
    };

    const linhaCarreira = calcularSimulacaoCarreira(paramsPrimeiroAno)[0];
    const cenarioImportado = converterCarreiraParaCenarioComparacao(paramsPrimeiroAno);
    const resultadoImportado = calcularCenarioMensal(cenarioImportado);

    assert.equal(cenarioImportado.padraoAtual, 59);
    assert.equal(cenarioImportado.pontosADE, 0, 'No 1º ano, ADE é zerado ao importar para bater com o Modo Carreira');
    assert.equal(cenarioImportado.filhosCreche.length, 2, 'Filho de 7 anos (fora da idade máxima) não deve entrar');
    assert.equal(cenarioImportado.valorAsscontas, 124.46);
    assertCentavos(resultadoImportado.remuneracaoLiquida, linhaCarreira.remuneracaoLiquida, 'Líquido importado bate com 1ª linha da Carreira', 0);
});

test('formatarDiferencaLinha calcula diferença monetária e variação percentual corretamente', () => {
    const ganho = formatarDiferencaLinha(1000, 1250);
    assert.equal(ganho.sinal, 1);
    assert.ok(ganho.textoValor.startsWith('+'));
    assert.equal(ganho.textoPercentual, '(+25,0%)');

    const novo = formatarDiferencaLinha(0, 500);
    assert.equal(novo.sinal, 1);
    assert.equal(novo.textoPercentual, '(novo)');

    const empate = formatarDiferencaLinha(1000, 1000.004);
    assert.equal(empate.sinal, 0);
    assert.equal(empate.textoValor, '—');
});

test('Prevcom-MG respeita alíquota mínima de 3,5% e máxima de 15% apenas no regime NOVO_PREVCOM', () => {
    const base = {
        padraoAtual: 72,
        avancoTitulacao: 1,
        pontosADE: 100,
        funcaoGratificada: 'Nenhuma',
        correcaoInflacao: 0,
        regimePrevidencia: 'NOVO_PREVCOM',
        incideAdePrev: true,
        incideFuncaoPrev: true,
        qtdDependentesIRPF: 0,
        decimoTerceiroSalario: 'NAO',
        outrasVerbasIndenizatorias: 0,
        feriasDias: 0,
        filhosCreche: [],
        associadoAsscontas: false,
        associadoAudtce: false,
        outrosDescontos: 0
    };

    const comMinimo = calcularCenarioMensal({ ...base, aliquotaPrevcom: 3.5 });
    const comZero = calcularCenarioMensal({ ...base, aliquotaPrevcom: 0 });
    const comDois = calcularCenarioMensal({ ...base, aliquotaPrevcom: 2 });
    const comMaximo = calcularCenarioMensal({ ...base, aliquotaPrevcom: 15 });
    const acimaMaximo = calcularCenarioMensal({ ...base, aliquotaPrevcom: 25 });
    const semPrevcom = calcularCenarioMensal({ ...base, regimePrevidencia: 'NOVO_SEM_PREVCOM', aliquotaPrevcom: 7.5 });
    const antigoRpps = calcularCenarioMensal({ ...base, regimePrevidencia: 'ANTIGO_RPPS', aliquotaPrevcom: 7.5 });

    assert.ok(comMinimo.descPrevcom > 0, 'Alíquota 3,5% deve gerar desconto Prevcom positivo');
    assertCentavos(comZero.descPrevcom, comMinimo.descPrevcom, 'Alíquota 0 aplica piso 3,5%', 0);
    assertCentavos(comDois.descPrevcom, comMinimo.descPrevcom, 'Alíquota 2% aplica piso 3,5%', 0);
    assertCentavos(acimaMaximo.descPrevcom, comMaximo.descPrevcom, 'Alíquota acima de 15% aplica teto 15%', 0);
    assert.equal(semPrevcom.descPrevcom, 0, 'NOVO_SEM_PREVCOM não desconta Prevcom');
    assert.equal(antigoRpps.descPrevcom, 0, 'ANTIGO_RPPS não desconta Prevcom');
});
