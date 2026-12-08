const { test, expect } = require('@playwright/test');

function parseCurrency(text) {
  return Number(text.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));
}

test('Carreira, 7º ano, mestrado, ADE, FG-3 e descontos configurados', async ({ page }) => {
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
  await page.locator('#feriasDias').selectOption('0');
  await page.getByRole('button', { name: 'Adicionar Auxílio-Creche' }).click();
  await page.locator('#filho1Tipo').selectOption('PADRAO');
  await page.locator('#filho1Idade').fill('0');

  await page.getByRole('button', { name: 'Descontos' }).click();
  await page.locator('#associadoAsscontas').check();
  await page.locator('#associadoAudtce').uncheck();
  await page.locator('#outrosDescontos').fill('92');
  await page.locator('#outrosDescontos').press('Tab');

  const headers = await page.locator('#carreira-table-container thead th').allTextContents();
  const cells = await page.locator('#tabelaCorpo tr').first().locator('td').allTextContents();
  const row = Object.fromEntries(headers.map((header, index) => [header.trim(), cells[index].trim()]));

  expect(row['Ano']).toBe('7º Ano');
  expect(row['Padrão Efetivo']).toBe('TC-73');

  const expectedAmounts = {
    'Vencimento Base': 22150.60,
    'ADE': 7616.00,
    'Função Grat.': 12119.32,
    'Férias': 0,
    'Aux. Creche': 1200.00,
    'Aux. Alimentação': 2968.00,
    'Aux. Saúde': 1100.00,
    'Outras verbas indenizatórias': 0,
    'Remuneração Bruta': 47153.92,
    'Abate-Teto': 0,
    'Desc. Previdência': 1108.77,
    'Desc. Prevcom': 1596.82,
    'Desc. IRPF': 9813.72,
    'ASSCONTAS': 32.46,
    'AudTCE-MG': 0,
    'Outros Descontos': 92.00,
    '13º Salário (Líq.)': 0,
    'Remuneração Líquida': 34510.15,
  };

  for (const [header, expected] of Object.entries(expectedAmounts)) {
    const actualCents = Math.round(parseCurrency(row[header]) * 100);
    const expectedCents = Math.round(expected * 100);
    expect(Math.abs(actualCents - expectedCents), `${header}: ${row[header]}`).toBeLessThanOrEqual(1);
  }
});
