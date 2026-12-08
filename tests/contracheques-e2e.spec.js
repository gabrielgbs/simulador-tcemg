const { test, expect } = require('@playwright/test');

function parseCurrency(text) {
  return Number(text.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));
}

async function lerPrimeiraLinhaCarreira(page) {
  const headers = await page.locator('#carreira-table-container thead th').allTextContents();
  const cells = await page.locator('#tabelaCorpo tr').first().locator('td').allTextContents();
  return Object.fromEntries(headers.map((header, index) => [header.trim(), cells[index].trim()]));
}

function assertValores(row, expectedAmounts, toleranceCents = 1) {
  for (const [header, expected] of Object.entries(expectedAmounts)) {
    const actualCents = Math.round(parseCurrency(row[header]) * 100);
    const expectedCents = Math.round(expected * 100);
    expect(Math.abs(actualCents - expectedCents), `${header}: ${row[header]} (esperado ${expected})`).toBeLessThanOrEqual(toleranceCents);
  }
}

test('Contracheque 2026/06: 7º ano + Mestrado (TC-73), FG-3, NOVO_PREVCOM 7,5%, creche e 5 dias de férias', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');

  await page.locator('#anoInicial').selectOption('7');
  await page.locator('#pontosADE').fill('100');
  await page.locator('#avancoTitulacao').selectOption('1');
  await page.locator('#funcaoGratificada').selectOption('FG-3');
  await page.locator('#correcaoInflacao').fill('0');

  await page.getByRole('button', { name: 'Previdência' }).click();
  await page.locator('#regimePrevidencia').selectOption('NOVO_PREVCOM');
  await page.locator('#aliquotaPrevcom').fill('7.5');
  await expect(page.locator('#incideAdePrev')).toBeChecked();
  await page.locator('#incideFuncaoPrev').uncheck();

  await page.getByRole('button', { name: 'Adicionais' }).click();
  await page.locator('#qtdDependentesIRPF').fill('1');
  await page.locator('#decimoTerceiroSalario').selectOption('NAO');
  await page.locator('#outrasVerbasIndenizatorias').fill('0');
  await page.locator('#feriasDias').selectOption('5');
  await page.getByRole('button', { name: 'Adicionar Auxílio-Creche' }).click();
  await page.locator('#filho1Tipo').selectOption('PADRAO');
  await page.locator('#filho1Idade').fill('0');

  await page.getByRole('button', { name: 'Descontos' }).click();
  await page.locator('#associadoAsscontas').check();
  await page.locator('#associadoAudtce').uncheck();
  await page.locator('#outrosDescontos').fill('92');
  await page.locator('#outrosDescontos').press('Tab');

  const row = await lerPrimeiraLinhaCarreira(page);
  expect(row['Ano']).toBe('7º Ano');
  expect(row['Padrão Efetivo']).toBe('TC-73');

  assertValores(row, {
    'Vencimento Base': 22150.60,
    'ADE': 7616.00,
    'Função Grat.': 12119.32,
    'Férias': 3173.17,
    'Aux. Creche': 1200.00,
    'Aux. Alimentação': 2968.00,
    'Aux. Saúde': 1100.00,
    'Remuneração Bruta': 50327.09,
    'Abate-Teto': 0,
    'Desc. Previdência': 1108.77,
    'Desc. Prevcom': 1596.82,
    'Desc. IRPF': 9813.72,
    'IRPF Férias': 872.62,
    'ASSCONTAS': 32.46,
    'Outros Descontos': 92.00,
    'Total Descontos': 13516.39,
    'Remuneração Líquida': 36810.70,
  });
});

