// Runtime.evaluate como capability del cliente CDP: ejecutar JavaScript adentro
// de la pagina. Es una sola primitiva y alcanza para todo lo que el runtime de
// la pagina alcance — DOM, Shadow DOM, localStorage, funciones globales, estado
// de la aplicacion si la aplicacion lo expone. Este modulo NO sabe nada de eso:
// solo ejecuta la expresion que le dan y devuelve lo que CDP responde. Quien
// llama decide que JavaScript correr. Ver docs/adr/0006.
//
// Dos formas:
//   evaluateRaw    -> la respuesta CDP tal cual ({ result, exceptionDetails })
//   evaluateValue  -> el valor JavaScript, o un error si la pagina tiro

// Wrapper fino sobre Runtime.evaluate. No fuerza returnByValue: con false, CDP
// devuelve un objeto remoto (objectId, className, description) en vez de un
// valor serializado, y eso es lo que hace falta para inspeccionar handles.
export function evaluateRaw(cdp, expression, options = {}) {
  return cdp.enviar('Runtime.evaluate', { expression, ...options });
}

// El caso normal: la expresion, esperando la promesa si devuelve una, y el
// valor serializado. `returnByValue` va fijo en true porque esta forma promete
// un valor; para un handle, usar evaluateRaw. `awaitPromise` si se puede apagar.
export async function evaluateValue(cdp, expression, options = {}) {
  let respuesta;
  try {
    respuesta = await evaluateRaw(cdp, expression, {
      awaitPromise: true,
      ...options,
      returnByValue: true,
    });
  } catch (error) {
    // Medido: un Symbol no llega como resultado sino como error del protocolo,
    // "Object couldn't be returned by value". Se relanza con la salida.
    if (/returned by value/.test(error.message)) {
      throw new Error(`${error.message} — la expresion da algo que JSON no representa; usa evaluateRaw para recibir el objeto remoto`);
    }
    throw error;
  }
  if (respuesta.exceptionDetails) {
    throw new ExcepcionDePagina(respuesta.exceptionDetails);
  }
  return valorDe(respuesta.result);
}

// Un RemoteObject de CDP trae el valor en `value`, salvo cuando JSON no puede
// representarlo: NaN, Infinity, -Infinity, -0 y los BigInt llegan como texto
// en `unserializableValue`. Un `undefined` no trae ninguno de los dos.
// Ojo, medido: una funcion o un nodo del DOM SI traen `value`, y es `{}`.
function valorDe(result) {
  if (Object.hasOwn(result, 'value')) {
    return result.value;
  }
  if (result.unserializableValue !== undefined) {
    return deUnserializable(result.unserializableValue);
  }
  if (result.type === 'undefined') {
    return undefined;
  }
  // Forma no observada en las pruebas: un resultado sin valor, sin
  // unserializableValue y que no es undefined. Devolver undefined lo
  // disfrazaria de "la expresion no dio nada", asi que se avisa.
  throw new Error(
    `Runtime.evaluate devolvio un ${result.type}${result.subtype ? '/' + result.subtype : ''} `
    + `sin valor (${result.description || result.className || 'sin descripcion'}); `
    + 'usa evaluateRaw para ver la respuesta completa',
  );
}

function deUnserializable(texto) {
  if (texto === 'NaN') {
    return NaN;
  }
  if (texto === 'Infinity') {
    return Infinity;
  }
  if (texto === '-Infinity') {
    return -Infinity;
  }
  if (texto === '-0') {
    return -0;
  }
  if (/^-?\d+n$/.test(texto)) {
    return BigInt(texto.slice(0, -1));
  }
  throw new Error(`Runtime.evaluate devolvio un unserializableValue desconocido: ${texto}`);
}

// La excepcion que tiro la pagina, con lo que CDP sabe de ella. `text` es el
// resumen de CDP ("Uncaught"), `description` es el mensaje con el stack tal
// como lo imprimiria la consola, y `stack` son los frames estructurados.
export class ExcepcionDePagina extends Error {
  constructor(detalles) {
    const descripcion = detalles.exception && detalles.exception.description;
    super(`la pagina tiro: ${descripcion || detalles.text}`);
    this.name = 'ExcepcionDePagina';
    this.text = detalles.text;
    this.description = descripcion || '';
    this.stack = descripcion || this.stack;
    this.lineNumber = detalles.lineNumber;
    this.columnNumber = detalles.columnNumber;
    this.stackTrace = detalles.stackTrace || null;
  }
}
