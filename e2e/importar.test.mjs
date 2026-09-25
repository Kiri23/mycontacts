import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirNavegador, BASE, PUEDE_ESCRIBIR } from './test-support/navegador.mjs';
import { porTest, irA, hacerClic, esperarQue, textoDe, capturar, pedirALaApi } from './test-support/pagina.mjs';
import { entrarComo } from './test-support/sesion.mjs';
import { esperarFilas, nombresEnTabla, resetearBase } from './test-support/tabla.mjs';

const SOLO_CONTRA_DEV = !PUEDE_ESCRIBIR && 'Solo se permite escribir en la base de datos de dev';

const CSV_OFICIAL = fileURLToPath(new URL('../contracts/contacts.csv', import.meta.url));
const CSV_CON_ERRORES = join(tmpdir(), 'mycontacts-import-con-errores.csv');

const LINEAS_CON_ERRORES = [
  'Name,Phone,Fax,eMail,Notes,LastUpdateDate',
  'E2E Clinica Nueva,7875550001,,nueva@clinica.com,"hola, mundo",2026-01-01T00:00:00',
  '   ,7875550002,,,,',
  'E2E Mala,123,,no-es-email,,',
  'e2e clinica nueva,7875550003,,,,',
];

const RESULTADO = porTest('import-result');

async function importar(page, ruta) {
  const input = await page.$(porTest('import-file'));
  await input.uploadFile(ruta);
}

async function esperarResumen(page, resumen) {
  await esperarQue(page, `document.querySelector('[data-test="import-result"] p')?.textContent.trim() === ${JSON.stringify(resumen)}`);
}

async function fallidasEnPantalla(page) {
  return page.$$eval(`${RESULTADO} li`, (filas) => filas.map((fila) => fila.textContent.trim()));
}

describe('IMPORT', { skip: SOLO_CONTRA_DEV }, () => {
  let navegador;
  let page;

  before(async () => {
    await writeFile(CSV_CON_ERRORES, LINEAS_CON_ERRORES.join('\r\n'));
    navegador = await abrirNavegador();
    page = navegador.page;
    await entrarComo(page, 'e2e');
  });

  after(async () => {
    await resetearBase(page);
    await navegador.cerrar();
  });

  beforeEach(async () => {
    await resetearBase(page);
    await irA(page, `${BASE}/contacts`);
    await esperarFilas(page, 10);
  });

  it('el CSV oficial deja 13 contactos y actualiza los que ya existían', async (t) => {
    await importar(page, CSV_OFICIAL);

    await esperarResumen(page, '3 added, 2 updated, 0 skipped');
    await esperarFilas(page, 13);
    await capturar(page, t);

    const nombres = await nombresEnTabla(page);
    assert.equal(nombres.filter((nombre) => nombre === 'Northside Hospital').length, 1);
    assert.equal(nombres.filter((nombre) => nombre === 'Sunrise Family Pharmacy').length, 1);
    assert.ok(nombres.includes('Advanced Pain Management Center'));
    assert.ok(nombres.includes("Kissimmee Women's Health Associates"));
    assert.ok(nombres.includes('Elite Sleep Disorders Clinic'));

    const northside = await pedirALaApi(page, 'GET', '/api/contacts?filter=Northside');
    assert.equal(northside.json[0].fax, '4075558599');
    assert.equal(northside.json[0].email, 'healthinfo@northsidehospital.org');
  });

  it('importar el mismo archivo otra vez no duplica y el resultado se vuelve a pintar', async () => {
    await importar(page, CSV_OFICIAL);
    await esperarResumen(page, '3 added, 2 updated, 0 skipped');

    await page.evaluate(() => {
      window.resultadoSeBorro = false;
      const observador = new MutationObserver(() => {
        if (document.querySelector('[data-test="import-result"]') === null) {
          window.resultadoSeBorro = true;
        }
      });
      observador.observe(document.body, { childList: true, subtree: true });
    });

    await importar(page, CSV_OFICIAL);
    await esperarQue(page, 'window.resultadoSeBorro === true');
    await esperarResumen(page, '0 added, 5 updated, 0 skipped');
    await esperarFilas(page, 13);
  });

  it('las filas inválidas se saltan con su motivo y las válidas entran', async (t) => {
    await importar(page, CSV_CON_ERRORES);

    await esperarResumen(page, '1 added, 0 updated, 3 skipped');
    await esperarFilas(page, 11);
    await capturar(page, t);

    assert.deepEqual(await fallidasEnPantalla(page), [
      'Row 3 (): Name is Required!',
      'Row 4 (E2E Mala): Phone must be 10 digits. Email is not valid.',
      'Row 5 (e2e clinica nueva): Name is repeated in the file.',
    ]);
    assert.ok((await nombresEnTabla(page)).includes('E2E Clinica Nueva'));
  });

  it('la × cierra el resultado', async () => {
    await importar(page, CSV_OFICIAL);
    await esperarResumen(page, '3 added, 2 updated, 0 skipped');

    await hacerClic(page, porTest('import-dismiss'));

    await esperarQue(page, `document.querySelector('[data-test="import-result"]') === null`);
    assert.equal(await textoDe(page, RESULTADO), null);
  });
});
