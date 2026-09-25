import { access, mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CARPETA_E2E = join(dirname(fileURLToPath(import.meta.url)), '..');
const CORRIDA = process.env.E2E_RUN_ID || new Date().toISOString().replace(/[:.]/g, '-');

export function porTest(nombre) {
  return `[data-test="${nombre}"]`;
}

export function porRol(rol, nombre) {
  return `::-p-aria([name="${nombre}"][role="${rol}"])`;
}

export function porTexto(texto) {
  return `::-p-text(${texto})`;
}

export async function esperarQue(page, expresion, limiteMs = 8000) {
  await page.waitForFunction(expresion, { timeout: limiteMs });
}

async function esperarPantalla(page) {
  await esperarQue(page, `
    document.readyState === "complete"
    && document.querySelector("app-root router-outlet + *") !== null
  `);
}

export async function irA(page, url) {
  await page.goto(url);
  await esperarPantalla(page);
}

export async function recargar(page) {
  await page.reload();
  await esperarPantalla(page);
}

export async function irAtras(page) {
  await page.evaluate(() => {
    return new Promise((listo) => {
      window.addEventListener('popstate', () => listo(), { once: true });
      history.back();
    });
  });
}

export async function empezarSinSesion(page) {
  const cdp = await page.createCDPSession();
  await cdp.send('Network.clearBrowserCookies');
  await cdp.detach();
}

async function esperarArchivo(ruta, limiteMs = 8000) {
  const inicio = Date.now();
  while (Date.now() - inicio < limiteMs) {
    try {
      await access(ruta);
      return;
    } catch {
      await new Promise((listo) => setTimeout(listo, 100));
    }
  }
  throw new Error(`No se descargó ${ruta}`);
}

export async function descargarConClic(page, selector, nombreDeArchivo) {
  const carpeta = await mkdtemp(join(tmpdir(), 'mycontacts-descarga-'));

  const cdp = await page.browser().target().createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: carpeta });

  await hacerClic(page, selector);

  const archivo = join(carpeta, nombreDeArchivo);
  await esperarArchivo(archivo);
  await cdp.detach();
  return readFile(archivo, 'utf8');
}

export async function escribir(page, selector, texto) {
  await page.waitForSelector(selector);
  await page.type(selector, texto);
}

export async function esperarElemento(page, selector) {
  await page.waitForSelector(selector);
}

export async function hacerClic(page, selector) {
  await page.waitForSelector(selector);
  await page.click(selector);
}

export async function existe(page, selector) {
  const elemento = await page.$(selector);
  return elemento !== null;
}

export async function textoDe(page, selector) {
  const elemento = await page.$(selector);
  if (elemento === null) {
    return null;
  }
  return elemento.evaluate((nodo) => nodo.textContent.trim());
}

export function rutaActual(page) {
  return new URL(page.url()).pathname;
}

export async function esperarRuta(page, ruta) {
  await page.waitForFunction((esperada) => location.pathname === esperada, { timeout: 8000 }, ruta);
}

function aNombreDeArchivo(texto) {
  const sinAcentos = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const conGuiones = sinAcentos.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const sinGuionesEnLosBordes = conGuiones.replace(/^-+|-+$/g, '');
  return sinGuionesEnLosBordes;
}

export async function capturar(page, test, etiqueta) {
  let nombre = aNombreDeArchivo(test.fullName);
  if (etiqueta) {
    nombre = `${nombre}--${aNombreDeArchivo(etiqueta)}`;
  }

  const carpeta = join(CARPETA_E2E, 'output', CORRIDA);
  await mkdir(carpeta, { recursive: true });

  const destino = join(carpeta, `${nombre}.png`);
  await page.screenshot({ path: destino });
  return destino;
}

export async function pedirALaApi(page, metodo, ruta, cuerpo = null) {
  return page.evaluate(async (metodo, ruta, cuerpo) => {
    const opciones = { method: metodo, headers: {} };
    if (cuerpo !== null) {
      opciones.headers['Content-Type'] = 'application/json';
      opciones.body = JSON.stringify(cuerpo);
    }

    const respuesta = await fetch(ruta, opciones);
    const texto = await respuesta.text();

    let json = null;
    try {
      json = JSON.parse(texto);
    } catch {
      json = null;
    }

    return { status: respuesta.status, json };
  }, metodo, ruta, cuerpo);
}
