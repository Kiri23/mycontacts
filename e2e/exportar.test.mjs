import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, BASE, PUEDE_ESCRIBIR } from './test-support/navegador.mjs';
import { porTest, irA, esperarQue, textoDe, capturar, pedirALaApi, descargarConClic } from './test-support/pagina.mjs';
import { entrarComo } from './test-support/sesion.mjs';
import { esperarFilas, nombresEnTabla, buscar, resetearBase } from './test-support/tabla.mjs';

const SOLO_CONTRA_DEV = !PUEDE_ESCRIBIR && 'Solo se permite escribir en la base de datos de dev';

const ORDEN_DEL_XSD = [
  'ContactID',
  'Name',
  'Phone',
  'Fax',
  'eMail',
  'Notes',
  'LastUpdateDate',
  'LastUpdateUserName',
];

const OPCIONALES = ['Fax', 'eMail', 'Notes'];

const AVISO = porTest('export-notice');

async function exportar(page) {
  return descargarConClic(page, porTest('export'), 'contacts.xml');
}

async function leerXml(page, xml) {
  return page.evaluate((xml) => {
    const documento = new DOMParser().parseFromString(xml, 'application/xml');

    const contactos = [];
    for (const contacto of documento.querySelectorAll('Contacts > Contact')) {
      const etiquetas = [];
      const valores = {};
      for (const hijo of contacto.children) {
        etiquetas.push(hijo.tagName);
        valores[hijo.tagName] = hijo.textContent;
      }
      contactos.push({ etiquetas, valores });
    }

    return { raiz: documento.documentElement.tagName, contactos };
  }, xml);
}

function etiquetasEsperadas(etiquetas) {
  const esperadas = [];
  for (const etiqueta of ORDEN_DEL_XSD) {
    const esOpcional = OPCIONALES.includes(etiqueta);
    if (!esOpcional || etiquetas.includes(etiqueta)) {
      esperadas.push(etiqueta);
    }
  }
  return esperadas;
}

describe('EXPORT', () => {
  let navegador;
  let page;

  before(async () => {
    navegador = await abrirNavegador();
    page = navegador.page;
    await entrarComo(page, 'e2e');
  });

  after(async () => {
    if (PUEDE_ESCRIBIR) {
      await resetearBase(page);
    }
    await navegador.cerrar();
  });

  beforeEach(async () => {
    if (PUEDE_ESCRIBIR) {
      await resetearBase(page);
    }
    await irA(page, `${BASE}/contacts`);
    await esperarQue(page, `document.querySelectorAll('[data-test="contact-row"]').length > 0`);
  });

  it('el clic avisa que se está descargando y el aviso se va solo', async (t) => {
    await exportar(page);

    assert.equal(await textoDe(page, AVISO), 'Downloading contacts.xml…');
    await capturar(page, t);

    await esperarQue(page, `document.querySelector('[data-test="export-notice"]') === null`, 4000);
  });

  it('saca todos los contactos aunque la tabla esté filtrada, con las etiquetas en el orden del XSD', async () => {
    const todos = await nombresEnTabla(page);

    await buscar(page, 'Northside');
    await esperarFilas(page, 1);

    const xml = await exportar(page);
    const { raiz, contactos } = await leerXml(page, xml);

    assert.equal(raiz, 'Contacts');

    const nombresEnXml = contactos.map((contacto) => contacto.valores.Name);
    assert.deepEqual([...nombresEnXml].sort(), [...todos].sort());

    for (const contacto of contactos) {
      assert.deepEqual(contacto.etiquetas, etiquetasEsperadas(contacto.etiquetas), contacto.valores.Name);
    }
  });

  it('un contacto sin fax, email ni notes sale sin esas etiquetas', { skip: SOLO_CONTRA_DEV }, async () => {
    const creado = await pedirALaApi(page, 'POST', '/api/contacts', {
      name: 'E2E Sin Opcionales',
      phone: '7875550009',
      fax: '',
      email: '',
      notes: '',
    });
    assert.equal(creado.status, 201);

    const xml = await exportar(page);
    const { contactos } = await leerXml(page, xml);

    const encontrados = contactos.filter((contacto) => contacto.valores.Name === 'E2E Sin Opcionales');
    assert.equal(encontrados.length, 1);
    assert.deepEqual(encontrados[0].etiquetas, [
      'ContactID',
      'Name',
      'Phone',
      'LastUpdateDate',
      'LastUpdateUserName',
    ]);
  });
});
