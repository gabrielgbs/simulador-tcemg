import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { gerarHtmlFinal } from '../../scripts/build.mjs';
import {
    CHAVE_STORAGE,
    CHAVE_STORAGE_COMPARACAO_LEGADA,
    CHAVE_STORAGE_MODO_LEGADA,
    lerAparenciaSalva,
    lerEstadoPersistido,
    lerPaletaSalva,
    normalizarCenarioComparacaoSalvo,
    obterModoSalvo,
    PALETA_PADRAO,
    salvarAparencia,
    salvarEstadoPersistido,
    salvarPaleta,
    VERSAO_SCHEMA
} from '../../src/state/storage.mjs';

function criarMockStorage(inicial = {}) {
    const dados = new Map(Object.entries(inicial));
    return {
        getItem: (k) => (dados.has(k) ? dados.get(k) : null),
        setItem: (k, v) => dados.set(k, String(v)),
        removeItem: (k) => dados.delete(k),
        keys: () => Array.from(dados.keys())
    };
}

test('Persistência usa chave única versionada e limpa chaves legadas redundantes', () => {
    const storage = criarMockStorage({
        [CHAVE_STORAGE_MODO_LEGADA]: 'comparacao',
        [CHAVE_STORAGE_COMPARACAO_LEGADA]: JSON.stringify({
            a: { anoInicial: 2, aliquotaPrevcom: 0.075 },
            b: { padraoAtual: 73, aliquotaPrevcom: 7.5 }
        })
    });

    const legado = lerEstadoPersistido(storage);
    assert.equal(legado.encontrado, true);
    assert.equal(legado.migradoDeLegado, true);
    assert.equal(legado.modo, 'comparacao');
    assert.equal(legado.comparacao.a.padraoAtual, 60);
    assert.equal(legado.comparacao.a.aliquotaPrevcom, 7.5);

    salvarEstadoPersistido({
        modo: 'comparacao',
        comparacao: {
            a: { padraoAtual: 60, aliquotaPrevcom: 0.5, filhosCreche: [] },
            b: { padraoAtual: 60, aliquotaPrevcom: 1, filhosCreche: [] }
        }
    }, storage);

    assert.deepEqual(storage.keys(), [CHAVE_STORAGE], 'Deve manter apenas a chave unificada');
    assert.equal(storage.getItem(CHAVE_STORAGE_MODO_LEGADA), null);
    assert.equal(storage.getItem(CHAVE_STORAGE_COMPARACAO_LEGADA), null);
    assert.equal(obterModoSalvo(storage), 'comparacao');

    const lido = lerEstadoPersistido(storage);
    assert.equal(lido.migradoDeLegado, false);
    assert.equal(lido.comparacao.a.aliquotaPrevcom, 0.5);
    assert.equal(lido.comparacao.b.aliquotaPrevcom, 1);
    assert.equal(JSON.parse(storage.getItem(CHAVE_STORAGE)).schemaVersion, VERSAO_SCHEMA);
});

test('Migração de estado legado converte alíquota decimal antiga (0.075 -> 7.5) e anoInicial -> padraoAtual', () => {
    const migrado = normalizarCenarioComparacaoSalvo(
        { anoInicial: 5, aliquotaPrevcom: 0.075 },
        true
    );
    assert.equal(migrado.padraoAtual, 63);
    assert.equal(migrado.aliquotaPrevcom, 7.5);
});

test('Build: index.html está sincronizado com os módulos em src/', () => {
    const { htmlFinal } = gerarHtmlFinal();
    const indexAtual = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    assert.equal(
        indexAtual.replace(/\r\n/g, '\n'),
        htmlFinal.replace(/\r\n/g, '\n'),
        'index.html está desatualizado em relação a src/. Rode "npm run build".'
    );
});

test('GitHub Pages: _config.yml exclui todos os arquivos/pastas da raiz exceto index.html e _config.yml', () => {
    const configPath = resolve(process.cwd(), '_config.yml');
    const conteudo = readFileSync(configPath, 'utf8');
    const excluidos = new Set(
        Array.from(conteudo.matchAll(/^\s*-\s+([^\s#]+)/gm), (m) => m[1].replace(/\/$/, ''))
    );

    const permitidosNaRaiz = new Set(['index.html', '_config.yml', '.git']);
    const entradasRaiz = readdirSync(process.cwd());

    for (const entrada of entradasRaiz) {
        if (permitidosNaRaiz.has(entrada)) {
            continue;
        }
        assert.ok(
            excluidos.has(entrada),
            `Entrada "${entrada}" na raiz não está listada em exclude do _config.yml`
        );
    }

    assert.ok(!excluidos.has('index.html'), '_config.yml não pode excluir index.html');

    const gitignore = readFileSync(resolve(process.cwd(), '.gitignore'), 'utf8');
    assert.ok(gitignore.includes('test-data/'), '.gitignore deve proteger test-data/');
});

test('Preferências visuais: paleta padrão é Ônix, aparência padrão é sistema e valores válidos persistem', () => {
    const storage = criarMockStorage();
    assert.equal(lerPaletaSalva(storage), PALETA_PADRAO);
    assert.equal(lerPaletaSalva(storage), 'onix');
    assert.equal(lerAparenciaSalva(storage), 'sistema');

    salvarPaleta('classico', storage);
    assert.equal(lerPaletaSalva(storage), 'classico');

    salvarPaleta('invalida', storage);
    assert.equal(lerPaletaSalva(storage), 'classico');

    salvarAparencia('dark', storage);
    assert.equal(lerAparenciaSalva(storage), 'dark');

    salvarAparencia('sistema', storage);
    assert.equal(lerAparenciaSalva(storage), 'sistema');
});
