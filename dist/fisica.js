'use strict';

// ============================================================
//  FÍSICA: movimiento del zorro (correr, saltar, gravedad).
// ------------------------------------------------------------
//  Este archivo no tiene matemática discreta: solo mueve al zorro
//  y lee "partida.abiertas" para saber si el portal lo deja pasar.
//  Las posiciones se miden en casillas (x hacia la derecha, y hacia abajo)
//  y las velocidades en casillas por segundo.
// ============================================================

// Crea al zorro quieto en una posición. "frente" es hacia dónde mira: 1 derecha, -1 izquierda.
function crearJugador(posicion, frente) {
  return {
    ...posicion, frente, velocidadX: 0, velocidadY: 0, enSuelo: false,
    gracia: 0, saltoGuardado: 0, paso: 0,
  };
}

// La posición (x, y) es la esquina de arriba del zorro; sus pies están en y + 0.99.
const pies = 0.99;
// Un número muy pequeño para que el zorro no quede "metido" dentro del piso al aterrizar.
const margen = 0.00001;

// ¿El zorro chocaría con algo si estuviera en (x, y)?
// Revisamos 4 puntos de su cuerpo: izquierda y derecha, cabeza y pies.
function choca(partida, x, y) {
  for (const dx of [0.24, 0.76]) {
    for (const dy of [0.13, pies]) {
      const pieza = contenido(partida.nivel.mapa, Math.floor(x + dx), Math.floor(y + dy));
      if (!pieza || pieza === '#') return true; // borde del mapa o piedra
      if (pieza === 'G' && !partida.abiertas.portal) return true; // el portal cerrado es una pared
    }
  }
  return false;
}

// Devuelve al zorro al punto de inicio, mirando hacia el mismo lado.
function reaparecer(partida) {
  partida.jugador = crearJugador(partida.reaparicion, partida.jugador.frente);
}

// ¿El zorro tocó agua o espinas? Solo cuenta si sus pies ya entraron lo suficiente.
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

// Avanza el mundo un pedacito de tiempo (dt segundos) según las teclas.
// Devolverá la lista de cosas que pasaron: 'salto', 'caída', 'aterrizaje' o 'victoria'.
function avanzarFisica(partida, entrada, dt) {
  const eventos = [];
  if (partida.ganada) return eventos;
  // El reloj empieza a contar cuando el jugador se mueve por primera vez.
  if (entrada.horizontal || entrada.saltar) partida.iniciada = true;
  if (partida.iniciada) partida.tiempo += dt;

  const { jugador, nivel } = partida;
  const estabaEnSuelo = jugador.enSuelo;

  // --- Movimiento horizontal: la velocidad se acerca poco a poco a la deseada. ---
  const velocidadDeseada = entrada.horizontal * 6.1;
  const diferencia = velocidadDeseada - jugador.velocidadX;
  const aceleracion = entrada.horizontal ? 55 : 70; // frena un poco más rápido de lo que acelera
  jugador.velocidadX += Math.sign(diferencia) * Math.min(Math.abs(diferencia), aceleracion * dt);
  if (entrada.horizontal) jugador.frente = entrada.horizontal;

  // Si en la nueva posición choca, se queda quieto; si no, se mueve.
  const x = jugador.x + jugador.velocidadX * dt;
  if (choca(partida, x, jugador.y)) jugador.velocidadX = 0;
  else jugador.x = x;
  jugador.paso += Math.abs(jugador.velocidadX) * dt; // distancia recorrida, para animar las patas

  // --- Salto ---
  // Un salto pulsado poco antes de aterrizar o justo al salir del borde sigue contando.
  jugador.gracia = estabaEnSuelo ? 0.09 : Math.max(0, jugador.gracia - dt);
  jugador.saltoGuardado = entrada.saltar ? 0.1 : Math.max(0, jugador.saltoGuardado - dt);
  if (jugador.saltoGuardado > 0 && jugador.gracia > 0) {
    jugador.velocidadY = -12; // negativo = hacia arriba
    jugador.gracia = 0;
    jugador.saltoGuardado = 0;
    eventos.push('salto');
  }
  // Si suelta el botón a mitad del salto, el salto es más bajito.
  if (entrada.soltarSalto && jugador.velocidadY < -5) jugador.velocidadY = -5;

  // --- Gravedad: siempre empuja hacia abajo, con una velocidad máxima de caída. ---
  jugador.velocidadY = Math.min(19, jugador.velocidadY + 28 * dt);
  const y = jugador.y + jugador.velocidadY * dt;
  const cae = jugador.velocidadY >= 0;
  jugador.enSuelo = false;
  if (choca(partida, jugador.x, y)) {
    // Si caía, lo dejamos parado justo encima del piso; si subía, se pega con el techo.
    jugador.y = cae ? Math.floor(y + pies) - pies - margen : Math.floor(y + 0.13) + 1 - 0.13;
    jugador.velocidadY = 0;
    jugador.enSuelo = cae;
  } else {
    jugador.y = y;
  }

  // --- Peligros y portal ---
  if (tocaPeligro(partida)) {
    reaparecer(partida);
    partida.caidas++;
    eventos.push('caída');
    return eventos;
  }
  if (!estabaEnSuelo && jugador.enSuelo && partida.iniciada) eventos.push('aterrizaje');
  // Si el centro del zorro está en el portal y el portal está abierto, ganamos.
  const pieza = contenido(nivel.mapa, Math.floor(jugador.x + 0.5), Math.floor(jugador.y + 0.5));
  if (pieza === 'G' && partida.abiertas.portal) {
    partida.ganada = true;
    eventos.push('victoria');
  }
  return eventos;
}
