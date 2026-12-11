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
//    bloques:  [columnas] (opcional) piedras a ras del suelo, sirven de escalón.
//    fondo:    (opcional) imagen propia del nivel; si no, usa la de su modo.
//    Una palanca puede ir en el suelo { a: columna } o en una plataforma { a: [columna, fila] }.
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
  // Nivel 2: dos rutas al receptor (arriba o abajo). Cualquiera de los dos espejos basta.
  {
    nombre: 'Dos caminos', modo: 'laser', fondo: '04-patio-gemelo',
    cielo: [
      '....................',
      '....../......R......',
      '....................',
      '....................',
      '.E....1.............',
      '....................',
      '....................',
      '......\\......2......',
      '....................',
    ],
    espejos: { 1: '\\', 2: '\\' }, palancas: { a: 4, b: 15 }, peligros: { 9: '^', 10: '^' },
  },
  // Nivel 3: un muro tapa el receptor. La luz lo rodea por arriba o por el hueco de abajo.
  {
    nombre: 'El rodeo', modo: 'laser', fondo: '05-cisterna',
    cielo: [
      '....................',
      '....2..........\\....',
      '..........#.........',
      '..........#.........',
      '.E..1.....#....R....',
      '..........#.........',
      '..........#.........',
      '....4..........3....',
      '..........#.........',
    ],
    espejos: { 1: '\\', 2: '\\', 3: '\\', 4: '/' },
    palancas: { a: 3, b: 5, c: 16, d: 7 }, peligros: { 13: '~', 14: '~' },
  },
  // Nivel 4: columnas de piedra cortan la luz. Dos palancas están encima de las columnas:
  // hay que subir por los escalones.
  {
    nombre: 'Columnas', modo: 'laser', fondo: '06-fundicion',
    cielo: [
      '....2.....3.....\\...',
      '.......#.....#......',
      '.E..1..#.....#......',
      '.......#.....#..R...',
      '....................',
      '....\\.....4...../...',
      '....................',
      '......##....##......',
      '......##....##......',
    ],
    espejos: { 1: '\\', 2: '\\', 3: '\\', 4: '\\' }, bloques: [5, 6, 7, 8, 11, 12, 13, 14],
    palancas: { a: 3, b: [7, 7], c: 10, d: [13, 7] }, peligros: {},
  },
  // Nivel 5: la luz serpentea por el templo; hacen falta 4 giros y dos palancas están en lo alto.
  {
    nombre: 'El templo de espejos', modo: 'laser', fondo: '07-faros',
    cielo: [
      '.....##########.....',
      '...2.....3..........',
      '....................',
      '....................',
      '......5..4.....R....',
      '....................',
      '.E.1.......##.......',
      '.......##...........',
      '......\\......../....',
    ],
    espejos: { 1: '\\', 2: '\\', 3: '/', 4: '/', 5: '\\' }, bloques: [5],
    palancas: { a: 2, b: [12, 6], c: [7, 7], d: 17, e: 4 }, peligros: { 14: '~', 15: '~' },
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
  // Nivel 2: tres rutas llegan al receptor; la más corta pide girar el espejo de arriba.
  {
    nombre: 'Tres rutas', modo: 'energia', energia: 22, fondo: '08-molino',
    cielo: [
      '....................',
      '....2.........\\.....',
      '....................',
      '....................',
      '.E..1.........R.\\...',
      '........./....../...',
      '....\\....3..........',
      '....................',
      '.........\\..../.....',
    ],
    espejos: { 1: '/', 2: '\\', 3: '/' }, palancas: { a: 3, b: 6, c: 10 }, peligros: { 12: '^', 13: '^' },
  },
  // Nivel 3: la luz pasa por encima o por debajo del puente. La ruta que ahorra energía pide más giros.
  {
    nombre: 'El puente', modo: 'energia', energia: 24, fondo: '09-mina',
    cielo: [
      '....................',
      '....2........\\......',
      '.............3.R....',
      '....................',
      '......######........',
      '....................',
      '.E..1...............',
      '....................',
      '....\\......../......',
    ],
    espejos: { 1: '\\', 2: '\\', 3: '\\' }, bloques: [9, 10],
    palancas: { a: 3, b: 5, c: 15 }, peligros: { 7: '~', 8: '~', 11: '~', 12: '~' },
  },
  // Nivel 4: tres carriles separados por dos puentes. Hay rutas que llegan, pero gastan más de lo que hay.
  {
    nombre: 'Dos puentes', modo: 'energia', energia: 31, fondo: '10-dinamos',
    cielo: [
      '....................',
      '....2.........\\.....',
      '....................',
      '......#######.......',
      '....................',
      '.E..1.........4.R...',
      '....................',
      '......#######.\\..\\..',
      '....3............/..',
    ],
    espejos: { 1: '\\', 2: '\\', 3: '/', 4: '/' },
    palancas: { a: 2, b: 5, c: 9, d: 13 }, peligros: { 4: '~', 15: '~', 16: '~' },
  },
  // Nivel 5: tres puentes y seis espejos. La ruta barata pide girar dos espejos; hay otra
  // que llega con la energía justa (33 de 33).
  {
    nombre: 'Tres puentes', modo: 'energia', energia: 33, fondo: '11-presa',
    cielo: [
      '../2.....3..........',
      '.........\\....\\.....',
      '....................',
      '......###.###.......',
      '....................',
      '.E.1.........54.R...',
      '....................',
      '......#######.......',
      '..\\..........6/.##..',
    ],
    espejos: { 1: '/', 2: '/', 3: '/', 4: '/', 5: '/', 6: '\\' },
    palancas: { a: 2, b: 6, c: 9, d: 11, e: [17, 8], f: 3 },
    peligros: { 4: '~', 15: '~' },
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
  // Nivel 2: un atajo lleva la luz al receptor final sin pasar por todos; hay que desviarla.
  {
    nombre: 'El desvío', modo: 'hamilton', fondo: '12-claustro',
    cielo: [
      '....................',
      '......3.........\\...',
      '....................',
      '....................',
      '.E.o..1.........R...',
      '....................',
      '......o.........o...',
      '....................',
      '......2....o..../...',
    ],
    espejos: { 1: '/', 2: '/', 3: '/' }, palancas: { a: 4, b: 7, c: 12 }, peligros: {},
  },
  // Nivel 3: la luz da dos vueltas, una en cada espejo. Dos espejos no sirven para nada.
  {
    nombre: 'Doble vuelta', modo: 'hamilton', fondo: '13-invernadero',
    cielo: [
      '............/....\\..',
      '..../.......2.o.\\...',
      '................o...',
      '..........3.........',
      '............\\.o./R..',
      '.E..1.o.\\...........',
      '....................',
      '........o.4.........',
      '....\\.o./...........',
    ],
    espejos: { 1: '/', 2: '/', 3: '/', 4: '\\' }, palancas: { a: 3, b: 13, c: 10, d: 7 }, peligros: {},
  },
  // Nivel 4: los cuatro espejos hay que girarlos; cada uno mal puesto corta el camino.
  // Agua de tres casillas y dos palancas en plataformas escalonadas.
  {
    nombre: 'El atajo', modo: 'hamilton', fondo: '14-archivo',
    cielo: [
      '............/....4..',
      '....3.......2.o.\\...',
      '................oo..',
      '....................',
      '............\\.o./R..',
      '.E..1.o.\\...........',
      '...............##...',
      '........o....####...',
      '....\\.o./...........',
    ],
    espejos: { 1: '/', 2: '/', 3: '\\', 4: '/' },
    bloques: [12],
    palancas: { a: 5, b: [16, 6], c: 3, d: [13, 7] }, peligros: { 8: '~', 9: '~', 10: '~' },
  },
  // Nivel 5: la luz se cruza consigo misma dos veces. Solo 1 de las 16 posiciones funciona.
  // Hay agua ancha, espinas y dos palancas en lo alto.
  {
    nombre: 'El circuito final', modo: 'hamilton', fondo: '15-santuario',
    cielo: [
      '....................',
      '.E.o..1.............',
      '.../.....o..\\...R...',
      '......o.............',
      '....................',
      '...o........o...o...',
      '...............#....',
      '......2..o..3###....',
      '...\\............4...',
    ],
    espejos: { 1: '/', 2: '/', 3: '\\', 4: '\\' },
    bloques: [12],
    palancas: { a: [15, 6], b: 2, c: [13, 7], d: 17 }, peligros: { 3: '~', 4: '~', 5: '~', 9: '^', 10: '^' },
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
  // Bloques de piedra a ras del suelo: escalones para subir a las columnas.
  for (const x of datos.bloques ?? []) fila9[x] = '#';
  // El agua va en el piso (se cae dentro); las espinas van encima del piso.
  for (const [x, tipo] of Object.entries(datos.peligros)) {
    if (tipo === '~') fila10[x] = '~'; else fila9[x] = '^';
  }
  const mapa = ['.'.repeat(20), ...datos.cielo, fila9.join(''), fila10.join('')].map(fila => [...fila]);
  // Una palanca puede ir en el suelo (solo la columna) o encima de una plataforma ([columna, fila]).
  for (const [letra, lugar] of Object.entries(datos.palancas)) {
    const [x, y] = Array.isArray(lugar) ? lugar : [lugar, 10];
    mapa[y][x] = letra;
  }
  mapa.forEach((fila, y) => { mapa[y] = fila.join(''); });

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
  // Número del modo (1, 2 o 3) y número del nivel dentro de su modo (1 a 5).
  const numeroModo = Object.keys(modos).indexOf(datos.modo) + 1;
  const numeroEnModo = datosNiveles.slice(0, indice).filter(otro => otro.modo === datos.modo).length + 1;
  const nivel = {
    ...datos, id: 'n' + (indice + 1), numero: indice + 1, numeroModo, numeroEnModo,
    nombreModo: modo.nombre, descripcion: modo.tema,
    // Cada nivel puede traer su propio fondo; si no, usa el del modo. Los colores de la piedra son los del modo.
    fondo: 'arte/' + (datos.fondo ?? modo.fondo) + '.webp', tema: modo.fondo,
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
