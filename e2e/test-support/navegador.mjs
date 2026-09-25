import puppeteer from 'puppeteer-core';

export const BASE = process.env.E2E_BASE || 'http://vps2.tailc0560d.ts.net:4200';

const DESTINOS_DESECHABLES = ['http://vps2.tailc0560d.ts.net:4200', 'http://localhost:4200'];

export const PUEDE_ESCRIBIR = DESTINOS_DESECHABLES.includes(BASE);

export async function abrirNavegador() {
  const args = ['--no-sandbox'];
  if (process.env.E2E_HOST_RULES) {
    args.push(`--host-resolver-rules=${process.env.E2E_HOST_RULES}`);
  }

  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_BIN,
    args,
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  await page.setViewport({ width: 1280, height: 800 });

  async function cerrar() {
    await browser.close();
  }

  return { page, cerrar };
}
