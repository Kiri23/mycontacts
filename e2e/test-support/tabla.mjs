import assert from 'node:assert/strict';
import { porTest, escribir, hacerClic, esperarQue, pedirALaApi } from './pagina.mjs';

export async function esperarFilas(page, cantidad) {
  try {
    await esperarQue(page, `document.querySelectorAll('[data-test="contact-row"]').length === ${cantidad}`);
  } catch (error) {
    const filasReales = await page.$$eval(porTest('contact-row'), (filas) => filas.length);
    assert.equal(filasReales, cantidad, `se esperaban ${cantidad} filas`);
    throw error;
  }
}

export async function nombresEnTabla(page) {
  return page.$$eval(porTest('contact-name'), (celdas) => {
    return celdas.map((celda) => celda.textContent.trim());
  });
}

export async function buscar(page, texto) {
  await page.$eval(porTest('filter'), (caja) => {
    caja.value = '';
  });
  await escribir(page, porTest('filter'), texto);
  await hacerClic(page, porTest('search'));
}

export async function resetearBase(page) {
  const respuesta = await pedirALaApi(page, 'POST', '/api/reset');
  assert.equal(respuesta.status, 200);
}
