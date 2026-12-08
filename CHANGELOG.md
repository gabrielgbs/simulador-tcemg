# Changelog

Todas as alterações relevantes deste projeto serão documentadas neste arquivo.

O formato segue a convenção [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento segue [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [2.0.0-alpha.3] - 2026-12-08

### Adicionado
- Resumo rápido com 4 **KPI cards** acima da tabela no Modo Carreira (*Líquido Atual*, *Líquido no Topo*, *Evolução na Carreira* e *Carga Efetiva de Descontos*).
- Seções recolhíveis sincronizadas entre Cenário A e B no Modo Comparação (*Carreira*, *Previdência*, *Adicionais* e *Descontos*), com badges de resumo automático e botão *Expandir todas as seções / Recolher seções extras*.
- Nova 4ª coluna **Diferença (`B − A`)** com variação percentual e destaque semântico (verde/vermelho) na tabela comparativa.
- Suíte E2E de UI (`tests/ui-melhorias.spec.js`) e testes unitários de formatação de diferença/percentual.

### Alterado
- Largura controlada para telas largas: cabeçalho, formulários, KPIs, comparação e rodapé centralizados em até `1200px`, enquanto a tabela do Modo Carreira pode expandir até `1680px`.
- Tabela do Modo Carreira com cabeçalho fixo (`sticky`) e coluna **Ano** fixa à esquerda durante a rolagem horizontal.
- Padronização dos rótulos de verbas entre Modo Carreira e Modo Comparação via dicionário único (`ROTULOS_VERBAS`).
- Remoção de estilos inline remanescentes, polimento do tema escuro e melhoria de acessibilidade (`role="tablist"`, `role="tab"`, `aria-selected`, navegação por teclado nas abas, `aria-pressed`, `aria-expanded` e `:focus-visible`).

## [2.0.0-alpha.2] - 2026-12-08

### Adicionado
- Campo editável **Valor ASSCONTAS (R$)** nos modos Carreira e Comparação (Cenários A e B), habilitado quando associado(a), pré-preenchido com a mensalidade mínima (`R$ 32,46`) e com proteção automática de piso mínimo.
- Atualização em tempo real durante a digitação (`input`) nos campos numéricos dos modos Carreira e Comparação.
- Indicador de **Padrão efetivo resultante (`TC-XX`)** nos Cenários A e B do Modo Comparação, com aviso de topo da carreira (`TC-94`) e lembrete de que o padrão do contracheque já inclui o avanço por titulação.
- Botão **Trazer da Carreira** nos cabeçalhos dos Cenários A e B do Modo Comparação, importando os parâmetros atuais do Modo Carreira (incluindo ADE zerado no 1º ano e apenas auxílios-creche elegíveis).
- Novos testes unitários e E2E Playwright (`tests/ux-melhorias.spec.js`) cobrindo as melhorias de UX.
- Criação deste `CHANGELOG.md`.

### Alterado
- Atualizado `README.md` removendo a limitação de ASSCONTAS variável e registrando nos trabalhos futuros a opção de reajustar tetos e auxílios no modo de reajuste anual acumulado.

## [2.0.0-alpha.1] - 2026-12-08

### Adicionado
- Arquitetura modular em `src/` (`data/vigencias.mjs`, `engine/calculo.mjs`, `state/storage.mjs`, `ui/*`, `styles/main.css`, `index.template.html`) mantendo zero dependências de runtime.
- Script de build zero-dependências (`scripts/build.mjs`) que valida sintaxe e empacota todos os módulos em um único `index.html` autocontido.
- Suporte multi-vigência em `src/data/vigencias.mjs` (`criarVigenciaDerivada`, `obterVigencia`, `listarVigencias`) preparando o projeto para atualizações anuais e ajustes de carreira.
- Proteção do GitHub Pages via `_config.yml`, excluindo código-fonte modular, scripts, testes e arquivos de projeto para expor publicamente apenas o `index.html`.
- Blindagem do diretório `test-data/` no `.gitignore`.
- Suíte de testes unitários com `node --test` (`tests/unit/calculo.test.mjs` e `tests/unit/storage.test.mjs`) e ampliação dos testes E2E Playwright (`tests/contracheques-e2e.spec.js` e `tests/comparacao-botoes-copiar.spec.js`).

### Alterado
- Unificação definitiva da lógica de cálculo entre Modo Carreira e Modo Comparação em um único motor puro (`src/engine/calculo.mjs`).
- Consolidação da persistência em `localStorage` em uma única chave versionada (`schemaVersion: 2`), com migração automática e limpeza de chaves legadas.
- Separação entre testes E2E e unitários no `playwright.config.js`.
- Documentação de trabalhos futuros e comandos de desenvolvimento/testes no `README.md`.

### Corrigido
- Divergência no cálculo da `basePrevidencia` sob abate-teto no Modo Comparação (que antes aplicava o fator do teto apenas ao vencimento base, omitindo ADE e FG).
- Divergência no cálculo de 1/3 de férias sob abate-teto entre Modo Carreira e Modo Comparação.
- Bug no carregamento do `localStorage` que multiplicava por `100` valores válidos de `aliquotaPrevcom <= 1%` no Modo Comparação.
- Remoção de regras CSS duplicadas, funções/variáveis não utilizadas e ajuste de contraste do rodapé no tema escuro.

## [1.0.0] - 2026-10-24

### Marco inicial em produção (`main`)
- Simulador web estático (single-file `index.html`) para Auditor de Controle Externo do TCE-MG baseado na Lei Estadual nº 25.808/2026.
- Modo Carreira (projeção até o padrão `TC-94`, reajuste único e anual acumulado) e Modo Comparação (Cenário A × Cenário B com copiar/trocar).
- Cálculo de Vencimento Base, ADE, Função Gratificada / Cargo Comissionado (Opção 65%), 13º salário, 1/3 de férias, auxílios (alimentação, saúde, creche), abate-teto, RPPS/RGPS/Prevcom-MG, IRPF, ASSCONTAS e AudTCE-MG.
- Tema claro/escuro, persistência em `localStorage` e ocultação automática de colunas/linhas zeradas.
