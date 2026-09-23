import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BASE, PUEDE_ESCRIBIR } from './test-support/navegador.mjs';

const SOLO_CONTRA_DEV = !PUEDE_ESCRIBIR && 'Solo se permite escribir en la base de datos de dev';

async function iniciarSesion(nombre) {
  const respuesta = await fetch(`${BASE}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: nombre }),
  });
  assert.equal(respuesta.status, 200);

  const partes = [];
  for (const setCookie of respuesta.headers.getSetCookie()) {
    const nombreYValor = setCookie.split(';')[0];
    partes.push(nombreYValor);
  }
  return partes.join('; ');
}

async function llamarReset(cookie) {
  const headers = {};
  if (cookie) {
    headers.Cookie = cookie;
  }
  return fetch(`${BASE}/api/reset`, { method: 'POST', headers });
}

describe('Reset + seed', () => {
  it('sin sesión, el reset responde 401', async () => {
    const respuesta = await llamarReset(null);
    assert.equal(respuesta.status, 401);
  });

  it('con sesión, el reset deja los 10 contactos del seed', { skip: SOLO_CONTRA_DEV }, async () => {
    const cookie = await iniciarSesion('e2e');
    const respuesta = await llamarReset(cookie);
    assert.equal(respuesta.status, 200);
    assert.deepEqual(await respuesta.json(), { contacts: 10 });
  });

  it('dos resets seguidos dejan 10 cada vez', { skip: SOLO_CONTRA_DEV }, async () => {
    const cookie = await iniciarSesion('e2e');
    const primera = await llamarReset(cookie);
    const segunda = await llamarReset(cookie);
    assert.deepEqual(await primera.json(), { contacts: 10 });
    assert.deepEqual(await segunda.json(), { contacts: 10 });
  });
});
