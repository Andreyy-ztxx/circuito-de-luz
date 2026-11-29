'use strict';

const desplazamientos = { N: [0, -1], E: [1, 0], S: [0, 1], O: [-1, 0] };
const reflejos = {
  ascendente: { N: 'E', E: 'N', S: 'O', O: 'S' },
  descendente: { N: 'O', E: 'S', S: 'E', O: 'N' },
};
const palancas = { a: '1', b: '2', c: '3', d: '4' };
const sensores = new Set(['L', 'P', 'R']);

function contenido(mapa, x, y) {
  return mapa[y]?.[x];
}

// Un vértice del grafo es (x, y, dirección de entrada).
function direccionDeSalida(mapa, orientaciones, vertice) {
  const espejo = orientaciones[contenido(mapa, vertice.x, vertice.y)];
  return espejo ? reflejos[espejo][vertice.direccion] : vertice.direccion;
}

function siguienteVertice(mapa, orientaciones, vertice) {
  if (sensores.has(contenido(mapa, vertice.x, vertice.y))) return null;
  const direccion = direccionDeSalida(mapa, orientaciones, vertice);
  const [dx, dy] = desplazamientos[direccion];
  const x = vertice.x + dx;
  const y = vertice.y + dy;
  const pieza = contenido(mapa, x, y);
  if (!pieza || pieza === '#') return null;
  return { x, y, direccion };
}

function seguirRayo(mapa, orientaciones, inicial) {
  const visitados = new Set();
  const camino = [];
  let vertice = inicial;
  while (vertice) {
    const clave = [vertice.x, vertice.y, vertice.direccion].join(',');
    if (visitados.has(clave)) return { camino, final: 'ciclo', repetido: vertice };
    camino.push(vertice);
    visitados.add(clave);
    const pieza = contenido(mapa, vertice.x, vertice.y);
    if (sensores.has(pieza)) return { camino, final: 'receptor', sensor: pieza };
    vertice = siguienteVertice(mapa, orientaciones, vertice);
  }
  return { camino, final: 'límite' };
}

function calcularCircuito(nivel, orientaciones) {
  return seguirRayo(nivel.mapa, orientaciones, { ...nivel.posiciones.E, direccion: nivel.direccionInicial });
}

function crearJugador(posicion, frente) {
  return {
    ...posicion, frente, velocidadX: 0, velocidadY: 0, enSuelo: false,
    gracia: 0, saltoGuardado: 0, paso: 0,
  };
}

function iniciarPartida(nivel) {
  const orientaciones = { ...nivel.orientacionesIniciales };
  return {
    nivel, orientaciones, jugador: crearJugador(nivel.posiciones.S, nivel.direccionInicial === 'E' ? 1 : -1),
    circuito: calcularCircuito(nivel, orientaciones),
    elevador: { ...nivel.elevador, y: nivel.elevador.abajo },
    reaparicion: nivel.posiciones.S, fragmentos: new Set(), caidas: 0,
    tiempo: 0, iniciada: false, ganada: false,
  };
}

function palancaCercana(partida) {
  let cercana = null;
  let distanciaMinima = 1.16;
  for (const simbolo of Object.keys(palancas)) {
    const posicion = partida.nivel.posiciones[simbolo];
    if (!posicion) continue;
    const distancia = Math.hypot(partida.jugador.x - posicion.x, partida.jugador.y - posicion.y);
    if (distancia < distanciaMinima) {
      distanciaMinima = distancia;
      cercana = simbolo;
    }
  }
  return cercana;
}

function accionarPalanca(partida) {
  const palanca = palancaCercana(partida);
  if (!palanca || partida.ganada) return null;
  const espejo = palancas[palanca];
  partida.iniciada = true;
  partida.orientaciones[espejo] = partida.orientaciones[espejo] === 'ascendente' ? 'descendente' : 'ascendente';
  partida.circuito = calcularCircuito(partida.nivel, partida.orientaciones);
  if (partida.nivel.puntosDeControl.includes(palanca)) {
    partida.reaparicion = partida.nivel.posiciones[palanca];
  }
  return espejo;
}

// La posición (x, y) se mide en casillas. Los pies están en y + 0.99.
const pies = 0.99;
const margen = 0.00001;

function choca(partida, x, y) {
  for (const dx of [0.24, 0.76]) {
    for (const dy of [0.13, pies]) {
      const pieza = contenido(partida.nivel.mapa, Math.floor(x + dx), Math.floor(y + dy));
      if (!pieza || pieza === '#') return true;
      if (pieza === '=' && partida.circuito.sensor === 'P') return true;
      if (pieza === 'G' && partida.circuito.sensor !== 'R') return true;
    }
  }
  return false;
}

function sobreElevador(x, elevador) {
  return x + 0.76 > elevador.x && x + 0.24 < elevador.x + elevador.ancho;
}

