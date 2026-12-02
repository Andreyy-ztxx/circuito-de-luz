'use strict';

// ============================================================
//  PARTIDA: une la luz con las reglas.
// ------------------------------------------------------------
//  Una "partida" guarda todo lo que cambia mientras jugamos un nivel:
//  la posición de los espejos, el zorro, los giros hechos y el tiempo.
//
//  Cada vez que el zorro gira un espejo con una palanca:
//    1. el espejo de esa palanca cambia de función (/ ↔ \),
//    2. "rayo.js" sigue la luz por el grafo de casillas,
//    3. "reglas.js" dice si ese recorrido abre el portal.
//  "fisica.js" solo lee si el portal quedó abierto.
// ============================================================

// Volvemos a seguir la luz y revisamos si el portal queda abierto.
function recalcular(partida) {
  partida.recorrido = seguirRayo(partida.nivel, partida.orientaciones);
  partida.abiertas = { portal: gana(partida.nivel, partida.recorrido) };
}

// Crea una partida nueva desde el inicio del nivel.
function iniciarPartida(nivel) {
  const partida = {
    nivel,
    orientaciones: { ...nivel.orientacionesIniciales }, // copia: así el nivel original no cambia
    jugador: crearJugador(nivel.posiciones.S, 1), // el zorro arranca mirando a la derecha
    reaparicion: nivel.posiciones.S, caidas: 0,
    giros: 0, tiempo: 0, iniciada: false, ganada: false,
  };
  recalcular(partida);
  return partida;
}

// Busca la palanca más cercana al zorro (null si ninguna está a menos de ~1 casilla).
function palancaCercana(partida) {
  let cercana = null;
  let distanciaMinima = 1.16;
  for (const letra of Object.keys(partida.nivel.palancas)) {
    const posicion = partida.nivel.posiciones[letra];
    // Distancia en línea recta entre el zorro y la palanca.
    const distancia = Math.hypot(partida.jugador.x - posicion.x, partida.jugador.y - posicion.y);
    if (distancia < distanciaMinima) {
      distanciaMinima = distancia;
      cercana = letra;
    }
  }
  return cercana;
}

// Girar la palanca cambia la función del espejo: / ↔ \ . Luego recalculamos todo.
// Devolverá el espejo que se giró (o null si no había palanca cerca).
function accionarPalanca(partida) {
  const palanca = palancaCercana(partida);
  if (!palanca || partida.ganada) return null;
  const espejo = partida.nivel.palancas[palanca];
  partida.orientaciones[espejo] = partida.orientaciones[espejo] === '/' ? '\\' : '/';
  partida.giros++;
  partida.iniciada = true;
  recalcular(partida);
  return espejo;
}
