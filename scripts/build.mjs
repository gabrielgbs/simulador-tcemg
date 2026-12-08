import { closeSync, ftruncateSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync, writeSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = resolve(__dirname, '..');

const entryPath = resolve(rootDir, 'src/app.mjs');
const cssPath = resolve(rootDir, 'src/styles/main.css');
const templatePath = resolve(rootDir, 'src/index.template.html');
const outputPath = resolve(rootDir, 'index.html');

const IMPORT_REGEX = /^\s*import\s+(?:[\s\S]*?)\s+from\s+['"]([^'"]+)['"];?\s*$/gm;
const EXPORT_PREFIX_REGEX = /^(\s*)export\s+(?=(?:async\s+)?function\b|const\b|let\b|var\b|class\b)/gm;

function coletarModulosEmOrdem(arquivoAtual, visitados = new Set(), emPilha = new Set(), ordenados = []) {
    const caminhoAbsoluto = resolve(arquivoAtual);
    if (visitados.has(caminhoAbsoluto)) {
        return ordenados;
    }
    if (emPilha.has(caminhoAbsoluto)) {
        throw new Error(`Dependência circular detectada em: ${relative(rootDir, caminhoAbsoluto)}`);
    }

    emPilha.add(caminhoAbsoluto);
    const codigo = readFileSync(caminhoAbsoluto, 'utf8');

    for (const match of codigo.matchAll(IMPORT_REGEX)) {
        const especificador = match[1];
        if (!especificador.startsWith('.')) {
            throw new Error(`Import externo não suportado no bundler zero-deps: "${especificador}" em ${relative(rootDir, caminhoAbsoluto)}`);
        }
        const destino = resolve(dirname(caminhoAbsoluto), especificador);
        coletarModulosEmOrdem(destino, visitados, emPilha, ordenados);
    }

    emPilha.delete(caminhoAbsoluto);
    visitados.add(caminhoAbsoluto);
    ordenados.push({ caminho: caminhoAbsoluto, codigo });
    return ordenados;
}

function transformarModulo(codigo, caminhoAbsoluto) {
    const nomeRelativo = relative(rootDir, caminhoAbsoluto).replace(/\\/g, '/');
    const semImports = codigo.replace(IMPORT_REGEX, '').trim();
    const semExports = semImports.replace(EXPORT_PREFIX_REGEX, '$1');
    return `// === ${nomeRelativo} ===\n${semExports}`;
}

export function gerarHtmlFinal() {
    const modulos = coletarModulosEmOrdem(entryPath);
    const corpoJs = modulos
        .map(({ caminho, codigo }) => transformarModulo(codigo, caminho))
        .join('\n\n');

    const jsEmpacotado = `'use strict';\n(() => {\n${corpoJs}\n})();`;

    // Valida sintaxe e ausência de colisão de declarações antes de gerar o HTML final
    new Function(jsEmpacotado);

    const css = readFileSync(cssPath, 'utf8').trim();
    const template = readFileSync(templatePath, 'utf8');

    if (!template.includes('/*__INLINE_CSS__*/') || !template.includes('/*__INLINE_JS__*/')) {
        throw new Error('Template HTML não contém os marcadores /*__INLINE_CSS__*/ e /*__INLINE_JS__*/.');
    }

    const htmlFinal = template
        .replace('/*__INLINE_CSS__*/', () => css)
        .replace('/*__INLINE_JS__*/', () => jsEmpacotado);

    return { htmlFinal, totalModulos: modulos.length };
}

function gravarArquivoSeguro(caminho, conteudo) {
    const tempPath = `${caminho}.tmp`;
    try {
        writeFileSync(tempPath, conteudo, 'utf8');
        renameSync(tempPath, caminho);
        return;
    } catch {
        try {
            unlinkSync(tempPath);
        } catch {
            // Ignora erro de limpeza do temporário
        }
    }

    // Fallback para ambientes Windows onde O_TRUNC/rename falha sobre arquivo existente
    const fd = openSync(caminho, 'r+');
    try {
        ftruncateSync(fd, 0);
        writeSync(fd, conteudo, 0, 'utf8');
    } finally {
        closeSync(fd);
    }
}

export function build() {
    const { htmlFinal, totalModulos } = gerarHtmlFinal();
    gravarArquivoSeguro(outputPath, htmlFinal);
    console.log(`Build concluído: ${totalModulos} módulos empacotados em index.html (${Buffer.byteLength(htmlFinal, 'utf8')} bytes).`);
}

if (process.argv[1] && resolve(process.argv[1]) === __filename) {
    build();
}