test('Contracheque 2026/09 (sem Dif. Vencimento): 3º ano (TC-63), 100 ADE, FG-4, 10 dias de férias, ANTIGO_RPPS e AudTCE-MG', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');

  await page.locator('#anoInicial').selectOption('3');
  await page.locator('#pontosADE').fill('100');
  await page.locator('#avancoTitulacao').selectOption('0');
  await page.locator('#funcaoGratificada').selectOption('FG-4');
  await page.locator('#correcaoInflacao').fill('0');

  await page.getByRole('button', { name: 'Previdência' }).click();
  await page.locator('#regimePrevidencia').selectOption('ANTIGO_RPPS');
  await page.locator('#incideAdePrev').uncheck();
  await page.locator('#incideFuncaoPrev').uncheck();

  await page.getByRole('button', { name: 'Adicionais' }).click();
  await page.locator('#qtdDependentesIRPF').fill('0');
  await page.locator('#decimoTerceiroSalario').selectOption('NAO');
  await page.locator('#outrasVerbasIndenizatorias').fill('0');
  await page.locator('#feriasDias').selectOption('10');

  await page.getByRole('button', { name: 'Descontos' }).click();
  await page.locator('#associadoAsscontas').check();
  await page.locator('#associadoAudtce').check();
  await page.locator('#outrosDescontos').fill('1552.06');
  await page.locator('#outrosDescontos').press('Tab');

  const row = await lerPrimeiraLinhaCarreira(page);
  expect(row['Ano']).toBe('3º Ano');
  expect(row['Padrão Efetivo']).toBe('TC-63');

  assertValores(row, {
    'Vencimento Base': 15855.48,
    'ADE': 7616.00,
    'Função Grat.': 7877.56,
    'Férias': 4749.85,
    'Aux. Alimentação': 2968.00,
    'Aux. Saúde': 1100.00,
    'Remuneração Bruta': 40166.89,
    'Desc. Previdência': 2289.55,
    'Desc. Prevcom': 0,
    'Desc. IRPF': 7082.63,
    'IRPF Férias': 1306.21,
    'ASSCONTAS': 32.46,
    'AudTCE-MG': 75.00,
    'Outros Descontos': 1552.06,
    'Total Descontos': 12337.92,
    'Remuneração Líquida': 27828.97,
  }, 2);
});

test('Contracheque 2026/11: 1º ano + Mestrado (TC-60), sem ADE no 1º ano, sem FG, ANTIGO_RPPS', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');

  await page.locator('#anoInicial').selectOption('1');
  await page.locator('#pontosADE').fill('100');
  await page.locator('#avancoTitulacao').selectOption('1');
  await page.locator('#funcaoGratificada').selectOption('Nenhuma');
  await page.locator('#correcaoInflacao').fill('0');

  await page.getByRole('button', { name: 'Previdência' }).click();
  await page.locator('#regimePrevidencia').selectOption('ANTIGO_RPPS');

  await page.getByRole('button', { name: 'Adicionais' }).click();
  await page.locator('#qtdDependentesIRPF').fill('0');
  await page.locator('#decimoTerceiroSalario').selectOption('NAO');
  await page.locator('#feriasDias').selectOption('0');

  await page.getByRole('button', { name: 'Descontos' }).click();
  await page.locator('#associadoAsscontas').uncheck();
  await page.locator('#associadoAudtce').uncheck();
  await page.locator('#outrosDescontos').fill('0');
  await page.locator('#outrosDescontos').press('Tab');

  const row = await lerPrimeiraLinhaCarreira(page);
  expect(row['Ano']).toBe('1º Ano');
  expect(row['Padrão Efetivo']).toBe('TC-60');

  assertValores(row, {
    'Vencimento Base': 14342.32,
    'ADE': 0,
    'Função Grat.': 0,
    'Aux. Alimentação': 2968.00,
    'Aux. Saúde': 1100.00,
    'Remuneração Bruta': 18410.32,
    'Desc. Previdência': 2047.45,
    'Desc. IRPF': 2472.36,
    'Total Descontos': 4519.81,
    'Remuneração Líquida': 13890.51,
  });
});

test('Servidor local expõe apenas index.html e bloqueia acesso a src/ e arquivos de projeto', async ({ request }) => {
  const indexResponse = await request.get('/');
  expect(indexResponse.status()).toBe(200);

  for (const blockedPath of ['/src/app.mjs', '/src/engine/calculo.mjs', '/package.json', '/_config.yml', '/README.md']) {
    const res = await request.get(blockedPath);
    expect(res.status(), `${blockedPath} não deve ficar exposto`).toBe(404);
  }
});
