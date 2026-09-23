// Chrome y el Chrome DevTools Protocol: lanzar (o reusar) un Chrome, esperar a
// que exponga el puerto de debugging, y un cliente CDP minimo sobre WebSocket.
// Node puro: el WebSocket es el nativo de Node 22+, no hay nada que instalar.

import { spawn } from 'node:child_process';

// Que binario lanzar. `CHROME_BIN` es la convencion de Karma, la misma que ya
// usan los CI de JS: se adivina sin leer este archivo. El default es la ruta de
// macOS porque es donde se escribio esto; en Termux/Android el binario es
// `headless_shell` y en Linux `google-chrome`, y ninguno de los dos vive ahi.
//
//   CHROME_BIN=$(which headless_shell) node interview/scripts/verifica-sitio.mjs
const CHROME = process.env.CHROME_BIN
  || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PUERTO_PROPIO = 9333;

// Con un puerto existente se conecta a un Chrome que ya esta corriendo en vez
// de lanzar uno. Ese Chrome hay que haberlo abierto asi:
//
//   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222
//
// La diferencia no es cosmetica: un Chrome propio arranca con un contexto vacio
// (sin cookies, como incognito), mientras que el tuyo trae tu perfil y tus
// sesiones abiertas. Para este sitio da igual — es estatico y local — pero es la
// razon por la que el mismo protocolo sirve para automatizar paginas logueadas.
export function abrirChrome(puertoExistente) {
  if (puertoExistente) {
    console.log(`Usando el Chrome que ya corre en el puerto ${puertoExistente}.`);
    return { kill: () => {}, puerto: puertoExistente }; // no es nuestro, no lo cerramos
  }
  const proceso = spawn(CHROME, [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    `--remote-debugging-port=${PUERTO_PROPIO}`,
    'about:blank',
  ], { stdio: 'ignore' });
  return { kill: () => proceso.kill(), puerto: PUERTO_PROPIO };
}

export async function esperarDebugger(puerto) {
  for (let intento = 0; intento < 50; intento++) {
    try {
      const respuesta = await fetch(`http://127.0.0.1:${puerto}/json/list`);
      const pestanas = await respuesta.json();
      const pagina = pestanas.find((p) => p.type === 'page');
      if (pagina) {
        return pagina.webSocketDebuggerUrl;
      }
    } catch {
      // el debugger todavia no abrio el puerto
    }
    await new Promise((sigue) => setTimeout(sigue, 200));
  }
  throw new Error('Chrome no expuso el puerto de debugging');
}

// Cliente CDP minimo: cada comando es un id, y la respuesta llega por el socket.
export function conectar(url) {
  const socket = new WebSocket(url);
  const pendientes = new Map();
  let siguienteId = 1;

  socket.addEventListener('message', (evento) => {
    const mensaje = JSON.parse(evento.data);
    const pendiente = pendientes.get(mensaje.id);
    if (!pendiente) {
      return;
    }
    pendientes.delete(mensaje.id);
    if (mensaje.error) {
      pendiente.falla(new Error(mensaje.error.message));
    } else {
      pendiente.cumple(mensaje.result);
    }
  });

  const listo = new Promise((abre, rompe) => {
    socket.addEventListener('open', abre);
    socket.addEventListener('error', () => rompe(new Error('no se pudo abrir el socket CDP')));
  });

  function enviar(metodo, parametros = {}) {
    const id = siguienteId++;
    socket.send(JSON.stringify({ id, method: metodo, params: parametros }));
    return new Promise((cumple, falla) => pendientes.set(id, { cumple, falla }));
  }

  return { listo, enviar, cerrar: () => socket.close() };
}
