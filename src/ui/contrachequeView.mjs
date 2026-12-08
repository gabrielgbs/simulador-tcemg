import { formatarMoeda, formatarPercentual, ROTULOS_VERBAS } from './formatters.mjs';

export function montarHtmlContracheque(linha, emDrawer) {
    const vantagens = [
        [ROTULOS_VERBAS.vencimentoBase, linha.vencimentoBase],
        [ROTULOS_VERBAS.ade, linha.valorADE],
        [ROTULOS_VERBAS.funcaoGratificada, linha.valorFG],
        [ROTULOS_VERBAS.ferias, linha.valorFerias],
        [ROTULOS_VERBAS.auxCreche, linha.valorAuxCreche],
        [ROTULOS_VERBAS.auxAlimentacao, linha.auxAlimentacao],
        [ROTULOS_VERBAS.auxSaude, linha.auxSaude],
        [ROTULOS_VERBAS.outrasVerbas, linha.outrasVerbasIndenizatorias]
    ].filter(([, valor]) => valor > 0.001);

    const descontos = [
        [ROTULOS_VERBAS.abateTeto, linha.abateTeto],
        [ROTULOS_VERBAS.descPrevidencia, linha.descPrevidencia],
        [ROTULOS_VERBAS.descPrevcom, linha.descPrevcom],
        [ROTULOS_VERBAS.descIRPF, linha.descIRPF],
        [ROTULOS_VERBAS.impostoFerias, linha.impostoFerias],
        [ROTULOS_VERBAS.asscontas, linha.descAsscontas],
        [ROTULOS_VERBAS.audtce, linha.descAudtce],
        [ROTULOS_VERBAS.outrosDescontos, linha.descOutros]
    ].filter(([, valor]) => valor > 0.001);

    const fatias = [
        { label: 'Líquido no bolso', val: Math.max(0, linha.remuneracaoLiquida), colorVar: 'var(--color-liquido-text)' },
        { label: 'IRPF (mensal + férias)', val: linha.descIRPF + linha.impostoFerias, colorVar: 'var(--color-desconto-text)' },
        { label: 'Previdência + Prevcom', val: linha.descPrevidencia + linha.descPrevcom, colorVar: 'var(--color-warn)' },
        { label: 'Abate-Teto', val: linha.abateTeto, colorVar: 'var(--color-violet)' },
        { label: 'Associações / Outros', val: linha.descAsscontas + linha.descAudtce + linha.descOutros, colorVar: 'var(--accent-secondary)' }
    ].filter((f) => f.val > 0.001);

    const barraHtml = fatias.map((f) => {
        const pct = linha.remuneracaoBruta > 0 ? (f.val / linha.remuneracaoBruta) * 100 : 0;
        return `<div class="fatia-seg" style="width:${pct.toFixed(2)}%; background:${f.colorVar};" title="${f.label}: ${formatarMoeda(f.val)} (${formatarPercentual(pct, 1)})"></div>`;
    }).join('');

    const legendaHtml = fatias.map((f) => {
        const pct = linha.remuneracaoBruta > 0 ? (f.val / linha.remuneracaoBruta) * 100 : 0;
        return `
            <div class="fatia-legenda-item">
                <span class="fatia-legenda-label">
                    <span class="fatia-swatch" style="background:${f.colorVar};"></span>
                    ${f.label}
                </span>
                <span class="fatia-legenda-valor tabular">
                    ${formatarMoeda(f.val)} <span class="fatia-legenda-pct">(${formatarPercentual(pct, 1)})</span>
                </span>
            </div>
        `;
    }).join('');

    const htmlVantagens = vantagens.map(([rotulo, val]) => `
        <div class="contracheque-linha">
            <span>${rotulo}</span>
            <span class="tabular font-medium">${formatarMoeda(val)}</span>
        </div>
    `).join('');

    const htmlDescontos = descontos.length > 0
        ? descontos.map(([rotulo, val]) => `
            <div class="contracheque-linha">
                <span>${rotulo}</span>
                <span class="tabular font-medium col-desconto">-${formatarMoeda(val)}</span>
            </div>
        `).join('')
        : '<div class="contracheque-vazio">Sem descontos nesta simulação.</div>';

    const decimoInfo = linha.valorDecimo > 0.001
        ? `<div class="contracheque-decimo-sub">+ 13º Salário: <strong class="tabular">${formatarMoeda(linha.valorDecimo)}</strong> · Total: <strong class="tabular">${formatarMoeda(linha.somaRemuneracaoLiquida)}</strong></div>`
        : '';

    return `
        <div class="contracheque-header">
            <div>
                <span class="contracheque-kicker">Demonstrativo Estimado</span>
                <h3 class="contracheque-titulo">${linha.ano}º Ano · Padrão TC-${linha.padraoEfetivo}</h3>
            </div>
            <div class="contracheque-header-actions">
                <button type="button" class="btn-subtle btn-trocar-modo-contracheque" data-trocar-modo-contracheque>
                    ${emDrawer ? 'Fixar abaixo da tabela' : 'Usar painel lateral'}
                </button>
                ${emDrawer ? '<button type="button" id="btnFecharDrawer" class="btn-icon-close" aria-label="Fechar demonstrativo">✕</button>' : ''}
            </div>
        </div>

        <div class="fatias-box">
            <div class="fatias-box-header">
                <strong>Composição da Remuneração Bruta</strong>
                <strong class="tabular fatias-total">${formatarMoeda(linha.remuneracaoBruta)}</strong>
            </div>
            <div class="fatias-bar" role="img" aria-label="Distribuição percentual da remuneração bruta">
                ${barraHtml}
            </div>
            <div class="fatias-legenda">
                ${legendaHtml}
            </div>
        </div>

        <div class="contracheque-colunas ${emDrawer ? 'contracheque-colunas-drawer' : ''}">
            <div class="contracheque-bloco">
                <div class="contracheque-bloco-titulo">Vantagens</div>
                ${htmlVantagens}
                <div class="contracheque-subtotal contracheque-subtotal-bruta">
                    <span>${ROTULOS_VERBAS.remuneracaoBruta}</span>
                    <span class="tabular">${formatarMoeda(linha.remuneracaoBruta)}</span>
                </div>
            </div>

            <div class="contracheque-bloco">
                <div class="contracheque-bloco-titulo">Descontos</div>
                ${htmlDescontos}
                <div class="contracheque-subtotal contracheque-subtotal-desconto">
                    <span>${ROTULOS_VERBAS.totalDescontos}</span>
                    <span class="tabular">-${formatarMoeda(linha.totalDescontos)}</span>
                </div>
            </div>
        </div>

        <div class="contracheque-liquido-box">
            <div>
                <div class="contracheque-liquido-label">Remuneração Líquida Estimada</div>
                ${decimoInfo}
            </div>
            <strong class="contracheque-liquido-valor tabular">${formatarMoeda(linha.remuneracaoLiquida)}</strong>
        </div>
    `;
}

