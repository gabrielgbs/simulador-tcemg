const { test, expect } = require('@playwright/test');

function parseCurrency(text) {
  return Number(text.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));
}

test('Modo comparação: copiar A->B, trocar A<->B, copiar B->A e persistência de alíquota Prevcom <= 1%', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await page.getByRole('button', { name: 'Comparação' }).click();
  await expect(page.locator('#panel-comparacao')).toHaveClass(/active/);

  // Cenário A: perfil contracheque 2026/11 (TC-60, sem ADE, sem FG, ANTIGO_RPPS)
  await page.locator('#comp-a-padraoAtual').fill('60');
  await page.locator('#comp-a-pontosADE').fill('0');
  await page.locator('#comp-a-avancoTitulacao').selectOption('0');
  await page.locator('#comp-a-funcaoGratificada').selectOption('Nenhuma');
  await page.locator('#comp-a-regimePrevidencia').selectOption('ANTIGO_RPPS');

  // Cenário B: perfil TC-73, 100 ADE, FG-3, NOVO_PREVCOM 0.5% (testa também o bug antigo de alíquota <= 1%)
  await page.locator('#comp-b-padraoAtual').fill('72');
  await page.locator('#comp-b-avancoTitulacao').selectOption('1');
  await page.locator('#comp-b-pontosADE').fill('100');
  await page.locator('#comp-b-funcaoGratificada').selectOption('FG-3');
  await page.locator('#comp-b-regimePrevidencia').selectOption('NOVO_PREVCOM');
  await page.locator('#comp-b-aliquotaPrevcom').fill('0.5');
  await page.locator('#comp-b-aliquotaPrevcom').press('Tab');

  const liquidoA = parseCurrency(await page.locator('#comparacao-liquido-a').textContent());
  const liquidoB = parseCurrency(await page.locator('#comparacao-liquido-b').textContent());
  expect(Math.abs(Math.round(liquidoA * 100) - 1389051)).toBeLessThanOrEqual(1);
  expect(liquidoB).toBeGreaterThan(liquidoA);
  await expect(page.locator('#comparacao-diferenca-liquida')).toContainText('B vence A');

  // Recarrega a página e valida que modo comparação e alíquota 0.5% persistiram corretamente
  await page.reload();
  await expect(page.locator('#panel-comparacao')).toHaveClass(/active/);
  await expect(page.locator('#comp-b-aliquotaPrevcom')).toHaveValue('0.5');

  // Trocar A <-> B
  await page.getByRole('button', { name: 'Trocar A ↔ B' }).click();
  await expect(page.locator('#comp-a-funcaoGratificada')).toHaveValue('FG-3');
  await expect(page.locator('#comp-b-funcaoGratificada')).toHaveValue('Nenhuma');
  await expect(page.locator('#comparacao-diferenca-liquida')).toContainText('A vence B');

  // Copiar A -> B resulta em empate
  await page.getByRole('button', { name: 'Copiar A → B' }).click();
  await expect(page.locator('#comp-b-funcaoGratificada')).toHaveValue('FG-3');
  await expect(page.locator('#comparacao-diferenca-liquida')).toContainText('empate');

  // Altera B para Nenhuma e testa Copiar B -> A
  await page.locator('#comp-b-funcaoGratificada').selectOption('Nenhuma');
  await page.getByRole('button', { name: 'Copiar B → A' }).click();
  await expect(page.locator('#comp-a-funcaoGratificada')).toHaveValue('Nenhuma');
  await expect(page.locator('#comparacao-diferenca-liquida')).toContainText('empate');
});