function moverElevador(partida, dt) {
  const { jugador, elevador } = partida;
  const destino = partida.circuito.sensor === 'L' ? elevador.arriba : elevador.abajo;
  const distancia = destino - elevador.y;
  const alturaPrevia = elevador.y;
  elevador.y += Math.sign(distancia) * Math.min(Math.abs(distancia), 2 * dt);

  if (!sobreElevador(jugador.x, elevador) || jugador.velocidadY < 0) return;
  const alturaPies = jugador.y + pies;
  const estabaEncima = jugador.enSuelo && Math.abs(alturaPies - alturaPrevia) < 0.001;
  const recogido = alturaPies <= alturaPrevia + margen && alturaPies >= elevador.y - margen;
  if (estabaEncima || recogido) {
    jugador.y = elevador.y - pies - margen;
    jugador.enSuelo = true;
    jugador.velocidadY = 0;
  }
}

function reaparecer(partida) {
  partida.jugador = crearJugador(partida.reaparicion, partida.jugador.frente);
}

function tocaPeligro(partida) {
  const { jugador, nivel } = partida;
  const altura = jugador.y + pies;
  const fila = Math.floor(altura);
  for (const dx of [0.24, 0.76]) {
    const pieza = contenido(nivel.mapa, Math.floor(jugador.x + dx), fila);
    if (pieza === '~' && altura - fila >= 0.4) return true;
    if (pieza === '^' && altura - fila >= 0.65) return true;
  }
  return false;
}

function avanzarFisica(partida, entrada, dt) {
  const eventos = [];
  if (partida.ganada) return eventos;
  if (entrada.horizontal || entrada.saltar) partida.iniciada = true;
  if (partida.iniciada) partida.tiempo += dt;

  moverElevador(partida, dt);
  const { jugador, elevador, nivel } = partida;
  const estabaEnSuelo = jugador.enSuelo;
  const velocidadDeseada = entrada.horizontal * 6.1;
  const diferencia = velocidadDeseada - jugador.velocidadX;
  const aceleracion = entrada.horizontal ? 55 : 70;
  jugador.velocidadX += Math.sign(diferencia) * Math.min(Math.abs(diferencia), aceleracion * dt);
  if (entrada.horizontal) jugador.frente = entrada.horizontal;

  const x = jugador.x + jugador.velocidadX * dt;
  if (choca(partida, x, jugador.y)) jugador.velocidadX = 0;
  else jugador.x = x;
  jugador.paso += Math.abs(jugador.velocidadX) * dt;

  // Un salto pulsado poco antes de aterrizar o justo al salir del borde sigue contando.
  jugador.gracia = estabaEnSuelo ? 0.09 : Math.max(0, jugador.gracia - dt);
  jugador.saltoGuardado = entrada.saltar ? 0.1 : Math.max(0, jugador.saltoGuardado - dt);
  if (jugador.saltoGuardado > 0 && jugador.gracia > 0) {
    jugador.velocidadY = -12;
    jugador.gracia = 0;
    jugador.saltoGuardado = 0;
    eventos.push('salto');
  }
  if (entrada.soltarSalto && jugador.velocidadY < -5) jugador.velocidadY = -5;
  jugador.velocidadY = Math.min(19, jugador.velocidadY + 28 * dt);
  const y = jugador.y + jugador.velocidadY * dt;
  const cae = jugador.velocidadY >= 0;
  const aterrizaEnElevador = cae && sobreElevador(jugador.x, elevador) &&
    jugador.y + pies <= elevador.y + 2 * margen && y + pies >= elevador.y;
  jugador.enSuelo = false;
  if (aterrizaEnElevador) {
    jugador.y = elevador.y - pies - margen;
    jugador.velocidadY = 0;
    jugador.enSuelo = true;
  } else if (choca(partida, jugador.x, y)) {
    jugador.y = cae ? Math.floor(y + pies) - pies - margen : Math.floor(y + 0.13) + 1 - 0.13;
    jugador.velocidadY = 0;
    jugador.enSuelo = cae;
  } else {
    jugador.y = y;
  }

  if (tocaPeligro(partida)) {
    reaparecer(partida);
    partida.caidas++;
    eventos.push('caída');
    return eventos;
  }
  if (!estabaEnSuelo && jugador.enSuelo && partida.iniciada) eventos.push('aterrizaje');
  nivel.fragmentos.forEach((fragmento, indice) => {
    if (partida.fragmentos.has(indice)) return;
    if (Math.abs(jugador.x - fragmento.x) < 0.64 && Math.abs(jugador.y - fragmento.y) < 0.79) {
      partida.fragmentos.add(indice);
      eventos.push('fragmento');
    }
  });
  const pieza = contenido(nivel.mapa, Math.floor(jugador.x + 0.5), Math.floor(jugador.y + 0.5));
  if (pieza === 'G' && partida.circuito.sensor === 'R') {
    partida.ganada = true;
    eventos.push('victoria');
  }
  return eventos;
}
