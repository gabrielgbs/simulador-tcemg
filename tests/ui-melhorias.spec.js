const { test, expect } = require('@playwright/test');

function parseCurrency(text) {
  return Number(text.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));
}

test('UI: KPI cards, tabela sticky (apenas Ano), largura controlada, ARIA e titulação Mestrado/Doutorado', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');

  // Largura controlada: painel em até 1200px, tabela de carreira pode expandir até 1680px
  const painelMaxWidth = await page.locator('#panel-carreira').evaluate((el) => getComputedStyle(el).maxWidth);
  const tabelaMaxWidth = await page.locator('#carreira-table-container').evaluate((el) => getComputedStyle(el).maxWidth);
  expect(painelMaxWidth).toBe('1200px');
  expect(tabelaMaxWidth).toBe('1680px');

  // KPI cards preenchidos e consistentes com a primeira e última linha da tabela
  await expect(page.locator('#carreira-kpis')).toBeVisible();
  const kpiAtual = parseCurrency(await page.locator('#kpi-liquido-atual').textContent());
  const kpiTopo = parseCurrency(await page.locator('#kpi-liquido-topo').textContent());
  const kpiEvolucao = parseCurrency(await page.locator('#kpi-evolucao').textContent());
  expect(kpiAtual).toBeGreaterThan(0);
  expect(kpiTopo).toBeGreaterThan(kpiAtual);
  expect(Math.abs(Math.round((kpiTopo - kpiAtual) * 100) - Math.round(kpiEvolucao * 100))).toBeLessThanOrEqual(1);
  await expect(page.locator('#kpi-carga-descontos')).toContainText('%');

  // Cabeçalho e apenas a 1ª coluna (Ano) sticky
  const stickyStyles = await page.locator('#carreira-table-container').evaluate(() => {
    const th1 = document.querySelector('.carreira-table thead th:nth-child(1)');
    const td1 = document.querySelector('.carreira-table tbody td:nth-child(1)');
    const td2 = document.querySelector('.carreira-table tbody td:nth-child(2)');
    return {
      th1Pos: getComputedStyle(th1).position,
      td1Pos: getComputedStyle(td1).position,
      td2Pos: getComputedStyle(td2).position,
      td1Left: getComputedStyle(td1).left,
    };
  });
  expect(stickyStyles.th1Pos).toBe('sticky');
  expect(stickyStyles.td1Pos).toBe('sticky');
  expect(stickyStyles.td2Pos).not.toBe('sticky');
  expect(stickyStyles.td1Left).toBe('0px');

  // Avanço por titulação com 2 toggles independentes (Mestrado +1 e Doutorado +2 -> ambos = +3)
  await expect(page.locator('#tabelaCorpo tr').first().locator('td').nth(1)).toContainText('TC-59');
  await page.locator('#titulacaoMestrado').click();
  await expect(page.locator('#titulacaoResumo')).toHaveText('+1 padrão');
  await expect(page.locator('#tabelaCorpo tr').first().locator('td').nth(1)).toContainText('TC-60');
  await page.locator('#titulacaoDoutorado').click();
  await expect(page.locator('#titulacaoResumo')).toHaveText('+3 padrões');
  await expect(page.locator('#tabelaCorpo tr').first().locator('td').nth(1)).toContainText('TC-62');
  await page.locator('#titulacaoMestrado').click();
  await expect(page.locator('#titulacaoResumo')).toHaveText('+2 padrões');
  await expect(page.locator('#tabelaCorpo tr').first().locator('td').nth(1)).toContainText('TC-61');

  // ARIA nas abas e navegação por teclado (ArrowRight)
  const tabCarreira = page.locator('#tab-btn-carreira');
  const tabPrevidencia = page.locator('#tab-btn-previdencia');
  await expect(tabCarreira).toHaveAttribute('role', 'tab');
  await expect(tabCarreira).toHaveAttribute('aria-selected', 'true');
  await tabCarreira.focus();
  await page.keyboard.press('ArrowRight');
  await expect(tabPrevidencia).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#tab-previdencia')).toBeVisible();
});

