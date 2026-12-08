const { test, expect } = require('@playwright/test');

function parseCurrency(text) {
  return Number(text.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));
}

test('UX: ASSCONTAS editável com valor mínimo e atualização em tempo real sem perder foco', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');

  // Testa atualização em tempo real no 2º ano (sem pressionar Tab/Enter)
  await page.locator('#anoInicial').selectOption('2');
  await page.locator('#pontosADE').fill('50');
  const headers = await page.locator('#carreira-table-container thead th').allTextContents();
  const idxADE = headers.findIndex((h) => h.trim() === 'ADE');
  const adeText = await page.locator('#tabelaCorpo tr').first().locator('td').nth(idxADE).textContent();
  expect(Math.round(parseCurrency(adeText) * 100)).toBe(380800); // 50 * 76.16 = 3808.00

  // Configura perfil do contracheque 2026/07 usando valorAsscontas = 124.46 (sem precisar de Outros Descontos)
  await page.locator('#anoInicial').selectOption('7');
  await page.locator('#pontosADE').fill('100');
  await page.locator('#titulacaoMestrado').click();
  await page.locator('#funcaoGratificada').selectOption('FG-3');

  await page.getByRole('tab', { name: 'Previdência' }).click();
  await page.locator('#regimePrevidencia').selectOption('NOVO_PREVCOM');
  await expect(page.locator('#aliquotaPrevcom')).toHaveAttribute('min', '3.5');
  await expect(page.locator('#aliquotaPrevcomRange')).toHaveAttribute('min', '3.5');
  await page.locator('#aliquotaPrevcom').fill('1');
  await page.locator('#aliquotaPrevcom').press('Tab');
  await expect(page.locator('#aliquotaPrevcom')).toHaveValue('3.5');
  await page.locator('#aliquotaPrevcom').fill('7.5');
  await page.locator('#incideFuncaoPrev').uncheck();

  await page.getByRole('tab', { name: 'Adicionais' }).click();
  await page.locator('#qtdDependentesIRPF').fill('1');
  await page.getByRole('button', { name: 'Adicionar Auxílio-Creche' }).click();

  await page.getByRole('tab', { name: 'Descontos' }).click();
  await expect(page.locator('#valorAsscontas')).toBeDisabled();
  await expect(page.locator('#valorAsscontas')).toHaveValue('32.46');

  await page.locator('#associadoAsscontas').check();
  await expect(page.locator('#valorAsscontas')).toBeEnabled();

  // Preenche 124.46 em tempo real (sem Tab) e verifica cálculo imediato
  await page.locator('#valorAsscontas').fill('124.46');
  const cells = await page.locator('#tabelaCorpo tr').first().locator('td').allTextContents();
  const row = Object.fromEntries(headers.map((h, i) => [h.trim(), cells[i].trim()]));
  expect(Math.round(parseCurrency(row['ASSCONTAS']) * 100)).toBe(12446);
  expect(Math.abs(Math.round(parseCurrency(row['Remuneração Líquida']) * 100) - 3451015)).toBeLessThanOrEqual(1);

  // Tenta colocar abaixo do mínimo e sai do campo -> deve restaurar para 32.46
  await page.locator('#valorAsscontas').fill('10');
  await page.locator('#valorAsscontas').press('Tab');
  await expect(page.locator('#valorAsscontas')).toHaveValue('32.46');
});

test('UX: Padrão efetivo resultante e botão Trazer da Carreira nos cenários A e B', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');

  // Configura Modo Carreira (7º ano + Mestrado = TC-73, FG-3, NOVO_PREVCOM, 1 dep, 1 creche, ASSCONTAS 124.46)
  await page.locator('#anoInicial').selectOption('7');
  await page.locator('#pontosADE').fill('100');
  await page.locator('#titulacaoMestrado').click();
  await page.locator('#funcaoGratificada').selectOption('FG-3');

  await page.getByRole('tab', { name: 'Previdência' }).click();
  await page.locator('#regimePrevidencia').selectOption('NOVO_PREVCOM');
  await expect(page.locator('#aliquotaPrevcom')).toHaveAttribute('min', '3.5');
  await expect(page.locator('#aliquotaPrevcomRange')).toHaveAttribute('min', '3.5');
  await page.locator('#aliquotaPrevcom').fill('1');
  await page.locator('#aliquotaPrevcom').press('Tab');
  await expect(page.locator('#aliquotaPrevcom')).toHaveValue('3.5');
  await page.locator('#aliquotaPrevcom').fill('7.5');
  await page.locator('#incideFuncaoPrev').uncheck();

  await page.getByRole('tab', { name: 'Adicionais' }).click();
  await page.locator('#qtdDependentesIRPF').fill('1');
  await page.getByRole('button', { name: 'Adicionar Auxílio-Creche' }).click();

  await page.getByRole('tab', { name: 'Descontos' }).click();
  await page.locator('#associadoAsscontas').check();
  await page.locator('#valorAsscontas').fill('124.46');

  // Vai para o Modo Comparação
  await page.getByRole('button', { name: 'Comparação' }).click();
  await expect(page.locator('#panel-comparacao')).toHaveClass(/active/);

  // Valida indicador de padrão efetivo ao editar Cenário B (incluindo topo TC-94)
  await page.locator('#comp-b-padraoAtual').fill('93');
  await page.locator('#comp-b-titulacaoDoutorado').click();
  await expect(page.locator('#comp-b-padrao-efetivo-info')).toContainText('TC-94 (topo da carreira)');
  await expect(page.locator('#comp-b-padrao-efetivo-info')).toContainText('contracheque já inclui a titulação');

  // Importa da Carreira para o Cenário A
  await page.locator('#btnImportarCarreiraA').click();
  await expect(page.locator('#comp-a-padraoAtual')).toHaveValue('72');
  await expect(page.locator('#comp-a-titulacaoMestrado')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#comp-a-titulacaoDoutorado')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#comp-a-funcaoGratificada')).toHaveValue('FG-3');
  await expect(page.locator('#comp-a-associadoAsscontas')).toBeChecked();
  await expect(page.locator('#comp-a-valorAsscontas')).toHaveValue('124.46');
  await expect(page.locator('#comp-a-padrao-efetivo-info')).toContainText('TC-73');

  const liquidoA = parseCurrency(await page.locator('#comparacao-liquido-a').textContent());
  expect(Math.abs(Math.round(liquidoA * 100) - 3451015)).toBeLessThanOrEqual(1);

  // Importa da Carreira também para o Cenário B -> ambos idênticos (empate)
  await page.locator('#btnImportarCarreiraB').click();
  await expect(page.locator('#comp-b-valorAsscontas')).toHaveValue('124.46');
  await expect(page.locator('#comparacao-diferenca-liquida')).toContainText('empate');
});
