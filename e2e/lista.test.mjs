import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, BASE, PUEDE_ESCRIBIR } from './test-support/navegador.mjs';
import {
  porTest,
  irA,
  hacerClic,
  esperarQue,
  capturar,
} from './test-support/pagina.mjs';
import { entrarComo } from './test-support/sesion.mjs';
import { esperarFilas, nombresEnTabla, buscar, resetearBase } from './test-support/tabla.mjs';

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

const SOLO_CONTRA_DEV = !PUEDE_ESCRIBIR && 'Los datos exactos solo se conocen en dev, después del reset';

async function esperarPrimeraFila(page, nombre) {
  await esperarQue(page, `document.querySelector('[data-test="contact-name"]')?.textContent.trim() === ${JSON.stringify(nombre)}`);
}

describe('Lista en cualquier entorno', () => {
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

  it('la lista carga al menos una fila', async (t) => {
    await irA(page, `${BASE}/contacts`);
    try {
      await esperarQue(page, `document.querySelectorAll('[data-test="contact-row"]').length > 0`);
    } catch (error) {
      const filasReales = await page.$$eval(porTest('contact-row'), (filas) => filas.length);
      assert.ok(filasReales > 0, `se esperaba al menos una fila y hay ${filasReales}`);
      throw error;
    }
    await capturar(page, t);
  });
});

describe('Lista + búsqueda', { skip: SOLO_CONTRA_DEV }, () => {
  let navegador;
  let page;

  before(async () => {
    navegador = await abrirNavegador();
    page = navegador.page;
    await entrarComo(page, 'e2e');
    if (PUEDE_ESCRIBIR) {
      await resetearBase(page);
    }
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
