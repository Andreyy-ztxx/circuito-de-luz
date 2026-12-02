'use strict';

// ============================================================
//  RAYO (CORE): es el motor del juego, sin esta lógica el juego no puede funcionar.
// ------------------------------------------------------------
//  La luz es un camino en un GRAFO DIRIGIDO:
//    Vértice = (casilla x, casilla y, dirección en que va la luz).
//              Cada casilla tiene 4 vértices (N, E, S, O).
//    Arista  = el siguiente paso de la luz. De cada vértice sale
//              a lo sumo una arista.
//  Todo lo demás (Dijkstra, Hamilton, giros mínimos) se calcula
//  sobre este mismo grafo y las reglas están escritas dentro de "reglas.js".
//
//  Piezas del mapa que tocan la luz:
//    - #  Piedra: la luz choca y se detiene.
//    - E  Emisor: generador de la luz, punto inicial.
//    - R  Receptor (abre el portal): destino final donde la luz abrirá la puerta.
//    - Espejos ( / \ fijos, o 1–9 con palanca): son funciones biyectivas
//      matemáticamente y lo que harán es cambiar el curso de la luz en base a su posición.
//    - o  Receptor de paso: se enciende y la luz sigue de largo.
//
//  Cada casilla que recorre la luz gasta 1 de energía, así que el
//  peso de un tramo es su distancia en casillas.
// ============================================================

// Dejamos por escrito qué pasará en las casillas que NO son espejos: la luz sigue derecho.
// El primer término es lo que sumaremos en "x" y el segundo lo que sumaremos en "y".
// (En la pantalla "y" crece hacia abajo, por eso el Norte resta 1).
const desplazamientos = { N: [0, -1], E: [1, 0], S: [0, 1], O: [-1, 0] };

// Diccionario con el lugar hacia donde irá la luz en base a la posición del espejo.
// Ejemplo: si la luz va hacia el Este (E) y choca con "/", sale hacia el Norte (N).
// Cada espejo es su propia inversa: si lo aplicamos dos veces volvemos al inicio, f(f(x)) = x.
const reflejos = {
  '/': { N: 'E', E: 'N', S: 'O', O: 'S' },
  '\\': { N: 'O', E: 'S', S: 'E', O: 'N' },
};

// Energía que gasta la luz al entrar a cada casilla.
const COSTO_POR_CASILLA = 1;

// Dirá qué hay en un punto específico del mapa (undefined si está fuera del mapa).
function contenido(mapa, x, y) {
  return mapa[y]?.[x];
}

// ¿Qué espejo hay en esta pieza? (null si no hay)
// Los espejos fijos ya traen su forma; los de palanca la buscamos en "orientaciones".
function espejoEn(pieza, orientaciones) {
  if (pieza === '/' || pieza === '\\') return pieza;
  return orientaciones[pieza] ?? null;
}

// La arista que sale de un vértice: hacia dónde sale la luz de esa casilla.
function direccionDeSalida(mapa, orientaciones, vertice) {
  const espejo = espejoEn(contenido(mapa, vertice.x, vertice.y), orientaciones);
  // En caso de no tener espejo seguirá en la misma dirección; en caso de sí tenerlo,
  // buscaremos en "reflejos" hacia dónde irá ahora.
  return espejo ? reflejos[espejo][vertice.direccion] : vertice.direccion;
}

// Vecino en el grafo: el vértice al que llega la luz (null si choca).
function siguienteVertice(mapa, direccion, vertice) {
  const [dx, dy] = desplazamientos[direccion];
  const x = vertice.x + dx, y = vertice.y + dy;
  // Obtiene la pieza del mapa en la nueva posición (x, y) después de haber sumado lo que sacamos de "desplazamientos".
  const pieza = contenido(mapa, x, y);
  // Si se sale del mapa o hay piedra, no hay vecino: la luz choca.
  if (!pieza || pieza === '#') return null;
  return { x, y, direccion };
}

// Recorre el camino de la luz desde el emisor, paso a paso.
// Devolverá: el camino (vértices visitados), los receptores de paso encendidos,
// la energía gastada y cómo terminó: 'receptor', 'choque', 'ciclo',
// 'sin energía' o 'repite' (pasó dos veces por el mismo receptor de paso).
function seguirRayo(nivel, orientaciones) {
  const visitados = new Set();
  const camino = [];
  const pasos = [];
  let gasto = 0;
  // La luz arranca en el emisor, mirando hacia la dirección del nivel.
  let vertice = { ...nivel.posiciones.E, direccion: nivel.direccion };
  while (true) {
    // Si volvemos a un vértice que ya visitamos, la luz quedó dando vueltas: es un ciclo.
    const clave = vertice.x + ',' + vertice.y + ',' + vertice.direccion;
    if (visitados.has(clave)) return { camino, pasos, gasto, final: 'ciclo' };
    visitados.add(clave);
    camino.push(vertice);
    const pieza = contenido(nivel.mapa, vertice.x, vertice.y);
    // Llegamos al receptor final: aquí termina el recorrido.
    if (pieza === 'R') return { camino, pasos, gasto, final: 'receptor' };
    // Receptor de paso: lo anotamos; si ya estaba anotado, la luz lo repitió.
    if (pieza === 'o') {
      const id = vertice.x + ',' + vertice.y;
      if (pasos.includes(id)) return { camino, pasos, gasto, final: 'repite' };
      pasos.push(id);
    }
    // Buscamos hacia dónde sale la luz y cuál es la siguiente casilla.
    const direccion = direccionDeSalida(nivel.mapa, orientaciones, vertice);
    const siguiente = siguienteVertice(nivel.mapa, direccion, vertice);
    if (!siguiente) return { camino, pasos, gasto, final: 'choque', salida: direccion };
    // Solo los niveles de energía tienen un límite; si el paso no alcanza, la luz se corta.
    if (nivel.energia !== undefined && gasto + COSTO_POR_CASILLA > nivel.energia) {
      return { camino, pasos, gasto, final: 'sin energía', salida: direccion };
    }
    gasto += COSTO_POR_CASILLA;
    vertice = siguiente;
  }
}
