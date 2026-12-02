'use strict';

// ============================================================
//  REGLAS: aquí está la matemática discreta de cada modo.
//  Todo se calcula sobre el grafo de la luz que arma "rayo.js".
// ------------------------------------------------------------
//  Modo 1 · Láseres:    la luz debe llegar al receptor.
//                       El mínimo de giros de espejo lo calcula BFS
//                       en el grafo de configuraciones de espejos.
//  Modo 2 · Energía:    el mapa es un GRAFO CON PESOS. Los vértices
//                       son el emisor, los espejos y el receptor; cada
//                       tramo recto entre dos de ellos es una arista y
//                       su peso es lo que cuesta recorrerlo (1 por casilla).
//                       La ruta más barata la calcula DIJKSTRA.
//  Modo 3 · Circuitos:  la luz debe pasar por todos los receptores de
//                       paso, sin repetir ninguno, antes de llegar al
//                       receptor final: un CAMINO DE HAMILTON.
// ============================================================

// ¿El recorrido de la luz gana el nivel?
function gana(nivel, recorrido) {
  // Si la luz no llegó al receptor final, no hay nada que revisar.
  if (recorrido.final !== 'receptor') return false;
  // En Hamilton además tienen que estar encendidos TODOS los receptores de paso.
  if (nivel.modo === 'hamilton') return recorrido.pasos.length === nivel.totalPaso;
  // En láser y energía basta con llegar (si la energía no alcanzaba, el rayo ya se cortó antes).
  return true;
}

// ------------------------------------------------------------
//  Configuraciones de espejos: con k espejos de palanca hay 2^k
//  configuraciones posibles (regla del producto: cada espejo tiene 2 opciones).
//  Guardamos una configuración como un número binario: el bit i nos dice
//  si el espejo i está girado (1) o en su posición inicial (0).
// ------------------------------------------------------------
function aOrientaciones(nivel, mascara) {
  const orientaciones = {};
  nivel.espejos.forEach((id, i) => {
    const inicial = nivel.orientacionesIniciales[id];
    const otra = inicial === '/' ? '\\' : '/';
    // Leemos el bit i de la máscara: si vale 1, el espejo está girado.
    orientaciones[id] = (mascara >> i) & 1 ? otra : inicial;
  });
  return orientaciones;
}

// BFS en el grafo de configuraciones (un hipercubo): dos configuraciones son
// vecinas si difieren en un solo espejo, o sea, en un giro de espejo.
// Devolverá cuántos giros hacen falta, como mínimo, para ganar.
function minimoDeGiros(nivel) {
  const total = 1 << nivel.espejos.length; // 2^k configuraciones
  const distancia = new Array(total).fill(-1); // -1 = todavía no la visitamos
  const cola = [0]; // empezamos en la configuración inicial (todos los bits en 0)
  distancia[0] = 0;
  while (cola.length) {
    const actual = cola.shift();
    // Como BFS recorre por niveles, la primera configuración que gana es la más cercana.
    if (gana(nivel, seguirRayo(nivel, aOrientaciones(nivel, actual)))) return distancia[actual];
    for (let i = 0; i < nivel.espejos.length; i++) {
      // Girar el espejo i es cambiar su bit: lo hacemos con XOR (^).
      const vecina = actual ^ (1 << i);
      if (distancia[vecina] === -1) {
        distancia[vecina] = distancia[actual] + 1;
        cola.push(vecina);
      }
    }
  }
  return null; // ninguna configuración gana: el nivel no tiene solución
}

// ------------------------------------------------------------
//  GRAFO CON PESOS del modo energía
// ------------------------------------------------------------

// Piezas donde la luz puede cambiar de rumbo o terminar: estas serán los vértices.
function esNodo(nivel, pieza) {
  return pieza === 'E' || pieza === 'R' || pieza === 'o' || pieza === '/' || pieza === '\\'
    || nivel.espejos.includes(pieza);
}

// Por dónde puede salir la luz de un vértice, según por dónde entró.
// Un espejo de palanca tiene DOS salidas: una por cada posición del espejo.
function salidasPosibles(nivel, pieza, direccion) {
  if (pieza === 'R') return []; // en el receptor final la luz se queda
  if (nivel.espejos.includes(pieza)) return [reflejos['/'][direccion], reflejos['\\'][direccion]];
  if (pieza === '/' || pieza === '\\') return [reflejos[pieza][direccion]];
  return [direccion]; // emisor y receptor de paso: la luz sigue derecho
}

