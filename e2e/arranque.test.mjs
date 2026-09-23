import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, BASE } from './test-support/navegador.mjs';
import { irA, rutaActual, existe } from './test-support/pagina.mjs';

describe('La app arranca', () => {
  let navegador;

  before(async () => {
    navegador = await abrirNavegador();
  });

  after(() => {
    navegador.cerrar();
  });

  it('/login pinta la pantalla de login', async () => {
    await irA(navegador.cdp, `${BASE}/login`);
    assert.equal(await rutaActual(navegador.cdp), '/login');
    assert.equal(await existe(navegador.cdp, 'app-login'), true);
  });
});
