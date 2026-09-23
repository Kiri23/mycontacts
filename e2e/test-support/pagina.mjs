import { evaluateValue } from './runtime.mjs';

export function porTest(nombre) {
  return `[data-test="${nombre}"]`;
}

export async function esperarQue(cdp, expresion, limiteMs = 8000) {
  const corte = Date.now() + limiteMs;
  while (Date.now() < corte) {
    if (await evaluateValue(cdp, expresion)) {
      return;
    }
    await new Promise((sigue) => setTimeout(sigue, 150));
  }
  throw new Error(`nunca se cumplio: ${expresion}`);
}

async function esperarPantalla(cdp) {
  await esperarQue(cdp, `
    document.readyState === "complete"
    && document.querySelector("app-root router-outlet + *") !== null
  `);
}

export async function irA(cdp, url) {
  await cdp.enviar('Page.navigate', { url });
  await esperarPantalla(cdp);
}

export async function recargar(cdp) {
  await cdp.enviar('Page.reload');
  await esperarPantalla(cdp);
}

export async function irAtras(cdp) {
  await evaluateValue(cdp, 'history.back()');
}

export async function empezarSinSesion(cdp) {
  await cdp.enviar('Network.clearBrowserCookies');
}

export async function escribir(cdp, selector, texto) {
  await esperarQue(cdp, `document.querySelector(${JSON.stringify(selector)}) !== null`);
  await evaluateValue(cdp, `document.querySelector(${JSON.stringify(selector)}).focus()`);
  await cdp.enviar('Input.insertText', { text: texto });
}

export async function hacerClic(cdp, selector) {
  await esperarQue(cdp, `document.querySelector(${JSON.stringify(selector)}) !== null`);
  await evaluateValue(cdp, `document.querySelector(${JSON.stringify(selector)}).click()`);
}

export async function existe(cdp, selector) {
  return evaluateValue(cdp, `document.querySelector(${JSON.stringify(selector)}) !== null`);
}

export async function textoDe(cdp, selector) {
  return evaluateValue(cdp, `document.querySelector(${JSON.stringify(selector)})?.textContent.trim() ?? null`);
}

export async function rutaActual(cdp) {
  return evaluateValue(cdp, 'location.pathname');
}

export async function esperarRuta(cdp, ruta) {
  await esperarQue(cdp, `location.pathname === ${JSON.stringify(ruta)}`);
}
