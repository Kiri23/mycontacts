import { BASE } from './navegador.mjs';
import { porRol, irA, escribir, hacerClic, esperarRuta } from './pagina.mjs';

export async function entrarComo(page, nombre) {
  await irA(page, `${BASE}/login`);
  await escribir(page, porRol('textbox', 'USER NAME'), nombre);
  await hacerClic(page, porRol('button', 'ENTER'));
  await esperarRuta(page, '/contacts');
}
