# Simulador de Carreira - Auditor de Controle Externo (TCE-MG)

Simulador web para estimar a evolução salarial e a remuneração líquida de um auditor de controle externo do TCE-MG ao longo da carreira, considerando parâmetros como padrão, ADE, função gratificada, previdência, descontos, benefícios e projeção inflacionária.

## Como usar

1. Acesse https://gabrielgbs.github.io/simulador-tcemg/.
2. Navegue pelas abas para alterar parâmetros de carreira, previdência, adicionais ou descontos (com atualização em tempo real).
3. Consulte os cartões de resumo (KPIs) e a tabela com a simulação por ano — alterne entre **Visão Compacta** e **Todas as Colunas** no topo da tabela conforme preferir.
4. Clique em qualquer linha da tabela para abrir o **Demonstrativo de Contracheque** detalhado com gráfico de fatias da remuneração bruta (em painel lateral ou abaixo da tabela).
5. Opcionalmente, escolha o modo **Comparação** para comparar 2 cenários lado a lado com coluna de diferença monetária e percentual, ou personalize a paleta de cores e o tema claro/escuro pelo botão **Tema** no cabeçalho.

## O que o simulador considera

- Ano na carreira e evolução do padrão
- Pontos de ADE
- Avanço por titulação
- Função gratificada / cargo comissionado
- Décimo terceiro salário
- Regime de previdência e contribuição Prevcom
- Dependentes para IRPF
- Auxílio-alimentação, auxílio-saúde, auxílio-creche e outras verbas indenizatórias
- Descontos da associação (ASSCONTAS), AudTCE-MG, SERPRO e outros descontos em folha
- Abate-teto e cálculo de base previdenciária e tributária
- Projeção de reajuste inflacionário (%)

## O que (ainda) não está contemplado / Trabalhos futuros

- Adicionais por tempo de serviço
- Carreira de Oficial de Controle Externo
- Ajuste de truncamento em 2 casas decimais por rubrica (para eliminar diferenças residuais de R$ 0,01 em relação ao sistema de folha do TCE-MG)
- Cálculo progressivo por faixas de IRPF e RPPS (caso venha a contemplar carreiras com remuneração em faixas inferiores ou mudanças tributárias)
- Opção de reajustar também tetos (Constitucional/RGPS) e auxílios no modo de reajuste anual acumulado

Caso você queira adicionar esses recursos, fico feliz em receber seu pull-request 😁

## Funcionalidades implementadas

- Simulação por ano da carreira até o limite do padrão TC-94, com cartões de resumo (KPIs) e coluna **Ano** fixa durante a rolagem horizontal
- Tabela com alternância entre **Visão Compacta** (padrão) e **Todas as Colunas** e ocultação automática de colunas zeradas
- **Demonstrativo de Contracheque clicável** em cada linha da tabela, com gráfico de fatias da remuneração bruta e opção de exibir em painel lateral (*drawer*) ou abaixo da tabela
- Modo de comparação, estilo https://taes.com.br (eu vim da carreira de TAES, e essa funcionalidade me faz falta 😅), com seções recolhíveis sincronizadas, coluna de diferença (`B − A` e `%`), indicador de padrão efetivo resultante e importação direta dos parâmetros do Modo Carreira para os cenários A e B
- Avanço por titulação com seletores independentes de **Mestrado (+1)** e **Doutorado (+2)** (combináveis até +3 padrões)
- Valor da ASSCONTAS editável a partir da mensalidade mínima (para contemplar convênios e serviços adicionais em folha)
- Atualização em tempo real durante a digitação dos parâmetros numéricos, com sliders sincronizados, switches e chips de parâmetros ativos
- Divisão de parâmetros de cálculo em abas para separar carreira, previdência, adicionais e descontos
- Cálculo de remuneração bruta e líquida final, 13º salário, 1/3 de férias e projeção de reajuste (único ou anual acumulado)
- Cálculo de IRPF com dedução por dependentes e Previdência por RPPS ou RGPS, com ou sem Prevcom-MG (alíquota de 3,5% a 15%)
- Cálculo de auxílio-creche conforme idade e modalidade do auxílio
- 5 paletas de cores (**Ônix & Ouro Fosco**, **Esmeralda**, **Terracota**, **Índigo** e **Clássico**) combináveis com modo **Automático** (preferência do navegador), **Claro** ou **Escuro**
- Persistência dos parâmetros, modo de exibição e preferências visuais no navegador (`localStorage`) 😉

## IMPORTANTE!!!

- Este simulador é um projeto independente para fins informativos e não constitui uma ferramenta oficial do TCE-MG. Os cálculos podem conter imprecisões e não substituem os demonstrativos oficiais de pagamento.

## Desenvolvimento e testes

O código-fonte modular fica em `src/` e é empacotado em um único `index.html` autocontido (sem dependências externas em produção) por meio do script de build. No GitHub Pages, o arquivo `_config.yml` exclui os arquivos de desenvolvimento e expõe publicamente apenas o `index.html`.

- `npm run build` — gera o `index.html` autocontido a partir de `src/`
- `npm run test:unit` — executa os testes unitários do motor de cálculo, persistência e integridade do build
- `npm run test:e2e` — executa os testes ponta a ponta com Playwright
- `npm test` — executa build + testes unitários + testes E2E

## Observações

- A simulação foi estruturada com base na Lei Estadual nº 25.808/2026.
- O projeto é uma ferramenta de estimativa e pode servir como referência para análise e planejamento pessoal.
- Pequenas defasagens de R$0,01 podem ocorrer por conta de arredondamentos.
- Os cálculos, em especial os descontos, podem apresentar divergências em relação ao contracheque real. Por favor me informe caso aconteça com você.
- O projeto é uma página estática em HTML/CSS/JavaScript, sem dependências externas.
- Os valores podem ser usados apenas como referência para análise e planejamento pessoal.
- Caso você tenha sugestões, críticas, ou encontre um bug, entre em contato comigo pelo Teams.
