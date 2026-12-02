'use strict';

// ============================================================
//  NIVELES: aquí se escriben los mapas, uno por cada modo de juego.
//  Para agregar un nivel nuevo basta con agregar un objeto a "datosNiveles".
// ------------------------------------------------------------
//  Cada nivel es un mapa de casillas de 20 columnas × 12 filas:
//    - Fila 0: queda libre para el letrero del nombre.
//    - "cielo" (9 filas): lo escribimos a mano, letra por letra.
//    - Suelo (2 filas): se arma solo con las palancas y los peligros.
//
//  Piezas de la luz: ver "rayo.js". Además:
//    S inicio del zorro · G portal · a–i palancas · ~ agua · ^ espinas
//
//  Cada nivel lleva:
//    espejos:  { número: '/' o '\' } la posición inicial de cada espejo de palanca.
//    palancas: { letra: columna } dónde va cada palanca en el suelo.
//              La palanca "a" gira el espejo 1, la "b" el 2, y así.
//    peligros: { columna: '~' o '^' } agua o espinas en el suelo.
//    energia:  (solo en modo energía) cuánta energía tiene la luz.
// ============================================================

// Los tres modos: qué tema del curso usa cada uno y qué fondo se dibuja.
// "fondo" es el nombre de la imagen que está en la carpeta "arte".
const modos = {
  laser: { nombre: 'Láseres', tema: 'Grafo dirigido del rayo · BFS', fondo: 'acueducto' },
  energia: { nombre: 'Energía', tema: 'Grafos con pesos · Dijkstra', fondo: 'espinas' },
  hamilton: { nombre: 'Circuitos', tema: 'Camino de Hamilton', fondo: 'observatorio' },
};

const datosNiveles = [
  // ---------------- MODO 1 · LÁSERES ----------------
  {
    nombre: 'Primer reflejo', modo: 'laser',
    cielo: [
      '....................',
      '....................',
      '....................',
      '....................',
      '.E........1.........',
      '....................',
      '....................',
      '..........R.........',
      '....................',
    ],
    espejos: { 1: '/' }, palancas: { a: 10 }, peligros: {},
  },

  // ---------------- MODO 2 · ENERGÍA (DIJKSTRA) ----------------
  {
    nombre: 'Corto o largo', modo: 'energia', energia: 20,
    cielo: [
      '....................',
      '..../..........\\....',
      '....................',
      '....................',
      '.E..1...............',
      '....................',
      '...............R....',
      '....\\........../....',
      '....................',
    ],
    espejos: { 1: '/' }, palancas: { a: 4 }, peligros: { 9: '^', 10: '^' },
  },

  // ---------------- MODO 3 · CIRCUITOS (HAMILTON) ----------------
  {
    nombre: 'Tres receptores', modo: 'hamilton',
    cielo: [
      '....................',
      '..../...o...\\.......',
      '....................',
      '....................',
      '.E..1...o...2....R..',
      '....................',
      '....................',
      '....\\...o.../.......',
      '....................',
    ],
    espejos: { 1: '/', 2: '\\' }, palancas: { a: 8, b: 12 }, peligros: { 15: '~', 16: '~' },
  },
];

// Convertimos los datos escritos a mano en niveles listos para jugar.
const niveles = datosNiveles.map(prepararNivel);

// Arma el mapa completo de un nivel y calcula todo lo que el juego necesitará saber de él.
function prepararNivel(datos, indice) {
  const modo = modos[datos.modo];
  // Suelo: la fila 9 es donde camina el zorro y la fila 10 es el piso de piedra.
  const fila9 = Array(20).fill('.');
  const fila10 = Array(20).fill('#');
  fila9[1] = 'S'; fila9[18] = 'G'; // el zorro empieza a la izquierda y el portal está a la derecha
  for (const [letra, x] of Object.entries(datos.palancas)) fila9[x] = letra;
  // El agua va en el piso (se cae dentro); las espinas van encima del piso.
  for (const [x, tipo] of Object.entries(datos.peligros)) {
    if (tipo === '~') fila10[x] = '~'; else fila9[x] = '^';
  }
  const mapa = ['.'.repeat(20), ...datos.cielo];
  mapa.push(fila9.join(''), fila10.join(''));

  // Recorremos el mapa una vez para anotar dónde quedó cada pieza.
  const posiciones = {}, peligros = [], estrellas = [];
  mapa.forEach((fila, y) => [...fila].forEach((pieza, x) => {
    if (pieza === '^' || pieza === '~') peligros.push({ x, y, pieza });
    else if (pieza === 'o') estrellas.push({ x, y }); // receptores de paso
    else if (/^[a-zA-Z0-9]$/.test(pieza) && pieza !== 'o') posiciones[pieza] = { x, y }; // E, R, S, G, espejos y palancas
  }));
  const espejos = Object.keys(datos.espejos).sort();
  // Cada palanca gira el espejo de su mismo orden: a → 1, b → 2, ... (código de la letra menos 96).
  const palancas = {};
  for (const letra of Object.keys(datos.palancas)) palancas[letra] = String(letra.charCodeAt(0) - 96);

  // Juntamos todo en un solo objeto: este es el "nivel" que usan los demás archivos.
  const nivel = {
    ...datos, id: 'n' + (indice + 1), numero: indice + 1,
    nombreModo: modo.nombre, descripcion: modo.tema,
    fondo: 'arte/' + modo.fondo + '.webp', tema: modo.fondo,
    mapa, posiciones, peligros, espejos, palancas,
    orientacionesIniciales: datos.espejos, direccion: 'E',
    totalPaso: estrellas.length, receptoresDePaso: estrellas,
  };
  // El óptimo de cada nivel lo calcula el propio motor: Dijkstra en energía, BFS en los demás.
  // Así nadie tiene que escribir a mano cuál es la mejor solución.
  nivel.minimo = nivel.modo === 'energia' ? dijkstraEnergia(nivel) : minimoDeGiros(nivel);
  // En el modo energía se dibuja el peso de cada tramo del grafo.
  nivel.tramos = nivel.modo === 'energia' ? grafoConPesos(nivel).tramos : [];
  return nivel;
}
