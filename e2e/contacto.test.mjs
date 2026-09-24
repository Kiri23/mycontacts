import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, BASE, PUEDE_ESCRIBIR } from './test-support/navegador.mjs';
import {
  porTest,
  porTexto,
  irA,
  escribir,
  hacerClic,
  esperarQue,
  esperarElemento,
  existe,
  textoDe,
  capturar,
} from './test-support/pagina.mjs';
import { entrarComo } from './test-support/sesion.mjs';
import { esperarFilas, nombresEnTabla, buscar, resetearBase } from './test-support/tabla.mjs';

const SOLO_CONTRA_DEV = !PUEDE_ESCRIBIR && 'Solo se permite escribir en la base de datos de dev';

const SUNRISE = {
  name: 'Sunrise Family Pharmacy',
  phone: '4075551001',
  fax: '4075551002',
  email: 'orders@sunrisepharmacy.com',
  notes: 'Preferred local pharmacy. Accepts electronic refill requests and prior authorization documents.',
};

async function valorDe(page, selector) {
  return page.$eval(selector, (campo) => campo.value);
}

async function reemplazar(page, selector, texto) {
  await page.$eval(selector, (campo) => {
    campo.value = '';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await escribir(page, selector, texto);
}

async function abrirSunrise(page) {
  await buscar(page, 'Sunrise');
  await esperarFilas(page, 1);
  await hacerClic(page, porTest('view'));
  await esperarQue(page, `document.querySelector('[data-test="form-name"]')?.value === ${JSON.stringify(SUNRISE.name)}`);
}

async function esperarVentanaCerrada(page) {
  await esperarQue(page, `document.querySelector('[data-test="contact-form"]') === null`);
}

async function telefonoDeLaPrimeraFila(page) {
  return page.$eval('[data-test="contact-row"] td:nth-child(2)', (celda) => celda.textContent.trim());
}

describe('Ventana CONTACT', { skip: SOLO_CONTRA_DEV }, () => {
  let navegador;
  let page;

  before(async () => {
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

  it('ADD NEW guarda un contacto, avisa y cierra la ventana', async (t) => {
    await hacerClic(page, porTest('add-new'));
    await escribir(page, porTest('form-name'), 'E2E Contacto Nuevo');
    await escribir(page, porTest('form-phone'), '7875550000');
    await hacerClic(page, porTest('save'));

    await esperarQue(page, `document.querySelector('[data-test="form-message"]')?.textContent.trim() === 'Contact saved.'`);
    await capturar(page, t, 'mensaje');

    await esperarVentanaCerrada(page);
    await esperarFilas(page, 11);
    assert.ok((await nombresEnTabla(page)).includes('E2E Contacto Nuevo'));
  });

  it('view abre la ventana con los 5 campos del contacto', async (t) => {
    await abrirSunrise(page);
    assert.equal(await valorDe(page, porTest('form-name')), SUNRISE.name);
    assert.equal(await valorDe(page, porTest('form-phone')), SUNRISE.phone);
    assert.equal(await valorDe(page, porTest('form-fax')), SUNRISE.fax);
    assert.equal(await valorDe(page, porTest('form-email')), SUNRISE.email);
    assert.equal(await valorDe(page, porTest('form-notes')), SUNRISE.notes);
    await capturar(page, t);
  });

  it('editar el teléfono y guardar lo muestra en la tabla', async (t) => {
    await abrirSunrise(page);
    await reemplazar(page, porTest('form-phone'), '4075559999');
    await hacerClic(page, porTest('save'));

    await esperarVentanaCerrada(page);
    await esperarFilas(page, 1);
    assert.equal(await telefonoDeLaPrimeraFila(page), '(407) 555-9999');
    await capturar(page, t);
  });

  it('SAVE vacío muestra el requerido y no cierra la ventana', async (t) => {
    await hacerClic(page, porTest('add-new'));
    await hacerClic(page, porTest('save'));

    await esperarElemento(page, porTexto('Name is Required!'));
    await esperarElemento(page, porTexto('Phone is Required!'));
    assert.ok(await existe(page, porTest('contact-form')));
    await capturar(page, t);
  });

  it('un nombre que ya existe muestra el error del servidor', async (t) => {
    await hacerClic(page, porTest('add-new'));
    await escribir(page, porTest('form-name'), SUNRISE.name);
    await escribir(page, porTest('form-phone'), '7875550000');
    await hacerClic(page, porTest('save'));

    await esperarQue(page, `document.querySelector('[data-test="form-message"]') !== null`);
    assert.equal(await textoDe(page, porTest('form-message')), 'A contact with that name already exists.');
    assert.ok(await existe(page, porTest('contact-form')));
    await capturar(page, t);
  });

  it('CANCEL cierra sin guardar los cambios', async (t) => {
    await abrirSunrise(page);
    await reemplazar(page, porTest('form-phone'), '4075559999');
    await hacerClic(page, porTest('cancel'));

    await esperarVentanaCerrada(page);
    assert.equal(await telefonoDeLaPrimeraFila(page), '(407) 555-1001');
    await capturar(page, t);
  });
});
