import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, BASE } from './test-support/navegador.mjs';
import { irA, rutaActual, existe } from './test-support/pagina.mjs';

describe('La app arranca', () => {
  let navegador;

  before(async () => {
    navegador = await abrirNavegador();
  });

  after(async () => {
    await navegador.cerrar();
  });

  it('/login pinta la pantalla de login', async () => {
    await irA(navegador.page, `${BASE}/login`);
    assert.equal(rutaActual(navegador.page), '/login');
    assert.equal(await existe(navegador.page, 'app-login'), true);
  });
});
