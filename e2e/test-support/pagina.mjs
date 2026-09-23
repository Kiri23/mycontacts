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
