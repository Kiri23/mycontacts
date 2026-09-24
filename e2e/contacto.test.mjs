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
  pedirALaApi,
} from './test-support/pagina.mjs';
import { entrarComo } from './test-support/sesion.mjs';
import { esperarFilas, nombresEnTabla, buscar, resetearBase } from './test-support/tabla.mjs';

const SOLO_CONTRA_DEV = !PUEDE_ESCRIBIR && 'Solo se permite escribir en la base de datos de dev';

const SUNRISE = {
  name: 'Sunrise Family Pharmacy',
  phone: '(407) 555-1001',
  fax: '(407) 555-1002',
  email: 'orders@sunrisepharmacy.com',
  notes: 'Preferred local pharmacy. Accepts electronic refill requests and prior authorization documents.',
};

const TELEFONO = `${porTest('form-phone')} input`;
const FAX = `${porTest('form-fax')} input`;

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

async function ponerCursor(page, selector, posicion) {
  await esperarElemento(page, selector);
  await page.focus(selector);
  await page.$eval(selector, (campo, posicion) => campo.setSelectionRange(posicion, posicion), posicion);
}

async function estadoDe(page, selector) {
  return page.$eval(selector, (campo) => ({ valor: campo.value, cursor: campo.selectionStart }));
}

async function telefonoLleno(page) {
  await hacerClic(page, porTest('add-new'));
  await escribir(page, TELEFONO, '4075551001');
  assert.equal(await valorDe(page, TELEFONO), '(407) 555-1001');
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
    await escribir(page, TELEFONO, '7875550000');
    await hacerClic(page, porTest('save'));

    await esperarQue(page, `document.querySelector('[data-test="form-message"]')?.textContent.trim() === 'Contact successfully added'`);
    await capturar(page, t, 'mensaje');
    assert.equal(await page.$eval(porTest('form-name'), (campo) => campo.disabled), true);
    assert.equal(await page.$eval(TELEFONO, (campo) => campo.disabled), true);

    await esperarVentanaCerrada(page);
    await esperarFilas(page, 11);
    assert.ok((await nombresEnTabla(page)).includes('E2E Contacto Nuevo'));
  });

  it('view abre la ventana con los 5 campos del contacto', async (t) => {
    await abrirSunrise(page);
    assert.equal(await valorDe(page, porTest('form-name')), SUNRISE.name);
    assert.equal(await valorDe(page, TELEFONO), SUNRISE.phone);
    assert.equal(await valorDe(page, FAX), SUNRISE.fax);
    assert.equal(await valorDe(page, porTest('form-email')), SUNRISE.email);
    assert.equal(await valorDe(page, porTest('form-notes')), SUNRISE.notes);
    await capturar(page, t);
  });

  it('editar el teléfono y guardar lo muestra en la tabla', async (t) => {
    await abrirSunrise(page);
    await reemplazar(page, TELEFONO, '4075559999');
    await hacerClic(page, porTest('save'));

    await esperarQue(page, `document.querySelector('[data-test="form-message"]')?.textContent.trim() === 'Contact successfully updated'`);
    await esperarVentanaCerrada(page);
    await esperarFilas(page, 1);
    assert.equal(await telefonoDeLaPrimeraFila(page), '(407) 555-9999');
    await capturar(page, t);
  });

  it('el teléfono se enmascara mientras se escribe y se guarda crudo', async (t) => {
    await hacerClic(page, porTest('add-new'));
    await escribir(page, TELEFONO, '4');
    assert.equal(await valorDe(page, TELEFONO), '(4');
    await escribir(page, TELEFONO, '075');
    assert.equal(await valorDe(page, TELEFONO), '(407) 5');
    await escribir(page, TELEFONO, '551');
    assert.equal(await valorDe(page, TELEFONO), '(407) 555-1');
    await escribir(page, TELEFONO, '0019999');
    assert.equal(await valorDe(page, TELEFONO), '(407) 555-1001');
    await capturar(page, t);

    await escribir(page, porTest('form-name'), 'E2E Mascara');
    await hacerClic(page, porTest('save'));
    await esperarVentanaCerrada(page);
    const lista = await pedirALaApi(page, 'GET', '/api/contacts?filter=E2E%20Mascara');
    assert.equal(lista.json[0].phone, '4075551001');
  });

  it('las letras no entran y el paréntesis se cierra con el 4.º dígito', async () => {
    await hacerClic(page, porTest('add-new'));
    await esperarElemento(page, TELEFONO);
    await page.focus(TELEFONO);
    await page.keyboard.type('abc4x07');
    assert.deepEqual(await estadoDe(page, TELEFONO), { valor: '(407', cursor: 4 });
    await page.keyboard.type('5');
    assert.deepEqual(await estadoDe(page, TELEFONO), { valor: '(407) 5', cursor: 7 });
  });

  it('escribir en el medio corre los dígitos y el cursor sigue al dígito nuevo', async () => {
    await telefonoLleno(page);
    await ponerCursor(page, TELEFONO, 7);
    await page.keyboard.type('8');
    assert.deepEqual(await estadoDe(page, TELEFONO), { valor: '(407) 585-5100', cursor: 8 });
  });

  it('Backspace en un dígito del medio lo borra y el cursor se queda en su lugar', async () => {
    await telefonoLleno(page);
    await ponerCursor(page, TELEFONO, 8);
    await page.keyboard.press('Backspace');
    assert.deepEqual(await estadoDe(page, TELEFONO), { valor: '(407) 551-001', cursor: 7 });
  });

  it('Backspace sobre el guion no borra nada: un separador no se borra solo, el cursor pasa al otro lado', async () => {
    await telefonoLleno(page);
    await ponerCursor(page, TELEFONO, 10);
    await page.keyboard.press('Backspace');
    assert.deepEqual(await estadoDe(page, TELEFONO), { valor: '(407) 555-1001', cursor: 9 });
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
    await escribir(page, TELEFONO, '7875550000');
    await hacerClic(page, porTest('save'));

    await esperarQue(page, `document.querySelector('[data-test="form-message"]') !== null`);
    assert.equal(await textoDe(page, porTest('form-message')), 'A contact with that name already exists.');
    assert.ok(await existe(page, porTest('contact-form')));
    await capturar(page, t);
  });

  it('CANCEL cierra sin guardar los cambios', async (t) => {
    await abrirSunrise(page);
    await reemplazar(page, TELEFONO, '4075559999');
    await hacerClic(page, porTest('cancel'));

    await esperarVentanaCerrada(page);
    assert.equal(await telefonoDeLaPrimeraFila(page), '(407) 555-1001');
    await capturar(page, t);
  });
});
