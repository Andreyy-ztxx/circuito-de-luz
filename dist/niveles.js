'use strict';

// Cada carácter ocupa una casilla. # es piedra, = es puente de luz,
// ~ es agua, ^ son espinas y * es un fragmento opcional.
// S y G son la entrada y el portal. E emite el haz hacia los espejos 1–4.
// Los sensores L, P y R alimentan el elevador, el puente y el portal.
const niveles = [
  {
    id: 'acueducto',
    nombre: 'El acueducto',
    descripcion: 'Dos espejos y un elevador entre ruinas.',
    mapa: [
      '....................',
      '........*...........',
      '...L....2.....*.R...',
      '....................',
      '..........b.........',
      '.........####....G..',
      '.E......1......#####',
      '....................',
      '...*................',
      '..S...a.............',
      '#########~~~~~~~~~~~',
    ],
    elevador: { x: 5, ancho: 2, abajo: 10, arriba: 5 },
    direccionInicial: 'E',
    orientacionesIniciales: { 1: 'descendente', 2: 'descendente' },
    puntosDeControl: ['b'],
  },
  {
    id: 'espinas',
    nombre: 'La galería de espinas',
    descripcion: 'Tres reflejos sobre un lecho de espinas.',
    mapa: [
      '....................',
      '....................',
      '....3.......2...L...',
      '.............*......',
      '..........b......G..',
      '...*R...####...#####',
      '...c................',
      '######......1.....E.',
      '................*...',
      '^^^^^^^^^^^^..a..S..',
      '####################',
    ],
    elevador: { x: 13, ancho: 2, abajo: 10, arriba: 5 },
    direccionInicial: 'O',
    orientacionesIniciales: { 1: 'ascendente', 2: 'ascendente', 3: 'descendente' },
    puntosDeControl: ['b', 'c'],
  },
  {
    id: 'observatorio',
    nombre: 'El observatorio',
    descripcion: 'Cuatro espejos tejen un puente sobre el vacío.',
    mapa: [
      '....................',
      '....................',
      '..L.*.2.......3.....',
      '...b................',
      '.####...c....*...dG.',
      '.......###=======###',
      '..........P...4...R.',
      '.E....1.............',
      '...*................',
      '..S...a.............',
      '########~~~~~~~~~~~~',
    ],
    elevador: { x: 5, ancho: 2, abajo: 10, arriba: 5 },
    direccionInicial: 'E',
    orientacionesIniciales: { 1: 'descendente', 2: 'descendente', 3: 'ascendente', 4: 'ascendente' },
    puntosDeControl: ['b', 'c', 'd'],
  },
].map(prepararNivel);

function prepararNivel(nivel) {
  const posiciones = {};
  const fragmentos = [];
  const peligros = [];
  nivel.mapa.forEach((fila, y) => {
    [...fila].forEach((pieza, x) => {
      if (pieza === '*') fragmentos.push({ x, y });
      else if (pieza === '^' || pieza === '~') peligros.push({ x, y, pieza });
      else if (/^[a-zA-Z0-9]$/.test(pieza)) posiciones[pieza] = { x, y };
    });
  });
  return { ...nivel, posiciones, fragmentos, peligros, fondo: 'arte/' + nivel.id + '.webp' };
}