// Claves en texto para poder guardar vértices y tramos en un Map o un Set.
// Un vértice es casilla + dirección ("4,5,N"); un tramo es el par de casillas que une ("1,5|4,5").
const claveVertice = v => v.x + ',' + v.y + ',' + v.direccion;
const claveTramo = (a, b) => [a.x + ',' + a.y, b.x + ',' + b.y].sort().join('|');

// Arma el grafo con pesos recorriendo en línea recta desde cada vértice.
// Devolverá:
//   vecinos: para cada vértice (casilla + dirección de llegada), sus aristas y pesos.
//   tramos:  la lista de aristas sin repetir, para dibujar su peso en el mapa.
function grafoConPesos(nivel) {
  const inicio = { ...nivel.posiciones.E, direccion: nivel.direccion };
  const vecinos = new Map();
  const tramos = new Map();
  const pendientes = [inicio];
  const vistos = new Set([claveVertice(inicio)]);
  while (pendientes.length) {
    const actual = pendientes.pop();
    const aristas = [];
    for (const direccion of salidasPosibles(nivel, contenido(nivel.mapa, actual.x, actual.y), actual.direccion)) {
      // Avanzamos casilla por casilla hasta el siguiente vértice, sumando el costo.
      let paso = { x: actual.x, y: actual.y }, peso = 0;
      while (paso) {
        paso = siguienteVertice(nivel.mapa, direccion, paso);
        if (!paso) break;
        peso += COSTO_POR_CASILLA;
        if (esNodo(nivel, contenido(nivel.mapa, paso.x, paso.y))) break;
      }
      if (!paso) continue; // chocó con piedra: por ahí no hay arista
      aristas.push({ hasta: paso, peso });
      tramos.set(claveTramo(actual, paso), { clave: claveTramo(actual, paso), desde: actual, hasta: paso, peso });
      // Si es un vértice nuevo, lo dejamos pendiente para explorar sus salidas después.
      if (!vistos.has(claveVertice(paso))) {
        vistos.add(claveVertice(paso));
        pendientes.push(paso);
      }
    }
    vecinos.set(claveVertice(actual), aristas);
  }
  return { inicio, vecinos, tramos: [...tramos.values()] };
}

// DIJKSTRA sobre el grafo con pesos: la ruta que gasta menos energía
// desde el emisor hasta el receptor, entre todas las posiciones de los espejos.
function dijkstraEnergia(nivel) {
  const { inicio, vecinos } = grafoConPesos(nivel);
  const distancia = new Map([[claveVertice(inicio), 0]]); // energía mínima conocida para llegar a cada vértice
  const pendientes = [inicio];
  const hecho = new Set(); // vértices cuya distancia ya es definitiva
  while (pendientes.length) {
    // Tomamos el vértice pendiente más cercano al emisor.
    pendientes.sort((a, b) => distancia.get(claveVertice(a)) - distancia.get(claveVertice(b)));
    const actual = pendientes.shift();
    const k = claveVertice(actual);
    if (hecho.has(k)) continue;
    hecho.add(k);
    // El primer receptor que sale de la lista ya tiene la menor energía posible.
    if (contenido(nivel.mapa, actual.x, actual.y) === 'R') return distancia.get(k);
    for (const { hasta, peso } of vecinos.get(k) || []) {
      // Si por este camino llegamos al vecino gastando menos, actualizamos su distancia.
      const nueva = distancia.get(k) + peso;
      const kv = claveVertice(hasta);
      if (!distancia.has(kv) || nueva < distancia.get(kv)) {
        distancia.set(kv, nueva);
        pendientes.push(hasta);
      }
    }
  }
  return null; // la luz nunca puede llegar al receptor
}

// Qué aristas del grafo con pesos está usando la luz ahora mismo (para resaltarlas).
function tramosUsados(nivel, camino) {
  const usados = new Set();
  let previo = null;
  for (const v of camino) {
    // Solo nos importan las casillas que son vértices; las de en medio son parte del tramo.
    if (!esNodo(nivel, contenido(nivel.mapa, v.x, v.y))) continue;
    if (previo && (previo.x !== v.x || previo.y !== v.y)) usados.add(claveTramo(previo, v));
    previo = v;
  }
  return usados;
}

// Cristales de calificación al ganar: 3 si igualaste el óptimo que calculó el algoritmo.
function calificar(nivel, partida) {
  if (nivel.modo === 'energia') {
    const extra = partida.recorrido.gasto - nivel.minimo; // energía de más que gastaste
    return extra <= 0 ? 3 : extra <= 4 ? 2 : 1;
  }
  const extra = partida.giros - nivel.minimo; // giros de más que hiciste
  return extra <= 0 ? 3 : extra <= 2 ? 2 : 1;
}
