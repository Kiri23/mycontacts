import puppeteer from 'puppeteer-core';

export const BASE = process.env.E2E_BASE || 'http://vps2.tailc0560d.ts.net:4200';

export async function abrirNavegador() {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_BIN,
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();

  async function cerrar() {
    await browser.close();
  }

  return { page, cerrar };
}