test('UI: Visão Compacta por padrão, toggle Todas as Colunas, Contracheque clicável (Drawer e Inline) e 5 Paletas salvas', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // Padrão: paleta Ônix e botão mostra "Tema:" sem o nome da paleta
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'onix');
  await expect(page.locator('#btnPaletaMenu')).toContainText('Tema:');
  await expect(page.locator('#btnPaletaMenu')).not.toContainText('Ônix');

  // Trocar paleta para Esmeralda e aparência para Escuro -> persiste após reload
  await page.locator('#btnPaletaMenu').click();
  await expect(page.locator('#paletaPopover')).toBeVisible();
  await page.locator('#paletaPopover [data-paleta="esmeralda"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'esmeralda');

  await page.locator('#btnPaletaMenu').click();
  await page.locator('#paletaPopover [data-aparencia="dark"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'esmeralda');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  // Testa paleta Clássico
  await page.locator('#btnPaletaMenu').click();
  await page.locator('#paletaPopover [data-paleta="classico"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'classico');

  // Tabela inicia em Visão Compacta (coluna Desc. IRPF oculta; Remuneração Líquida visível)
  const thIrpf = page.locator('#carreira-table-container thead th', { hasText: /^Desc\. IRPF$/ });
  await expect(thIrpf).toBeHidden();
  await page.locator('#btnTabelaCompleta').click();
  await expect(thIrpf).toBeVisible();
  await page.locator('#btnTabelaCompacta').click();
  await expect(thIrpf).toBeHidden();

  // Clique em uma linha abre Drawer Lateral por padrão com Gráfico de Fatias + Vantagens/Descontos
  await expect(page.locator('#drawerOverlay')).toBeHidden();
  await page.locator('#tabelaCorpo tr').first().click();
  await expect(page.locator('#drawerOverlay')).toBeVisible();
  await expect(page.locator('#drawerContent')).toContainText('Composição da Remuneração Bruta');
  await expect(page.locator('#drawerContent .fatias-bar .fatia-seg').first()).toBeVisible();
  await expect(page.locator('#drawerContent')).toContainText('Vantagens');
  await expect(page.locator('#drawerContent')).toContainText('Descontos');

  // Alterna para "Abaixo da tabela" pelo botão dentro do Drawer
  await page.locator('#drawerContent [data-trocar-modo-contracheque]').click();
  await expect(page.locator('#drawerOverlay')).toBeHidden();
  await expect(page.locator('#carreira-detalhe-inline')).toBeVisible();
  await expect(page.locator('#carreira-detalhe-inline')).toContainText('Composição da Remuneração Bruta');
  await expect(page.locator('#selModoContracheque')).toHaveValue('inline');
});

test('UI: Modo Comparação com seções recolhíveis sincronizadas, 4ª coluna Diferença/% e rótulos padronizados', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/');

  await page.getByRole('button', { name: 'Comparação' }).click();
  await expect(page.locator('#carreira-kpis')).toBeHidden();
  await expect(page.locator('#panel-comparacao')).toHaveClass(/active/);

  await expect(page.locator('#comp-a-sec-btn-carreira')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#comp-b-sec-btn-carreira')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#comp-a-sec-btn-adicionais')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#comp-b-sec-btn-adicionais')).toHaveAttribute('aria-expanded', 'false');

  await page.locator('#comp-a-sec-btn-adicionais').click();
  await expect(page.locator('#comp-a-sec-btn-adicionais')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#comp-b-sec-btn-adicionais')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#comp-b-feriasDias')).toBeVisible();

  await page.locator('#btnAlternarSecoesComparacao').click();
  await expect(page.locator('#comp-a-sec-btn-descontos')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#comp-b-sec-btn-descontos')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#btnAlternarSecoesComparacao')).toHaveText('Recolher seções extras');

  await page.locator('#btnAlternarSecoesComparacao').click();
  await expect(page.locator('#comp-a-sec-btn-adicionais')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#comp-a-sec-btn-descontos')).toHaveAttribute('aria-expanded', 'false');

  const headers = await page.locator('.comparison-table thead th').allTextContents();
  expect(headers.map((h) => h.trim())).toEqual(['Verba', 'Cenário A', 'Cenário B', 'Diferença (B − A)']);

  const linhaLiquido = page.locator('#comparacao-tabela-corpo tr', { hasText: 'Remuneração Líquida' }).first();
  const diffLiquido = linhaLiquido.locator('td').nth(3);
  await expect(diffLiquido).toHaveClass(/comp-diff-positivo/);
  await expect(diffLiquido).toContainText('%');

  const linhaIrpf = page.locator('#comparacao-tabela-corpo tr', { hasText: 'Desc. IRPF' }).first();
  const diffIrpf = linhaIrpf.locator('td').nth(3);
  await expect(diffIrpf).toHaveClass(/comp-diff-negativo/);
  await expect(diffIrpf).toContainText('+');

  await expect(page.locator('#comparacao-tabela-corpo')).toContainText('Total Descontos');
  await expect(page.locator('#comparacao-tabela-corpo')).toContainText('Aux. Alimentação');
});
