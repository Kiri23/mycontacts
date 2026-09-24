import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, BASE, PUEDE_ESCRIBIR } from './test-support/navegador.mjs';
import { irA, empezarSinSesion, pedirALaApi } from './test-support/pagina.mjs';

const SOLO_CONTRA_DEV = !PUEDE_ESCRIBIR && 'Solo se permite escribir en la base de datos de dev';

describe('Reset + seed', () => {
  let navegador;
  let page;

  before(async () => {
    navegador = await abrirNavegador();
    page = navegador.page;
  });

  after(async () => {
    await navegador.cerrar();
  });

  beforeEach(async () => {
    await empezarSinSesion(page);
    await irA(page, `${BASE}/login`);
  });

  it('sin sesión, el reset responde 401', async () => {
    const respuesta = await pedirALaApi(page, 'POST', '/api/reset');
    assert.equal(respuesta.status, 401);
  });

  it('con sesión, el reset deja los 10 contactos del seed', { skip: SOLO_CONTRA_DEV }, async () => {
    const login = await pedirALaApi(page, 'POST', '/api/login', { username: 'e2e' });
    assert.equal(login.status, 200);

    const respuesta = await pedirALaApi(page, 'POST', '/api/reset');
    assert.equal(respuesta.status, 200);
    assert.deepEqual(respuesta.json, { contacts: 10 });
  });

  it('dos resets seguidos dejan 10 cada vez', { skip: SOLO_CONTRA_DEV }, async () => {
    const login = await pedirALaApi(page, 'POST', '/api/login', { username: 'e2e' });
    assert.equal(login.status, 200);

    const primera = await pedirALaApi(page, 'POST', '/api/reset');
    const segunda = await pedirALaApi(page, 'POST', '/api/reset');
    assert.deepEqual(primera.json, { contacts: 10 });
    assert.deepEqual(segunda.json, { contacts: 10 });
  });
});
