import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { abrirNavegador, BASE } from './test-support/navegador.mjs';
import {
  porTest,
  porRol,
  porTexto,
  irA,
  recargar,
  irAtras,
  empezarSinSesion,
  escribir,
  hacerClic,
  existe,
  textoDe,
  rutaActual,
  esperarRuta,
  esperarElemento,
  capturar,
} from './test-support/pagina.mjs';

async function entrarComo(page, nombre) {
  await irA(page, `${BASE}/login`);
  await escribir(page, porRol('textbox', 'USER NAME'), nombre);
  await hacerClic(page, porRol('button', 'ENTER'));
  await esperarRuta(page, '/contacts');
}

describe('Login + sesión', () => {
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
  });

  it('sin sesión, /contacts termina en /login', async () => {
    await irA(page, `${BASE}/contacts`);
    await esperarRuta(page, '/login');
    assert.equal(await existe(page, 'app-main-screen'), false);
  });

  it('un username de solo espacios muestra "Username is Required!" y no entra', async (t) => {
    await irA(page, `${BASE}/login`);
    await escribir(page, porRol('textbox', 'USER NAME'), '   ');
    await hacerClic(page, porRol('button', 'ENTER'));
    await esperarElemento(page, porTexto('Username is Required!'));
    assert.equal(rutaActual(page), '/login');
    await capturar(page, t);
  });

  it('un username con espacios entra a /contacts y se ve recortado arriba a la derecha', async (t) => {
    await entrarComo(page, '  christian  ');
    await esperarElemento(page, porTest('current-user'));
    assert.equal(await textoDe(page, porTest('current-user')), 'christian');
    await capturar(page, t);
  });

  it('Recargar en /contacts mantiene la sesión y el nombre', async () => {
    await entrarComo(page, 'christian');
    await recargar(page);
    assert.equal(rutaActual(page), '/contacts');
    await esperarElemento(page, porTest('current-user'));
    assert.equal(await textoDe(page, porTest('current-user')), 'christian');
  });

  it('EXIT vuelve al login, y "atrás" no regresa a /contacts', async () => {
    await entrarComo(page, 'christian');
    await hacerClic(page, porRol('button', 'EXIT'));
    await esperarRuta(page, '/login');
    await irAtras(page);
    await esperarRuta(page, '/login');
    assert.equal(await existe(page, 'app-main-screen'), false);
  });
});