export function fecharDrawerContracheque() {
    const overlay = document.getElementById('drawerOverlay');
    if (overlay) {
        overlay.hidden = true;
    }
}

export function renderizarDetalheContracheque(linha, modoContracheque, abrirSeDrawer, aoTrocarModo) {
    const overlay = document.getElementById('drawerOverlay');
    const drawerContent = document.getElementById('drawerContent');
    const inlineContainer = document.getElementById('carreira-detalhe-inline');

    if (!linha) {
        fecharDrawerContracheque();
        if (inlineContainer) inlineContainer.hidden = true;
        return;
    }

    if (modoContracheque === 'inline') {
        fecharDrawerContracheque();
        if (inlineContainer) {
            inlineContainer.innerHTML = montarHtmlContracheque(linha, false);
            inlineContainer.hidden = false;
            inlineContainer.querySelector('[data-trocar-modo-contracheque]')?.addEventListener('click', () => {
                aoTrocarModo('drawer', true);
            });
        }
        return;
    }

    if (inlineContainer) {
        inlineContainer.hidden = true;
    }

    const drawerJaAberto = overlay ? !overlay.hidden : false;
    if (abrirSeDrawer || drawerJaAberto) {
        if (drawerContent) {
            drawerContent.innerHTML = montarHtmlContracheque(linha, true);
            drawerContent.querySelector('#btnFecharDrawer')?.addEventListener('click', fecharDrawerContracheque);
            drawerContent.querySelector('[data-trocar-modo-contracheque]')?.addEventListener('click', () => {
                aoTrocarModo('inline', false);
            });
        }
        if (overlay) {
            overlay.hidden = false;
        }
    }
}
