import { abrirChrome, esperarDebugger, conectar } from './cdp.mjs';

export const BASE = process.env.E2E_BASE || 'http://vps2.tailc0560d.ts.net:4200';

export async function abrirNavegador() {
  const chrome = abrirChrome();
  const cdp = conectar(await esperarDebugger(chrome.puerto));
  await cdp.listo;
  await cdp.enviar('Page.enable');
  await cdp.enviar('Runtime.enable');
  await cdp.enviar('Network.enable');

  function cerrar() {
    cdp.cerrar();
    chrome.kill();
  }

  return { cdp, cerrar };
}
