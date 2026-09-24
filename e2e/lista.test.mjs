import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, BASE } from './test-support/navegador.mjs';
import {
  porTest,
  irA,
  escribir,
  hacerClic,
  esperarQue,
  capturar,
} from './test-support/pagina.mjs';
import { entrarComo } from './test-support/sesion.mjs';

const SEED_DE_LA_A_A_LA_Z = [
  'ABC Medical Supplies',
  'Central Medical Laboratory',
  'Community Physical Therapy',
  'Dr. Emily Carter',
  'Healthy Life Nutrition',
  'Lakeview Home Health',
  'Northside Hospital',
  'Orlando Diagnostic Imaging',
  'Priority Behavioral Health',
  'Sunrise Family Pharmacy',
];

async function esperarFilas(page, cantidad) {
  await esperarQue(page, `document.querySelectorAll('[data-test="contact-row"]').length === ${cantidad}`);
}

async function nombresEnTabla(page) {
  return page.$$eval(porTest('contact-name'), (celdas) => {
    return celdas.map((celda) => celda.textContent.trim());
  });
}

async function esperarPrimeraFila(page, nombre) {
  await esperarQue(page, `document.querySelector('[data-test="contact-name"]')?.textContent.trim() === ${JSON.stringify(nombre)}`);
}

async function buscar(page, texto) {
  await escribir(page, porTest('filter'), texto);
  await hacerClic(page, porTest('search'));
}

describe('Lista + búsqueda', () => {
  let navegador;
  let page;

  before(async () => {
    navegador = await abrirNavegador();
    page = navegador.page;
    await entrarComo(page, 'e2e');
  });

  after(async () => {
    await navegador.cerrar();
  });

  beforeEach(async () => {
    await irA(page, `${BASE}/contacts`);
    await esperarFilas(page, SEED_DE_LA_A_A_LA_Z.length);
  });

  it('sin filtro salen los 10 del seed, de la A a la Z', async (t) => {
    assert.deepEqual(await nombresEnTabla(page), SEED_DE_LA_A_A_LA_Z);
    await capturar(page, t);
  });

  it('"pharmacy" devuelve solo los nombres que lo contienen', async (t) => {
    await buscar(page, 'pharmacy');
    await esperarFilas(page, 1);
    assert.deepEqual(await nombresEnTabla(page), ['Sunrise Family Pharmacy']);
    await capturar(page, t);
  });

  it('"PHARMACY" en mayúsculas devuelve lo mismo', async (t) => {
    await buscar(page, 'PHARMACY');
    await esperarFilas(page, 1);
    assert.deepEqual(await nombresEnTabla(page), ['Sunrise Family Pharmacy']);
    await capturar(page, t);
  });

  it('la flecha de Name invierte el orden a Z→A', async (t) => {
    await hacerClic(page, porTest('sort-name'));
    await esperarPrimeraFila(page, 'Sunrise Family Pharmacy');
    const alReves = SEED_DE_LA_A_A_LA_Z.slice();
    alReves.reverse();
    assert.deepEqual(await nombresEnTabla(page), alReves);
    await capturar(page, t);
  });
});
